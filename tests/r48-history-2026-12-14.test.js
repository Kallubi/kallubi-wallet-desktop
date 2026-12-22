'use strict'
/**
 * 1.0.5 (14.12.): history shows outgoing transactions right away - also before the first balance load, after a restart,
 * after a restore and right after a send. Pattern from a real report: payments arrive on ROTATED receive addresses,
 * sends spend only CHANGE-chain addresses and put their change on the next change address (no receive address involved).
 * Plus: CSV export (Android columns) and the hidden Offline-Signer pairing. No network: simulated ledger.
 */
const { ABANDON } = require('./_helpers')
const fs = require('fs')
const os = require('os')
const path = require('path')
const vm = require('vm')
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { Transaction, P2PKH, UnlockingScript } = require('@bsv/sdk')
const derive = require('../wallet-derive.cjs')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const sweep = require('../wallet-sweep.cjs')
const pending = require('../wallet-pending.cjs')
const changeMod = require('../wallet-change.cjs')
const recv = require('../wallet-receive.cjs')
const udMod = require('../wallet-userdata.cjs')
const hist = require('../wallet-history.cjs')
const ROOT = path.join(__dirname, '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

const BASE = "m/44'/0'/0'"
const A = (p) => derive.deriveBip32(ABANDON, '', p, 'main').address
const R = (i) => A(BASE + '/0/' + i)
const C = (i) => A(BASE + '/1/' + i)
const OTHER = '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2' // someone else

/* ledger: txs with real raw hex; history per address = every tx that pays to it or spends from it (also unconfirmed, like the node) */
function ledger () {
  const L = { txs: [], raws: new Map(), heights: new Map(), times: new Map() }
  L.add = function (inputs, outputs, height) {
    const t = new Transaction()
    inputs.forEach(function (i) { t.addInput({ sourceTXID: i.txid, sourceOutputIndex: i.vout, unlockingScript: new UnlockingScript(), sequence: 0xffffffff }) })
    outputs.forEach(function (o) { t.addOutput({ satoshis: o.sats, lockingScript: new P2PKH().lock(o.address) }) })
    const id = t.id('hex')
    L.raws.set(id, t.toHex()); L.heights.set(id, height || 0); if (height) L.times.set(id, 1797000000 + height)
    L.txs.push({ id: id, inputs: inputs, outputs: outputs })
    return id
  }
  L.touches = function (tx, a) {
    if (tx.outputs.some(function (o) { return o.address === a })) return true
    return tx.inputs.some(function (i) { const p = L.txs.find(function (x) { return x.id === i.txid }); return p && p.outputs[i.vout] && p.outputs[i.vout].address === a })
  }
  L.install = function () {
    L.asked = []
    chain.historyBulk = async function (addrs) {
      L.asked.push(addrs.slice())
      const m = new Map()
      addrs.forEach(function (a) { m.set(a, { items: L.txs.filter(function (t) { return L.touches(t, a) }).map(function (t) { return { txid: t.id, height: L.heights.get(t.id) } }), truncated: false }) })
      return m
    }
    chain.history = async function () { throw new Error('not used') }
    chain.addressesUsed = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, L.txs.some(function (t) { return L.touches(t, a) }) ? 1 : 0) }); return m }
    chain.rawTx = async function (id) { if (!L.raws.has(id)) throw new Error('Quell-Transaktion nicht gefunden'); return L.raws.get(id) }
    chain.txTime = async function (id) { return L.times.get(id) || null }
  }
  return L
}
function mkSession (id, extra) {
  const d = derive.deriveBip32(ABANDON, '', BASE + '/0/0', 'main')
  return Object.assign({ id: id || ('w_r48_' + Math.random().toString(36).slice(2)), address: d.address, priv: d.priv, network: 'main', mnemonic: ABANDON, passphrase: '', derivationMode: 'bip44', derivationPath: BASE + '/0/0', hd: null, dataKey: udMod.masterKey({ mnemonic: ABANDON, passphrase: '' }) }, extra || {})
}
let dir, deps, L
function newDeps () {
  const ud = udMod.createStore({ dir: dir, isValidAddress: function (a) { return core.isValidAddress(a, 'main') } })
  return { userdata: ud, isUsed: function (a, n) { return chain.addressesUsed(a, n) }, hasHistory: async function () { return true }, hasPending: function (a, n) { return pending.hasPending(a, n) }, addrDeriver: function (m, pp, n) { return sweep.fastAddressDeriver(m, pp, n) }, rederive: function (m, pp, x, n) { return derive.deriveBip32(m, pp, x, n).address } }
}
function hdeps () { return { sessionAddresses: sweep.sessionAddresses, recvMod: recv, changeMod: changeMod, changeDeps: deps } }
beforeEach(function () {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r48-'))
  deps = newDeps()
  L = ledger(); L.install()
  hist.clearLocal()
})

/* the reported pattern: 2 payments to rotated receive addresses 3 and 4, then sends that spend change only */
function reportedPattern (s) {
  const f1 = L.add([{ txid: 'aa'.repeat(32), vout: 0 }], [{ address: R(0), sats: 9000 }], 900) // first deposit (receive 0)
  const s0 = L.add([{ txid: f1, vout: 0 }], [{ address: OTHER, sats: 1000 }, { address: C(0), sats: 7820 }], 901) // send: change /1/0
  const s1 = L.add([{ txid: s0, vout: 1 }], [{ address: OTHER, sats: 1000 }, { address: C(1), sats: 6730 }], 0) // send: spends change only, change /1/1
  const s2 = L.add([{ txid: s1, vout: 1 }], [{ address: OTHER, sats: 1000 }, { address: C(2), sats: 5640 }], 0) // send: spends change only, change /1/2
  const in1 = L.add([{ txid: 'bb'.repeat(32), vout: 1 }], [{ address: R(3), sats: 1000 }, { address: OTHER, sats: 500000 }], 0) // incoming, rotated receive 3
  const in2 = L.add([{ txid: 'cc'.repeat(32), vout: 1 }], [{ address: R(4), sats: 1000 }, { address: OTHER, sats: 500000 }], 0) // incoming, rotated receive 4
  // what the app saved while sending/receiving: change counter 3 (encrypted), receive cursor 5
  const cx = changeMod.chainCtx(s, deps); changeMod.bump(s, cx, 3, deps)
  const rc = recv.receiveCtx(s, deps); recv.bumpCursor(s, rc, 5, deps)
  return { f1, s0, s1, s2, in1, in2 }
}

test('history directly after unlock, BEFORE the first balance load, has the change-only sends (old address set did not)', async function () {
  const s = mkSession()
  const ids = reportedPattern(s)
  const fresh = mkSession(s.id) // unlocked again: no changeAddrs/receiveAddrs yet (balance still loading)
  const old = await hist.historyAll(sweep.sessionAddresses(fresh), 'main', 50)
  assert.ok(!old.some(function (h) { return h.txid === ids.s1 || h.txid === ids.s2 }), 'old path misses the sends (the bug)')
  const list = await hist.historyAll(hist.historyAddresses(fresh, hdeps()), 'main', 50)
  const got = list.map(function (h) { return h.txid })
  ;[ids.s0, ids.s1, ids.s2, ids.in1, ids.in2, ids.f1].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, 'missing ' + id.slice(0, 8)) })
  assert.equal(list[0].height, 0) // unconfirmed first
})

test('history after a restart (new session object, saved counters + cache) has every send and payment', async function () {
  const s = mkSession()
  const ids = reportedPattern(s)
  deps = newDeps() // new process: stores re-opened from disk
  const s2 = mkSession(s.id)
  const addrs = hist.historyAddresses(s2, hdeps())
  ;[C(0), C(1), C(2), C(3), R(3), R(4), R(5)].forEach(function (a) { assert.ok(addrs.indexOf(a) >= 0) })
  const got = (await hist.historyAll(addrs, 'main', 50)).map(function (h) { return h.txid })
  ;[ids.s1, ids.s2, ids.in1, ids.in2].forEach(function (id) { assert.ok(got.indexOf(id) >= 0) })
})

test('history after a restore (fresh device: no counter, no cursor) still covers the first 20 of both chains', async function () {
  const s = mkSession()
  const ids = reportedPattern(s)
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r48-restore-')); deps = newDeps()
  const r = mkSession() // other id, nothing saved
  const addrs = hist.historyAddresses(r, hdeps())
  for (let i = 0; i < 20; i++) { assert.ok(addrs.indexOf(R(i)) >= 0, 'receive ' + i); assert.ok(addrs.indexOf(C(i)) >= 0, 'change ' + i) }
  assert.ok(addrs.length <= hist.HIST_ADDR_CAP)
  const got = (await hist.historyAll(addrs, 'main', 50)).map(function (h) { return h.txid })
  ;[ids.s0, ids.s1, ids.s2, ids.in1, ids.in2].forEach(function (id) { assert.ok(got.indexOf(id) >= 0) })
})

test('an outgoing tx touching ONLY change addresses: direction out, amount to others, fee, change (Android values)', async function () {
  const s = mkSession()
  const ids = reportedPattern(s)
  const d = await hist.txDetail(ids.s2, hist.historyAddresses(mkSession(s.id), hdeps()), 'main')
  assert.equal(d.direction, 'out')
  assert.equal(d.value, 1000)
  assert.equal(d.change, 5640)
  assert.equal(d.fee, 6730 - 1000 - 5640)
  assert.equal(d.feeAny, 90)
  assert.equal(d.net, -(1000 + 90))
  const din = await hist.txDetail(ids.in1, hist.historyAddresses(mkSession(s.id), hdeps()), 'main')
  assert.equal(din.direction, 'in'); assert.equal(din.value, 1000); assert.equal(din.change, null)
})

test('history right after a send WITHOUT restart: local entry at once (unconfirmed), dropped once the node lists it', async function () {
  const s = mkSession()
  const ids = reportedPattern(s)
  // a new send the node does not list yet
  const t = new Transaction()
  t.addInput({ sourceTXID: ids.s2, sourceOutputIndex: 1, unlockingScript: new UnlockingScript(), sequence: 0xffffffff })
  t.addOutput({ satoshis: 1000, lockingScript: new P2PKH().lock(OTHER) }); t.addOutput({ satoshis: 4550, lockingScript: new P2PKH().lock(C(3)) })
  const id = t.id('hex')
  assert.equal(hist.noteSent({ txid: id, raw: t.toHex(), network: 'main', addresses: [C(2), C(3)] }), true)
  const addrs = hist.historyAddresses(mkSession(s.id), hdeps())
  let list = await hist.historyAll(addrs, 'main', 50)
  const loc = list.find(function (h) { return h.txid === id })
  assert.ok(loc && loc.local === true && loc.height === 0 && loc.time > 0)
  assert.equal(list[0].txid, id) // just sent = on top
  // amounts for the local entry come from the saved raw tx (node does not know it yet)
  const d = await hist.txDetail(id, addrs, 'main')
  assert.equal(d.direction, 'out'); assert.equal(d.value, 1000); assert.equal(d.change, 4550); assert.ok(d.time > 0)
  // not shown for another wallet
  assert.equal((await hist.historyAll([R(0)], 'main', 50)).some(function (h) { return h.txid === id }), false)
  // the node now lists it: exactly one entry, from the node
  L.raws.set(id, t.toHex()); L.heights.set(id, 0); L.txs.push({ id: id, inputs: [{ txid: ids.s2, vout: 1 }], outputs: [{ address: OTHER, sats: 1000 }, { address: C(3), sats: 4550 }] })
  list = await hist.historyAll(addrs, 'main', 50)
  const same = list.filter(function (h) { return h.txid === id })
  assert.equal(same.length, 1); assert.equal(same[0].local, undefined)
  assert.equal(hist.localEntries(addrs, 'main').length, 0)
  // invalid notes are ignored
  assert.equal(hist.noteSent({ txid: 'xyz' }), false)
})

test('main + renderer wiring: history uses the seed-derived set, send notes the tx, lists reload after balance + send', function () {
  const m = read('main.js')
  assert.match(m, /function historyAddrs \(s\)[\s\S]*historyMod\.historyAddresses\(/)
  assert.match(m, /'chain:history'[\s\S]{0,200}historyAll\(historyAddrs\(session\)/)
  assert.match(m, /'chain:txDetail'[\s\S]{0,200}txDetail\(V\.hex64\(p\.txid\), historyAddrs\(session\)/)
  assert.ok(!/sessionAddresses\(session\)\.slice\(0, 200\)/.test(m))
  assert.match(m, /noteChange\(\)[^\n]*\n[\s\S]{0,300}historyMod\.noteSent\(/)
  const r = read('renderer.js')
  assert.match(r, /function reloadTxLists\(force\)/)
  assert.match(r, /updateSendSummary\(\)\n\s*reloadTxLists\(false\)/)
  assert.match(r, /reloadTxLists\(true\)[^\n]*\n\s*refreshBalance\(\)/)
})

test('CSV: same header/columns as Android, strict rows, nothing else in the file', function () {
  assert.equal(hist.CSV_HEADER, 'date,direction,amount_bsv,fee_bsv,change_bsv,txid,height')
  assert.match(read('../android/src/app/(tabs)/history.tsx'), /const head = 'date,direction,amount_bsv,fee_bsv,change_bsv,txid,height';/)
  const tx = 'ab'.repeat(32)
  const csv = hist.csvFromRows([
    { date: '2026-12-14T18:30:00.000Z', direction: 'out', amount_bsv: '0.00001000', fee_bsv: '0.00000090', change_bsv: '0.00005640', txid: tx, height: 0, extra: 'IGNORED,secret' },
    { date: '', direction: 'in', amount_bsv: '0.00001000', fee_bsv: '', change_bsv: '', txid: tx.toUpperCase(), height: 979801 }
  ])
  const lines = csv.split('\n')
  assert.equal(lines.length, 3)
  assert.equal(lines[1], '2026-12-14T18:30:00.000Z,out,0.00001000,0.00000090,0.00005640,' + tx + ',0')
  assert.equal(lines[2], ',in,0.00001000,,,' + tx + ',979801')
  assert.ok(!/IGNORED|secret/.test(csv))
  lines.forEach(function (l) { assert.equal(l.split(',').length, 7) })
  const bad = [{ txid: 'zz' }, { txid: tx, direction: 'evil' }, { txid: tx, date: '=cmd()' }, { txid: tx, amount_bsv: '1e5' }, { txid: tx, height: -1 }, { txid: tx, amount_bsv: '0.1,2' }]
  bad.forEach(function (b) { assert.throws(function () { hist.csvFromRows([b]) }, /CSV_INVALID/) })
  assert.throws(function () { hist.csvFromRows(new Array(501).fill({ txid: tx })) }, /CSV_INVALID/)
  assert.equal(hist.csvFromRows([]), hist.CSV_HEADER)
})

test('CSV + date filter in the history screen follow the Android rules (no time → only without range, whole days)', function () {
  const u = read('ui-r5.js')
  assert.match(u, /if \(!time\) return !histFilter\.from && !histFilter\.to/)
  assert.match(u, /Date\.parse\(histFilter\.from \+ 'T00:00:00'\)/)
  assert.match(u, /Date\.parse\(histFilter\.to \+ 'T23:59:59'\)/)
  assert.match(u, /histFilter\.dir === 'in' && dir !== 'in'/)
  assert.match(u, /histFilter\.dir === 'out' && dir !== 'out'/)
  assert.match(u, /new Date\(time \* 1000\)\.toISOString\(\)/)
  assert.match(u, /\(Number\(v\) \/ 1e8\)\.toFixed\(8\)/)
  assert.match(u, /api\.exportHistoryCsv\(\{ rows: rows \}\)/)
  assert.match(read('preload.js'), /exportHistoryCsv: function \(opts\) \{ return call\('history:exportCsv', opts\) \}/)
  // texts DE + EN
  ;['histAll', 'histFIn', 'histFOut', 'histRange', 'histCsv', 'histCsvSaved', 'histNoMatch', 'histCsvBusy'].forEach(function (k) { assert.equal((u.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k) })
  // the filter logic itself, run like the window does
  const passes = function (f, h) { const time = h.time; if (f.dir === 'in' && h.dir !== 'in') return false; if (f.dir === 'out' && h.dir !== 'out') return false; if (!time) return !f.from && !f.to; const ms = time * 1000; const a = f.from ? Date.parse(f.from + 'T00:00:00') : 0; const b = f.to ? Date.parse(f.to + 'T23:59:59') : 0; if (a && ms < a) return false; if (b && ms > b) return false; return true }
  const day = Date.parse('2026-12-14T12:00:00') / 1000
  assert.equal(passes({ dir: 'all', from: '2026-12-14', to: '2026-12-14' }, { dir: 'out', time: day }), true)
  assert.equal(passes({ dir: 'all', from: '2026-12-15', to: '' }, { dir: 'out', time: day }), false)
  assert.equal(passes({ dir: 'all', from: '2026-12-01', to: '' }, { dir: 'in' }), false)
  assert.equal(passes({ dir: 'all', from: '', to: '' }, { dir: 'in' }), true)
  assert.equal(passes({ dir: 'out', from: '', to: '' }, { dir: 'self', time: day }), false)
})

function loadOfflineUi (status, net) {
  const mk = () => ({ classList: { add () {}, remove () {}, toggle () {}, contains: () => false }, appendChild () {}, setAttribute () {}, removeAttribute () {}, querySelector: () => ({ setAttribute () {}, textContent: '' }), cloneNode () { return mk() }, addEventListener () {}, parentNode: { insertBefore () {}, classList: { toggle () {} } } })
  const strings = {}; vm.runInNewContext(read('offline-strings.js'), { window: strings })
  const win = { kallubi: { offlineStatus: async function () { return status } }, OFFLINE_STRINGS: strings.OFFLINE_STRINGS }
  const doc = { getElementById: (id) => (id === 'icProto' ? mk() : null), createElement: mk, querySelector: () => null, addEventListener () {}, body: mk() }
  vm.runInNewContext(read('ui-offline.js'), { window: win, document: doc, lang: 'en', network: net, setNetwork () {}, applyI18n () {}, BigInt, String, Math, Array, JSON, Date, Object, Promise })
  return win
}

test('Offline-Signer pairing hidden: build switch off, no entry (start screen, More menu), open() does nothing', async function () {
  assert.equal(require('../wallet-config.cjs').OFFLINE_SIGNER_UI, false)
  const m = read('main.js')
  assert.match(m, /const ui = cfg\.OFFLINE_SIGNER_UI === true \|\| \(!app\.isPackaged && process\.env\.KALLUBI_OFFLINE_UI === '1'\)/)
  for (const net of ['test', 'main']) {
    const w = loadOfflineUi({ mainnetEnabled: true }, net) // no ui flag (packaged app)
    await new Promise(function (r) { setTimeout(r, 5) })
    assert.equal(w.__offlineAvailable(), false, net)
    const w2 = loadOfflineUi({ ui: true, mainnetEnabled: true }, net) // switch on: same as before
    await new Promise(function (r) { setTimeout(r, 5) })
    assert.equal(w2.__offlineAvailable(), true, net)
  }
  assert.match(read('ui-offline.js'), /function open \(from\) \{\n\s*if \(!root \|\| uiOn !== true\) return/)
  assert.match(read('ui-r7.js'), /window\.__offlineAvailable === 'function' && window\.__offlineAvailable\(\) \? \[\{ id: 'offline'/)
  // the shared offline bundle is untouched by this switch
  assert.ok(!/OFFLINE_SIGNER_UI/.test(read('wallet-offline.cjs')))
  // Android: same switch, default off, route guarded
  const f = read('../android/src/config/features.ts')
  assert.match(f, /OFFLINE: process\.env\.EXPO_PUBLIC_KALLUBI_OFFLINE === '1'/)
  assert.match(read('../android/src/app/offline.tsx'), /if \(!offlineEnabled\(\)\) return <Redirect href="\/" \/>/)
})
