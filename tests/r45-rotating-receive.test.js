'use strict'
/** 1.0.5: rotating receive addresses (same rules/vectors as Android tests/hd-receive.test.ts). No network: simulated ledger. */
const { ABANDON } = require('./_helpers')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { Transaction, P2PKH } = require('@bsv/sdk')
const derive = require('../wallet-derive.cjs')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const sweep = require('../wallet-sweep.cjs')
const pending = require('../wallet-pending.cjs')
const changeMod = require('../wallet-change.cjs')
const recv = require('../wallet-receive.cjs')
const udMod = require('../wallet-userdata.cjs')

const BASE = "m/44'/0'/0'"
const A = (p) => derive.deriveBip32(ABANDON, '', p, 'main').address
const V = { r0: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', r1: '1Ak8PffB2meyfYnbXZR9EGfLfFZVpzJvQP', r2: '1MNF5RSaabFwcbtJirJwKnDytsXXEsVsNb' }

function ledger () {
  const L = { utxos: new Map(), used: new Set(), raws: new Map() }
  L.fund = function (address, sats) {
    const t = new Transaction(); t.addOutput({ satoshis: sats, lockingScript: new P2PKH().lock(address) })
    const hex = t.toHex(); const id = t.id('hex'); L.raws.set(id, hex)
    L.used.add(address); L.utxos.set(id + ':0', { address: address, tx_hash: id, tx_pos: 0, value: sats })
  }
  L.install = function () {
    chain.addressesUsed = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, L.used.has(a) ? 1 : 0) }); return m }
    chain.balances = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).reduce(function (s, u) { return s + u.value }, 0)) }); return m }
    chain.utxosRaw = async function (a) { return Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).map(function (u) { return { tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value } }) }
    chain.utxosBulk = undefined
    chain.rawTx = async function (id) { return L.raws.get(id) }
  }
  return L
}
function mkSession (p, extra) {
  const pth = p || BASE + '/0/0'
  const d = derive.deriveBip32(ABANDON, '', pth, 'main')
  return Object.assign({ id: 'w_r45_' + Math.random().toString(36).slice(2), address: d.address, priv: d.priv, network: 'main', mnemonic: ABANDON, passphrase: '', derivationMode: 'bip44', derivationPath: pth, hd: null, dataKey: udMod.masterKey({ mnemonic: ABANDON, passphrase: '' }) }, extra || {})
}
let dir, deps, L
beforeEach(function () {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r45-'))
  const ud = udMod.createStore({ dir: dir, isValidAddress: function (a) { return core.isValidAddress(a, 'main') } })
  deps = { userdata: ud, isUsed: function (a, n) { return chain.addressesUsed(a, n) }, hasHistory: async function (a) { return L.used.has(a) }, hasPending: function (a, n) { return pending.hasPending(a, n) }, addrDeriver: function (m, pp, n) { return sweep.fastAddressDeriver(m, pp, n) }, rederive: function (m, pp, x, n) { return derive.deriveBip32(m, pp, x, n).address } }
  L = ledger(); L.install()
})
async function load (s) {
  const f = await sweep.fundsForSession(s, { receiveCursor: recv.candidateCursor(s, deps) })
  if (f.complete) { await recv.confirmFunds(s, f, deps); f.receiveShown = recv.afterFunds(s, f, deps) }
  return f
}

test('vectors: receive chain addresses match a second derivation path (@bsv/sdk)', function () {
  assert.equal(A(BASE + '/0/0'), V.r0)
  const ad = sweep.fastAddressDeriver(ABANDON, '', 'main')
  for (let i = 0; i < 5; i++) assert.equal(ad(recv.receivePath(BASE, i)), A(BASE + '/0/' + i))
  assert.equal(A(BASE + '/0/1'), V.r1); assert.equal(A(BASE + '/0/2'), V.r2)
})

test('shownIndex: max of cursor, used+1, own index; never more than gap past the last used one', function () {
  assert.equal(recv.shownIndex(0, -1, 0), 0)
  assert.equal(recv.shownIndex(0, 0, 0), 1)
  assert.equal(recv.shownIndex(5, 2, 0), 5)
  assert.equal(recv.shownIndex(3, 7, 0), 8)
  assert.equal(recv.shownIndex(500, 2, 0), 22) // gap safety
  assert.equal(recv.shownIndex(500, -1, 0), 19)
  assert.equal(recv.shownIndex(0, -1, 4), 4)
  assert.equal(recv.shownIndex('x', null, undefined), 0)
  assert.equal(recv.shownIndex(5000, 5000, 0), recv.MAX_RECEIVE_INDEX - 1)
})

test('new wallet shows its main address; after a payment the next unused one; balance counts both', async function () {
  const s = mkSession()
  let f = await load(s)
  assert.equal(f.receiveShown.address, s.address); assert.equal(f.receiveShown.index, 0); assert.equal(f.receiveShown.rotating, true)
  L.fund(V.r0, 1000)
  f = await load(s)
  assert.equal(f.receiveShown.address, V.r1); assert.equal(f.receiveShown.path, BASE + '/0/1')
  assert.equal(f.sats, 1000)
  L.fund(V.r1, 2000)
  f = await load(s)
  assert.equal(f.receiveShown.address, V.r2)
  assert.equal(f.sats, 3000)
  assert.ok(sweep.sessionAddresses(s).indexOf(V.r1) >= 0 && sweep.sessionAddresses(s).indexOf(s.address) >= 0)
  // never back: cursor persisted encrypted, survives a new session object (lock/unlock) even before any network load
  const s2 = mkSession(); s2.id = s.id
  const local = recv.currentLocal(s2, deps, [])
  assert.equal(local.address, V.r2)
})

test('payment to the shown address counts even before the scan marks it used (cursor is always a candidate)', async function () {
  const s = mkSession()
  L.fund(V.r0, 700)
  await load(s) // shows r1
  // payment arrives at r1, but the "used" index lags (only balance/utxos know it yet)
  const t = new Transaction(); t.addOutput({ satoshis: 900, lockingScript: new P2PKH().lock(V.r1) })
  L.raws.set(t.id('hex'), t.toHex()); L.utxos.set(t.id('hex') + ':0', { address: V.r1, tx_hash: t.id('hex'), tx_pos: 0, value: 900 })
  const f = await load(s)
  assert.equal(f.complete, true); assert.equal(f.sats, 1600)
  assert.equal(f.receiveShown.address, V.r1) // not advanced until the chain shows it used – but never lost
})

test('restore (fresh device, no cursor): gap scan finds every rotated address, shown address is after the last used', async function () {
  ;[0, 1, 2, 7].forEach(function (i, k) { L.fund(A(BASE + '/0/' + i), 100 * (k + 1)) })
  const s = mkSession()
  const f = await load(s)
  assert.equal(f.sats, 1000)
  assert.equal(f.receiveShown.index, 8)
  assert.equal(f.receive.usedMax, 7)
})

test('send: coins from rotated addresses, change to a fresh change address, keys match', async function () {
  const s = mkSession()
  L.fund(V.r0, 5000); await load(s)
  L.fund(V.r1, 6000)
  const f = await load(s)
  const src = f.sources.find(function (x) { return x.address === V.r1 })
  assert.ok(src); assert.equal(src.path, BASE + '/0/1')
  assert.equal(src.priv.toAddress('mainnet').toString(), V.r1)
  const ch = await changeMod.chooseChange(s, f, deps)
  assert.equal(ch.change.path, BASE + '/1/0')
  assert.notEqual(ch.change.address, f.receiveShown.address)
  const prep = await core.prepareSend({ priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 9000 }], feeRate: 100, sources: f.sources, change: ch.change, rederive: ch.rederive })
  assert.ok(prep && prep.summary)
  assert.equal(Number(prep.summary.change) > 0, true)
})

test('imported single key / single change-chain path: fixed address unchanged (Kallubi original now rotates, see below)', async function () {
  const w = mkSession(null, { derivationMode: 'wif', mnemonic: null, derivationPath: 'wif' })
  assert.equal(recv.receiveBaseFor(w), null)
  assert.equal(recv.afterFunds(w, { complete: true }, deps).address, w.address)
  assert.equal(recv.currentLocal(w, deps, []).rotating, false)
  const k = mkSession(null, { derivationMode: 'kallubi', derivationPath: 'kallubi' })
  assert.deepEqual(recv.receiveBaseFor(k), { base: BASE, mainIdx: 0, kallubi: true })
  const c = mkSession(BASE + '/1/3')
  assert.equal(recv.receiveBaseFor(c), null)
  assert.equal(recv.candidateCursor(w, deps), -1)
})

test('cursor key never collides with the change counter key; change counter unaffected', async function () {
  const s = mkSession()
  L.fund(V.r0, 1000); await load(s)
  const m = deps.userdata.getChange(s)
  assert.equal(m[V.r0], 1)
  assert.equal(m[A(BASE + '/1/0')], undefined)
})

// ---- 1.0.5 (Karl 20:20): Kallubi original wallets rotate onto the BIP44 receive chain of the same seed ----
function mkKallubi () {
  const k = derive.deriveKallubi(ABANDON, '', 'main')
  return mkSession(null, { address: k.address, priv: k.priv, derivationMode: 'kallubi', derivationPath: 'kallubi' })
}

test('Kallubi original: own address while unused, then BIP44 /0/0, /0/1 …; balance counts the Kallubi address too', async function () {
  const s = mkKallubi()
  let f = await load(s)
  assert.equal(f.complete, true)
  assert.equal(f.receiveShown.address, s.address); assert.equal(f.receiveShown.path, 'kallubi'); assert.equal(f.receiveShown.rotating, true)
  L.fund(s.address, 1000) // Karl's case: payment to the Kallubi address
  f = await load(s)
  assert.equal(f.receiveShown.address, V.r0); assert.equal(f.receiveShown.path, BASE + '/0/0')
  assert.equal(f.sats, 1000)
  L.fund(V.r0, 2000)
  f = await load(s)
  assert.equal(f.receiveShown.address, V.r1); assert.equal(f.sats, 3000)
  // lock/unlock: new session object, no network → still r1, never the used Kallubi address again
  const s2 = mkKallubi(); s2.id = s.id
  assert.equal(recv.currentLocal(s2, deps, []).address, V.r1)
})

test('Kallubi original: windowCheck (one request) advances right after a payment; missing answer throws and moves nothing', async function () {
  const s = mkKallubi()
  await load(s)
  let calls = 0; const orig = deps.isUsed
  deps.isUsed = function (a, n) { calls++; assert.equal(a.length, recv.RECEIVE_GAP); assert.equal(a[0], s.address); return orig(a, n) }
  let w = await recv.windowCheck(s, deps)
  assert.equal(w.advanced, false); assert.equal(w.address, s.address); assert.equal(calls, 1)
  L.fund(s.address, 500)
  w = await recv.windowCheck(s, deps)
  assert.equal(w.advanced, true); assert.equal(w.address, V.r0)
  deps.isUsed = async function () { return new Map() }
  await assert.rejects(recv.windowCheck(s, deps))
  deps.isUsed = orig
  L.fund(V.r0, 1); L.fund(V.r1, 1)
  w = await recv.windowCheck(s, deps)
  assert.equal(w.address, V.r2); assert.equal(w.path, BASE + '/0/2')
})

test('Kallubi original restore (fresh device): finds the Kallubi address and the rotated BIP44 ones, shows the next unused', async function () {
  const s = mkKallubi()
  L.fund(s.address, 100); L.fund(V.r0, 200); L.fund(A(BASE + '/0/3'), 300)
  const f = await load(s)
  assert.equal(f.complete, true); assert.equal(f.sats, 600)
  assert.equal(f.receiveShown.index, 4)
})

test('Kallubi original send: coins from the Kallubi address and rotated addresses, keys match, change stays at the Kallubi address', async function () {
  const s = mkKallubi()
  L.fund(s.address, 5000); await load(s)
  L.fund(V.r0, 6000)
  const f = await load(s)
  const a = f.sources.find(function (x) { return x.address === V.r0 }); const b = f.sources.find(function (x) { return x.address === s.address })
  assert.ok(a && b)
  assert.equal(a.priv.toAddress('mainnet').toString(), V.r0); assert.equal(b.priv.toAddress('mainnet').toString(), s.address)
  assert.equal(await changeMod.chooseChange(s, f, deps), null) // no change chain → change back to the Kallubi address (unchanged)
  const prep = await core.prepareSend({ priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 9000 }], feeRate: 100, sources: f.sources })
  assert.ok(prep && prep.summary); assert.equal(Number(prep.summary.change) > 0, true)
})

test('swap own-set: receive addresses 0..shown+gap are own; the main.js memo key counts them', function () {
  const s = mkSession(); s.recvUsedMax = 2
  const own = recv.ownLocal(s, deps, 20)
  assert.equal(own.length, 24); assert.equal(own[0], V.r0); assert.equal(own[3], A(BASE + '/0/3'))
  assert.deepEqual(recv.ownLocal(mkSession(null, { derivationMode: 'wif', mnemonic: null, derivationPath: 'wif' }), deps, 20), [])
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(src, /recvMod\.ownLocal\(s, changeDeps, SWAP_OWN_GAP\)/)
  assert.match(src, /recvOwn\.length/)
})

test('timers: renderer checks on Receive/Overview open, every 10 s on Receive, 30 s otherwise (focused), reloads balance on advance', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer.js'), 'utf8')
  assert.match(src, /name==='receive' \|\| name==='overview'/)
  assert.match(src, /10000/); assert.match(src, /30000/)
  assert.match(src, /hasFocus\(\)/)
  assert.match(src, /receiveCheck\(\)/)
  const pre = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8')
  assert.match(pre, /wallets:receiveCheck/)
})

// ---- 1.0.5 (Karl 21:40): paired Offline Signer (watch-only) rotates inside the pairing set (20 receive addresses) ----
function offSet (n) { const out = []; for (let i = 0; i < n; i++) out.push(A("m/44'/0'/7'/0/" + i)); return out }
function offDeps (store) {
  return { isUsed: function (a) { return chain.addressesUsed(a, 'main') }, hasHistory: async function (a) { return L.used.has(a) }, getPersisted: function (f) { return store[f] || 0 }, savePersisted: function (f, i) { if (i > (store[f] || 0)) store[f] = i } }
}
test('offline signer: shows the first unused set address; one bulk request (shown + 19); advances after a payment; forward only', async function () {
  recv.offlineClear()
  const set = offSet(20); const store = {}
  let calls = 0; const orig = chain.addressesUsed
  chain.addressesUsed = async function (a, n) { calls++; assert.ok(a.length <= recv.RECEIVE_GAP); return orig(a, n) }
  try {
    let r = await recv.offlineCheck(set, offDeps(store))
    assert.equal(r.address, set[0]); assert.equal(r.index, 0); assert.equal(r.count, 20); assert.equal(r.exhausted, false); assert.equal(calls, 1)
    L.fund(set[0], 1000)
    r = await recv.offlineCheck(set, offDeps(store))
    assert.equal(r.advanced, true); assert.equal(r.address, set[1])
    L.fund(set[1], 1); L.fund(set[4], 1)
    r = await recv.offlineCheck(set, offDeps(store))
    assert.equal(r.address, set[5]); assert.equal(store[set[0]], 5)
    // lock (memory gone): the stored cursor keeps it, never back
    recv.offlineClear(); L.used.clear()
    r = await recv.offlineCheck(set, offDeps(store))
    assert.equal(r.address, set[5])
  } finally { chain.addressesUsed = orig }
})
test('offline signer: missing answer throws and moves nothing; set exhausted → last address + re-pair hint flag', async function () {
  recv.offlineClear()
  const set = offSet(20); const store = {}
  const bad = { isUsed: async function () { return new Map() }, getPersisted: function () { return 0 }, savePersisted: function () { throw new Error('must not save') } }
  await assert.rejects(recv.offlineCheck(set, bad))
  set.forEach(function (a) { L.fund(a, 1) })
  const r = await recv.offlineCheck(set, offDeps(store))
  assert.equal(r.address, set[19]); assert.equal(r.exhausted, true)
  assert.deepEqual(recv.offlinePick(20, 0, 19), { index: 19, exhausted: true })
  assert.deepEqual(recv.offlinePick(20, 0, 3), { index: 4, exhausted: false })
  assert.deepEqual(recv.offlinePick(20, 50, -1), { index: 19, exhausted: false })
  assert.equal(recv.offlinePick(0, 0, 0), null)
})
test('offline signer UI: rotating address from offline:receive, 10 s check, reload on advance, texts DE+EN identical to Android', function () {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'ui-offline.js'), 'utf8')
  assert.match(ui, /api\.offlineReceive\(sid\)/); assert.match(ui, /RECV_CHECK_MS = 10000/); assert.match(ui, /if \(r\.advanced\) load\(\)/)
  assert.doesNotMatch(ui, /addrBlock\(first\.receiveAddresses\[0\]\)/)
  const pre = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8'); assert.match(pre, /offline:receive/)
  const w = {}; require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'offline-strings.js'), 'utf8'), { window: w })
  const S = w.OFFLINE_STRINGS
  ;['receiveRotate', 'receiveExhausted'].forEach(function (k) { assert.ok(S[k] && S[k][0] && S[k][1] && S[k][0] !== S[k][1], k) })
  const an = path.join(__dirname, '..', '..', 'android', 'src', 'features', 'offline', 'strings.ts')
  if (fs.existsSync(an)) { const t = fs.readFileSync(an, 'utf8'); ['receiveRotate', 'receiveExhausted'].forEach(function (k) { assert.ok(t.includes(S[k][0]) && t.includes(S[k][1]), 'android ' + k) }) }
})
test('overview: "funded addresses" is translated (DE + EN) and re-rendered on language change', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer.js'), 'utf8')
  assert.match(src, /funded:'\{n\} Adressen mit Guthaben'/); assert.match(src, /funded:'\{n\} funded addresses'/)
  assert.match(src, /tf\('funded', \{ n: fundedN \}\)/)
  assert.doesNotMatch(src, /f\.rows\.length \+ t\('funded'\)/)
})

// ---- 1.0.5 (Karl 21:46): buy pays out to the current rotating receive address ----
const swapLib = require('../wallet-swap.cjs')
test('buy: payout = current receive address (BIP44 after a payment, Kallubi original before/after); after payout the cursor advances', async function () {
  const s = mkSession()
  L.fund(V.r0, 1000); await load(s)
  let w = await recv.windowCheck(s, deps)
  assert.equal(w.address, V.r1)
  const body = swapLib.buildCreate({ from: 'btc', to: 'bsv', amount: '0.01', refundAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq' }, w.address, 'main')
  assert.equal(body.address, V.r1)
  L.fund(V.r1, 50000) // the provider pays out
  w = await recv.windowCheck(s, deps)
  assert.equal(w.advanced, true); assert.equal(w.address, V.r2)
  // same seed: the BIP44 chain is already used (r0, r1) → the Kallubi wallet of this seed pays out to the next unused one too
  const k = mkKallubi(); await load(k)
  assert.equal((await recv.windowCheck(k, deps)).address, V.r2)
})
test('status: main + rotated receive + Kallubi address are own (swapOwnSet sources), foreign rejected; main.js wiring', function () {
  const s = mkSession(); s.recvUsedMax = 4
  const own = new Set(sweep.sessionAddresses(s)); recv.ownLocal(s, deps, 20).forEach(function (a) { own.add(a) })
  assert.ok(swapLib.isOwnPayout(s.address, own)); assert.ok(swapLib.isOwnPayout(A(BASE + '/0/5'), own)); assert.ok(swapLib.isOwnPayout(A(BASE + '/0/24'), own))
  assert.equal(swapLib.isOwnPayout('1BoatSLRHtKNngkdXEeobR76b53LETtpyT', own), false)
  const k = mkKallubi(); assert.ok(sweep.sessionAddresses(k).indexOf(k.address) >= 0)
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(src, /const payout = toBsv \? await swapPayoutAddress\(s\) : s\.address/)
  assert.match(src, /!swapLib\.isOwnPayout\(st\.payoutAddress, swapOwnSet\(s\)\)/)
  assert.doesNotMatch(src, /st\.payoutAddress !== s\.address/)
  assert.match(src, /ownAddress: payout, walletAddress: s\.address/)
  const ui = fs.readFileSync(path.join(__dirname, '..', 'ui-r4.js'), 'utf8')
  assert.match(ui, /own: r\.walletAddress \|\| \(session \? session\.address : r\.ownAddress\)/) // history filter keeps the wallet identity
  assert.match(ui, /x\.own === session\.address/)
})
