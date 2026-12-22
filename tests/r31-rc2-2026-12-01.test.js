'use strict'
// RC2 1.0.4 (1.12.2026): Regressionstests zu den Funden der andersartigen Prüfung RC1 (ANDERSARTIGE-PRUEFUNG-RC1.md).
// Jeder Fall stammt aus dem Angreifer-/Fuzz-Harness (/workspace/andersartige-pruefung-rc1/h/attack-desktop.cjs).
// Nur 127.0.0.1-Gegenstelle, Testnet, zufällige Schlüssel im Speicher – nichts geht ins Netz.
const { start, W } = require('./_rc2-fakeworld.cjs') // ZUERST (merkt sich das echte fetch, nur für 127.0.0.1)
require('./_helpers')
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const sdk = require('@bsv/sdk')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const nodeMod = require('../wallet-node.cjs')
const swap = require('../wallet-swap.cjs')
const guard = require('../wallet-guard.cjs')
const KH = require('../ui-helpers.js')
const ROOT = path.join(__dirname, '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
function errLoad (lang) {
  const ctx = { lang }
  vm.createContext(ctx)
  vm.runInContext(read('i18n-errors.js'), ctx)
  return (msg) => vm.runInContext('errMsg(new Error(' + JSON.stringify(msg) + '))', ctx)
}

const priv = sdk.PrivateKey.fromRandom()
const addr = priv.toPublicKey().toAddress('testnet')
const other = sdk.PrivateKey.fromRandom().toPublicKey().toAddress('testnet')
const dest = sdk.PrivateKey.fromRandom().toPublicKey().toAddress('testnet')
function fund (to, sats) { const t = new sdk.Transaction(); t.addInput({ sourceTXID: sdk.Utils.toHex(sdk.Random(32)), sourceOutputIndex: 0, unlockingScript: new sdk.UnlockingScript(), sequence: 0xffffffff }); t.addOutput({ satoshis: sats, lockingScript: new sdk.P2PKH().lock(to) }); return t }
const src = fund(addr, 100000); const srcId = src.id('hex'); W.raw.set(srcId, src.toHex())
W.our.add(addr); W.utxos.set(addr, [{ tx_hash: srcId, tx_pos: 0, value: 100000 }])
let world = null
test.before(async () => { world = await start() })
test.afterEach(() => { W.override = null })

// ---------- H1 ----------
test('RC2 H1: HTTP 200 OHNE unsere txid (HTML/leer/JSON-Fehler) ist KEIN „gesendet“, sondern unklar', async () => {
  const txid = 'ab'.repeat(32)
  for (const body of ['<html><body>Bitte warten …</body></html>', '', '{"error":"Missing inputs"}', 'OK']) {
    assert.strictEqual(core.classifyBroadcastReply(true, 200, body, txid), 'uncertain', JSON.stringify(body))
  }
  assert.strictEqual(core.classifyBroadcastReply(true, 200, JSON.stringify(txid), txid), 'accepted')
  assert.strictEqual(core.classifyBroadcastReply(true, 200, JSON.stringify('cd'.repeat(32)), txid), 'mismatch')
  assert.strictEqual(core.classifyBroadcastReply(true, 200, 'txn-already-known', txid), 'accepted')
  assert.strictEqual(core.classifyBroadcastReply(false, 400, 'transaction already in the mempool', txid), 'accepted')
  assert.strictEqual(core.classifyBroadcastReply(false, 400, 'mandatory-script-verify-flag-failed', txid), 'rejected')
})

test('RC2 H1: Harness-Fall – broadcastRaw mit 200-HTML / 200-leer / 200-JSON-Fehler → Fehler „unklar“, nie Erfolg', async () => {
  const prep = await core.prepareSend({ priv, fromAddr: addr, network: 'test', recipients: [{ address: dest, satoshis: 5000 }] })
  const cases = { html200: { body: '<html><body>Bitte warten …</body></html>', headers: { 'content-type': 'text/html' } }, leer200: { body: '' }, 'json-fehler-200': { body: { error: 'Missing inputs' } } }
  for (const [k, r] of Object.entries(cases)) {
    W.override = (h, p) => (p.endsWith('/tx/raw') ? r : null)
    await assert.rejects(core.broadcastRaw(prep.raw, 'test', prep.txid), (e) => e.uncertain === true && /Broadcast unklar/.test(e.message), k)
  }
  W.override = (h, p) => (p.endsWith('/tx/raw') ? { body: JSON.stringify(prep.txid) } : null)
  const ok = await core.broadcastRaw(prep.raw, 'test', prep.txid)
  assert.strictEqual(ok.txid, prep.txid)
  // unklar → Nachprüfung im Netz: TX unbekannt → BROADCAST_UNCLEAR (nie „gesendet“)
  await assert.rejects(core.resolveUncertainBroadcast(prep.txid, 'test', { waitMs: 0 }), (e) => e.code === 'BROADCAST_UNCLEAR')
})

// ---------- M2 ----------
test('RC2 M2: Kurs 0,000000001 / 1e12 abgewiesen; widersprechende Quellen → „Kurs unsicher“; übereinstimmend → bestätigt', async () => {
  const cg = (eur, usd) => (h, p) => (h === 'api.coingecko.com' ? { body: { 'bitcoin-cash-sv': { eur, usd } } } : (p.includes('/exchangerate') ? { body: { rate: -1 } } : null))
  W.override = cg(1e-9, 1e-9); await assert.rejects(chain.price(), /Kurs unbekannt/)
  W.override = cg(1e12, 1e12); await assert.rejects(chain.price(), /Kurs unbekannt/)
  W.override = (h, p) => (h === 'api.coingecko.com' ? { body: { 'bitcoin-cash-sv': { eur: 40, usd: 45 } } } : (p.includes('/exchangerate') ? { body: { rate: 4.5 } } : null))
  await assert.rejects(chain.price(), /Kurs unsicher/)
  W.override = null
  const ok = await chain.price()
  assert.strictEqual(ok.checked, true); assert.strictEqual(ok.usd ?? ok.USD, 45)
  W.override = (h) => (h === 'api.coingecko.com' ? { status: 500, body: 'x' } : null)
  const one = await chain.price()
  assert.strictEqual(one.checked, false, 'nur eine Quelle → nicht bestätigt (keine Fiat-Eingabe)')
  assert.strictEqual(KH.usableRate(1e-9), false); assert.strictEqual(KH.usableRate(0.49), false); assert.strictEqual(KH.usableRate(1e6 + 1), false); assert.strictEqual(KH.usableRate(45), true)
  const r = read('renderer.js')
  assert.match(r, /if \(!priceChecked\) return null/, 'Fiat-Eingabe nur mit bestätigtem Kurs')
})

// ---------- M3 ----------
test('RC2 M3: Saldo-Feld als Text/true/[5]/null/fehlt/0x10/doppelt-widersprüchlich → „unbekannt“ (Fehler), nie eine Zahl', async () => {
  const bal = () => chain.balances([addr], 'test').then((m) => m.get(addr))
  const cases = { text: [{ address: addr, confirmed: '100' }], exponent: [{ address: addr, confirmed: '1e5' }], hex: [{ address: addr, confirmed: '0x10' }], true: [{ address: addr, confirmed: true }], array: [{ address: addr, confirmed: [5] }], null: [{ address: addr, confirmed: null, balance: null }], fehlt: [{ address: addr }], 'doppelt-widerspruch': [{ address: addr, confirmed: 5 }, { address: addr, confirmed: 7 }] }
  for (const [k, body] of Object.entries(cases)) {
    W.override = (h, p) => (p.includes('/confirmed/balance') && !p.includes('unconfirmed') ? { body } : null)
    await assert.rejects(bal(), Error, k)
  }
  W.override = null
  const ok = await bal()
  assert.strictEqual(typeof ok === 'object' ? ok.confirmed : ok, 100000)
  for (const v of ['100', true, [5], null, undefined, '0x10']) assert.throws(() => chain.num(v), /Unerwartete Antwort/, JSON.stringify(v))
  assert.strictEqual(chain.num(5), 5)
})

// ---------- M5 ----------
test('RC2 M5: Swap-Antwort 200 MB ohne Länge → abgewiesen, ohne den ganzen Text in den Speicher zu laden', async () => {
  const cl = swap.createClient(swap.DEFAULT_BASE)
  W.override = (h) => (h === 'swap.kallubi-bsv-explorer.de' ? { stream: 200 << 20 } : null)
  if (global.gc) global.gc()
  const m0 = process.memoryUsage().rss
  await assert.rejects(cl.quote('btc', 'bsv', '0.01'), /zu groß|too large/i)
  const grow = (process.memoryUsage().rss - m0) / 1e6
  assert.ok(grow < 120, 'Speicher wuchs um ' + Math.round(grow) + ' MB (RC1: ca. 640 MB)')
  assert.ok(W.log.filter((l) => l.includes('swap.kallubi')).length >= 1)
})

test('RC2 M5: Umleitung auf einen anderen Host wird abgelehnt (Saldo + Swap)', async () => {
  W.override = (h, p) => (h === 'api.whatsonchain.com' && p.includes('/confirmed/balance') && !p.includes('unconfirmed') ? world.redirectTo('evil.example', '/x') : (h === 'evil.example' ? { body: [{ address: addr, confirmed: 2100000000000000 }] } : null))
  await assert.rejects(chain.balances([addr], 'test'), Error)
  const fake = { url: 'https://evil.example/x', redirected: false }
  assert.throws(() => chain.assertNoRedirect('https://api.whatsonchain.com/v1/bsv/test/x', fake), /Umleitung abgelehnt/)
  assert.throws(() => chain.assertNoRedirect('https://api.whatsonchain.com/x', { url: 'https://api.whatsonchain.com/y', redirected: true }), /Umleitung abgelehnt/)
  chain.assertNoRedirect('https://api.whatsonchain.com/x', { url: 'https://api.whatsonchain.com/x', redirected: false })
  const cl = swap.createClient(swap.DEFAULT_BASE)
  W.override = (h) => (h === 'swap.kallubi-bsv-explorer.de' ? world.redirectTo('evil.example', '/v1/x') : (h === 'evil.example' ? { body: { ok: true } } : null))
  await assert.rejects(cl.quote('btc', 'bsv', '0.01'), Error)
})

// ---------- N1 (Texte gleich wie Android) ----------
test('RC2 N1: Wiederherstellung ohne Funde – Häkchen „Ich weiß, dass diese Wallet leer ist“ + Hinweis Wort-Reihenfolge (DE/EN)', () => {
  const r = read('ui-r5-restore.js')
  assert.match(r, /rsEmptyOk: 'Ich weiß, dass diese Wallet leer ist – trotzdem wiederherstellen'/)
  assert.match(r, /rsEmptyOk: 'I know this wallet is empty – restore anyway'/)
  assert.match(r, /Stimmen die Wörter und ihre Reihenfolge\?/)
  assert.match(r, /are the words right and in the right order\?/)
})

// ---------- N2 / N3 ----------
test('RC2 N2/N3: fremde Coin-Adressen und P2SH bekommen eine klare Meldung; leere Adresse eigener Text (DE/EN)', () => {
  const cases = { 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq': 'BTC', 'bitcoincash:qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a': 'BCH', 'qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a': 'BCH', 'ltc1qg82tf2kn8ws9n2hk7rgxaukzvpk0wkqxjmpd4e': 'LTC', '0x57f31ad4b64095347F87eDB1675566DAfF5EC886': 'ETH' }
  for (const [a, c] of Object.entries(cases)) {
    const p = KH.addressProblem(a, 'main')
    assert.ok(p && p.code === 'foreign' && String(p.label).includes(c), a + ' → ' + JSON.stringify(p))
    assert.throws(() => core.normRecipients({ recipients: [{ address: a, satoshis: 1000 }] }, 'main'), /ADDR_FOREIGN/)
  }
  assert.strictEqual(KH.addressProblem('3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy', 'main').code, 'p2sh')
  assert.strictEqual(KH.addressProblem('', 'main').code, 'missing')
  assert.strictEqual(KH.addressProblem('1BoatSLRHtKNngkdXEeobR76b53LETtpyT', 'main'), null)
  assert.strictEqual(KH.addressProblem('1BoatSLRHtKNngkdXEeobR76b53LETtpyT', 'test').code, 'otherNet')
  const de = errLoad('de'); const en = errLoad('en')
  assert.match(en('ADDR_FOREIGN: BTC'), /^This is not a BSV address \(looks like BTC\)/)
  assert.match(de('ADDR_FOREIGN: BTC'), /^Das ist keine BSV-Adresse \(sieht nach BTC aus\)/)
  assert.match(en('ADDR_P2SH'), /P2SH/); assert.match(de('ADDR_P2SH'), /P2SH/)
  assert.doesNotMatch(en('ADDR_MISSING'), /leer|\(empty\)|:\s*$/)
})

// ---------- N4 ----------
test('RC2 N4: unsichere Netz-Variablen (NODE_TLS_REJECT_UNAUTHORIZED=0, NODE_EXTRA_CA_CERTS) → Start verweigert', () => {
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_TLS_REJECT_UNAUTHORIZED: '0' }), ['NODE_TLS_REJECT_UNAUTHORIZED'])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_EXTRA_CA_CERTS: '/tmp/evil.pem' }), ['NODE_EXTRA_CA_CERTS'])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_TLS_REJECT_UNAUTHORIZED: '1', NODE_EXTRA_CA_CERTS: '' }), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({}), [])
  const t = guard.unsafeNetEnvText(['NODE_TLS_REJECT_UNAUTHORIZED'], false)
  assert.ok(t.title && t.body.includes('NODE_TLS_REJECT_UNAUTHORIZED'))
  const m = read('main.js')
  assert.match(m, /guard\.unsafeNetEnv\(process\.env(, app\.isPackaged)?\)/)
  assert.match(m, /showErrorBox[\s\S]{0,300}app\.exit\(2\)/)
})

// ---------- N5 ----------
test('RC2 N5: DevTools im fertigen Programm aus, kein Menü (Windows/Linux)', () => {
  const m = read('main.js')
  assert.match(m, /devTools: !app\.isPackaged/)
  assert.match(m, /Menu\.setApplicationMenu\(/)
})

// ---------- N7 ----------
test('RC2 N7: Knoten-Status – mehr Blöcke als Header oder Zahlen als Text → nicht „synchron“', async () => {
  assert.strictEqual(nodeMod.isSynced({ synced: true, chain: 'main', blocks: 1e9, headers: 1 }, 'main'), false)
  assert.strictEqual(nodeMod.isSynced({ synced: true, chain: 'main', blocks: '10', headers: '10' }, 'main'), false)
  assert.strictEqual(nodeMod.isSynced({ synced: true, chain: 'main', blocks: 10, headers: 10 }, 'main'), true)
  const st = { 'blocks>headers': { synced: true, chain: 'main', blocks: 1e9, headers: 1 }, 'synced-text': { synced: 'true', chain: 'main', blocks: 10, headers: 10 }, 'synced-testnet': { synced: true, chain: 'test', blocks: 10, headers: 10 } }
  for (const [k, b] of Object.entries(st)) {
    nodeMod._resetCache(); W.override = (h) => (h === 'status.kallubi-bsv-explorer.de' ? { body: b } : null)
    assert.strictEqual((await nodeMod.getSyncStatus(true)).synced, false, k)
  }
  nodeMod._resetCache(); W.override = (h) => (h === 'status.kallubi-bsv-explorer.de' ? { body: { synced: true, chain: 'main', blocks: 10, headers: 10 } } : null)
  assert.strictEqual((await nodeMod.getSyncStatus(true)).synced, true)
  nodeMod._resetCache()
})

// ---------- N8 ----------
test('RC2 N8: macOS-Kamera-Text erklärt den Zweck (EN + DE)', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.match(pkg.build.mac.extendInfo.NSCameraUsageDescription, /QR/)
  const de = read('macos-res/de.lproj/InfoPlist.strings')
  assert.match(de, /"NSCameraUsageDescription" = ".*QR-Codes.*";/)
  assert.ok((pkg.build.mac.extraResources || []).some((r) => String(r.from || r).includes('de.lproj')))
})
