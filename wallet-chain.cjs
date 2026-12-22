'use strict'
/**
 * Blockchain-Daten (Saldo, UTXOs, Verlauf, Roh-TX, Kurs) – NUR im Main-Prozess.
 *
 * - Alle Anfragen mit Timeout (15 s) und max. 3 gleichzeitig (WoC-Limit).
 * - Antworten werden streng geprüft. Fehler werden NIE als 0 zurückgegeben,
 *   sondern als Fehler geworfen (UI zeigt dann "Saldo unbekannt").
 * - Datenquelle ist an EINER Stelle umschaltbar: wallet-config.cjs → DATA_SOURCE
 *   ('woc' jetzt, 'kallubi' später – mit WoC als Rückfall).
 */
const cfg = require('./wallet-config.cjs')

const ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{25,35}$/
const TXID_RE = /^[0-9a-fA-F]{64}$/

function isPlausibleAddress (a) { return typeof a === 'string' && ADDRESS_RE.test(a) }
function assertAddress (a) { if (!isPlausibleAddress(a)) throw new Error('Ungültige Adresse') }
function assertTxid (t) { if (typeof t !== 'string' || !TXID_RE.test(t)) throw new Error('Ungültige txid') }

/* ------------------------------------------------------------------ */
/* Netzwerk-Helfer: Timeout + max. N gleichzeitige Anfragen            */
/* ------------------------------------------------------------------ */
let active = 0
const waiting = []
async function acquire () {
  if (active < cfg.MAX_CONCURRENT_REQUESTS) { active++; return }
  await new Promise(function (resolve) { waiting.push(resolve) })
  active++
}
function release () {
  active--
  const next = waiting.shift()
  if (next) next()
}
function sleep (ms) { return new Promise(function (r) { setTimeout(r, ms) }) }

/*
 * Nachtrag 9 (Saldo unbekannt nach 2–3 Minuten): WhatsOnChain erlaubt ohne Schlüssel ~3 Anfragen/Sekunde. Vorher gingen bis zu
 * 3 Anfragen gleichzeitig ohne Takt raus; jede 429-Antwort wurde nur 2× kurz (1,2 s / 2,4 s) wiederholt, dann war der ganze Saldo
 * „unbekannt“. Jetzt: alle WoC-Anfragen der App laufen durch EINEN Takt (WOC_MIN_INTERVAL_MS Abstand), bei 429 wird Retry-After
 * befolgt (sonst 1/2/4/8 s) und der Takt pausiert für ALLE Anfragen, damit nicht alle gleichzeitig wieder anklopfen.
 */
const woc429 = { nextAt: 0, pauseUntil: 0 }
function isWocUrl (url) { return /^https:\/\/api\.whatsonchain\.com\//.test(String(url)) }

/*
 * 1.0.5 fix: own Kallubi API allows per IP 60 requests at once, then about 2 per second. Every own-node request now takes a token
 * from one shared bucket (KALLUBI_BURST, refill KALLUBI_PER_SEC), and a 429 pauses ALL own-node requests together (Retry-After,
 * otherwise backoff) instead of each request retrying on its own (no retry storm).
 */
const own429 = { tokens: cfg.KALLUBI_BURST, at: Date.now(), pauseUntil: 0 }
function isOwnUrl (url) { const b = String(cfg.KALLUBI_API_BASE || ''); return !!b && String(url).indexOf(b + '/') === 0 }
async function ownSlot () {
  for (;;) {
    const now = Date.now()
    own429.tokens = Math.min(cfg.KALLUBI_BURST, own429.tokens + (now - own429.at) * cfg.KALLUBI_PER_SEC / 1000)
    own429.at = now
    if (own429.pauseUntil > now) { await sleep(own429.pauseUntil - now); continue }
    if (own429.tokens >= 1) { own429.tokens -= 1; return }
    await sleep(Math.ceil((1 - own429.tokens) * 1000 / cfg.KALLUBI_PER_SEC))
  }
}
async function wocSlot () {
  for (;;) {
    const now = Date.now()
    const at = Math.max(woc429.nextAt, woc429.pauseUntil)
    if (at <= now) { woc429.nextAt = now + cfg.WOC_MIN_INTERVAL_MS; return }
    await sleep(at - now)
  }
}
/** Retry-After lesen (Sekunden oder HTTP-Datum) → Millisekunden, begrenzt; null wenn fehlt/ungültig. */
function retryAfterMs (res, now) {
  let v = null
  try { v = res && res.headers && res.headers.get && res.headers.get('retry-after') } catch (e) { v = null }
  if (v == null || v === '') return null
  const s = String(v).trim()
  let ms = null
  if (/^\d{1,6}(\.\d+)?$/.test(s)) ms = Math.round(Number(s) * 1000)
  else { const d = Date.parse(s); if (Number.isFinite(d)) ms = d - (now || Date.now()) }
  if (ms == null || !Number.isFinite(ms)) return null
  return Math.min(Math.max(ms, 500), cfg.RATE_RETRY_AFTER_MAX_MS)
}
function backoffMs (res, attempt) {
  const ra = retryAfterMs(res)
  if (ra != null) return ra
  const b = cfg.RATE_BACKOFF_MS
  return b[Math.min(attempt, b.length - 1)] + (Date.now() % 250) // kleine Streuung ohne Zufallszahl (gleich wie Android)
}

const MAX_BODY_BYTES = 8 * 1024 * 1024 // r6 (Runde 2): Antworten über 8 MB werden abgewiesen (Speicherbombe)

/** RC2: Ursprung (Schema + Host) einer URL, klein geschrieben; '' wenn nicht lesbar. */
function originOf (u) {
  const m = /^([a-z][a-z0-9+.-]*:\/\/[^/?#]+)/i.exec(String(u || ''))
  return m ? m[1].toLowerCase() : ''
}
/** RC2: Antwort nach einer Umleitung (anderer Host) ablehnen. Wirft 'Umleitung abgelehnt'. Gleich wie Android httpSafe.assertNoRedirect. */
function assertNoRedirect (url, res) {
  if (res && res.redirected === true) throw new Error('Umleitung abgelehnt')
  const fin = originOf(res && res.url)
  const want = originOf(url)
  if (fin && want && fin !== want) throw new Error('Umleitung abgelehnt')
}

/**
 * r6 (Runde 2): fetch mit Zeitlimit, das auch das LESEN des Antworttextes umfasst (vorher war der Timer nach den Kopfzeilen aus –
 * ein Server, der den Text endlos tropfen lässt, hätte die Anfrage hängen lassen). Zu große Antworten (content-length oder gelesene Bytes)
 * werden abgewiesen. Bei 429 bis zu 2x kurz warten. Gibt { ok, status, text } zurück.
 */
async function fetchText (url, init, timeoutMs, maxBytes) {
  init = init || {}
  // 1.0.5 schneller Rückfall: Lese-Anfragen an den eigenen Node kürzer (6 s), damit die Ersatzquelle schneller übernimmt.
  // Senden läuft über einen anderen Server und behält 15 s; die Ersatzquelle ebenfalls.
  const ms = timeoutMs || (isOwnUrl(url) ? NODE_READ_TIMEOUT_MS : cfg.FETCH_TIMEOUT_MS)
  const cap = maxBytes || MAX_BODY_BYTES
  const paced = isWocUrl(url)
  const own = !paced && isOwnUrl(url)
  await acquire()
  try {
    for (let attempt = 0; ; attempt++) {
      if (paced) await wocSlot()
      if (own) await ownSlot()
      const ctrl = new AbortController()
      const timer = setTimeout(function () { ctrl.abort() }, ms)
      try {
        const res = await fetch(url, Object.assign({}, init, { signal: ctrl.signal, redirect: 'error' }))
        assertNoRedirect(url, res) // RC2 (M5/H1): auch wenn eine fetch-Umgebung „redirect: error“ nicht kennt (gleich wie Android)
        const cl = Number(res.headers && res.headers.get && res.headers.get('content-length'))
        if (Number.isFinite(cl) && cl > cap) throw new Error('Antwort zu groß')
        let text = ''
        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader()
          const parts = []
          let total = 0
          for (;;) {
            const r = await reader.read()
            if (r.done) break
            total += r.value.length
            if (total > cap) { try { ctrl.abort() } catch (x) { /* egal */ } throw new Error('Antwort zu groß') }
            parts.push(r.value)
          }
          text = Buffer.concat(parts.map(function (b) { return Buffer.from(b) })).toString('utf8')
        } else {
          text = await res.text()
          if (text.length > cap) throw new Error('Antwort zu groß')
        }
        if (res.status === 429 && attempt < cfg.RATE_BACKOFF_MS.length) {
          clearTimeout(timer)
          const wait = backoffMs(res, attempt)
          if (paced) woc429.pauseUntil = Math.max(woc429.pauseUntil, Date.now() + wait)
          if (own) { own429.pauseUntil = Math.max(own429.pauseUntil, Date.now() + wait); own429.tokens = 0 }
          await sleep(wait)
          continue
        }
        return { ok: res.ok, status: res.status, text: text }
      } catch (e) {
        if (e && e.name === 'AbortError') throw new Error('Zeitüberschreitung bei der Netzwerkanfrage')
        if (e && (e.message === 'Antwort zu groß' || e.message === 'Umleitung abgelehnt')) throw e
        throw new Error('Netzwerkfehler: ' + ((e && e.message) || e))
      } finally {
        clearTimeout(timer)
      }
    }
  } finally {
    release()
  }
}

/** Kompatibel zur alten Schnittstelle: liefert ein Objekt mit ok, status und text() – der Text ist schon (mit Zeitlimit) gelesen. */
async function fetchWithTimeout (url, init, timeoutMs) {
  const r = await fetchText(url, init, timeoutMs)
  return { ok: r.ok, status: r.status, text: async function () { return r.text } }
}

async function getJson (url) {
  const res = await fetchText(url)
  const text = res.text
  if (!res.ok) throw new Error('HTTP ' + res.status + (res.status === 429 ? ' (Anfrage-Limit, bitte kurz warten)' : ''))
  try { return JSON.parse(text) } catch (e) { throw new Error('Unerwartete Antwort vom Server') }
}

async function postJson (url, body) {
  const res = await fetchText(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const text = res.text
  if (!res.ok) { const err = new Error('HTTP ' + res.status + (res.status === 429 ? ' (Anfrage-Limit, bitte kurz warten)' : '')); err.status = res.status; throw err }
  try { return JSON.parse(text) } catch (e) { throw new Error('Unerwartete Antwort vom Server') }
}

function chunks (arr, size) {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/** Bearbeitet Elemente mit höchstens `limit` gleichzeitig. */
async function mapLimit (items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async function () {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return out
}

/**
 * RC2 (M3, 1.12.2026): Saldo-Werte nur als ECHTE Zahl (JSON-Zahl). Text („100“, „1e5“, „0x10“), [5], true, null oder ein
 * fehlendes Feld = unplausible Antwort → „Saldo unbekannt“ statt eines falschen Werts. Gleich wie Android chain.ts num().
 */
function num (v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Unerwartete Antwort vom Server')
  return v
}
/** RC2 (M3): Wert in eine Map eintragen; steht dieselbe Adresse schon mit ANDEREM Wert drin → widersprüchliche Antwort. */
function setOnce (map, key, value) {
  if (map.has(key) && map.get(key) !== value) throw new Error('Unerwartete Antwort vom Server')
  map.set(key, value)
}
/** RC2 (M3): bestätigter / unbestätigter Saldo aus einem Bulk-Eintrag – gleiche Feldregel wie Android. */
function pickBal (e, field) {
  if (e[field] !== undefined) return e[field]
  if (e.balance && typeof e.balance === 'object') return e.balance[field]
  return e.balance
}
const MAX_SATS = 21e6 * 1e8 // 21 Mio. BSV
/** r6 (Runde 2): Saldo-Wert streng: ganze, nicht negative, sichere Zahl ≤ 21 Mio. BSV (sonst „Unerwartete Antwort“). */
function satsStrict (v) {
  const n = num(v)
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_SATS) throw new Error('Unerwartete Antwort vom Server')
  return n
}
/** Unbestätigter Saldo darf negativ sein (Ausgaben im Mempool), muss aber ganz und begrenzt sein. */
function satsSigned (v) {
  const n = num(v)
  if (!Number.isSafeInteger(n) || Math.abs(n) > MAX_SATS) throw new Error('Unerwartete Antwort vom Server')
  return n
}

/* ------------------------------------------------------------------ */
/* Antwort-Parser (rein, testbar)                                      */
/* ------------------------------------------------------------------ */

/** Antwort von /unspent/all streng lesen (Objekt mit result[] ODER direkt ein Array). */
function parseUnspentResponse (data) {
  let list
  if (Array.isArray(data)) list = data
  else if (data && typeof data === 'object' && data.error) throw new Error(String(data.error))
  else if (data && Array.isArray(data.result)) list = data.result
  else throw new Error('Unerwartete UTXO-Antwort vom Server')
  if (list.length > 100000) throw new Error('Unerwartete UTXO-Antwort vom Server')
  const seenOut = new Map()
  const utxos = list.map(function (u) {
    const txHash = String((u && u.tx_hash) || '')
    const txPos = Number(u && u.tx_pos)
    const value = Number(u && u.value)
    // r6 (Runde 2): nur ganze, sichere Beträge bis 21 Mio. BSV; Ausgangsnummer begrenzt
    if (!TXID_RE.test(txHash) || !Number.isInteger(txPos) || txPos < 0 || txPos > 0xffffffff || typeof (u && u.value) === 'boolean' ||
        !Number.isSafeInteger(value) || value <= 0 || value > MAX_SATS) {
      throw new Error('Ungültiger UTXO-Eintrag vom Server')
    }
    // doppelte Einträge (gleiche Münze): bei gleichem Betrag zusammenfassen, bei Widerspruch ablehnen
    const k = txHash.toLowerCase() + ':' + txPos
    if (seenOut.has(k)) {
      if (seenOut.get(k) !== value) throw new Error('Ungültiger UTXO-Eintrag vom Server (widersprüchlich)')
      return null
    }
    seenOut.set(k, value)
    return {
      tx_hash: txHash.toLowerCase(),
      tx_pos: txPos,
      value: value,
      height: Number((u && u.height) || 0) || 0,
      isSpentInMempoolTx: !!(u && u.isSpentInMempoolTx === true),
      status: u && u.status ? String(u.status) : undefined
    }
  }).filter(Boolean)
  const next = (data && !Array.isArray(data) && typeof data.nextPageToken === 'string' && data.nextPageToken) ? data.nextPageToken : null
  return { utxos: utxos, next: next }
}

/** Antwort von /addresses/history/all lesen → Map(address → Anzahl TX). */
function parseHistoryAllResponse (data, group) {
  if (!Array.isArray(data)) throw new Error('Unerwartete Antwort vom Server')
  const result = new Map()
  data.forEach(function (e) {
    if (!e || typeof e.address !== 'string') throw new Error('Unerwartete Antwort vom Server')
    if (e.error) throw new Error(String(e.error))
    const c = e.confirmed || {}
    const u = e.unconfirmed || {}
    if (c.error) throw new Error(String(c.error))
    if (u.error) throw new Error(String(u.error))
    const count = (Array.isArray(c.result) ? c.result.length : 0) + (Array.isArray(u.result) ? u.result.length : 0)
    result.set(e.address, count)
  })
  ;(group || []).forEach(function (a) {
    if (!result.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
  })
  return result
}

/** Nachtrag 9: /addresses/history/all → Map(address → { items, truncated }). Streng: fehlende Adresse/Fehler → Fehler (nie „leer“). */
function parseHistoryBulkResponse (data, group) {
  if (!Array.isArray(data)) throw new Error('Unerwartete Antwort vom Server')
  const result = new Map()
  data.forEach(function (e) {
    if (!e || typeof e.address !== 'string') throw new Error('Unerwartete Antwort vom Server')
    if (e.error) throw new Error(String(e.error))
    const items = []
    const seen = new Set()
    let truncated = false
    ;[[e.unconfirmed, true], [e.confirmed, false]].forEach(function (pair) {
      const part = pair[0] || {}
      if (part.error) throw new Error(String(part.error))
      if (part.nextPageToken) truncated = true
      if (part.result != null && !Array.isArray(part.result)) throw new Error('Unerwartete Antwort vom Server')
      ;(part.result || []).forEach(function (h) {
        const txid = String((h && (h.tx_hash || h.txid)) || '').toLowerCase()
        if (!TXID_RE.test(txid) || seen.has(txid)) return
        seen.add(txid)
        items.push({ txid: txid, height: pair[1] ? 0 : (Number(h.height || 0) || 0) })
      })
    })
    result.set(e.address, { items: items, truncated: truncated })
  })
  ;(group || []).forEach(function (a) { if (!result.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)') })
  return result
}

/* ------------------------------------------------------------------ */
/* WhatsOnChain                                                        */
/* ------------------------------------------------------------------ */
function wocBase (network) {
  return cfg.WOC_API[cfg.netKey(network)]
}

const woc = {
  name: 'woc',

  /** Wurde eine Adresse je benutzt? Map(address → Anzahl TX). Wirft bei Fehler. */
  async addressesUsed (addresses, network) {
    addresses.forEach(assertAddress)
    const result = new Map()
    const groups = chunks(Array.from(new Set(addresses)), cfg.WOC_BULK_MAX)
    await mapLimit(groups, cfg.MAX_CONCURRENT_REQUESTS, async function (group) {
      const data = await postJson(wocBase(network) + '/addresses/history/all', { addresses: group })
      parseHistoryAllResponse(data, group).forEach(function (v, k) { result.set(k, v) })
    })
    return result
  },

  /**
   * Nachtrag 9: Verlauf vieler Adressen mit EINER Sammelabfrage je 20 Adressen (/addresses/history/all: bis 1000 bestätigte +
   * 1000 unbestätigte Einträge, sonst Seiten-Token). Vorher: 2 Einzelabfragen je benutzter Adresse – bei ~200 Adressen ~400 Anfragen
   * (≈ 2+ Minuten bei 3/s) → 429 → „Recent Transactions“ hing bei „…“ und der Saldo wurde „unbekannt“.
   * Ergebnis: Map(address → { items:[{txid,height}], truncated }) – truncated = Server hat nicht alles geliefert (dann Einzelabfrage).
   */
  async historyBulk (addresses, network) {
    addresses.forEach(assertAddress)
    const result = new Map()
    const groups = chunks(Array.from(new Set(addresses)), cfg.WOC_BULK_MAX)
    await mapLimit(groups, cfg.MAX_CONCURRENT_REQUESTS, async function (group) {
      const data = await postJson(wocBase(network) + '/addresses/history/all', { addresses: group })
      parseHistoryBulkResponse(data, group).forEach(function (v, k) { result.set(k, v) })
    })
    return result
  },

  /** Saldo (bestätigt + unbestätigt) für viele Adressen. Map(address → sats). Wirft bei Fehler. */
  async balances (addresses, network) {
    addresses.forEach(assertAddress)
    const result = new Map()
    const groups = chunks(Array.from(new Set(addresses)), cfg.WOC_BULK_MAX)
    await mapLimit(groups, cfg.MAX_CONCURRENT_REQUESTS, async function (group) {
      // Nachtrag 9: beide Abfragen gleichzeitig (wie Android); Takt/Limit regelt fetchText
      const both = await Promise.all([
        postJson(wocBase(network) + '/addresses/confirmed/balance', { addresses: group }),
        postJson(wocBase(network) + '/addresses/unconfirmed/balance', { addresses: group })
      ])
      const conf = both[0]
      const unconf = both[1]
      if (!Array.isArray(conf) || !Array.isArray(unconf)) throw new Error('Unerwartete Antwort vom Server')
      const c = new Map()
      const u = new Map()
      conf.forEach(function (e) {
        if (!e || typeof e !== 'object' || e.error) throw new Error(String((e && e.error) || 'Saldo unbekannt'))
        setOnce(c, String(e.address), satsStrict(pickBal(e, 'confirmed')))
      })
      unconf.forEach(function (e) {
        if (!e || typeof e !== 'object' || e.error) throw new Error(String((e && e.error) || 'Saldo unbekannt'))
        setOnce(u, String(e.address), satsSigned(pickBal(e, 'unconfirmed')))
      })
      group.forEach(function (a) {
        if (!c.has(a) || !u.has(a)) throw new Error('Saldo unbekannt (Antwort unvollständig)')
        const total = c.get(a) + u.get(a)
        if (!Number.isSafeInteger(total) || total < 0 || total > MAX_SATS) throw new Error('Unerwartete Antwort vom Server')
        result.set(a, total)
      })
    })
    return result
  },

  /** Alle UTXOs laut WhatsOnChain (roh, ohne lokale Korrektur), mit Seiten-Token. */
  async utxos (address, network) {
    assertAddress(address)
    const all = []
    const seenAll = new Map()
    let token = null
    for (let page = 0; page < 50; page++) {
      const url = wocBase(network) + '/address/' + address + '/unspent/all' + (token ? ('?token=' + encodeURIComponent(token)) : '')
      const parsed = parseUnspentResponse(await getJson(url))
      parsed.utxos.forEach(function (u) {
        const k = u.tx_hash + ':' + u.tx_pos
        if (seenAll.has(k)) { if (seenAll.get(k) !== u.value) throw new Error('Ungültiger UTXO-Eintrag vom Server (widersprüchlich)'); return }
        seenAll.set(k, u.value)
        all.push(u)
      })
      if (!parsed.next || parsed.next === token) return all
      token = parsed.next
    }
    throw new Error('Zu viele UTXOs (über 50 Seiten) – Saldo unvollständig')
  },

  /** 1.0.5: block time of a tx (display/date filter only). null = unconfirmed/unknown. */
  async txTime (txid, network) {
    assertTxid(txid)
    return timeOf(await getJson(wocBase(network) + '/tx/hash/' + String(txid).toLowerCase()))
  },

  async rawTx (txid, network) {
    assertTxid(txid)
    const res = await fetchText(wocBase(network) + '/tx/' + txid + '/hex')
    const text = res.text.trim().replace(/^"|"$/g, '')
    if (!res.ok || !/^[0-9a-fA-F]+$/.test(text) || text.length < 20) throw new Error('Quell-Transaktion nicht gefunden: ' + txid.slice(0, 12) + '…')
    return text
  },

  /** Verlauf (bestätigt + unbestätigt), neueste zuerst. Ersetzt das abgeschaltete /history. */
  async history (address, network, limit) {
    assertAddress(address)
    const max = Math.min(Number(limit) || 50, 500)
    const out = []
    const seen = new Set()
    const unconf = await getJson(wocBase(network) + '/address/' + address + '/unconfirmed/history')
    const conf = await getJson(wocBase(network) + '/address/' + address + '/confirmed/history?order=desc&limit=' + max)
    ;[unconf, conf].forEach(function (data) {
      if (data && data.error) throw new Error(String(data.error))
      const list = Array.isArray(data) ? data : ((data && Array.isArray(data.result)) ? data.result : null)
      if (!list) throw new Error('Unerwartete Verlaufs-Antwort vom Server')
      list.forEach(function (h) {
        const txid = String((h && (h.tx_hash || h.txid)) || '').toLowerCase()
        if (!TXID_RE.test(txid) || seen.has(txid)) return
        seen.add(txid)
        out.push({ txid: txid, height: Number(h.height || 0) || 0, time: Number(h.time || 0) || undefined })
      })
    })
    out.sort(function (a, b) {
      const ha = a.height === 0 ? Infinity : a.height
      const hb = b.height === 0 ? Infinity : b.height
      return hb - ha
    })
    return out.slice(0, max)
  },

  /** Kurse kommen nicht vom Adress-Datendienst, siehe fetchPrices(). */
  async price () {
    return fetchPrices()
  }
}

/* ------------------------------------------------------------------ */
/* Kallubi-Explorer-API (Mainnet) – Adress-Daten + Roh-TX              */
/* Aktiv nur wenn DATA_SOURCE === 'kallubi'. Sonst unbenutzt (außer    */
/* „TX bekannt?“ nach unklarem Node-Broadcast). Bei Fehler → FALLBACK. */
/* Öffentliche Form: {KALLUBI_API_BASE}/v1/bsv/main/...                */
/* (Indexer :8791 ist loopback, nur vom Explorer-API-Prozess genutzt.) */
/* ------------------------------------------------------------------ */
const priceMod = require('./wallet-price.cjs')

function kallubiBase () {
  const b = String(cfg.KALLUBI_API_BASE || '').replace(/\/$/, '')
  if (!b || !cfg.isAllowedKallubiUrl(b)) throw new Error('Kallubi-Server-URL nicht erlaubt')
  return b
}
function kallubiV1 () { return kallubiBase() + '/v1/bsv/main' }
function assertKallubiMain (network) {
  if (cfg.netKey(network) !== 'main') throw new Error('Kallubi-Datenquelle ist nur Mainnet')
}

/** Balance-Antwort: { confirmed, unconfirmed, utxos }. */
function parseKallubiBalance (data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.error) throw new Error(data && data.error ? String(data.error) : 'Unerwartete Antwort vom Server')
  const confirmed = satsStrict(data.confirmed)
  const unconfirmed = satsSigned(data.unconfirmed)
  const total = confirmed + unconfirmed
  if (!Number.isSafeInteger(total) || total < 0 || total > MAX_SATS) throw new Error('Unerwartete Antwort vom Server')
  return { confirmed: confirmed, unconfirmed: unconfirmed, total: total }
}

/** Unspent-Antwort: { unspent: [{txid,vout,value,height,spentInMempool}], truncated }. */
function parseKallubiUnspent (data) {
  if (!data || typeof data !== 'object' || data.error) throw new Error(data && data.error ? String(data.error) : 'Unerwartete UTXO-Antwort vom Server')
  if (!Array.isArray(data.unspent)) throw new Error('Unerwartete UTXO-Antwort vom Server')
  if (data.truncated === true) throw new Error('Zu viele UTXOs (Liste unvollständig)')
  if (data.unspent.length > 100000) throw new Error('Unerwartete UTXO-Antwort vom Server')
  const mapped = data.unspent.map(function (u) {
    return {
      tx_hash: (u && (u.txid || u.tx_hash)) || '',
      tx_pos: (u && (u.vout != null ? u.vout : u.tx_pos)),
      value: u && u.value,
      height: u && u.height,
      isSpentInMempoolTx: !!(u && (u.spentInMempool === true || u.isSpentInMempoolTx === true))
    }
  })
  return parseUnspentResponse(mapped)
}

/** Verlauf: { unconfirmed, confirmed, next }. */
function timeOf (d) {
  const t = Number(d && typeof d === 'object' ? (d.blocktime || d.time) : 0)
  return Number.isSafeInteger(t) && t > 1230000000 && t < 4102444800 ? t : null
}

function parseKallubiHistory (data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.error) throw new Error(data && data.error ? String(data.error) : 'Unerwartete Verlaufs-Antwort vom Server')
  const out = []
  const seen = new Set()
  ;[data.unconfirmed, data.confirmed].forEach(function (list) {
    if (list == null) return
    if (!Array.isArray(list)) throw new Error('Unerwartete Verlaufs-Antwort vom Server')
    list.forEach(function (h) {
      const txid = String((h && (h.tx_hash || h.txid)) || '').toLowerCase()
      if (!TXID_RE.test(txid) || seen.has(txid)) return
      seen.add(txid)
      out.push({ txid: txid, height: Number(h.height || 0) || 0, time: Number(h.time || 0) || undefined })
    })
  })
  const next = (typeof data.next === 'string' && /^\d{1,9}:[0-9a-f]{64}:\d{1,9}$/.test(data.next)) ? data.next : null
  return { items: out, next: next }
}

/** Strict bulk answer: every requested address exactly once, nothing else, no error entry. Otherwise error (never a partial list). */
function parseKallubiBulk (data, group, mapEntry) {
  if (!Array.isArray(data) || data.length !== group.length) throw new Error('Unerwartete Antwort vom Server')
  const want = new Set(group)
  const out = new Map()
  data.forEach(function (e) {
    if (!e || typeof e !== 'object' || e.error) throw new Error('Unerwartete Antwort vom Server')
    const a = String(e.address)
    if (!want.has(a) || out.has(a)) throw new Error('Unerwartete Antwort vom Server')
    out.set(a, mapEntry(e))
  })
  group.forEach(function (a) { if (!out.has(a)) throw new Error('Unerwartete Antwort vom Server') })
  return out
}
/* Bulk routes (POST {v1}/addresses/used|balance|unspent|history, up to KALLUBI_BULK_MAX addresses). If the server does not know the
   route (404/405), remember that for a while and use the per-address routes instead. Any other error goes to the caller (fallback source). */
const bulkState = { offUntil: 0 }
function bulkUsable () { return Date.now() >= bulkState.offUntil }
async function kallubiBulk (kind, uniq, mapEntry, perAddress) {
  if (!bulkUsable()) return perAddress(uniq)
  const result = new Map()
  try {
    await mapLimit(chunks(uniq, cfg.KALLUBI_BULK_MAX), 2, async function (group) {
      parseKallubiBulk(await postJson(kallubiV1() + '/addresses/' + kind, { addresses: group }), group, mapEntry)
        .forEach(function (v, k) { result.set(k, v) })
    })
  } catch (e) {
    if (e && (e.status === 404 || e.status === 405)) { bulkState.offUntil = Date.now() + cfg.KALLUBI_BULK_RETRY_MS; return perAddress(uniq) }
    throw e
  }
  uniq.forEach(function (a) { if (!result.has(a)) throw new Error('Unerwartete Antwort vom Server') })
  return result
}

const kallubi = {
  name: 'kallubi',
  ready (network) {
    if (arguments.length && cfg.netKey(network) !== 'main') return false
    return !!cfg.KALLUBI_API_BASE && cfg.isAllowedKallubiUrl(cfg.KALLUBI_API_BASE)
  },

  async addressesUsed (addresses, network) {
    assertKallubiMain(network)
    addresses.forEach(assertAddress)
    const uniq = Array.from(new Set(addresses))
    return kallubiBulk('used', uniq, function (e) {
      if (typeof e.used !== 'boolean') throw new Error('Unerwartete Antwort vom Server')
      return e.used ? 1 : 0
    }, async function (list) {
      const result = new Map()
      await mapLimit(list, cfg.MAX_CONCURRENT_REQUESTS, async function (a) {
        const parsed = parseKallubiHistory(await getJson(kallubiV1() + '/address/' + a + '/history?limit=1'))
        result.set(a, parsed.items.length)
      })
      list.forEach(function (a) { if (!result.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)') })
      return result
    })
  },

  async balances (addresses, network) {
    assertKallubiMain(network)
    addresses.forEach(assertAddress)
    const uniq = Array.from(new Set(addresses))
    return kallubiBulk('balance', uniq, function (e) { return parseKallubiBalance(e).total }, async function (list) {
      const result = new Map()
      await mapLimit(list, cfg.MAX_CONCURRENT_REQUESTS, async function (a) {
        result.set(a, parseKallubiBalance(await getJson(kallubiV1() + '/address/' + a + '/balance')).total)
      })
      list.forEach(function (a) { if (!result.has(a)) throw new Error('Saldo unbekannt (Antwort unvollständig)') })
      return result
    })
  },

  async utxos (address, network) {
    assertKallubiMain(network)
    assertAddress(address)
    return parseKallubiUnspent(await getJson(kallubiV1() + '/address/' + address + '/unspent')).utxos
  },

  /** UTXOs of many addresses at once: POST /addresses/unspent (20 per request) → Map(address → raw UTXO list, same form as utxos()).
   *  Route unknown (404/405) → per-address requests. Any other bulk error → per-address requests of this source; if those fail too,
   *  the error goes to the caller (fallback source). Never a partial list. */
  async utxosBulk (addresses, network) {
    assertKallubiMain(network)
    addresses.forEach(assertAddress)
    const uniq = Array.from(new Set(addresses))
    async function perAddress (list) {
      const result = new Map()
      await mapLimit(list, cfg.MAX_CONCURRENT_REQUESTS, async function (a) { result.set(a, await kallubi.utxos(a, network)) })
      list.forEach(function (a) { if (!result.has(a)) throw new Error('Unerwartete Antwort vom Server') })
      return result
    }
    try {
      return await kallubiBulk('unspent', uniq, function (e) { return parseKallubiUnspent(e).utxos }, perAddress)
    } catch (e) {
      return await perAddress(uniq)
    }
  },

  async txTime (txid, network) {
    assertKallubiMain(network)
    assertTxid(txid)
    return timeOf(await getJson(kallubiV1() + '/tx/' + String(txid).toLowerCase()))
  },

  async rawTx (txid, network) {
    assertKallubiMain(network)
    assertTxid(txid)
    const res = await fetchText(kallubiV1() + '/tx/' + String(txid).toLowerCase() + '/hex')
    const text = res.text.trim().replace(/^"|"$/g, '')
    if (!res.ok || !/^[0-9a-fA-F]+$/.test(text) || text.length < 20) throw new Error('Quell-Transaktion nicht gefunden: ' + txid.slice(0, 12) + '…')
    return text
  },

  async history (address, network, limit) {
    assertKallubiMain(network)
    assertAddress(address)
    const max = Math.min(Number(limit) || 50, 500)
    const out = []
    const seen = new Set()
    let cursor = null
    for (let page = 0; page < 20 && out.length < max; page++) {
      const q = '?limit=' + Math.min(100, max - out.length) + (cursor ? ('&before=' + encodeURIComponent(cursor)) : '')
      const parsed = parseKallubiHistory(await getJson(kallubiV1() + '/address/' + address + '/history' + q))
      parsed.items.forEach(function (h) {
        if (seen.has(h.txid)) return
        seen.add(h.txid)
        out.push(h)
      })
      if (!parsed.next || parsed.next === cursor) break
      cursor = parsed.next
    }
    out.sort(function (a, b) {
      const ha = a.height === 0 ? Infinity : a.height
      const hb = b.height === 0 ? Infinity : b.height
      return hb - ha
    })
    return out.slice(0, max)
  },

  /**
   * Verlauf vieler Adressen → Map(address → { items, truncated }) wie WhatsOnChain /addresses/history/all.
   * Blättert mit before=<next> (100 je Seite, höchstens 10 Seiten). Bleibt danach noch ein next übrig,
   * gilt die Adresse als unvollständig (truncated) und wird einzeln nachgeholt. Fehler → Rückfall-Quelle.
   */
  async historyBulk (addresses, network) {
    assertKallubiMain(network)
    addresses.forEach(assertAddress)
    const uniq = Array.from(new Set(addresses))
    // pages one address further with before=<next> (100 per page, at most 10 pages); first page may come from the bulk route
    async function rest (a, first) {
      const items = []
      const seen = new Set()
      let cursor = null
      let truncated = false
      let parsed = first
      for (let page = 0; ; page++) {
        if (page >= 10) { truncated = true; break }
        if (!parsed) {
          const q = '?limit=100' + (cursor ? ('&before=' + encodeURIComponent(cursor)) : '')
          parsed = parseKallubiHistory(await getJson(kallubiV1() + '/address/' + a + '/history' + q))
        }
        parsed.items.forEach(function (h) {
          if (seen.has(h.txid)) return
          seen.add(h.txid)
          items.push({ txid: h.txid, height: h.height })
        })
        const next = parsed.next
        parsed = null
        if (!next) break
        if (next === cursor) { truncated = true; break }
        cursor = next
      }
      return { items: items, truncated: truncated }
    }
    async function perAddress (list, firsts) {
      const result = new Map()
      await mapLimit(list, cfg.MAX_CONCURRENT_REQUESTS, async function (a) {
        result.set(a, await rest(a, firsts ? firsts.get(a) : null))
      })
      list.forEach(function (a) { if (!result.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)') })
      return result
    }
    if (!bulkUsable()) return perAddress(uniq)
    const firsts = await kallubiBulk('history', uniq, function (e) { return parseKallubiHistory(e) }, function () { return null })
    if (!firsts) return perAddress(uniq)
    const result = new Map()
    const more = []
    firsts.forEach(function (p, a) {
      if (p.next) more.push(a)
      else result.set(a, { items: p.items.map(function (h) { return { txid: h.txid, height: h.height } }), truncated: false })
    })
    if (more.length) (await perAddress(more, firsts)).forEach(function (v, k) { result.set(k, v) })
    uniq.forEach(function (a) { if (!result.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)') })
    return result
  },

  /** TX dem eigenen Node/Explorer bekannt? Roh-Hex und lokale txid müssen stimmen. Wirft nie. */
  async txKnown (txid, network) {
    try {
      const hex = await this.rawTx(txid, network || 'main')
      // Roh-Hex-Länge/Zeichensatz reicht hier; die txid-Prüfung macht der Aufrufer (wallet-core).
      return typeof hex === 'string' && hex.length >= 20
    } catch (e) { return false }
  }
}

async function fetchPrices () {
  return priceMod.fetchPrices(getJson, cfg.WOC_API.main + '/exchangerate')
}

/** Ist die TX über die eigene Explorer-API bekannt (Roh-TX, beliebiger DATA_SOURCE)? Wirft nie. */
async function rawTxFromOwnNode (txid) {
  return kallubi.rawTx(txid, 'main')
}

const PROVIDERS = { woc: woc, kallubi: kallubi }

/** Ruft `method` bei der eingestellten Quelle auf; bei Fehler/fehlender Funktion → Rückfall-Quelle. */
/*
 * 1.0.5 schneller Rückfall (wie Android): nach NODE_BREAKER_FAILS Fehlern des eigenen Node in Folge geht jede Lese-Anfrage
 * NODE_BREAKER_OPEN_MS lang direkt an die Ersatzquelle, ohne erneut auf den Node zu warten. Senden ist nicht betroffen.
 */
const NODE_BREAKER_FAILS = 2
const NODE_BREAKER_OPEN_MS = 60000
const NODE_READ_TIMEOUT_MS = 6000
const nodeBreaker = { fails: 0, openUntil: 0 }
function resetNodeBreaker () { nodeBreaker.fails = 0; nodeBreaker.openUntil = 0 }
function nodeBreakerOpen (now) { return (now || Date.now()) < nodeBreaker.openUntil }

async function call (method, args) {
  const primary = PROVIDERS[cfg.DATA_SOURCE] || woc
  const fallback = PROVIDERS[cfg.DATA_FALLBACK] || woc
  let primaryUsable = primary === woc || (typeof primary.ready === 'function' && primary.ready())
  // 1.0.5: Einstellung „Nur öffentlicher Dienst“ (source 'woc') gilt auch für Saldo/UTXOs/Verlauf, nicht nur fürs Senden.
  if (primary !== woc && primaryUsable) {
    try { if (require('./wallet-settings.cjs').load().source === 'woc') primaryUsable = false } catch (e) { /* Standard: eigene API zuerst */ }
  }
  const breakerApplies = primary !== fallback
  if (breakerApplies && nodeBreakerOpen()) primaryUsable = false
  if (primaryUsable && typeof primary[method] === 'function') {
    try {
      const r = await primary[method].apply(primary, args)
      if (breakerApplies) nodeBreaker.fails = 0
      return r
    } catch (e) {
      if (primary === fallback) throw e
      if (breakerApplies && ++nodeBreaker.fails >= NODE_BREAKER_FAILS) { nodeBreaker.openUntil = Date.now() + NODE_BREAKER_OPEN_MS; nodeBreaker.fails = 0 }
    }
  }
  if (typeof fallback[method] !== 'function') throw new Error('Datenquelle unterstützt ' + method + ' nicht')
  return fallback[method].apply(fallback, args)
}

module.exports = {
  resetNodeBreaker: resetNodeBreaker,
  nodeBreakerOpen: nodeBreakerOpen,
  NODE_READ_TIMEOUT_MS: NODE_READ_TIMEOUT_MS,
  // Daten (über die umschaltbare Quelle)
  addressesUsed: function (addresses, network) { return call('addressesUsed', [addresses, network]) },
  balances: function (addresses, network) { return call('balances', [addresses, network]) },
  utxosRaw: function (address, network) { return call('utxos', [address, network]) },
  utxosBulk: async function (addresses, network) {
    try { return await call('utxosBulk', [addresses, network]) } catch (e) { /* no bulk route on this source → one request per address */ }
    const result = new Map()
    const uniq = Array.from(new Set(addresses))
    await mapLimit(uniq, cfg.MAX_CONCURRENT_REQUESTS, async function (a) { result.set(a, await module.exports.utxosRaw(a, network)) })
    return result
  },
  rawTx: function (txid, network) { return call('rawTx', [txid, network]) },
  history: function (address, network, limit) { return call('history', [address, network, limit]) },
  historyBulk: function (addresses, network) { return call('historyBulk', [addresses, network]) },
  txTime: function (txid, network) { return call('txTime', [txid, network]) },
  price: function () { return fetchPrices() },
  // Helfer
  fetchWithTimeout,
  fetchText,
  assertNoRedirect,
  originOf,
  num,
  satsStrict,
  satsSigned,
  pickBal,
  MAX_SATS,
  getJson,
  postJson,
  wocBase,
  kallubiV1,
  parseUnspentResponse,
  parseHistoryAllResponse,
  parseHistoryBulkResponse,
  parseKallubiBalance,
  parseKallubiUnspent,
  parseKallubiHistory,
  rawTxFromOwnNode,
  isPlausibleAddress,
  TXID_RE,
  retryAfterMs,
  _woc429: woc429,
  _own429: own429,
  _bulkState: bulkState,
  parseKallubiBulk,
  _providers: PROVIDERS
}
