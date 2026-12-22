'use strict'
/** N10: the shown receive address moves on only when the history confirms the "used" answer. No network. */
const { ABANDON } = require('./_helpers')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const derive = require('../wallet-derive.cjs')
const recv = require('../wallet-receive.cjs')
const udMod = require('../wallet-userdata.cjs')

const BASE = "m/44'/0'/0'"
const A = (i) => derive.deriveBip32(ABANDON, '', BASE + '/0/' + i, 'main').address

let lie, hist, deps, ud
beforeEach(function () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'n10-'))
  ud = udMod.createStore({ dir: dir, isValidAddress: function (a) { return true } })
  lie = false
  hist = new Set()
  deps = {
    userdata: ud,
    isUsed: async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, (lie || hist.has(a)) ? 1 : 0) }); return m },
    hasHistory: async function (a) { return hist.has(a) },
    addrDeriver: function (m, p, n) { return require('../wallet-sweep.cjs').fastAddressDeriver(m, p, n) }
  }
  recv.clearConfirm()
  recv.offlineClear()
})

function session () {
  const d = derive.deriveBip32(ABANDON, '', BASE + '/0/0', 'main')
  return { id: 'w_n10_' + Math.random().toString(36).slice(2), address: d.address, priv: d.priv, network: 'main', mnemonic: ABANDON, passphrase: '', derivationMode: 'bip44', derivationPath: BASE + '/0/0', hd: null, dataKey: udMod.masterKey({ mnemonic: ABANDON, passphrase: '' }) }
}

test('N10: lying "used" without history does not move the shown address', async function () {
  const s = session()
  lie = true
  for (let k = 0; k < 6; k++) await recv.windowCheck(s, deps)
  assert.equal(recv.currentLocal(s, deps, []).index, 0)
})

test('N10: a real history entry on the shown address still moves on', async function () {
  const s = session()
  hist.add(A(0))
  const r = await recv.windowCheck(s, deps)
  assert.equal(r.index, 1)
})

test('N10 offline: lying "used" without history stays; real history moves on', async function () {
  const set = Array.from({ length: 40 }, (_, i) => A(300 + i))
  let saved = 0
  const d = {
    isUsed: async (w) => new Map(w.map((x) => [x, (lie || hist.has(x)) ? 1 : 0])),
    hasHistory: async (x) => hist.has(x),
    getPersisted: () => saved,
    savePersisted: (_f, i) => { saved = i }
  }
  lie = true
  let r = await recv.offlineCheck(set, d)
  for (let k = 0; k < 6; k++) r = await recv.offlineCheck(set, d)
  assert.equal(r.index, 0)
  lie = false
  hist.add(set[0])
  r = await recv.offlineCheck(set, d)
  assert.equal(r.index, 1)
})


// F3 (16.12.): the balance-load gap scan alone never moves the shown address – confirmFunds asks the history first
test('F3: balance-load scan hits without history do not move the shown address', async function () {
  const s = session()
  const hits = Array.from({ length: 30 }, (_, i) => ({ i: i, a: A(i) }))
  const f = { complete: true, receive: { base: BASE, usedMax: 29, kallubiUsed: false, hits: hits } }
  let asked = 0
  const d2 = Object.assign({}, deps, { hasHistory: async function (a) { asked++; return hist.has(a) } })
  await recv.confirmFunds(s, f, d2)
  assert.equal(f.receive.usedMax, -1)
  assert.ok(asked <= recv.CONFIRM_TRIES, 'asked ' + asked)
  assert.equal(recv.afterFunds(s, f, d2).index, 0)
})

test('F3: a confirmed highest scan hit moves the address with one history request', async function () {
  const s = session()
  for (let i = 0; i <= 45; i++) hist.add(A(i))
  const hits = Array.from({ length: 46 }, (_, i) => ({ i: i, a: A(i) }))
  const f = { complete: true, receive: { base: BASE, usedMax: 45, kallubiUsed: false, hits: hits } }
  let asked = 0
  const d2 = Object.assign({}, deps, { hasHistory: async function (a) { asked++; return hist.has(a) } })
  await recv.confirmFunds(s, f, d2)
  assert.equal(f.receive.usedMax, 45)
  assert.equal(asked, 1)
  assert.equal(recv.afterFunds(s, f, d2).index, 46)
})

test('F3: top hit fake, lower hit real → stops at the real one', async function () {
  const s = session()
  for (let i = 0; i <= 4; i++) hist.add(A(i))
  const hits = [0, 1, 2, 3, 4, 7].map((i) => ({ i: i, a: A(i) }))
  const f = { complete: true, receive: { base: BASE, usedMax: 7, kallubiUsed: false, hits: hits } }
  await recv.confirmFunds(s, f, deps)
  assert.equal(f.receive.usedMax, 4)
  assert.equal(recv.afterFunds(s, f, deps).index, 5)
})

test('F3: history request fails → address stays (no move, no throw)', async function () {
  const s = session()
  const f = { complete: true, receive: { base: BASE, usedMax: 3, kallubiUsed: false, hits: [0, 1, 2, 3].map((i) => ({ i: i, a: A(i) })) } }
  const d2 = Object.assign({}, deps, { hasHistory: async function () { throw new Error('offline') } })
  await recv.confirmFunds(s, f, d2)
  assert.equal(f.receive.usedMax, -1)
})

test('F3: main.js confirms scan hits before afterFunds', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(src, /await recvMod\.confirmFunds\(sess, f, changeDeps\)/)
})

