'use strict'
/**
 * 1.0.5: Rotating receive addresses for HD wallets (same rules as Android src/services/hdReceive.ts, same test vectors).
 *
 * The receive screen shows the first UNUSED address of the wallet's HD receive chain (<account>/0/i) and moves on once a payment
 * has arrived there. Rules:
 *  1. Every seed wallet rotates. Path <account>/0/<index>: on that chain. Kallubi original derivation (one key from the seed): its own
 *     address is shown while it is unused; once used, the first unused address of the BIP44 receive chain m/44'/0'/0'/0/i of the SAME
 *     seed + passphrase (always scanned and counted for every seed wallet). Its change stays at the Kallubi address (unchanged).
 *     WIF/private-key imports, single explicit paths and change-chain paths keep their one fixed address.
 *     The "Kallubi address used" fact is stored as flag 1 under the Kallubi address itself (never a chain key).
 *  2. Shown index = max(saved cursor, highest USED receive index + 1, index of the wallet's own address) – the chain is the truth,
 *     so a lost or reset cursor never leads back to a used address.
 *  3. The shown index is never more than GAP (20) past the highest used index, so a restore with gap 20 always finds every payment.
 *     (In practice it is at most usedMax + 1: the cursor only moves after the shown address got a payment.)
 *  3a. Final round 1.0.5: every address 0..max(saved cursor, shown index) is ALWAYS counted (balance, coins, history), with no gap cap:
 *     a wrong "used" answer that once moved the cursor far ahead can never hide a payment after a restart. A light check moves the
 *     cursor only to "highest used + 1" inside the range shown so far; a hit further ahead counts only after its history confirms it
 *     (a real txid).
 *  4. The cursor only grows. It is stored encrypted next to the change counters (key = public address of <account>/0/0, which can
 *     never be the same key as a change chain, whose key is the address of <account>/1/0).
 *  5. The wallet's original address always stays valid and is always counted (balance, coins, history), like every receive address
 *     from 0 up to the shown one.
 */
const scan = require('./wallet-scan.cjs')
const cfg = require('./wallet-config.cjs')

const RECEIVE_GAP = cfg.GAP_LIMIT_RECEIVE
const MAX_RECEIVE_INDEX = cfg.MAX_SCAN_ADDRESSES

function receivePath (base, i) { return base + '/0/' + i }

/** { base, mainIdx } when the wallet path is <account>/0/<index>, else null. */
function parseReceivePath (p) {
  const m = /^(m(?:\/\d+'?)*)\/0\/(\d+)$/.exec(String(p || ''))
  if (!m || !scan.accountBaseFromPath(p)) return null
  const idx = Number(m[2])
  if (!Number.isSafeInteger(idx) || idx >= MAX_RECEIVE_INDEX) return null
  return { base: m[1], mainIdx: idx }
}

/** Receive base of an unlocked session (null = fixed single address). */
function receiveBaseFor (session) {
  if (!session || !session.mnemonic) return null
  const mode = session.derivationMode
  if (mode === 'wif') return null
  if (mode === 'kallubi' || session.derivationPath === 'kallubi') return { base: scan.BIP44_ACCOUNT, mainIdx: 0, kallubi: true }
  return parseReceivePath(session.derivationPath)
}

/** Pure: index to show. usedMax = -1 when nothing used. */
function shownIndex (persisted, usedMax, mainIdx, gap) {
  const g = Number.isInteger(gap) && gap > 0 ? gap : RECEIVE_GAP
  const p = Number.isSafeInteger(persisted) && persisted > 0 ? persisted : 0
  const u = Number.isSafeInteger(usedMax) && usedMax >= 0 ? usedMax : -1
  const m = Number.isSafeInteger(mainIdx) && mainIdx > 0 ? mainIdx : 0
  let idx = Math.max(p, u + 1, m)
  const cap = Math.max(m, u + g) // gap safety: never more than g past the last used address
  if (idx > cap) idx = cap
  if (idx > MAX_RECEIVE_INDEX - 1) idx = MAX_RECEIVE_INDEX - 1
  return idx
}

/** Highest used index of the receive chain of base from scan hits / known rows ({path}). -1 = none. */
function usedMaxFromRows (rows, base) {
  let m = -1
  const pre = base + '/0/'
  ;(rows || []).forEach(function (h) {
    if (!h || typeof h.path !== 'string' || h.path.indexOf(pre) !== 0) return
    const rest = h.path.slice(pre.length)
    if (!/^\d+$/.test(rest)) return
    const i = Number(rest)
    if (Number.isSafeInteger(i) && i > m) m = i
  })
  return m
}

function netOf (session) { return session && session.network === 'test' ? 'test' : 'main' }

/** { base, mainIdx, net, addrOf, chainId } or null. chainId = address of <account>/0/0 (public). */
function receiveCtx (session, deps) {
  const rb = receiveBaseFor(session)
  if (!rb) return null
  const net = netOf(session)
  const addrOf = deps.addrDeriver(session.mnemonic, session.passphrase || '', net)
  return { base: rb.base, mainIdx: rb.mainIdx, net: net, addrOf: addrOf, chainId: addrOf(receivePath(rb.base, 0)), kallubi: !!rb.kallubi, kallubiAddr: rb.kallubi ? session.address : null }
}

/** Kallubi original wallets: has the Kallubi address itself received anything? (memory ∪ encrypted flag) */
function kallubiUsed (session, ctx, deps) {
  if (!ctx.kallubi) return true
  if (session.recvKUsed === true) return true
  try { return (Number(deps.userdata.getChange(session)[ctx.kallubiAddr]) || 0) >= 1 } catch (e) { return false }
}
function markKallubiUsed (session, ctx, deps) {
  if (!ctx.kallubi) return
  session.recvKUsed = true
  try { deps.userdata.bumpChange(session, ctx.kallubiAddr, 1) } catch (e) { /* memory stays; the chain finds it again */ }
}

/** Shared decision: Kallubi phase (show the Kallubi address) or index on the receive chain. */
function decide (session, ctx, deps, usedMax) {
  const persisted = persistedCursor(session, ctx, deps)
  if (ctx.kallubi && persisted <= 0 && usedMax < 0 && !kallubiUsed(session, ctx, deps)) return { address: ctx.kallubiAddr, path: 'kallubi', index: -1, rotating: true }
  const idx = shownIndex(persisted, usedMax, ctx.mainIdx)
  const p = receivePath(ctx.base, idx)
  return { address: ctx.addrOf(p), path: p, index: idx, rotating: true }
}
function sessUsedMax (session) { return Number.isSafeInteger(session.recvUsedMax) ? session.recvUsedMax : -1 }

/** Saved cursor (memory ∪ encrypted file). Read errors → memory only (the chain decides anyway). */
function persistedCursor (session, ctx, deps) {
  const mem = (session.recvNext && session.recvNext[ctx.chainId]) || 0
  let file = 0
  try { file = Number(deps.userdata.getChange(session)[ctx.chainId]) || 0 } catch (e) { file = 0 }
  return Math.max(mem, file)
}

/** Grow the cursor (never shrink): memory first, then encrypted file (best effort). */
function bumpCursor (session, ctx, next, deps) {
  if (!Number.isSafeInteger(next) || next <= 0) return 0
  session.recvNext = session.recvNext || {}
  session.recvNext[ctx.chainId] = Math.max(session.recvNext[ctx.chainId] || 0, next)
  try { deps.userdata.bumpChange(session, ctx.chainId, next) } catch (e) { /* memory stays; the chain finds everything again */ }
  return session.recvNext[ctx.chainId]
}

/** Highest receive index ever handed out: max(saved cursor, shown index). Everything 0..this is always counted. */
function seenTop (session, ctx, deps, d) {
  return Math.min(MAX_RECEIVE_INDEX - 1, Math.max(0, d.index, persistedCursor(session, ctx, deps)))
}

/* Hits ahead of the shown range must be confirmed by a real history entry (txid) – a wrong "used" answer alone never moves the cursor.
 * Tries the highest few hits; an address that did not confirm is not asked again for CONFIRM_RETRY_MS (memory only). */
const CONFIRM_TRIES = 3
const CONFIRM_RETRY_MS = 5 * 60 * 1000
const notConfirmed = new Map() // address → time of the failed confirmation
async function histOk (deps, addr, net) {
  if (!deps || typeof deps.hasHistory !== 'function') return false
  try { return (await deps.hasHistory(addr, net)) === true } catch (e) { return false }
}
function clearConfirm () { notConfirmed.clear() }
async function confirmAhead (cands, confirm) {
  if (typeof confirm !== 'function') return -1
  const list = cands.slice().sort(function (a, b) { return b.i - a.i })
  let tries = 0
  for (const c of list) {
    if (tries >= CONFIRM_TRIES) break
    const t = notConfirmed.get(c.a)
    if (t && Date.now() - t < CONFIRM_RETRY_MS) continue
    tries++
    let ok = false
    try { ok = (await confirm(c.a)) === true } catch (e) { ok = false }
    if (ok) return c.i
    notConfirmed.set(c.a, Date.now())
  }
  return -1
}

/** All receive addresses 0..idx (inclusive). */
function addressesUpTo (ctx, idx) {
  const out = []
  const n = Math.min(idx, MAX_RECEIVE_INDEX - 1)
  for (let i = 0; i <= n; i++) out.push(ctx.addrOf(receivePath(ctx.base, i)))
  return out
}

/**
 * Current receive address without network (unlock, before the first balance load, or when a load failed).
 * knownRows = verified used rows of the session ({path}). → { address, path, index, rotating } (rotating:false = fixed address).
 */
function currentLocal (session, deps, knownRows) {
  const ctx = receiveCtx(session, deps)
  if (!ctx) return { address: session.address, path: session.derivationPath || null, index: null, rotating: false }
  const usedMax = Math.max(usedMaxFromRows(knownRows, ctx.base), sessUsedMax(session))
  return decide(session, ctx, deps, usedMax)
}

/**
 * N10 (F3): the gap scan of the balance load answers "used" without a history check. Before afterFunds uses it, a hit that would move the
 * shown address on must be confirmed by a real history entry (same rule as windowCheck). Highest hit first; at most CONFIRM_TRIES history
 * requests; an unconfirmed address is not asked again for CONFIRM_RETRY_MS. Sets f.receive.usedMax / kallubiUsed to the confirmed values.
 * Hits that do not move the shown address (inside the saved cursor) count without a request.
 */
async function confirmFunds (session, f, deps) {
  const ctx = receiveCtx(session, deps)
  if (!ctx || !f || !f.complete || !f.receive || f.receive.base !== ctx.base) return f
  const base = sessUsedMax(session)
  const hits = (Array.isArray(f.receive.hits) ? f.receive.hits : []).filter(function (h) { return h && Number.isSafeInteger(h.i) && h.i > base })
  hits.sort(function (x, y) { return y.i - x.i })
  if (f.receive.kallubiUsed && ctx.kallubi && !kallubiUsed(session, ctx, deps)) {
    // the Kallubi address decides when the chain starts; count it only with a real history entry
    if (!(await histOk(deps, ctx.kallubiAddr, ctx.net))) f.receive.kallubiUsed = false
  }
  const kU = function () { return f.receive.kallubiUsed || kallubiUsed(session, ctx, deps) }
  const decideK = function (u) {
    const persisted = persistedCursor(session, ctx, deps)
    if (ctx.kallubi && persisted <= 0 && u < 0 && !kU()) return -1
    return shownIndex(persisted, u, ctx.mainIdx)
  }
  let usedMax = base
  let tries = 0
  const before = decideK(base)
  for (const h of hits) {
    const after = decideK(h.i)
    const advances = after > before || (before < 0 && after >= 0)
    if (!advances) { usedMax = h.i; break }
    const t = notConfirmed.get(h.a)
    if (t && Date.now() - t < CONFIRM_RETRY_MS) continue
    if (tries >= CONFIRM_TRIES) break
    tries++
    if (await histOk(deps, h.a, ctx.net)) { usedMax = h.i; break }
    notConfirmed.set(h.a, Date.now())
  }
  f.receive.usedMax = usedMax
  return f
}

/**
 * After a COMPLETE balance load: f.receive = { base, usedMax } from the gap scan. Moves the cursor (only forward), remembers all receive
 * addresses 0..shown for history/ownership and returns the address to show.
 */
function afterFunds (session, f, deps) {
  const ctx = receiveCtx(session, deps)
  if (!ctx) return { address: session.address, path: session.derivationPath || null, index: null, rotating: false }
  if (!f || !f.complete || !f.receive || f.receive.base !== ctx.base) return currentLocal(session, deps, [])
  session.recvUsedMax = Math.max(sessUsedMax(session), f.receive.usedMax)
  if (f.receive.kallubiUsed) markKallubiUsed(session, ctx, deps)
  const d = decide(session, ctx, deps, session.recvUsedMax)
  if (d.index > 0) bumpCursor(session, ctx, d.index, deps)
  session.receiveAddrs = addressesUpTo(ctx, seenTop(session, ctx, deps, d))
  return d
}

/**
 * Light check (no balance load): ONE bulk "used" request for the shown address and the next RECEIVE_GAP-1 (Kallubi phase: the Kallubi
 * address + the first RECEIVE_GAP-1 of the chain). → { advanced, address, path, index, rotating }. Unknown answer → throws (nothing moves).
 * The caller reloads the balance when advanced is true; the balance itself is never touched here.
 */
async function windowCheck (session, deps) {
  const ctx = receiveCtx(session, deps)
  if (!ctx) return { advanced: false, address: session.address, path: session.derivationPath || null, index: null, rotating: false }
  const before = decide(session, ctx, deps, sessUsedMax(session))
  const start = Math.max(0, before.index)
  const addrs = []
  if (before.index < 0) addrs.push(ctx.kallubiAddr)
  for (let i = start; i < Math.min(MAX_RECEIVE_INDEX, start + RECEIVE_GAP) && addrs.length < RECEIVE_GAP; i++) addrs.push(ctx.addrOf(receivePath(ctx.base, i)))
  const m = await deps.isUsed(addrs, ctx.net)
  let usedMax = sessUsedMax(session)
  // Shown range = the shown address and everything handed out before (saved cursor); the Kallubi phase shows only the Kallubi address.
  const hits = []
  let kHit = false
  addrs.forEach(function (a, k) {
    if (!(m instanceof Map) || !m.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
    if (!(Number(m.get(a)) > 0)) return
    if (before.index < 0 && k === 0) { kHit = true; return }
    const i = start + (before.index < 0 ? k - 1 : k)
    hits.push({ i: i, a: a })
  })
  if (kHit && before.index < 0) {
    if (await histOk(deps, ctx.kallubiAddr, ctx.net)) {
      markKallubiUsed(session, ctx, deps)
    }
  }
  hits.sort(function (x, y) { return x.i - y.i })
  for (const h of hits) {
    if (!(h.i > usedMax)) continue
    const b = decide(session, ctx, deps, usedMax)
    const a2 = decide(session, ctx, deps, h.i)
    const advances = (a2.index || 0) > (b.index || 0) || ((b.index || 0) < 0 && (a2.index || 0) >= 0)
    if (!advances) { usedMax = h.i; continue }
    if (!(await histOk(deps, h.a, ctx.net))) continue
    usedMax = h.i
  }
  session.recvUsedMax = usedMax
  const after = decide(session, ctx, deps, usedMax)
  if (after.index > 0) bumpCursor(session, ctx, after.index, deps)
  if (after.index >= 0) session.receiveAddrs = addressesUpTo(ctx, seenTop(session, ctx, deps, after))
  return Object.assign({ advanced: after.address !== before.address }, after)
}

/** Cursor for fundsForSession: all receive addresses 0..max(saved cursor, shown index) are always candidates (no gap cap). -1 = none. */
function candidateCursor (session, deps) {
  const ctx = receiveCtx(session, deps)
  if (!ctx) return -1
  return seenTop(session, ctx, deps, decide(session, ctx, deps, sessUsedMax(session)))
}

/** Own receive addresses without network: 0..shown+extra (for the swap refund check). [] = fixed wallet. */
function ownLocal (session, deps, extra) {
  const ctx = receiveCtx(session, deps)
  if (!ctx) return []
  const d = decide(session, ctx, deps, sessUsedMax(session))
  return addressesUpTo(ctx, seenTop(session, ctx, deps, d) + (Number.isInteger(extra) && extra > 0 ? extra : 0))
}

/* ---------- 1.0.5: paired Offline Signer (watch-only) – rotate inside the pairing set's fixed receive list ----------
 * Same rules as seed wallets: forward-only cursor, max gap 20, one bulk "used" request for the shown address + the next 19,
 * the chain decides, a missing answer moves nothing. All set addresses are always counted by the signer's balance (fundsOf).
 * Set exhausted (last address used) → show the last one with a re-pair hint. Same logic as Android services/offline/offlineReceive.ts.
 * Final round 1.0.5: hits ahead of the shown range count only after a history confirmation (deps.hasHistory); account pairings report
 * every shown index to the signer store (deps.noteShown) so the signer balance always counts 0..shown. */
function offlinePick (count, persisted, usedMax) {
  const n = Number.isSafeInteger(count) && count > 0 ? count : 0
  if (!n) return null
  const u = Number.isSafeInteger(usedMax) ? usedMax : -1
  const index = Math.min(shownIndex(persisted, u, 0), n - 1)
  return { index: index, exhausted: u >= n - 1 }
}
const offlineMem = new Map() // first set address → highest used index seen (cleared on lock)
function offlineClear () { offlineMem.clear(); clearConfirm() }
/** deps: { isUsed(addrs) → Map, getPersisted(first) → number, savePersisted(first, idx), hasHistory?(addr) → bool, noteShown?(idx) } */
async function offlineCheck (addrs, deps, more) {
  if (!Array.isArray(addrs) || !addrs.length) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
  addrs = addrs.slice()
  const first = addrs[0]
  let persisted = 0
  try { persisted = Number(deps.getPersisted(first)) || 0 } catch (e) { persisted = 0 }
  let usedMax = offlineMem.has(first) ? offlineMem.get(first) : -1
  // Account pairing (public account key): addresses are derived on demand, so the list never runs out.
  async function ensure () {
    if (typeof more !== 'function') return
    const need = Math.min(MAX_RECEIVE_INDEX + 1, Math.max(persisted, usedMax + 1) + RECEIVE_GAP + 1)
    for (let k = 0; addrs.length < need && k < 10; k++) {
      const add = await more(addrs.length)
      if (!Array.isArray(add) || !add.length) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
      addrs = addrs.concat(add)
    }
  }
  await ensure()
  const before = offlinePick(addrs.length, persisted, usedMax)
  if (!before.exhausted) {
    const start = before.index
    const win = addrs.slice(start, start + RECEIVE_GAP)
    const m = await deps.isUsed(win)
    const hits = []
    win.forEach(function (a, k) {
      if (!(m instanceof Map) || !m.has(a)) throw new Error('Verlauf unbekannt (Antwort unvollständig)')
      if (!(Number(m.get(a)) > 0)) return
      hits.push({ i: start + k, a: a })
    })
    hits.sort(function (x, y) { return x.i - y.i })
    for (const h of hits) {
      if (!(h.i > usedMax)) continue
      const sb = offlinePick(addrs.length, persisted, usedMax).index
      const sa = offlinePick(addrs.length, persisted, h.i).index
      if (sa > sb) {
        let ok = false
        try { ok = typeof deps.hasHistory === 'function' && (await deps.hasHistory(h.a)) === true } catch (e) { ok = false }
        if (!ok) continue
        usedMax = h.i
      } else {
        usedMax = h.i
      }
    }
  }
  offlineMem.set(first, Math.max(usedMax, offlineMem.has(first) ? offlineMem.get(first) : -1))
  await ensure()
  const after = offlinePick(addrs.length, persisted, usedMax)
  if (after.index > persisted) { try { deps.savePersisted(first, after.index) } catch (e) { /* memory stays; the chain decides */ } }
  if (typeof deps.noteShown === 'function') { try { await deps.noteShown(Math.max(after.index, persisted)) } catch (e) { /* the wallet store still has it */ } }
  return { advanced: after.index !== before.index, address: addrs[after.index], index: after.index, count: addrs.length, exhausted: typeof more === 'function' ? false : after.exhausted }
}

module.exports = { offlinePick, offlineCheck, offlineClear, clearConfirm, confirmAhead, seenTop, CONFIRM_TRIES, RECEIVE_GAP, MAX_RECEIVE_INDEX, receivePath, parseReceivePath, receiveBaseFor, shownIndex, usedMaxFromRows, receiveCtx, persistedCursor, bumpCursor, addressesUpTo, currentLocal, confirmFunds, afterFunds, candidateCursor, windowCheck, ownLocal, kallubiUsed, decide }
