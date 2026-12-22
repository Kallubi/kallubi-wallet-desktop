'use strict'
/** 1.0.5 final round: a wrong "used" answer can never hide a payment (M1), the 30-s reuse never refills from a run that started before a send (N2). No network. */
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
const recv = require('../wallet-receive.cjs')
const udMod = require('../wallet-userdata.cjs')

const BASE = "m/44'/0'/0'"
const A = (i) => derive.deriveBip32(ABANDON, '', BASE + '/0/' + i, 'main').address

let L, deps, ud, lie
function install () {
  chain.addressesUsed = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, (lie || L.used.has(a)) ? 1 : 0) }); return m }
  chain.balances = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).reduce(function (s, u) { return s + u.value }, 0)) }); return m }
  chain.utxosRaw = async function (a) { return Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).map(function (u) { return { tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value } }) }
  chain.utxosBulk = undefined
  chain.rawTx = async function (id) { return L.raws.get(id) }
}
function fund (address, sats, markUsed) {
  const t = new Transaction(); t.addOutput({ satoshis: sats, lockingScript: new P2PKH().lock(address) })
  const id = t.id('hex'); L.raws.set(id, t.toHex())
  if (markUsed !== false) L.used.add(address)
  L.utxos.set(id + ':0', { address: address, tx_hash: id, tx_pos: 0, value: sats })
}
function mkSession (id) {
  const d = derive.deriveBip32(ABANDON, '', BASE + '/0/0', 'main')
  return { id: id || ('w_r47_' + Math.random().toString(36).slice(2)), address: d.address, priv: d.priv, network: 'main', mnemonic: ABANDON, passphrase: '', derivationMode: 'bip44', derivationPath: BASE + '/0/0', hd: null, dataKey: udMod.masterKey({ mnemonic: ABANDON, passphrase: '' }) }
}
async function load (s) {
  const f = await sweep.fundsForSession(s, { receiveCursor: recv.candidateCursor(s, deps) })
  if (f.complete) { await recv.confirmFunds(s, f, deps); f.receiveShown = recv.afterFunds(s, f, deps) }
  return f
}
beforeEach(function () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r47-'))
  ud = udMod.createStore({ dir: dir, isValidAddress: function (a) { return core.isValidAddress(a, 'main') } })
  L = { utxos: new Map(), used: new Set(), raws: new Map() }
  lie = false
  deps = { userdata: ud, isUsed: function (a, n) { return chain.addressesUsed(a, n) }, hasHistory: async function (a) { return L.used.has(a) }, hasPending: function (a, n) { return pending.hasPending(a, n) }, addrDeriver: function (m, p, n) { return sweep.fastAddressDeriver(m, p, n) } }
  recv.clearConfirm()
  install()
})

test('M1: a lying "used" server moves the shown address only one step per check (hits ahead need a history entry)', async function () {
  const s = mkSession()
  await load(s)
  lie = true
  for (let k = 0; k < 6; k++) await recv.windowCheck(s, deps) // 60 s on the Receive screen
  const shown = recv.currentLocal(s, deps, []).index
  assert.ok(shown <= 6, 'shown ' + shown) // before the fix: 120
  assert.ok(recv.persistedCursor(s, recv.receiveCtx(s, deps), deps) <= 6)
})

test('M1: lying server, restart, payment at a high shown index stays visible, spendable and in the history set', async function () {
  const s = mkSession()
  await load(s)
  // an older build (or a wrong answer) already saved the cursor at 120 and showed that address
  recv.bumpCursor(s, recv.receiveCtx(s, deps), 120, deps)
  // restart: new session object, honest chain, payment arrives at index 120 (the "used" index even lags behind)
  const s2 = mkSession(s.id)
  fund(A(120), 4321, false)
  assert.equal(recv.candidateCursor(s2, deps), 120, 'candidates 0..120 although the chain knows nothing used')
  let f = await load(s2)
  assert.equal(f.complete, true)
  assert.equal(f.sats, 4321, 'payment at 120 is counted')
  assert.ok(f.sources.some(function (x) { return x.address === A(120) && x.path === BASE + '/0/120' }), 'and spendable')
  assert.ok(sweep.sessionAddresses(s2).indexOf(A(120)) >= 0, 'and part of the own history set')
  // once the index knows it, the address beyond the gap scan is found and the next shown address follows it
  L.used.add(A(120))
  f = await load(s2)
  assert.equal(f.receive.usedMax, 120)
  assert.equal(f.receiveShown.index, 121)
})

test('M1: a real use ahead of the shown address (other program, same seed) still moves on after its history confirms it', async function () {
  const s = mkSession()
  await load(s)
  L.used.add(A(5)) // used, history present
  let w = await recv.windowCheck(s, deps)
  assert.equal(w.index, 6)
  // a hit ahead without history does not count
  const s2 = mkSession()
  await load(s2)
  deps.hasHistory = async function () { return false }
  L.used.add(A(9))
  w = await recv.windowCheck(s2, deps)
  assert.equal(w.index, 6, 'stays at the confirmed range')
  deps.hasHistory = async function () { throw new Error('offline') }
  recv.clearConfirm()
  w = await recv.windowCheck(s2, deps)
  assert.equal(w.index, 6, 'an error never moves it')
})

test('M1: confirmAhead tries at most a few hits, highest first, and remembers failures for a while', async function () {
  recv.clearConfirm()
  const asked = []
  const c = await recv.confirmAhead([{ i: 3, a: 'a3' }, { i: 9, a: 'a9' }, { i: 7, a: 'a7' }, { i: 5, a: 'a5' }], async function (a) { asked.push(a); return a === 'a3' })
  assert.equal(c, -1); assert.deepEqual(asked, ['a9', 'a7', 'a5'])
  const again = []
  assert.equal(await recv.confirmAhead([{ i: 9, a: 'a9' }, { i: 3, a: 'a3' }], async function (a) { again.push(a); return true }), 3)
  assert.deepEqual(again, ['a3'], 'a9 failed a moment ago, not asked again')
  assert.equal(await recv.confirmAhead([{ i: 1, a: 'x' }], null), -1)
})

test('M1 offline signer: lying server moves one step per check; a stored shown index keeps counting; noteShown reports it', async function () {
  recv.offlineClear()
  const set = Array.from({ length: 40 }, function (_, i) { return A(200 + i) })
  const store = {}
  const notes = []
  const d = { isUsed: function (a) { return chain.addressesUsed(a, 'main') }, hasHistory: async function () { return false }, getPersisted: function (f) { return store[f] || 0 }, savePersisted: function (f, i) { if (i > (store[f] || 0)) store[f] = i }, noteShown: async function (i) { notes.push(i) } }
  lie = true
  let r
  for (let k = 0; k < 6; k++) r = await recv.offlineCheck(set, d)
  assert.ok(r.index <= 6, 'index ' + r.index)
  assert.equal(notes[notes.length - 1], r.index)
  // hits inside the range shown before (stored cursor) still count without history
  recv.offlineClear(); lie = false
  store[set[0]] = 15
  L.used.add(set[12])
  r = await recv.offlineCheck(set, d)
  assert.equal(r.index, 15)
})

test('N2: a balance run that started before a send never refills the 30-s reuse cache (generation counter)', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(src, /let fundsGen = 0/)
  assert.match(src, /const gen = fundsGen/)
  assert.match(src, /if \(gen === fundsGen\) fundsCache = /)
  assert.match(src, /fundsCache = null\n  fundsGen\+\+/)
  assert.match(src, /'\|' \+ fundsGen/, 'running fetches from before a send are not shared afterwards')
  assert.match(src, /hasHistory: function \(addr, net\)/)
  const off = fs.readFileSync(path.join(__dirname, '..', 'wallet-offline.cjs'), 'utf8')
  assert.match(off, /noteShown: s\.kind === 'account'/)
  assert.match(off, /hasHistory: function \(a\)/)
})
