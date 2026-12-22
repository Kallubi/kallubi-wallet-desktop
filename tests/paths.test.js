'use strict'
/** r5 (K2): Pfad-Tabelle, Testvektoren (zwei unabhängige HD-Implementierungen), jeder Pfad wird gescannt. */
const { ABANDON } = require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { HD, Mnemonic } = require('@bsv/sdk')
const paths = require('../wallet-paths.cjs')
const derive = require('../wallet-derive.cjs')
const chain = require('../wallet-chain.cjs')
const sweep = require('../wallet-sweep.cjs')
const cfg = require('../wallet-config.cjs')

// Öffentliche Testvektoren (Seed „abandon ×11 about“, ohne Passphrase) – stehen auch in PFADE.md.
// m/44'/0'/0'/0/0 ist der offizielle BIP44-Vektor; die übrigen sind mit @scure/bip32 UND @bsv/sdk HD gleich errechnet.
const VECTORS = {
  "m/44'/0'/0'/0/0": '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA',
  "m/44'/236'/0'/0/0": '1K6LZdwpKT5XkEZo2T2kW197aMXYbYMc4f',
  kallubi: '189MEqJABnQTih5L5vdk2pKGmvALBdvgp6'
}

test('Tabelle: eindeutige IDs, gültige Pfade, jede Zeile mit Wallet-Namen und Quelle', () => {
  const ids = new Set()
  paths.TEMPLATES.forEach(function (t) {
    assert.ok(!ids.has(t.id), 'doppelte ID ' + t.id)
    ids.add(t.id)
    assert.ok(t.wallets && t.wallets.length > 3, 'Wallet-Name fehlt bei ' + t.id)
    assert.ok(t.src && t.src.length > 3, 'Quelle fehlt bei ' + t.id)
    if (t.kind === 'account') {
      assert.ok(paths.isPath(t.base), t.base)
      assert.ok(Array.isArray(t.chains) && t.chains.length >= 1)
    } else assert.ok(paths.isPath(t.path), t.path)
  })
})

test('Tabelle enthält alle geforderten Pfade (BIP44, 236, 145, m/0\', Centbee, Yours, Twetch, Kallubi)', () => {
  const plan = paths.scanPlan().map(function (x) { return x.path })
  ;["m/44'/0'/0'/0/i", "m/44'/0'/0'/1/i", "m/44'/236'/0'/0/i", "m/44'/236'/0'/1/i", "m/44'/236'/0'/2/i",
    "m/44'/236'/1'/0/i", "m/0'/236'/0'/0/i", "m/44'/145'/0'/0/i", "m/44'/145'/0'/1/i",
    "m/44'/0/0/i", "m/44'/0/1/i", "m/44'/0'/1'/0/i", "m/0'/0/i", "m/0'/1/i", 'm/0/i', 'm/1/i',
    'kallubi', "m/0'", "m/44'/0'/0'", "m/44'/236'/0'", "m/44'/0'/0'/0'/0'", "m/0'/0'/0'"].forEach(function (p) {
    assert.ok(plan.indexOf(p) >= 0, 'fehlt im Scan: ' + p)
  })
})

test('Alte Scan-Liste (r4 SCAN_PATHS) ist vollständig im neuen Scan enthalten', () => {
  const plan = paths.scanPlan()
  derive.SCAN_PATHS.forEach(function (p) {
    const covered = plan.some(function (x) {
      if (x.path === p) return true
      if (!/\/i$/.test(x.path)) return false
      const base = x.path.slice(0, -2)
      return p.indexOf(base + '/') === 0 && /^\d+$/.test(p.slice(base.length + 1)) && Number(p.slice(base.length + 1)) < cfg.GAP_RESTORE
    })
    assert.ok(covered, 'nicht abgedeckt: ' + p)
  })
})

test('Testvektoren: Desktop-Ableitung = öffentliche Werte', () => {
  Object.keys(VECTORS).forEach(function (p) {
    const mode = p === 'kallubi' ? 'kallubi' : 'bip44'
    assert.equal(derive.derive(ABANDON, '', 'main', mode, p).address, VECTORS[p], p)
  })
})

test('Jede Vorlage: @scure/bip32 (App) und @bsv/sdk HD (zweiter Rechenweg) ergeben dieselben Adressen', () => {
  const hd = HD.fromSeed(Mnemonic.fromString(ABANDON).toSeed(''))
  const hdPass = HD.fromSeed(Mnemonic.fromString(ABANDON).toSeed('1234'))
  paths.TEMPLATES.forEach(function (t) {
    const list = t.kind === 'single' ? [t.path] : t.chains.map(function (c) { return t.base + '/' + c + '/0' }).concat([t.base + '/0/7'])
    list.forEach(function (p) {
      if (p === 'kallubi') return
      const a = derive.derive(ABANDON, '', 'main', 'bip44', p).address
      assert.equal(a, hd.derive(p).privKey.toPublicKey().toAddress('mainnet'), p)
      // Centbee: PIN als Passphrase
      const b = derive.derive(ABANDON, '1234', 'main', 'bip44', p).address
      assert.equal(b, hdPass.derive(p).privKey.toPublicKey().toAddress('mainnet'), p + ' mit Passphrase')
      assert.notEqual(a, b)
    })
  })
})

test('receivePath: Konto → …/0/0, Einzelpfad → Pfad, Kallubi → kallubi', () => {
  assert.equal(paths.receivePath(paths.byId('bsv236')), "m/44'/236'/0'/0/0")
  assert.equal(paths.receivePath(paths.byId('twetch')), 'm/0/0')
  assert.equal(paths.receivePath(paths.byId('handcash1')), "m/0'")
  assert.equal(paths.receivePath(paths.byId('kallubi')), 'kallubi')
})

function withFakeChain (usedSet, fn) {
  const orig = { addressesUsed: chain.addressesUsed, balances: chain.balances }
  const asked = new Set()
  chain.addressesUsed = async function (addrs) {
    assert.ok(addrs.length <= cfg.WOC_BULK_MAX)
    const m = new Map()
    addrs.forEach(function (a) { asked.add(a); m.set(a, usedSet.has(a) ? 2 : 0) }) // r22: jede Adresse kommt zurück
    return m
  }
  chain.balances = async function (addrs) {
    const m = new Map()
    addrs.forEach(function (a) { m.set(a, 1000) })
    return m
  }
  return Promise.resolve(fn(asked)).finally(function () { Object.assign(chain, orig) })
}

test('HD-Scan: JEDER gelistete Pfad wird abgefragt (Gap 200, alle Ketten, alle Einzelpfade)', async () => {
  await withFakeChain(new Set(), async function (asked) {
    const r = await sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main' })
    assert.equal(r.gap, 200)
    assert.equal(r.best, null, 'nichts gefunden → keine Vorauswahl')
    paths.scanPlan().forEach(function (x) {
      if (paths.byId(x.id).seed === 'electrum') return // r23: BIP39-Seed → Electrum-Vorlage wird nicht gesucht (eigene Tests r23)
      const first = x.path.replace(/\/i$/, '/0')
      const last = x.path.replace(/\/i$/, '/199')
      const mode = x.path === 'kallubi' ? 'kallubi' : 'bip44'
      assert.ok(asked.has(derive.derive(ABANDON, '', 'main', mode, first).address), 'nicht abgefragt: ' + first)
      // r22: Haupt-Konten Gap 200, Zusatz-Konten und Kette 2 Gap 20 (gleiche Regel wie Android gapFor)
      if (/\/i$/.test(x.path)) {
        const g = paths.gapFor(paths.byId(x.id), Number(/\/(\d+)\/i$/.exec(x.path)[1]), 200)
        const lastG = x.path.replace(/\/i$/, '/' + (g - 1))
        assert.ok(asked.has(derive.derive(ABANDON, '', 'main', 'bip44', lastG).address), 'Gap ' + g + ' nicht erreicht: ' + lastG)
        if (g < 200) assert.ok(!asked.has(derive.derive(ABANDON, '', 'main', 'bip44', last).address), 'Zusatz-Konto zu tief gesucht: ' + last)
      }
    })
    assert.equal(r.templates.length, paths.TEMPLATES.filter(function (t) { return t.seed !== 'electrum' }).length)
  })
})

test('HD-Scan: Treffer pro Pfad mit Guthaben + Anzahl TX, Vorauswahl = Pfad mit Guthaben', async () => {
  const hit1 = derive.derive(ABANDON, '', 'main', 'bip44', "m/44'/236'/0'/0/150").address // nur mit Gap ≥ 200 zu finden
  const hit2 = derive.derive(ABANDON, '', 'main', 'bip44', "m/44'/236'/0'/2/0").address // RelayX-Ordinals-Kette
  await withFakeChain(new Set([hit1, hit2]), async function () {
    const r = await sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main', gap: 200 })
    const t = r.templates.find(function (x) { return x.id === 'bsv236' })
    assert.equal(t.hits.length, 2)
    assert.equal(t.txCount, 4)
    assert.equal(t.total, 2000)
    assert.equal(r.best, 'bsv236')
    assert.equal(t.receivePath, "m/44'/236'/0'/0/0")
  })
})

test('Tiefensuche: Treffer bei Index 400 nur mit 500 gefunden; Abbrechen stoppt den Scan', async () => {
  const deep = derive.derive(ABANDON, '', 'main', 'bip44', "m/44'/0'/0'/0/400").address
  await withFakeChain(new Set([deep]), async function () {
    const a = await sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main', gap: 200 })
    assert.equal(a.best, null)
    const b = await sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main', gap: 500 })
    assert.equal(b.best, 'bip44')
    let n = 0
    await assert.rejects(sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main', gap: 1000, shouldStop: function () { return ++n > 5 } }), /SCAN_CANCELLED/)
  })
  assert.throws(() => require('../wallet-scan.cjs').allowedGap(300), /Ungültige Suchtiefe/)
  assert.equal(require('../wallet-scan.cjs').allowedGap(200), 200)
  assert.equal(require('../wallet-scan.cjs').allowedGap(1000), 1000)
})

test('Fortschritt wird gemeldet (fertig = alle Vorlagen)', async () => {
  await withFakeChain(new Set(), async function () {
    let last = null
    await sweep.scanAllTemplates({ mnemonic: ABANDON, network: 'main', onProgress: function (i) { last = i } })
    assert.equal(last.done, last.total)
    assert.ok(last.checked >= 12 * 200) // r22: 12 Haupt-Ketten mit Gap 200, Zusatz-Konten mit 20
  })
})

test('rememberFound speichert nur Adressen, die wirklich aus dem Seed kommen', () => {
  const good = { path: "m/44'/236'/0'/0/150", address: derive.derive(ABANDON, '', 'main', 'bip44', "m/44'/236'/0'/0/150").address }
  const forged = { path: "m/44'/236'/0'/0/151", address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT' }
  const n = sweep.rememberFound('w_test_remember', { mnemonic: ABANDON, passphrase: '', network: 'main' }, [good, forged, { path: '../x', address: 'y' }])
  assert.equal(n, 1)
  const known = sweep.loadKnown('w_test_remember')
  assert.equal(known.length, 1)
  assert.equal(known[0].address, good.address)
  const addrs = sweep.sessionAddresses({ id: 'w_test_remember', address: 'X', network: 'main', mnemonic: ABANDON, passphrase: '' })
  assert.ok(addrs.indexOf(good.address) >= 0)
  assert.ok(addrs.indexOf(VECTORS.kallubi) >= 0)
})

test('BIP49/84 sind bewusst nicht in der Tabelle (BSV hat kein SegWit) und dokumentiert', () => {
  paths.TEMPLATES.forEach(function (t) { assert.ok(!/^m\/(49|84)'/.test(t.base || t.path)) })
  assert.ok(paths.NOT_APPLICABLE.some(function (x) { return /BIP49/.test(x.what) }))
})

test('Schnelle Scan-Ableitung = normale Ableitung (alle Vorlagen, mit/ohne Passphrase, Main/Test)', () => {
  ;[['', 'main'], ['1234', 'main'], ['', 'test']].forEach(function (c) {
    const f = sweep.fastAddressDeriver(ABANDON, c[0], c[1])
    paths.scanPlan().forEach(function (x) {
      ;[0, 1, 19, 150].forEach(function (i) {
        const pth = x.path.replace(/\/i$/, '/' + i)
        const mode = pth === 'kallubi' ? 'kallubi' : 'bip44'
        assert.equal(f(pth), derive.derive(ABANDON, c[0], c[1], mode, pth).address, pth)
      })
    })
  })
})

test('Android-Parität: Vektor-Datei tests/vectors/r5-path-vectors.json passt zur Desktop-Ableitung und deckt jede Vorlage ab', () => {
  const file = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'vectors', 'r5-path-vectors.json'), 'utf8'))
  const { data } = require('../scripts/make-path-vectors.js')
  assert.deepEqual(file, data, 'Vektor-Datei veraltet → node scripts/make-path-vectors.js --write')
  const ids = new Set(file.sets[0].rows.map(function (r) { return r.template }))
  paths.TEMPLATES.forEach(function (t) { assert.ok(ids.has(t.id), 'kein Vektor für ' + t.id) })
  const r = file.sets[0].rows
  assert.equal(r.find(function (x) { return x.path === "m/44'/0'/0'/0/0" }).address, VECTORS["m/44'/0'/0'/0/0"])
  assert.equal(r.find(function (x) { return x.path === "m/44'/236'/0'/0/0" }).address, VECTORS["m/44'/236'/0'/0/0"])
  // unabhängige Gegenprobe mit @bsv/sdk HD für einige Zeilen
  const { HD, Mnemonic } = require('@bsv/sdk')
  const root = HD.fromSeed(new Mnemonic().fromString(file.seed).toSeed())
  ;["m/0/0", "m/44'/145'/0'/1/199", "m/0'/236'/0'/0/1"].forEach(function (pp) {
    assert.equal(root.derive(pp).privKey.toAddress(), r.find(function (x) { return x.path === pp }).address, pp)
  })
})
