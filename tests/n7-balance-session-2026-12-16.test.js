'use strict'
/** N7 (16.12.2026): lock/switch while a balance load runs – the new session must load itself,
 *  and the old load must not clear the new session's balanceBusy or write stale data. No network. */
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const { test } = require('node:test')
const assert = require('node:assert/strict')

const src = fs.readFileSync(path.join(__dirname, '..', 'renderer.js'), 'utf8')

function slice(from, to) {
  const a = src.indexOf(from)
  const b = src.indexOf(to, a)
  assert.ok(a >= 0 && b > a, 'missing ' + from)
  return src.slice(a, b)
}

function makeCtx() {
  const calls = { loads: [], writes: [], unknown: 0 }
  const pending = []
  const ctx = {
    calls, pending,
    session: null,
    lastLockedSats: 0, lastPriceOk: true, fundedN: 0, balShown: null, balRetryN: 0, balRetryTimer: null,
    api: {
      lockedSats: async () => 0,
      getBalance: (opt) => new Promise((resolve, reject) => { pending.push({ resolve, reject, id: ctx.session && ctx.session.id }) })
    },
    showReceiveInfo() {}, balanceLoadingUi() {},
    primeBalance: async () => {},
    balanceUnknownUi() { calls.unknown++ },
    errMsg: (e) => String(e),
    setBalStamp() {}, setBalanceUi(v) { calls.writes.push(v) }, setStatus() {},
    setRecvCur() {}, tf: () => '', updateSendSummary() {}, reloadTxLists() {},
    document: { getElementById: () => ({ textContent: '' }) },
    window: {}
  }
  vm.createContext(ctx)
  vm.runInContext(slice('var balanceBusy = null', '// 1.0.5: rotating receive address'), ctx)
  vm.runInContext(slice('async function refreshBalance(opts){', '// r5 (#12)'), ctx)
  return ctx
}
const tick = () => new Promise((r) => setImmediate(r))
async function settle() { for (let i = 0; i < 5; i++) await tick() }

test('N7: lock during load, unlock another wallet – B loads itself right away', async () => {
  const c = makeCtx()
  c.session = { id: 'A' }
  const pA = c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 1)
  // lock
  c.beginBalanceSession(); c.session = null
  // unlock B
  c.session = { id: 'B' }
  c.beginBalanceSession()
  const pB = c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 2, 'B starts its own load')
  assert.equal(c.pending[1].id, 'B')
  // old load of A finishes late
  c.pending[0].resolve({ complete: true, sats: 111, rows: [] })
  await pA.catch(() => {})
  await settle()
  assert.deepEqual(c.calls.writes, [], 'A must not write')
  // B still busy: a tick does not start a third load
  c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 2, 'old load must not clear B balanceBusy')
  c.pending[1].resolve({ complete: true, sats: 222, rows: [] })
  await pB
  assert.deepEqual(c.calls.writes, [222])
})

test('N7: lock and re-unlock the SAME wallet – old load writes nothing, new session loads', async () => {
  const c = makeCtx()
  c.session = { id: 'A' }
  const pA = c.refreshBalance()
  await settle()
  c.beginBalanceSession(); c.session = null
  c.session = { id: 'A' } // new session object, same wallet
  c.beginBalanceSession()
  const pB = c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 2)
  c.pending[0].resolve({ complete: true, sats: 5, rows: [] })
  await pA.catch(() => {})
  await settle()
  assert.deepEqual(c.calls.writes, [])
  c.pending[1].resolve({ complete: true, sats: 900, rows: [] })
  await pB
  assert.deepEqual(c.calls.writes, [900])
})

test('N7: old load failing late does not show "unknown" in the new session', async () => {
  const c = makeCtx()
  c.session = { id: 'A' }
  const pA = c.refreshBalance()
  await settle()
  c.beginBalanceSession(); c.session = null
  c.session = { id: 'B' }; c.beginBalanceSession()
  const pB = c.refreshBalance()
  await settle()
  c.pending[0].reject(new Error('offline'))
  await pA.catch(() => {})
  await settle()
  assert.equal(c.calls.unknown, 0)
  c.pending[1].resolve({ complete: true, sats: 7, rows: [] })
  await pB
})

test('N7: normal refresh still shares one running load', async () => {
  const c = makeCtx()
  c.session = { id: 'A' }
  const p1 = c.refreshBalance()
  await settle()
  const p2 = c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 1)
  c.pending[0].resolve({ complete: true, sats: 42, rows: [] })
  await Promise.all([p1, p2])
  assert.deepEqual(c.calls.writes, [42])
  const p3 = c.refreshBalance()
  await settle()
  assert.equal(c.pending.length, 2, 'after finishing, a new load starts')
  c.pending[1].resolve({ complete: true, sats: 43, rows: [] })
  await p3
})

test('N7: lock, logout and unlock start a new balance session', () => {
  const onLocked = src.slice(src.indexOf('api.onLocked(function(){'), src.indexOf('api.onLocked(function(){') + 1200)
  assert.match(onLocked, /beginBalanceSession\(\);/)
  const logout = slice('function logout(){', "document.getElementById('btnLogout')")
  assert.match(logout, /beginBalanceSession/)
  const unlock = src.slice(src.indexOf('session = await api.unlockWallet('), src.indexOf('session = await api.unlockWallet(') + 200)
  assert.match(unlock, /beginBalanceSession/)
})
