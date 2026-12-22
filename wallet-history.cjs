'use strict'
/**
 * r5 (#7): Verlauf über ALLE eigenen Adressen + Betrag/Richtung je Transaktion.
 * Nur lesend über die bestehenden WhatsOnChain-Endpunkte (Verlauf, Roh-TX) – kein neuer Server.
 */
const { Transaction, P2PKH } = require('@bsv/sdk')
const chain = require('./wallet-chain.cjs')
const { txFromVerifiedHex } = require('./wallet-txhex.cjs')
const cfg = require('./wallet-config.cjs')
const pending = require('./wallet-pending.cjs')

const HIST_ADDR_CAP = 400 // 20 per bulk request -> at most 20 requests
const HIST_MIN_WINDOW = 20 // like the gap: always the first 20 of each chain

/**
 * 1.0.5 (history fix): own addresses for the history, derived the same way as the balance - directly from the seed,
 * WITHOUT waiting for a balance load. = known addresses (receive 0/0, Kallubi address, rows, verified cache, session lists)
 * + receive chain 0..max(cursor, 19) + change chain 0..max(saved counter, 19). Newest indexes first, so the cap never drops recent ones.
 * deps: { sessionAddresses(session), recvMod, changeMod, changeDeps }
 */
function historyAddresses (session, deps) {
  if (!session) return []
  const known = []
  const derived = []
  const seen = new Set()
  const push = function (list, a) { if (typeof a === 'string' && a && !seen.has(a)) { seen.add(a); list.push(a) } }
  try { deps.sessionAddresses(session).forEach(function (a) { push(known, a) }) } catch (e) { /* nothing known yet */ }
  if (session.mnemonic) {
    let recv = []
    let chg = []
    try {
      recv = deps.recvMod.ownLocal(session, deps.changeDeps, 0) || []
      if (recv.length && recv.length < HIST_MIN_WINDOW) recv = deps.recvMod.ownLocal(session, deps.changeDeps, HIST_MIN_WINDOW - recv.length) || recv
    } catch (e) { recv = [] }
    try {
      const cx = deps.changeMod.chainCtx(session, deps.changeDeps)
      if (cx) {
        const next = deps.changeMod.persistedNext(session, cx, deps.changeDeps, false)
        const n = Math.min(Math.max(next + 1, HIST_MIN_WINDOW), deps.changeMod.MAX_CHANGE_INDEX)
        for (let i = 0; i < n; i++) chg.push(cx.addrOf(deps.changeMod.changePath(cx.base, i)))
      }
    } catch (e) { chg = [] }
    // interleave newest first: change n-1, receive m-1, change n-2, ...
    for (let i = Math.max(recv.length, chg.length) - 1; i >= 0; i--) {
      if (i < chg.length) push(derived, chg[i])
      if (i < recv.length) push(derived, recv[i])
    }
  }
  return known.concat(derived).slice(0, HIST_ADDR_CAP)
}

/* 1.0.5: transactions sent from this app, shown in the history right away (marked unconfirmed) until the node lists them.
   Memory only, public data only (txid, raw tx, own addresses involved). Same idea as Android pendingForAddresses. */
const localSent = new Map() // txid -> { raw, network, addresses:Set, at }
function netKeyOf (n) { return n === 'test' ? 'test' : 'main' }
function pruneLocal () {
  const now = Date.now()
  localSent.forEach(function (v, k) { if (now - v.at > cfg.PENDING_SPENT_TTL_MS) localSent.delete(k) })
  while (localSent.size > 50) localSent.delete(localSent.keys().next().value)
}
function noteSent (o) {
  if (!o || !chain.TXID_RE.test(String(o.txid || ''))) return false
  const txid = String(o.txid).toLowerCase()
  const raw = /^[0-9a-fA-F]+$/.test(String(o.raw || '')) ? String(o.raw) : ''
  localSent.set(txid, { raw: raw, network: netKeyOf(o.network), addresses: new Set((o.addresses || []).filter(function (a) { return typeof a === 'string' })), at: Number(o.at) || Date.now() })
  pruneLocal()
  return true
}
function localRaw (txid) {
  const e = localSent.get(String(txid || '').toLowerCase())
  return (e && e.raw) || pending.pendingRawHex(String(txid || '').toLowerCase()) || null
}
function localEntries (addresses, network) {
  pruneLocal()
  const own = new Set(addresses || [])
  const out = []
  localSent.forEach(function (e, txid) {
    if (e.network !== netKeyOf(network)) return
    if (!Array.from(e.addresses).some(function (a) { return own.has(a) })) return
    out.push({ txid: txid, height: 0, local: true, time: Math.floor(e.at / 1000) })
  })
  return out
}
function clearLocal () { localSent.clear() }

/**
 * Reine Rechnung (testbar): tx = Transaction, prevs = Map(txid → Transaction), own = Set(Sperrskript-Hex)
 * Ergebnis: { received, spent, net, fee|null, direction:'in'|'out'|'self', complete }
 */
function netFromTxs (tx, prevs, own) {
  let received = 0
  let spent = 0
  let inSum = 0
  let complete = true
  tx.outputs.forEach(function (o) {
    if (own.has(o.lockingScript.toHex())) received += Number(o.satoshis)
  })
  const outSum = tx.outputs.reduce(function (a, o) { return a + Number(o.satoshis) }, 0)
  let allInputsOwn = tx.inputs.length > 0
  tx.inputs.forEach(function (i) {
    const ptx = prevs.get(i.sourceTXID)
    const po = ptx && ptx.outputs[i.sourceOutputIndex]
    if (!po) { complete = false; allInputsOwn = false; return }
    inSum += Number(po.satoshis)
    if (own.has(po.lockingScript.toHex())) spent += Number(po.satoshis)
    else allInputsOwn = false
  })
  const net = received - spent
  const fee = (complete && allInputsOwn) ? inSum - outSum : null
  let direction = net > 0 ? 'in' : 'out'
  if (spent > 0 && fee != null && net === -fee) direction = 'self'
  // 1.0.5 (CSV like Android): amount to others, fee whenever all inputs are known
  const feeAny = complete && inSum >= outSum ? inSum - outSum : null
  return { received: received, spent: spent, net: net, fee: fee, direction: direction, complete: complete, toOthers: outSum - received, feeAny: feeAny }
}

function ownScripts (addresses) {
  const s = new Set()
  ;(addresses || []).forEach(function (a) {
    try { s.add(new P2PKH().lock(a).toHex()) } catch (e) { /* ungültig → ignorieren */ }
  })
  return s
}

/** Verlauf aller Adressen zusammenführen (neueste zuerst, jede txid nur einmal). */
async function historyAll (addresses, network, limit) {
  const max = Math.min(Math.max(Number(limit) || 20, 1), 500)
  const seen = new Map()
  const add = function (h) { if (!seen.has(h.txid)) seen.set(h.txid, h) }
  // r20 (429 nach dem Senden): EIN Fehler (404/429) ließ früher den ganzen Verlauf leer erscheinen.
  // Nachtrag 9: zuerst EINE Sammelabfrage je 20 Adressen, die den Verlauf gleich mitliefert (vorher 2 Einzelabfragen je Adresse).
  // Einzeln nachgeholt wird nur, wo der Server nicht alles geliefert hat (Seiten-Token). Scheitert die Sammelabfrage: wie früher einzeln.
  let todo = Array.from(new Set(addresses || []))
  let bulkOk = false
  if (todo.length >= 1) {
    try {
      const bulk = await chain.historyBulk(todo, network)
      const rest = []
      todo.forEach(function (a) {
        const r = bulk.get(a)
        if (!r) { rest.push(a); return }
        r.items.forEach(add)
        if (r.truncated) rest.push(a)
      })
      todo = rest
      bulkOk = true
    } catch (e) { /* Sammelabfrage gescheitert → wie früher: benutzte Adressen bestimmen, dann einzeln */ }
  }
  if (!bulkOk && todo.length > 1) {
    try {
      const used = await chain.addressesUsed(todo, network)
      todo = todo.filter(function (a) { return (used.get(a) || 0) > 0 })
    } catch (e) { /* Sammelabfrage gescheitert → alle einzeln (wie früher) */ }
  }
  let firstErr = null; let okCount = 0
  for (const a of todo) {
    let list
    try { list = await chain.history(a, network, max) } catch (e) {
      if (/\b404\b/.test(String(e && e.message))) { okCount++; continue }
      if (!firstErr) firstErr = e
      continue
    }
    okCount++
    list.forEach(add)
  }
  // 1.0.5: just-sent transactions of this app until the node lists them (then the local entry is dropped)
  localEntries(addresses, network).forEach(function (h) {
    if (seen.has(h.txid)) { localSent.delete(h.txid); return }
    if (bulkOk || okCount > 0 || !firstErr) seen.set(h.txid, h)
  })
  if (firstErr && okCount === 0 && seen.size === 0) throw firstErr
  const out = Array.from(seen.values())
  out.sort(function (a, b) {
    const ha = a.height === 0 ? Infinity : a.height
    const hb = b.height === 0 ? Infinity : b.height
    if (ha === hb && ha === Infinity) return (b.local ? 1 : 0) - (a.local ? 1 : 0) // 1.0.5: just sent = newest, on top
    return hb - ha
  })
  return out.slice(0, max)
}

const detailCache = new Map() // txid|ownKey → Ergebnis (nur öffentliche Daten)
async function txDetail (txid, addresses, network) {
  if (!chain.TXID_RE.test(String(txid))) throw new Error('Ungültige txid')
  const own = ownScripts(addresses)
  const key = txid + '|' + network + '|' + require('crypto').createHash('sha256').update(Array.from(own).sort().join(',')).digest('hex')
  if (detailCache.has(key)) return detailCache.get(key)
  const tx = txFromVerifiedHex(localRaw(txid) || await chain.rawTx(txid, network), txid) // r20: Hash vor dem Lesen
  const prevs = new Map()
  for (const i of tx.inputs) {
    if (!i.sourceTXID || prevs.has(i.sourceTXID)) continue
    try { prevs.set(i.sourceTXID, txFromVerifiedHex(localRaw(i.sourceTXID) || await chain.rawTx(i.sourceTXID, network), i.sourceTXID)) } catch (e) { /* unvollständig */ }
  }
  const r = netFromTxs(tx, prevs, own)
  // 1.0.5: values like the Android history/CSV + block time (display/date filter only)
  r.value = r.direction === 'in' ? r.received : (r.direction === 'out' ? r.toOthers : 0)
  r.change = r.direction === 'in' ? null : r.received
  let time = null
  try { time = await chain.txTime(txid, network) } catch (e) { time = null }
  const le = localSent.get(txid)
  if (!time && le) time = Math.floor(le.at / 1000)
  r.time = time || null
  if (detailCache.size > 500) detailCache.clear()
  if (time && !le) detailCache.set(key, r) // without block time (unconfirmed) ask again next time
  return r
}

/* 1.0.5: CSV export of the history - same columns and format as the Android wallet (history.tsx).
   Rows come from the window and are checked field by field; anything else is rejected (the file holds nothing beyond these columns). */
const CSV_HEADER = 'date,direction,amount_bsv,fee_bsv,change_bsv,txid,height'
const CSV_MAX_ROWS = 500
function csvFromRows (rows) {
  if (!Array.isArray(rows) || rows.length > CSV_MAX_ROWS) throw new Error('CSV_INVALID')
  const bsv = /^\d{1,8}\.\d{8}$/
  const lines = [CSV_HEADER]
  rows.forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('CSV_INVALID')
    const date = r.date == null ? '' : String(r.date)
    if (date && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(date)) throw new Error('CSV_INVALID')
    const dir = String(r.direction || '')
    if (['in', 'out', 'self', 'unknown', ''].indexOf(dir) < 0) throw new Error('CSV_INVALID')
    const num = function (v) { if (v == null || v === '') return ''; const t = String(v); if (!bsv.test(t)) throw new Error('CSV_INVALID'); return t }
    const txid = String(r.txid || '').toLowerCase()
    if (!chain.TXID_RE.test(txid)) throw new Error('CSV_INVALID')
    const h = Number(r.height || 0)
    if (!Number.isSafeInteger(h) || h < 0 || h > 100000000) throw new Error('CSV_INVALID')
    lines.push([date, dir, num(r.amount_bsv), num(r.fee_bsv), num(r.change_bsv), txid, String(h)].join(','))
  })
  return lines.join('\n')
}

module.exports = { csvFromRows, CSV_HEADER, netFromTxs, ownScripts, historyAll, txDetail, historyAddresses, noteSent, localEntries, localRaw, clearLocal, HIST_ADDR_CAP }
