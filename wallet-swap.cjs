'use strict'
/**
 * Swap (Tausch) über den Kallubi-Swap-Proxy (Cloudflare Worker "kallubi-swap-proxy", API /v1).
 * - Kauf (X → BSV): ChangeNOW. Verkauf (BSV → X): Exolix – in diesem Build AUS (SELL_FLAG = false).
 * - Die Wallet spricht NUR mit dem Proxy (Main-Prozess, kein Renderer-Netz).
 * - API-Schlüssel liegen NUR als Secrets im Proxy, nie in der App.
 * - Auszahlungs-/Rückerstattungsadresse für BSV setzt der MAIN-Prozess aus der entsperrten Wallet
 *   (Renderer kann sie nicht ändern). Seeds/Schlüssel werden hier nicht verwendet.
 * - Nur Mainnet. DEMO-Antworten (demo:true) können nie zu einer echten Zahlung führen.
 * - Gleiche Regeln wie Android r4 (src/services/swap.ts).
 */

const PROXY_HOST = 'swap.kallubi-bsv-explorer.de'
const DEFAULT_BASE = 'https://' + PROXY_HOST + '/v1'
const TIMEOUT_MS = 15000
/** Build-Schalter (nicht zur Laufzeit änderbar): Verkauf BSV → X. AUS. Selbst wenn der Proxy ihn freigibt, bleibt er hier gesperrt. */
const SELL_FLAG = false
/** Platzhalter-Adresse der DEMO-Antworten – darf nie bezahlt werden (wie Android). */
const DEMO_PAYIN_BSV = '1111111111111111111114oLvT2'
const ID_RE = /^[A-Za-z0-9]{8,32}$/
const PROVIDERS = {
  changenow: { name: 'ChangeNOW', terms: 'https://changenow.io/terms-of-use', aml: 'https://changenow.io/terms-of-use/aml-kyc' },
  exolix: { name: 'Exolix', terms: '', aml: '' } // Verkauf ist in diesem Build aus – keine Links
}
/** Kauf (X → BSV) = ChangeNOW, Verkauf (BSV → X) = Exolix. */
function providerFor (from) { return from === 'bsv' ? 'exolix' : 'changenow' }
const ESTIMATE_MAX_AGE_MS = 10 * 60 * 1000

const B58 = '[1-9A-HJ-NP-Za-km-z]'
// muss zu worker-phase1c16-swap/swap.js passen (dort wird zusätzlich geprüft)
// UI-Fix 2.12.2026: Coin-Liste aus EINER Quelle (swap-coins.js = Android swapCoins.ts = Proxy coins.js)
const SWAP_COINS = require('./swap-coins.js')
const COINS = (function () {
  // Launch-Fix 8.12.2026 (Befund B): ohne Prototyp – '__proto__', 'constructor', 'toString' sind keine Coins (sauber abgelehnt, kein TypeError)
  const out = Object.assign(Object.create(null), { bsv: { dec: 8, re: new RegExp('^1' + B58 + '{25,34}$') } })
  for (const c of SWAP_COINS.coins) out[c.id] = { dec: c.dec, re: new RegExp(SWAP_COINS.re[c.re]), memo: !!c.memo }
  return out
})()
const FINAL = ['finished', 'failed', 'refunded', 'expired']

/** Basis-URL: gepackte App = IMMER der feste Proxy. Override (nur Tests/Entwicklung, nur ungepackt) über KALLUBI_SWAP_BASE:
 *  genau dieser Proxy-Host (https) oder lokal (nur localhost). */
function resolveBase (envValue, isPackaged) {
  if (isPackaged || !envValue) return DEFAULT_BASE
  let u
  try { u = new URL(String(envValue)) } catch (e) { return DEFAULT_BASE }
  const h = u.hostname.toLowerCase()
  if (u.username || u.password) return DEFAULT_BASE
  if (u.protocol === 'https:' && h === PROXY_HOST) return u.origin + '/v1'
  if ((u.protocol === 'https:' || u.protocol === 'http:') && h === 'localhost') return u.origin + '/v1'
  return DEFAULT_BASE
}

function normCoin (c) { return Object.prototype.hasOwnProperty.call(COINS, c) ? c : null }

/** Dezimal-String → exakte Ganzzahl in kleinster Einheit (BigInt-frei für ≤ 8 Stellen: sats). */
function bsvToSats (v) {
  let s = typeof v === 'number' ? (Number.isFinite(v) ? v.toFixed(8).replace(/0+$/, '').replace(/\.$/, '') : '') : String(v == null ? '' : v).trim()
  if (!/^\d{1,9}(\.\d{1,8})?$/.test(s)) throw new Error('Ungültiger Betrag')
  const parts = s.split('.')
  const sats = Number(parts[0]) * 1e8 + Number(((parts[1] || '') + '00000000').slice(0, 8))
  if (!Number.isSafeInteger(sats) || sats <= 0 || sats > 2100000000000000) throw new Error('Ungültiger Betrag') // Befund C: höchstens 21 Mio. BSV
  return sats
}
function satsToBsvStr (sats) {
  const n = Math.floor(Number(sats))
  const whole = Math.floor(n / 1e8)
  const frac = String(n % 1e8).padStart(8, '0').replace(/0+$/, '')
  return frac ? whole + '.' + frac : String(whole)
}

function checkAmount (amount, coin) {
  const c = COINS[coin]
  const s = String(amount == null ? '' : amount).trim().replace(',', '.')
  if (!c || !/^\d{1,9}(\.\d{1,18})?$/.test(s)) throw new Error('Ungültiger Betrag')
  if ((s.split('.')[1] || '').length > c.dec) throw new Error('Zu viele Nachkommastellen (max. ' + c.dec + ')')
  if (!(Number(s) > 0)) throw new Error('Ungültiger Betrag')
  if (coin === 'bsv' && Number(s) > 21000000) throw new Error('Ungültiger Betrag') // Befund C: höchstens 21 Mio. BSV
  return s
}

function checkAddress (addr, coin) {
  const c = COINS[coin]
  return !!c && typeof addr === 'string' && addr.length <= 128 && c.re.test(addr.trim())
}

/**
 * Baut die Create-Anfrage. Der Main-Prozess übergibt ownAddress (= aktuelle Empfangsadresse der
 * entsperrten Wallet). Regeln:
 *  - BSV → X: payout = Eingabe des Nutzers (Adresse der anderen Coin), refund = eigene BSV-Adresse (fest)
 *  - X → BSV: payout = eigene BSV-Adresse (fest, Renderer-Wert wird ignoriert), refund = PFLICHT (Adresse der anderen Coin)
 */
function buildCreate (p, ownAddress, network) {
  if (network !== 'main') throw new Error('Swap nur im Mainnet')
  if (!ownAddress || !COINS.bsv.re.test(ownAddress)) throw new Error('Eigene BSV-Adresse fehlt')
  const from = normCoin(p && p.from); const to = normCoin(p && p.to)
  if (!from || !to || from === to || (from !== 'bsv' && to !== 'bsv')) throw new Error('Ungültiges Tauschpaar')
  const amount = checkAmount(p.amount, from)
  if (from === 'bsv') {
    const addr = String(p.address || '').trim()
    if (!checkAddress(addr, to)) throw new Error('Zieladresse passt nicht zur gewählten Coin')
    if (addr === ownAddress) throw new Error('Das ist deine eigene BSV-Adresse – bitte die Adresse der anderen Coin eintragen')
    return { from, to, amount, address: addr, refundAddress: ownAddress }
  }
  const refund = String((p && p.refundAddress) || '').trim()
  // RC1 (Entscheidung 1.12.): Rückerstattungsadresse beim Kauf ist PFLICHT (eigene Adresse der Quell-Coin), gleich auf Desktop und Android
  if (!refund) throw new Error('Rückerstattungsadresse fehlt')
  if (!checkAddress(refund, from)) throw new Error('Rückerstattungsadresse passt nicht zur gewählten Coin')
  return { from, to, amount, address: ownAddress, refundAddress: refund }
}

/** Adressgleichheit; bei 0x-Adressen (ETH/USDT) ohne Beachtung der Groß-/Kleinschreibung (Prüfsummen-Schreibweise). */
/** 1.0.5: buy payout belongs to this wallet = any own address (Set or array). */
function isOwnPayout (addr, own) {
  const a = String(addr == null ? '' : addr).trim()
  if (!a || !own) return false
  return typeof own.has === 'function' ? own.has(a) : Array.from(own).indexOf(a) >= 0
}
function sameAddr (a, b) { return a === b || (/^0x/i.test(a) && /^0x/i.test(b) && String(a).toLowerCase() === String(b).toLowerCase()) }

/** Prüft die Proxy-Antwort von create gegen das, was wir angefragt haben. */
function checkCreated (res, req) {
  if (!res || typeof res.id !== 'string' || !ID_RE.test(res.id)) throw new Error('Swap: ungültige Antwort')
  if (res.from != null && res.from !== req.from) throw new Error('Swap: ungültige Antwort')
  if (res.to != null && res.to !== req.to) throw new Error('Swap: ungültige Antwort')
  if (res.payoutAddress !== req.address) throw new Error('Swap: Auszahlungsadresse stimmt nicht – abgebrochen')
  if (!res.payinAddress || typeof res.payinAddress !== 'string') throw new Error('Swap: keine Einzahlungsadresse')
  if (req.from === 'bsv' && !res.demo && !COINS.bsv.re.test(res.payinAddress)) throw new Error('Swap: Einzahlungsadresse ist keine BSV-Adresse')
  // Kauf (X → BSV): die Einzahlungsadresse muss zum Format der Quell-Coin passen (sonst würde etwas Falsches zum Bezahlen angezeigt)
  if (req.from !== 'bsv' && !res.demo && !checkAddress(res.payinAddress, req.from)) throw new Error('Swap: Einzahlungsadresse passt nicht zur Coin – abgebrochen')
  // Kauf: ohne eigene Rückerstattungsadresse wird nichts angenommen (RC1: Pflichtfeld)
  if (req.from !== 'bsv' && !String(req.refundAddress || '').trim()) throw new Error('Rückerstattungsadresse fehlt')
  // V-P5 (RC1): nennt der Dienst eine Rückerstattungsadresse, muss sie GENAU die angefragte sein – sonst abgebrochen (auch wenn wir keine angefragt hätten)
  if (res.refundAddress != null && res.refundAddress !== '' && !(req.refundAddress && sameAddr(res.refundAddress, req.refundAddress))) throw new Error('Swap: Rückerstattungsadresse stimmt nicht – abgebrochen')
  if (res.payinExtraId != null && (typeof res.payinExtraId !== 'string' || res.payinExtraId.length > 64 || /[\u0000-\u001f<>]/.test(res.payinExtraId))) throw new Error('Swap: ungültige Antwort')
  return true
}

/** Verkauf (BSV → X) erlaubt? Nur wenn der Build-Schalter UND der Proxy (capabilities.sell.enabled) es freigeben. */
function sellAllowed (caps) { return SELL_FLAG === true && !!(caps && caps.sell && caps.sell.enabled === true) }

/**
 * Schätzung merken / prüfen (Main-Prozess). Anlegen geht nur mit einer passenden, frischen, aktiven
 * Schätzung über dem Mindestbetrag – egal was das Fenster behauptet.
 */
function rememberEstimate (from, to, amount, res, now) {
  if (!res || res.ok === false) return null
  if (res.from != null && res.from !== from) return null
  if (res.to != null && res.to !== to) return null
  const toAmount = Number(res.toAmount)
  return { from, to, amount: String(amount), at: now == null ? Date.now() : now, active: res.active !== false,
    belowMin: !!res.belowMin, toAmount: Number.isFinite(toAmount) ? toAmount : null,
    minAmount: res.minAmount == null ? null : Number(res.minAmount), provider: res.provider === 'exolix' ? 'exolix' : 'changenow' }
}
function checkEstimateFor (est, body, now) {
  if (!est) throw new Error('Swap: erst eine Schätzung laden')
  if (est.from !== body.from || est.to !== body.to || !(Number(est.amount) === Number(body.amount))) throw new Error('Swap: erst eine Schätzung laden')
  if (((now == null ? Date.now() : now) - est.at) > ESTIMATE_MAX_AGE_MS) throw new Error('Swap: Schätzung veraltet – bitte aktualisieren')
  if (!est.active) throw new Error('Swap: pair_inactive')
  if (est.belowMin) throw new Error('Swap: Betrag unter dem Mindestbetrag')
  if (!(est.toAmount > 0)) throw new Error('Swap: erst eine Schätzung laden')
  return true
}

/**
 * Daten für die BSV-Einzahlung (BSV → X). Nimmt den Status von ChangeNOW (by-id) als Quelle
 * und vergleicht mit dem lokal gemerkten Datensatz. Ergebnis: { address, satoshis }.
 */
function depositFromStatus (st, ownAddress, mem) {
  if (!st || st.demo) throw new Error('DEMO-Swap: keine echte Zahlung möglich')
  if (st.fromCurrency !== 'bsv') throw new Error('Kein BSV-Swap')
  if (st.status !== 'new' && st.status !== 'waiting') throw new Error('Swap wartet nicht mehr auf eine Einzahlung (Status: ' + st.status + ')')
  if (st.refundAddress !== ownAddress) throw new Error('Swap gehört nicht zu dieser Wallet')
  const payin = String(st.payinAddress || '')
  if (!COINS.bsv.re.test(payin)) throw new Error('Einzahlungsadresse ungültig')
  if (payin === DEMO_PAYIN_BSV) throw new Error('DEMO-Swap: keine echte Zahlung möglich')
  if (payin === ownAddress) throw new Error('Einzahlungsadresse ist die eigene Adresse – abgebrochen')
  if (mem && mem.payinAddress && mem.payinAddress !== st.payinAddress) throw new Error('Einzahlungsadresse hat sich geändert – abgebrochen')
  const satoshis = bsvToSats(st.expectedAmountFrom)
  if (mem && mem.sats && mem.sats !== satoshis) throw new Error('Einzahlungsbetrag hat sich geändert – abgebrochen')
  return { address: payin, satoshis }
}

function isFinal (status) { return FINAL.indexOf(String(status)) >= 0 }

const MAX_SWAP_BODY = 1024 * 1024

/** RC2 (M5): Antworttext mit Obergrenze lesen (Strom, wenn vorhanden; sonst text() + Längenprüfung). null = kein Text lesbar. */
async function readCapped (res, cap, ctrl) {
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader()
    const parts = []
    let total = 0
    for (;;) {
      const r = await reader.read()
      if (r.done) break
      total += r.value.length
      if (total > cap) {
        try { await reader.cancel() } catch (x) { /* egal */ }
        try { if (ctrl) ctrl.abort() } catch (x) { /* egal */ }
        throw new Error('Antwort zu groß')
      }
      parts.push(r.value)
    }
    return Buffer.concat(parts.map(function (b) { return Buffer.from(b) })).toString('utf8')
  }
  if (res && typeof res.text === 'function') {
    const t = await res.text()
    if (t.length > cap) throw new Error('Antwort zu groß')
    return t
  }
  return null
}

function createClient (base, fetchImpl, timeoutMs) {
  const f = fetchImpl || fetch
  async function req (method, path, query, body) {
    const u = new URL(base + '/' + path)
    Object.keys(query || {}).forEach(function (k) { u.searchParams.set(k, String(query[k])) })
    const ctrl = new AbortController()
    const timer = setTimeout(function () { ctrl.abort() }, timeoutMs || TIMEOUT_MS)
    let res
    let data = null
    try {
      res = await f(u.toString(), {
        method: method,
        headers: Object.assign({ 'X-Kallubi-Client': 'wallet', Accept: 'application/json' }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        redirect: 'error'
      })
      // Das Zeitlimit gilt auch fürs LESEN der Antwort + Größenbegrenzung
      const cl = Number(res.headers && res.headers.get && res.headers.get('content-length'))
      if (Number.isFinite(cl) && cl > MAX_SWAP_BODY) throw new Error('Antwort zu groß')
      // RC2 (M5): Antwort STÜCKWEISE lesen und beim Überschreiten der Grenze sofort abbrechen (vorher: erst alles lesen, dann prüfen –
      // 200 MB ohne Längenangabe ließen den Speicher um ~640 MB wachsen). Gleich wie wallet-chain.fetchText und Android httpSafe.
      const text = await readCapped(res, MAX_SWAP_BODY, ctrl)
      if (text != null) { try { data = JSON.parse(text) } catch (e) { data = null } }
      else { try { data = await res.json() } catch (e) { data = null } }
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('Zeitüberschreitung bei der Netzwerkanfrage')
      if (e && e.message === 'Antwort zu groß') throw e
      throw new Error('Swap-Server nicht erreichbar')
    } finally { clearTimeout(timer) }
    if (!res.ok || !data || data.ok === false) {
      const code = (data && typeof data.error === 'string' && data.error.slice(0, 60)) || ('HTTP ' + res.status)
      const msg = data && data.message ? ' – ' + String(data.message).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 200) : ''
      throw new Error('Swap: ' + code + msg)
    }
    return data
  }
  return {
    /** Fähigkeiten des Proxys + Coin-Liste (Kauf = ChangeNOW). Verkauf nur, wenn Build-Schalter UND Proxy ihn freigeben. */
    capabilities: function () { return req('GET', 'capabilities') },
    config: async function () {
      const caps = await req('GET', 'capabilities')
      let coins
      try {
        const cur = await req('GET', 'currencies')
        coins = Array.isArray(cur.coins) ? cur.coins.filter(function (c) { return c && c.listed && c.buy !== false && c.id !== 'bsv' && Object.prototype.hasOwnProperty.call(COINS, c.id) }) : undefined
      } catch (e) { coins = undefined }
      return { ok: true, configured: !!(caps.buy && caps.buy.configured), sellEnabled: sellAllowed(caps), coins: coins }
    },
    quote: function (from, to, amount) { return req('GET', 'estimate', { from: from, to: to, amount: amount }) },
    create: function (body) { return req('POST', 'exchange', null, body) },
    status: function (id, provider) {
      if (!ID_RE.test(String(id || ''))) return Promise.reject(new Error('Ungültige Swap-ID'))
      const p = Object.prototype.hasOwnProperty.call(PROVIDERS, provider) ? provider : 'changenow'
      return req('GET', 'exchange/status', { id: id, provider: p })
    }
  }
}

module.exports = { isOwnPayout, readCapped, MAX_SWAP_BODY, PROXY_HOST, DEFAULT_BASE, SELL_FLAG, DEMO_PAYIN_BSV, PROVIDERS, providerFor, COINS, resolveBase, bsvToSats, satsToBsvStr, checkAmount, checkAddress, buildCreate, checkCreated, sellAllowed, rememberEstimate, checkEstimateFor, depositFromStatus, isFinal, createClient }
