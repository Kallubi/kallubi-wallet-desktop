'use strict'
/**
 * Guthaben + ausgebbare Münzen (UTXOs) einer entsperrten Wallet ermitteln.
 *
 * Neu (Saldo-nach-Senden-Fehler):
 *  - Es zählen NUR echte, frei ausgebbare UTXOs von WhatsOnChain (/unspent/all),
 *    ohne isSpentInMempoolTx und ohne lokal gerade ausgegebene Münzen;
 *    eigenes Wechselgeld zählt sofort mit (wallet-pending.cjs).
 *  - Kein "Maximum aus altem Cache" mehr, keine gespeicherten Beträge.
 *  - Jeder Fehler → complete:false. Die UI zeigt dann "Saldo unbekannt" statt 0
 *    oder eines alten Wertes.
 *  - Seed-Wallets: echte Gap-Suche (20) statt fester 180 Einzel-Abfragen.
 *  - Der Cache auf der Platte enthält nur noch benutzte ADRESSEN + Pfade
 *    (öffentliche Daten, keine Beträge, keine Schlüssel), Dateirechte 0600.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const cfg = require('./wallet-config.cjs')
const derive = require('./wallet-derive.cjs')
const chain = require('./wallet-chain.cjs')
const scan = require('./wallet-scan.cjs')
const pending = require('./wallet-pending.cjs')
const paths = require('./wallet-paths.cjs')
const changeMod = require('./wallet-change.cjs')
const recvMod = require('./wallet-receive.cjs')
/** N10 (F3): index on the receive chain base/0/i, -1 otherwise. */
function recvIdx (p, base) {
  const pre = base + '/0/'
  if (typeof p !== 'string' || p.indexOf(pre) !== 0) return -1
  const rest = p.slice(pre.length)
  if (!/^\d+$/.test(rest)) return -1
  const i = Number(rest)
  return Number.isSafeInteger(i) ? i : -1
}

const DIR = path.join(os.homedir(), '.kallubi-bsv-wallet')

function netOf (s) { return cfg.netKey(s) }
/** Bearbeitet Elemente mit höchstens `limit` gleichzeitig (Netz-Takt in wallet-chain.cjs). */
async function mapLimit (items, limit, fn) {
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async function () {
    while (next < items.length) { const i = next++; await fn(items[i], i) }
  })
  await Promise.all(workers)
}
function fileOf (id) {
  return path.join(DIR, 'hdcache-' + String(id || 'x').replace(/[^a-zA-Z0-9_-]/g, '') + '.json')
}

/** Bekannte benutzte Adressen laden (alte Dateien mit "sats" werden gelesen, Beträge ignoriert). */
function loadKnown (id) {
  try {
    const data = JSON.parse(fs.readFileSync(fileOf(id), 'utf8'))
    const rows = Array.isArray(data.used) ? data.used : (Array.isArray(data.rows) ? data.rows : [])
    return rows
      .filter(function (r) { return r && typeof r.address === 'string' && typeof r.path === 'string' })
      .map(function (r) { return { address: r.address, path: r.path } })
  } catch (e) { return [] }
}
function saveKnown (id, rows) {
  try {
    if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true, mode: 0o700 })
    const f = fileOf(id)
    const tmp = f + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify({ v: 2, t: Date.now(), used: rows.map(function (r) { return { address: r.address, path: r.path } }) }), { mode: 0o600 })
    fs.renameSync(tmp, f)
  } catch (e) { /* Cache ist optional */ }
}

function keyFor (session, pth, net) {
  if (pth === 'kallubi') return derive.deriveKallubi(session.mnemonic, session.passphrase || '', net)
  return derive.deriveBip32(session.mnemonic, session.passphrase || '', pth, net)
}

/**
 * Nachtrag 9 (Tempo): EIN Schlüsselbund je Saldo-Abruf. Vorher rechnete jede einzelne Adresse den ganzen Seed neu
 * (PBKDF2 mit 2048 Runden + BIP32 + Schlüssel) – bei ~200 Adressen mehrfach pro Abruf, im Hauptprozess (blockiert die App).
 * Jetzt: Seed einmal, Adressen über öffentliche Ableitung, private Schlüssel nur für Adressen mit Guthaben.
 * Ergebnis identisch zu keyFor() (Test). Nach dem Abruf werden die privaten Daten des Wurzelschlüssels überschrieben.
 */
function keyring (session, net) {
  const { HDKey } = require('@scure/bip32')
  const { PrivateKey, PublicKey } = require('@bsv/sdk')
  const netName = net === 'main' ? 'mainnet' : 'testnet'
  let root = null
  const nodes = new Map()
  const addrs = new Map()
  let kallubi = null
  function rootKey () { if (!root) root = HDKey.fromMasterSeed(derive.seedOf(session.mnemonic, session.passphrase || '')); return root }
  function node (pth) {
    if (nodes.has(pth)) return nodes.get(pth)
    const m = /^(.*)\/(\d+)$/.exec(pth)
    let k
    if (m && m[1].length && !/'$/.test(pth)) {
      const parent = m[1] === 'm' ? rootKey() : node(m[1])
      k = parent.deriveChild(Number(m[2]))
    } else k = rootKey().derive(pth)
    nodes.set(pth, k)
    return k
  }
  function kal () { if (!kallubi) kallubi = derive.deriveKallubi(session.mnemonic, session.passphrase || '', net); return kallubi }
  return {
    address (pth) {
      if (pth === 'kallubi') return kal().address
      if (addrs.has(pth)) return addrs.get(pth)
      const a = String(PublicKey.fromString(Buffer.from(node(pth).publicKey).toString('hex')).toAddress(netName))
      addrs.set(pth, a)
      return a
    },
    priv (pth) {
      if (pth === 'kallubi') return kal().priv
      const k = node(pth)
      if (!k.privateKey) throw new Error('Path liefert keinen Private Key: ' + pth)
      return PrivateKey.fromHex(Buffer.from(k.privateKey).toString('hex'))
    },
    wipe () {
      nodes.forEach(function (k) { try { if (k && typeof k.wipePrivateData === 'function') k.wipePrivateData() } catch (e) { /* egal */ } })
      try { if (root && typeof root.wipePrivateData === 'function') root.wipePrivateData() } catch (e) { /* egal */ }
      nodes.clear(); root = null; kallubi = null
    }
  }
}

/** Nachtrag 9: je Sitzung gemerkte BENUTZTE Adressen (öffentlich). Eine benutzte Adresse bleibt für immer benutzt → nicht jedes Mal neu fragen. */
const usedMemo = new WeakMap()
function usedSetFor (session) {
  let s = usedMemo.get(session)
  if (!s) { s = new Set(); usedMemo.set(session, s) }
  return s
}

/** Nachtrag 9: UTXO-Listen (öffentlich, ohne Schlüssel) je Sitzung – nur für die Anzeige, siehe fundsForSession. */
const UTXO_REUSE_MS = 3 * 60 * 1000
const utxoMemos = new WeakMap()

/** Welche HD-Konten sollen per Gap-Suche durchsucht werden? */
function accountBases (session, known) {
  const set = new Set()
  if (!session.mnemonic) return []
  set.add(scan.BIP44_ACCOUNT)
  const fromPath = scan.accountBaseFromPath(session.derivationPath)
  if (fromPath) set.add(fromPath)
  ;(known || []).forEach(function (r) {
    const b = scan.accountBaseFromPath(r.path)
    if (b) set.add(b)
  })
  return Array.from(set)
}

/**
 * Hauptfunktion. Gibt zurück:
 * { complete, sats, sources:[{address,path,priv,utxos,sats}], addresses, errors:[...] }
 * Bei complete:false ist `sats` NICHT verlässlich und darf nicht angezeigt werden.
 */
async function fundsForSession (session, opts) {
  opts = opts || {}
  if (!session) throw new Error('Locked')
  const net = netOf(session.network)
  const id = session.id || session.address || 'none'
  const errors = []
  const known = loadKnown(id)
  const cand = new Map() // address → { path, priv }
  let changeBase = null // r8: Wechselgeld-Basis (null = Wallet ohne HD-Kette)
  let changeUsedMax = -1 // höchster benutzter Index der Wechselgeld-Kette laut Gap-Suche
  const changeAddrs = [] // r8: alle eigenen Wechselgeld-Adressen (Zähler + benutzte) – für den Verlauf
  const recvBase = recvMod.receiveBaseFor(session) // 1.0.5: rotating receive chain (null = fixed address)
  let recvUsedMax = -1
  const recvHits = [] // N10 (F3): { i, a } receive-chain hits (unconfirmed "used" answers)
  let recvKUsed = false

  function addCand (pth, priv, address) {
    if (!address || cand.has(address)) return
    cand.set(address, { path: pth, priv: priv })
  }

  if (session.priv && session.address) addCand(session.derivationPath || 'session', session.priv, session.address)

  const kr = session.mnemonic ? keyring(session, net) : null
  const sources = []
  let addresses = []
  try {
  if (session.mnemonic) {
    try {
      addCand('kallubi', null, kr.address('kallubi'))
    } catch (e) { errors.push('Kallubi-Ableitung: ' + e.message) }

    // bekannte Adressen (Cache + früher angehängte HD-Zeilen) – Adresse immer neu aus dem Pfad abgeleitet
    const hdRows = (session.hd && Array.isArray(session.hd.addresses)) ? session.hd.addresses : []
    const used = usedSetFor(session)
    known.concat(hdRows).forEach(function (r) {
      if (!r || typeof r.path !== 'string' || r.path.indexOf('m/') !== 0) return
      try {
        const a = kr.address(r.path)
        addCand(r.path, null, a)
        // nur wenn der gespeicherte Eintrag zur Ableitung passt (sonst nichts übernehmen)
        if (r.address === a) used.add(a)
      } catch (e) { /* ungültiger Pfad im Cache → ignorieren */ }
    })

    // r8: Wechselgeld-Kette (…/1/i) – gespeicherter Zähler: alle bisher vergebenen Adressen sind sofort Kandidaten (auch hinter einer Lücke,
    // z. B. nach einem unklaren Senden), zusätzlich findet die Gap-Suche alles, was auf der Kette benutzt wurde.
    changeBase = changeMod.changeBaseFor(session)
    if (changeBase) {
      const nxt = Math.min(Math.max(0, Number(opts.changeNext) || 0), changeMod.MAX_CHANGE_INDEX)
      for (let i = 0; i < nxt; i++) {
        try {
          const p = changeMod.changePath(changeBase, i)
          const a = kr.address(p)
          addCand(p, null, a)
          changeAddrs.push(a)
        } catch (e) { errors.push('Wechselgeld-Ableitung: ' + e.message) }
      }
    }

    // 1.0.5: every receive address 0..cursor (incl. the one shown right now) is always a candidate, also before the scan marks it used
    if (recvBase) {
      const rc = Math.min(Math.max(-1, Number.isInteger(opts.receiveCursor) ? opts.receiveCursor : -1), recvMod.MAX_RECEIVE_INDEX - 1)
      for (let i = 0; i <= rc; i++) {
        try { const p = recvMod.receivePath(recvBase.base, i); addCand(p, null, kr.address(p)) } catch (e) { errors.push('Empfangs-Ableitung: ' + e.message) }
      }
    }

    // Gap-Suche je Konto. Nachtrag 9: schon als benutzt bekannte Adressen werden nicht erneut abgefragt (benutzt bleibt benutzt);
    // gefragt wird nur der Rest – meist nur die letzten 20 je Kette. Konten laufen parallel (Takt + Limit in wallet-chain.cjs).
    const isUsed = async function (addrs) {
      const ask = addrs.filter(function (a) { return !used.has(a) })
      const m = ask.length ? await chain.addressesUsed(ask, net) : new Map()
      const out = new Map(m)
      addrs.forEach(function (a) { if (used.has(a)) out.set(a, Math.max(1, Number(out.get(a)) || 0)) })
      return out
    }
    const bases = accountBases(session, known.concat(hdRows))
    const newKnown = known.slice()
    const scanned = await Promise.all(bases.map(function (base) {
      return scan.scanAccount(function (p) { return kr.address(p) }, base, scan.allowedGap(opts.gap), isUsed, opts.onProgress)
        .then(function (hits) { return { base: base, hits: hits } }, function (e) { return { base: base, error: e } })
    }))
    for (const r of scanned) {
      if (r.error) { errors.push('Adress-Suche ' + r.base + ': ' + r.error.message); continue }
      const hits = r.hits
      if (recvBase && r.base === recvBase.base) {
        recvUsedMax = recvMod.usedMaxFromRows(hits.filter(function (h) { return h.chain === 0 }), r.base)
        // N10 (F3): receive hits of the gap scan; afterFunds/confirmFunds moves the shown address only with a confirmed history entry
        hits.forEach(function (h) { const i = recvIdx(h.path, r.base); if (i >= 0) recvHits.push({ i: i, a: h.address }) })
      }
      if (changeBase && r.base === changeBase) {
        changeUsedMax = changeMod.usedMaxFromHits(hits, r.base)
        hits.forEach(function (h) { if (h.chain === 1 && changeAddrs.indexOf(h.address) < 0) changeAddrs.push(h.address) })
      }
      hits.forEach(function (h) {
        addCand(h.path, null, h.address)
        used.add(h.address)
        if (!newKnown.some(function (x) { return x.address === h.address })) newKnown.push({ address: h.address, path: h.path })
      })
    }
    // 1.0.5 final round: receive addresses handed out before (saved cursor) but beyond the gap scan's reach are asked too, so a payment
    // there also moves the shown address on (the balance counts them anyway, see receiveCursor above). Normally nothing to ask.
    if (recvBase && !errors.length) {
      const rc = Math.min(Math.max(-1, Number.isInteger(opts.receiveCursor) ? opts.receiveCursor : -1), recvMod.MAX_RECEIVE_INDEX - 1)
      const from = recvUsedMax + scan.allowedGap(opts.gap) + 1
      if (rc >= from) {
        try {
          for (let s = from; s <= rc; s += cfg.WOC_BULK_MAX) {
            const group = []
            for (let i = s; i <= Math.min(rc, s + cfg.WOC_BULK_MAX - 1); i++) { const p = recvMod.receivePath(recvBase.base, i); group.push({ i: i, path: p, address: kr.address(p) }) }
            const m = await isUsed(group.map(function (g) { return g.address }))
            group.forEach(function (g) {
              if (!(m instanceof Map) || !m.has(g.address)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
              if (!(Number(m.get(g.address)) > 0)) return
              if (g.i > recvUsedMax) recvUsedMax = g.i
              recvHits.push({ i: g.i, a: g.address })
              used.add(g.address)
              if (!newKnown.some(function (x) { return x.address === g.address })) newKnown.push({ address: g.address, path: g.path })
            })
          }
        } catch (e) { errors.push('Empfangs-Suche: ' + e.message) }
      }
    }
    // 1.0.5: Kallubi original wallets – has the Kallubi address itself been used? (decides when the receive screen moves to the BIP44 chain)
    if (recvBase && recvBase.kallubi) {
      try {
        const ka = kr.address('kallubi')
        const m = await isUsed([ka])
        if (!m.has(ka)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
        recvKUsed = Number(m.get(ka)) > 0
        if (recvKUsed) used.add(ka)
      } catch (e) { errors.push('Kallubi-Adresse: ' + e.message) }
    }
    if (!errors.length) saveKnown(id, newKnown)
  }

  // Saldo (Bulk) für alle Kandidaten → nur Adressen mit Saldo ≠ 0 oder lokalen Einträgen genauer ansehen
  addresses = Array.from(cand.keys())
  let bal = null
  try {
    bal = await chain.balances(addresses, net)
  } catch (e) {
    errors.push('Saldo: ' + e.message)
  }

  if (bal) {
    // Nachtrag 9: UTXO-Listen parallel (vorher eine nach der anderen); Reihenfolge der Quellen bleibt wie die der Kandidaten
    let utxoMemo = utxoMemos.get(session)
    if (!utxoMemo) { utxoMemo = new Map(); utxoMemos.set(session, utxoMemo) }
    const todo = addresses.filter(function (address) { return (bal.get(address) || 0) !== 0 || pending.hasPending(address, net) })
    const got = new Array(todo.length)
    // 1.0.5: UTXO lists that must come from the network are fetched together (bulk route, 20 addresses per request) instead of one
    // request per funded address. Same strict parsing; any problem → the previous per-address request for that address.
    const bulkRaw = new Map()
    if (typeof chain.utxosBulk === 'function') {
      const need = todo.filter(function (address) {
        const hit = utxoMemo.get(address)
        return !(!opts.fresh && hit && hit.sats === (bal.get(address) || 0) && Date.now() - hit.at <= UTXO_REUSE_MS && !pending.hasPending(address, net))
      })
      if (need.length) {
        try {
          const m = await chain.utxosBulk(need, net)
          if (m && typeof m.get === 'function') need.forEach(function (a) { if (Array.isArray(m.get(a))) bulkRaw.set(a, m.get(a)) })
        } catch (e) { /* per-address requests below */ }
      }
    }
    await mapLimit(todo, cfg.MAX_CONCURRENT_REQUESTS, async function (address, i) {
      try {
        const b = bal.get(address) || 0
        const hit = utxoMemo.get(address)
        let raw
        // Nachtrag 9: Anzeige-Abruf darf die UTXO-Liste dieser Sitzung wiederverwenden, wenn der Saldo der Adresse gleich blieb,
        // nichts lokal offen ist und sie höchstens UTXO_REUSE_MS alt ist. Senden/Max holen IMMER frisch (opts.fresh).
        if (!opts.fresh && hit && hit.sats === b && Date.now() - hit.at <= UTXO_REUSE_MS && !pending.hasPending(address, net)) raw = hit.raw
        else {
          raw = bulkRaw.has(address) ? bulkRaw.get(address) : await chain.utxosRaw(address, net)
          utxoMemo.set(address, { sats: b, at: Date.now(), raw: raw })
        }
        got[i] = { address: address, utxos: pending.applyPendingToUtxos(address, net, raw) }
      } catch (e) {
        errors.push('UTXOs ' + address.slice(0, 8) + '…: ' + e.message)
      }
    })
    for (const g of got) {
      if (!g) continue
      const sats = g.utxos.reduce(function (s, u) { return s + u.value }, 0)
      if (sats > 0) {
        const c = cand.get(g.address)
        let priv = c.priv
        if (!priv) {
          try { priv = kr.priv(c.path) } catch (e) { errors.push('Schlüssel ' + c.path + ': ' + e.message); continue }
        }
        sources.push({ address: g.address, path: c.path, priv: priv, utxos: g.utxos, sats: sats })
      }
    }
  }
  } finally {
    if (kr) kr.wipe()
  }

  const sats = sources.reduce(function (s, x) { return s + x.sats }, 0)
  return {
    complete: errors.length === 0,
    sats: errors.length === 0 ? sats : null,
    sources: sources,
    addresses: addresses.length,
    errors: errors,
    change: changeBase ? { base: changeBase, usedMax: changeUsedMax, addresses: changeAddrs } : null,
    receive: recvBase ? { base: recvBase.base, usedMax: recvUsedMax, kallubiUsed: recvKUsed, hits: recvHits } : null
  }
}

/** Öffentliche Sicht (ohne Schlüssel) für die Oberfläche. */
function publicFunds (f) {
  return {
    complete: !!f.complete,
    sats: f.complete ? f.sats : null,
    addresses: f.addresses,
    errors: f.errors.slice(0, 5),
    receive: f.receiveShown ? { address: f.receiveShown.address, path: f.receiveShown.path || null, index: f.receiveShown.index, rotating: !!f.receiveShown.rotating } : null,
    rows: f.sources.map(function (x) {
      return { path: x.path, address: x.address, total: x.sats, utxos: x.utxos.length, pendingLocal: x.utxos.some(function (u) { return u.status === 'pending-local' }) }
    })
  }
}

/**
 * Seed-Konto durchsuchen (z. B. beim Wiederherstellen), ohne etwas zu speichern.
 * Gibt nur öffentliche Daten zurück: Pfad, Adresse, Anzahl TX, Saldo.
 */
async function scanSeedAccount (p) {
  p = p || {}
  const net = netOf(p.network)
  const mnemonic = derive.normalizeMnemonic(p.mnemonic)
  if (!mnemonic) throw new Error('Seed fehlt')
  const base = scan.accountBaseForPreset(p.preset)
  if (!base) throw new Error('Diese Vorlage hat kein HD-Konto (nur Einzeladresse)')
  if (!/^m(\/\d+'?)+$/.test(base)) throw new Error('Ungültiger Basis-Pfad')
  const s = { mnemonic: mnemonic, passphrase: p.passphrase || '' }
  const isUsed = function (addrs) { return chain.addressesUsed(addrs, net) }
  const hits = await scan.scanAccount(function (pp) { return keyFor(s, pp, net).address }, base, scan.allowedGap(p.gap), isUsed)
  const bal = hits.length ? await chain.balances(hits.map(function (h) { return h.address }), net) : new Map()
  return {
    base: base,
    gap: scan.normalizeGap(p.gap),
    rows: hits.map(function (h) {
      return { path: h.path, address: h.address, txCount: h.txCount, total: bal.get(h.address) || 0 }
    })
  }
}

/**
 * Seed-Import: automatisch erkennen, ob BIP44 (m/44'/0'/0', Gap-Suche) oder der
 * Kallubi-Modus (sha256 des BIP39-Seeds) benutzt wurde. Wie Android detectDerivation().
 * Ergebnis: { choice: 'bip44'|'kallubi'|'both'|'none', hits:[{path,address,txCount,total}], suggestion:{mode,path} }
 * Netzwerkfehler werden NICHT verschluckt (dann muss der Nutzer selbst wählen).
 */
async function detectDerivation (p) {
  p = p || {}
  const net = netOf(p.network)
  const s = { mnemonic: derive.normalizeMnemonic(p.mnemonic), passphrase: p.passphrase || '' }
  const k = derive.deriveKallubi(s.mnemonic, s.passphrase, net)
  const isUsed = function (addrs) { return chain.addressesUsed(addrs, net) }
  const results = await Promise.all([
    scan.scanAccount(function (pp) { return keyFor(s, pp, net).address }, scan.BIP44_ACCOUNT, scan.allowedGap(p.gap), isUsed),
    isUsed([k.address])
  ])
  const bip = results[0]
  const kCount = results[1].get(k.address) || 0
  const hits = bip.map(function (h) { return { path: h.path, address: h.address, txCount: h.txCount } })
  if (kCount > 0) hits.push({ path: 'kallubi', address: k.address, txCount: kCount })
  const bal = hits.length ? await chain.balances(hits.map(function (h) { return h.address }), net) : new Map()
  hits.forEach(function (h) { h.total = bal.get(h.address) || 0 })
  const choice = scan.chooseDerivation(bip.length > 0, kCount > 0)
  // Vorschlag: BIP44 → immer Konto-Anfang m/44'/0'/0'/0/0 (alle Adressen des Kontos werden beim
  // Saldo ohnehin per Gap-Suche mitgezählt). Kallubi nur, wenn nur dort Verlauf ist oder dort
  // mehr Guthaben liegt.
  const kHit = hits.find(function (h) { return h.path === 'kallubi' })
  const bipSats = hits.filter(function (h) { return h.path !== 'kallubi' }).reduce(function (a, h) { return a + h.total }, 0)
  const useKallubi = choice === 'kallubi' || (choice === 'both' && kHit && kHit.total > bipSats)
  const suggestion = useKallubi ? { mode: 'kallubi', path: 'kallubi' } : { mode: 'bip44', path: derive.DEFAULT_PATH }
  return { choice: choice, hits: hits, suggestion: suggestion }
}


/* ------------------------------------------------------------------ */
/* r5 (K2): HD-Scan über ALLE bekannten Pfade beim Wiederherstellen     */
/* ------------------------------------------------------------------ */

/**
 * Durchsucht alle Vorlagen aus wallet-paths.cjs (Konten mit Gap-Limit, Einzeladressen).
 * p: { mnemonic, passphrase, network, gap (200 | 500 | 1000), onProgress(info), shouldStop() }
 * Ergebnis: { gap, templates:[{ id, wallets, kind, base|path, receivePath, hits:[{path,address,txCount,total}], txCount, total }], best }
 * Netzwerkfehler werden NICHT verschluckt (Abbruch mit Meldung). Speichert nichts.
 */
async function scanAllTemplates (p) {
  p = p || {}
  const net = netOf(p.network)
  const mnemonic = derive.normalizeMnemonic(p.mnemonic)
  if (!mnemonic) throw new Error('Seed fehlt')
  // r23: Centbee-Tiefensuche (nur Vorlage centbee, Lücke 3500 wie das offizielle Centbee-Tool)
  const centbeeDeep = !!p.centbeeDeep
  const gap = centbeeDeep ? cfg.CENTBEE_DEEP_GAP : scan.allowedGap(p.gap == null ? cfg.GAP_RESTORE : p.gap)
  const maxPerChain = centbeeDeep ? cfg.CENTBEE_DEEP_MAX : cfg.MAX_SCAN_ADDRESSES
  // r23: Seed-Art – BIP39-Vorlagen nur für BIP39-Seeds, die Electrum-Vorlage nur für ElectrumSV-Standard-Seeds (beides gültig → beide)
  const bipOk = require('bip39').validateMnemonic(mnemonic)
  const elStd = derive.electrumVersion(mnemonic) === 'standard'
  // r22: Server-Limit (429) → länger warten und neu versuchen, danach klare Meldung RATE_LIMITED (wie Android)
  const rl = require('./wallet-ratelimit.cjs')
  const waits = Array.isArray(p.rateWaits) ? p.rateWaits : rl.RATE_WAITS_MS
  const isUsed = function (addrs) { return rl.withRateRetry(function () { return chain.addressesUsed(addrs, net) }, waits) }
  const stop = typeof p.shouldStop === 'function' ? p.shouldStop : function () { return false }
  const bipAddrOf = fastAddressDeriver(mnemonic, p.passphrase || '', net)
  const elAddrOf = elStd ? fastAddressDeriver(derive.ELECTRUM_PREFIX + mnemonic, p.passphrase || '', net) : null
  const addrFor = function (t) { return t.seed === 'electrum' ? elAddrOf : bipAddrOf }
  const addrOf = bipAddrOf
  const list = paths.TEMPLATES.filter(function (t) {
    if (centbeeDeep) return t.id === 'centbee' && (bipOk || !elStd)
    if (t.seed === 'electrum') return elStd
    return bipOk || !elStd
  })
  const total = list.length
  let done = 0
  let checked = 0
  function progress (cur) {
    if (typeof p.onProgress === 'function') {
      try { p.onProgress({ done: done, total: total, checked: checked, current: cur }) } catch (e) { /* Anzeige egal */ }
    }
  }
  // 1) Einzeladressen in EINER Bulk-Abfrage
  const singles = list.filter(function (t) { return t.kind === 'single' })
  const singleAddr = singles.map(function (t) { return { t: t, address: addrOf(t.path) } })
  if (stop()) { const e = new Error('SCAN_CANCELLED'); e.code = 'SCAN_CANCELLED'; throw e }
  const singleUsed = await isUsed(Array.from(new Set(singleAddr.map(function (x) { return x.address }))))
  checked += singleAddr.length
  const results = new Map()
  singleAddr.forEach(function (x) {
    // r22: fehlt eine Adresse in der Server-Antwort → Abbruch statt „unbenutzt“ (wie Android)
    if (!(singleUsed instanceof Map) || !singleUsed.has(x.address)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
    const c = Number(singleUsed.get(x.address)) || 0
    results.set(x.t.id, { hits: c > 0 ? [{ path: x.t.path, address: x.address, txCount: c }] : [] })
    done++
  })
  progress('')
  // 2) HD-Konten: alle Ketten parallel (Netz-Limit: max. 3 Anfragen gleichzeitig in wallet-chain.cjs)
  const accounts = list.filter(function (t) { return t.kind === 'account' })
  await Promise.all(accounts.map(async function (t) {
    const hits = []
    for (const c of t.chains) {
      let last = 0
      const h = await scan.scanChain(addrFor(t), t.base, c, paths.gapFor(t, c, gap), isUsed, maxPerChain, function (n) {
        checked += (n - last); last = n; progress(t.id)
      }, stop)
      h.forEach(function (x) { hits.push({ path: x.path, address: x.address, txCount: x.txCount }) })
    }
    results.set(t.id, { hits: hits })
    done++
    progress(t.id)
  }))
  // 3) Guthaben aller Treffer (Bulk)
  const allHits = []
  results.forEach(function (r) { r.hits.forEach(function (h) { allHits.push(h) }) })
  const bal = allHits.length ? await rl.withRateRetry(function () { return chain.balances(Array.from(new Set(allHits.map(function (h) { return h.address }))), net) }, waits) : new Map()
  const templates = list.map(function (t) {
    const r = results.get(t.id) || { hits: [] }
    const hits = r.hits.map(function (h) { return Object.assign({}, h, { total: bal.get(h.address) || 0 }) })
    return {
      id: t.id,
      kind: t.kind,
      seed: t.seed || 'bip39',
      wallets: t.wallets,
      walletsEn: t.walletsEn,
      base: t.base || null,
      path: t.path || null,
      receivePath: paths.receivePath(t),
      hits: hits,
      txCount: hits.reduce(function (a, h) { return a + (h.txCount || 0) }, 0),
      total: hits.reduce(function (a, h) { return a + (h.total || 0) }, 0)
    }
  })
  return { gap: gap, network: net, templates: templates, best: pickBest(templates), checked: checked, centbeeDeep: centbeeDeep, seedType: bipOk && elStd ? 'both' : (elStd ? 'electrum' : 'bip39') }
}

/**
 * Schnelle Adress-Ableitung NUR für den Scan (öffentliche Adressen): Seed + Eltern-Knoten werden einmal
 * berechnet statt für jede Adresse neu (vorher ~10 ms PBKDF2 je Adresse). Gleiche Mathematik wie
 * wallet-derive.cjs (BIP39-Seed → @scure/bip32) – Test prüft Gleichheit mit deriveBip32 und @bsv/sdk HD.
 */
function fastAddressDeriver (mnemonic, passphrase, net) {
  const { HDKey } = require('@scure/bip32')
  const { PublicKey } = require('@bsv/sdk')
  const root = HDKey.fromMasterSeed(derive.seedOf(mnemonic, passphrase || '')) // r23: BIP39 oder Electrum-Standard
  const nodes = new Map()
  const cache = new Map()
  const netName = net === 'main' ? 'mainnet' : 'testnet'
  return function (pp) {
    if (cache.has(pp)) return cache.get(pp)
    let a
    if (pp === 'kallubi') a = derive.deriveKallubi(mnemonic, passphrase || '', net).address
    else {
      const m = /^(.*)\/(\d+)$/.exec(pp)
      let key
      if (m && m[1].length && !/'$/.test(pp)) {
        let parent = nodes.get(m[1])
        if (!parent) { parent = m[1] === 'm' ? root : root.derive(m[1]); nodes.set(m[1], parent) }
        key = parent.deriveChild(Number(m[2]))
      } else key = root.derive(pp)
      a = String(PublicKey.fromString(Buffer.from(key.publicKey).toString('hex')).toAddress(netName))
    }
    cache.set(pp, a)
    return a
  }
}

/** Vorauswahl: meistes Guthaben, sonst meiste Transaktionen, sonst null (= nichts gefunden). */
function pickBest (templates) {
  let best = null
  ;(templates || []).forEach(function (t) {
    if (!t.txCount) return
    if (!best || t.total > best.total || (t.total === best.total && t.txCount > best.txCount)) best = t
  })
  return best ? best.id : null
}

/**
 * Gefundene Adressen (aus dem Scan) für eine NEUE Wallet merken – nur öffentliche Daten.
 * rows werden vorher gegen den Seed geprüft (nur Adressen, die wirklich aus diesem Seed kommen).
 */
function rememberFound (id, session, rows) {
  const net = netOf(session.network)
  const ok = []
  ;(rows || []).forEach(function (r) {
    if (!r || typeof r.path !== 'string' || !paths.isPath(r.path) || typeof r.address !== 'string') return
    try {
      const d = keyFor(session, r.path, net)
      if (d.address === r.address) ok.push({ address: r.address, path: r.path })
    } catch (e) { /* ungültig → ignorieren */ }
  })
  const known = loadKnown(id)
  ok.forEach(function (r) { if (!known.some(function (k) { return k.address === r.address })) known.push(r) })
  saveKnown(id, known)
  return ok.length
}

/** r5 (#1): Pfade der bekannten Adressen (nur Pfade, keine Adressen/Beträge) – für die Export-Datei */
function knownPaths (id) {
  const set = new Set()
  loadKnown(id).forEach(function (r) { if (paths.isPath(r.path)) set.add(r.path) })
  return Array.from(set).slice(0, 2000)
}
/** r5 (#1): nach dem Import die Pfade aus der Sicherung wieder als bekannte Adressen merken (Adressen frisch aus dem Seed abgeleitet) */
function rememberPaths (id, session, list) {
  if (!session || !session.mnemonic || !Array.isArray(list)) return 0
  const net = netOf(session.network)
  const rows = []
  list.slice(0, 2000).forEach(function (p) {
    if (typeof p !== 'string' || !paths.isPath(p)) return
    try { rows.push({ address: keyFor(session, p, net).address, path: p }) } catch (e) { /* ungültig → ignorieren */ }
  })
  return rememberFound(id, session, rows)
}

const knownChecked = new WeakMap() // Sitzung → Map(Pfad|Adresse → stimmt?)
function verifiedKnown (session, net) {
  if (!session.mnemonic) return []
  let memo = knownChecked.get(session)
  if (!memo) { memo = new Map(); knownChecked.set(session, memo) }
  const out = []
  loadKnown(session.id || session.address || 'none').slice(0, 2000).forEach(function (r) {
    const k = net + '|' + r.path + '|' + r.address
    if (!memo.has(k)) {
      let ok = false
      try { ok = (r.path === 'kallubi' || paths.isPath(r.path)) && keyFor(session, r.path, net).address === r.address } catch (e) { ok = false }
      memo.set(k, ok)
    }
    if (memo.get(k)) out.push(r.address)
  })
  return out
}

/** Alle bekannten eigenen Adressen einer Sitzung (ohne Netz): Empfang, Kallubi, Cache, HD-Zeilen. */
function sessionAddresses (session) {
  if (!session) return []
  const net = netOf(session.network)
  const set = new Set()
  if (session.address) set.add(session.address)
  if (session.mnemonic) {
    try { set.add(derive.deriveKallubi(session.mnemonic, session.passphrase || '', net).address) } catch (e) {}
  }
  const hdRows = (session.hd && Array.isArray(session.hd.addresses)) ? session.hd.addresses : []
  hdRows.forEach(function (r) { if (r && typeof r.address === 'string') set.add(r.address) }) // aus der verschlüsselten Datei
  // r20: die Cache-Datei (hdcache-*.json) ist unverschlüsselt → jede Zeile neu ableiten; fremde Adressen fliegen raus
  // (sonst könnte eine manipulierte Datei fremde TX im Verlauf als „eigen“ erscheinen lassen)
  verifiedKnown(session, net).forEach(function (a) { set.add(a) })
  // r8: eigene Wechselgeld-Adressen (Zähler + benutzte), damit Verlauf/Betragsrichtung Wechselgeld als „eigen“ erkennen
  ;(Array.isArray(session.changeAddrs) ? session.changeAddrs : []).forEach(function (a) { if (typeof a === 'string') set.add(a) })
  // 1.0.5: rotating receive addresses 0..shown (derived from the seed in wallet-receive.cjs)
  ;(Array.isArray(session.receiveAddrs) ? session.receiveAddrs : []).forEach(function (a) { if (typeof a === 'string') set.add(a) })
  return Array.from(set)
}

module.exports = {
  knownPaths,
  rememberPaths,
  scanAllTemplates,
  fastAddressDeriver,
  pickBest,
  rememberFound,
  sessionAddresses,
  saveKnown,
  detectDerivation,
  scanSeedAccount,
  fundsForSession,
  publicFunds,
  accountBases,
  loadKnown,
  _keyring: keyring,
  UTXO_REUSE_MS,
  _fileOf: fileOf
}
