'use strict'
/**
 * Nachtrag 9 (Fund auf Windows 11: „nach 2–3 Minuten Balance unknown, obwohl Recent Transactions da sind“):
 * WoC-Takt + 429-Backoff mit Retry-After, Schlüsselbund je Abruf, benutzte Adressen nicht neu fragen, UTXO-Wiederverwendung nur
 * für die Anzeige, letzter vollständiger Stand bleibt sichtbar. Alles gegen eine lokale WoC-Attrappe (kein Netz).
 */
const { home } = require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { makeMockWoc } = require('./perf/mock-woc')
const chain = require('../wallet-chain.cjs')
const sweep = require('../wallet-sweep.cjs')
const derive = require('../wallet-derive.cjs')
const cfg = require('../wallet-config.cjs')
const udMod = require('../wallet-userdata.cjs')

const EL = 'electrum:cycle rocket west magnet parrot shuffle foot correct salt library feed song'
const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const WOC = 'https://api.whatsonchain.com/v1/bsv/main'
const ROOT = path.join(__dirname, '..')

function wallet (recvUsed, chgUsed, funded) {
  const used = new Map(); const utxos = new Map(); const all = []
  for (let i = 0; i < recvUsed; i++) { const a = derive.deriveBip32(EL, '', 'm/0/' + i, 'main').address; used.set(a, 2); all.push(a) }
  for (let i = 0; i < chgUsed; i++) { const a = derive.deriveBip32(EL, '', 'm/1/' + i, 'main').address; used.set(a, 1); all.push(a) }
  for (let i = 0; i < funded; i++) { const a = all[(i * 5) % all.length]; utxos.set(a, [{ tx_hash: (i + 1).toString(16).padStart(64, '0'), tx_pos: 0, value: 1000000 + i }]) }
  const total = () => Array.from(utxos.values()).flat().reduce((s, u) => s + u.value, 0)
  return { used, utxos, all, total }
}
function sessionEl (id) {
  const k = derive.deriveBip32(EL, '', 'm/0/0', 'main')
  return { id: id, network: 'main', mnemonic: EL, passphrase: '', derivationPath: 'm/0/0', derivationMode: 'bip32', address: k.address, priv: k.priv }
}
const delta = (m, before) => { const o = {}; for (const k of Object.keys(m.stats.byKind)) o[k] = m.stats.byKind[k] - ((before && before[k]) || 0); return o }

test('Retry-After: Sekunden und HTTP-Datum, begrenzt auf 0,5…30 s; fehlt → null', () => {
  const h = (v) => ({ headers: { get: (k) => (k === 'retry-after' ? v : null) } })
  assert.equal(chain.retryAfterMs(h('2')), 2000)
  assert.equal(chain.retryAfterMs(h('0')), 500)
  assert.equal(chain.retryAfterMs(h('3600')), cfg.RATE_RETRY_AFTER_MAX_MS)
  const now = Date.now()
  const d = chain.retryAfterMs(h(new Date(now + 5000).toUTCString()), now)
  assert.ok(d >= 4000 && d <= 5000, String(d))
  assert.equal(chain.retryAfterMs(h(null)), null)
  assert.equal(chain.retryAfterMs(h('bald')), null)
  assert.equal(chain.retryAfterMs({}), null)
})

test('WoC-Takt: viele gleichzeitige Anfragen bleiben unter 3/s – die Attrappe meldet nie 429', async () => {
  const m = makeMockWoc({ latencyMs: 20, perSec: 3 })
  globalThis.fetch = m.fetch
  const t0 = Date.now()
  const addrs = Array.from({ length: 8 }, (_, i) => derive.deriveBip32(ABANDON, '', "m/44'/0'/0'/0/" + i, 'main').address)
  await Promise.all(addrs.map((a) => chain.utxosRaw(a, 'main')))
  assert.equal(m.stats.r429, 0)
  assert.ok(Date.now() - t0 >= 7 * cfg.WOC_MIN_INTERVAL_MS - 50, 'Takt eingehalten')
})

test('HTTP 429 mit Retry-After: wird befolgt, danach Erfolg (vorher nach 2 kurzen Versuchen „unbekannt“)', async () => {
  const m = makeMockWoc({ latencyMs: 5, perSec: 100 })
  let n429 = 3
  globalThis.fetch = async (u, i) => {
    if (n429 > 0) { n429--; return { ok: false, status: 429, headers: { get: (k) => (k === 'retry-after' ? '1' : null) }, text: async () => 'Too Many Requests', body: null } }
    return m.fetch(u, i)
  }
  const t0 = Date.now()
  const r = await chain.utxosRaw(derive.deriveBip32(ABANDON, '', "m/44'/0'/0'/0/0", 'main').address, 'main')
  assert.deepEqual(r, [])
  assert.ok(Date.now() - t0 >= 2900, 'drei Mal ~1 s gewartet')
})

test('HTTP 429 ohne Ende: nach 4 Wiederholungen klarer Fehler (nie 0)', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 429, headers: { get: (k) => (k === 'retry-after' ? '0.5' : null) }, text: async () => 'Too Many Requests', body: null })
  await assert.rejects(chain.utxosRaw(derive.deriveBip32(ABANDON, '', "m/44'/0'/0'/0/0", 'main').address, 'main'), /HTTP 429/)
})

test('Schlüsselbund je Abruf = gleiche Adressen und Schlüssel wie die bisherige Einzel-Ableitung', () => {
  for (const [mn, paths] of [[EL, ['m/0/0', 'm/0/37', 'm/1/4', "m/44'/0'/0'/0/2"]], [ABANDON, ["m/44'/0'/0'/0/0", "m/44'/0'/0'/1/9", "m/44'/236'/0'/0/1", "m/0'/0/3", 'm/0/1']]]) {
    for (const net of ['main', 'test']) {
      const kr = sweep._keyring({ mnemonic: mn, passphrase: '' }, net)
      for (const p of paths) {
        const d = derive.deriveBip32(mn, '', p, net)
        assert.equal(kr.address(p), d.address, p)
        assert.equal(kr.priv(p).toHex(), d.priv.toHex(), p)
      }
      assert.equal(kr.address('kallubi'), derive.deriveKallubi(mn, '', net).address)
      kr.wipe()
    }
  }
})

test('Große Electrum-Wallet: vollständig + exakt; 2. Abruf ohne Neu-Suche bekannter Adressen und ohne UTXO-Abfragen; Senden holt frisch', async () => {
  const w = wallet(45, 15, 10)
  const m = makeMockWoc({ used: w.used, utxos: w.utxos, latencyMs: 10, perSec: 3 })
  globalThis.fetch = m.fetch
  const s = sessionEl('r27-big')
  const f1 = await sweep.fundsForSession(s, {})
  assert.equal(f1.complete, true, JSON.stringify(f1.errors))
  assert.equal(f1.sats, w.total())
  // private Schlüssel der Quellen passen zum Pfad (Signieren bleibt korrekt)
  for (const src of f1.sources) assert.equal(src.priv.toHex(), derive.deriveBip32(EL, '', src.path, 'main').priv.toHex(), src.path)
  assert.equal(m.stats.r429, 0)
  const b1 = Object.assign({}, m.stats.byKind)
  const f2 = await sweep.fundsForSession(s, {})
  const d2 = delta(m, b1)
  assert.equal(f2.complete, true)
  assert.equal(f2.sats, w.total())
  // nur die Enden der Ketten (je Kette ≤ 2 Sammelabfragen) statt alle 60 Adressen erneut
  assert.ok((d2.historyAll || 0) <= 6 && (d2.historyAll || 0) < b1.historyAll, 'nur die Enden der Ketten: ' + JSON.stringify(d2) + ' vs ' + JSON.stringify(b1))
  assert.equal(d2.unspentAll || 0, 0, 'UTXO-Listen wiederverwendet: ' + JSON.stringify(d2))
  const b2 = Object.assign({}, m.stats.byKind)
  const f3 = await sweep.fundsForSession(s, { fresh: true })
  assert.equal(f3.sats, w.total())
  assert.equal(delta(m, b2).unspentAll, w.utxos.size, 'fresh → jede Adresse mit Guthaben frisch')
  // Guthaben einer Adresse ändert sich → genau diese wird neu geholt
  const a = Array.from(w.utxos.keys())[0]
  w.utxos.get(a).push({ tx_hash: 'e'.repeat(64), tx_pos: 1, value: 777 })
  const b3 = Object.assign({}, m.stats.byKind)
  const f4 = await sweep.fundsForSession(s, {})
  assert.equal(f4.sats, w.total())
  assert.equal(delta(m, b3).unspentAll, 1)
})

test('Datendienst strenger als erwartet (1 Anfrage/s): Backoff rettet den Abruf – vollständig statt „unbekannt“', async () => {
  const w = wallet(8, 3, 3)
  const m = makeMockWoc({ used: w.used, utxos: w.utxos, latencyMs: 10, perSec: 1, retryAfterSec: 1 })
  globalThis.fetch = m.fetch
  const f = await sweep.fundsForSession(sessionEl('r27-strict'), {})
  assert.equal(f.complete, true, JSON.stringify(f.errors))
  assert.equal(f.sats, w.total())
  assert.ok(m.stats.r429 > 0, 'es gab 429')
})

test('Manipulierte Adress-Cache-Datei: fremde Adresse wird nie gefragt/gezählt; Ergebnis bleibt exakt', async () => {
  const w = wallet(6, 2, 2)
  const m = makeMockWoc({ used: w.used, utxos: w.utxos, latencyMs: 5, perSec: 3 })
  const asked = new Set()
  globalThis.fetch = async (u, i) => { if (i && i.body) JSON.parse(i.body).addresses.forEach((a) => asked.add(a)); const mm = /address\/([^/]+)\//.exec(String(u)); if (mm) asked.add(mm[1]); return m.fetch(u, i) }
  const foreign = derive.deriveBip32(ABANDON, '', "m/44'/0'/0'/0/0", 'main').address
  w.utxos.set(foreign, [{ tx_hash: 'd'.repeat(64), tx_pos: 0, value: 5e8 }])
  const before = w.total() - 5e8
  fs.writeFileSync(sweep._fileOf('r27-tamper'), JSON.stringify({ v: 2, used: [{ address: foreign, path: 'm/0/3' }, { address: foreign, path: 'm/0/999' }] }))
  const f = await sweep.fundsForSession(sessionEl('r27-tamper'), {})
  assert.equal(f.complete, true)
  assert.equal(f.sats, before)
  assert.ok(!asked.has(foreign), 'fremde Adresse nie abgefragt')
})

test('Verschlüsselte Nutzerdaten: letzter Stand { sats, at } nur gültige Werte; altes Format unverändert', () => {
  assert.deepEqual(udMod.sanitizeBal({ sats: 103494287, at: 1764500000000 }), { sats: 103494287, at: 1764500000000 })
  for (const bad of [null, [], { sats: -1, at: 1 }, { sats: 1.5, at: 1 }, { sats: 22e14, at: 1 }, { sats: 1, at: 0 }, { sats: '5', at: 1 }]) assert.equal(udMod.sanitizeBal(bad), null)
  const ud = udMod.createStore({ dir: path.join(home, 'ud-r27'), isValidAddress: () => true })
  const sess = { id: 'w-r27', network: 'main', address: '1x', dataKey: require('crypto').randomBytes(32) }
  assert.equal(ud.getBalance(sess), null)
  assert.deepEqual(Object.keys(ud.load(sess).doc).sort(), ['change', 'contacts', 'recent', 'swaps'])
  ud.setBalance(sess, 5000, 1764500000000)
  assert.deepEqual(ud.getBalance(sess), { sats: 5000, at: 1764500000000 })
  assert.throws(() => ud.setBalance(sess, -5, 1), /USERDATA_INVALID/)
  const raw = fs.readFileSync(ud._fileOf('main', 'w-r27'), 'utf8')
  assert.ok(!/5000/.test(raw), 'Betrag steht nur verschlüsselt in der Datei')
})

test('Hauptprozess: Senden/Max frisch, Saldo-Stand nur nach VOLLSTÄNDIGEM Abruf, chain:lastBalance nur lesend', () => {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8')
  assert.match(src, /async function prepareFor[\s\S]{0,2000}sessionFunds\(undefined, \{ fresh: true \}\)/)
  assert.match(src, /chain:maxSend[\s\S]{0,200}sessionFunds\(undefined, \{ fresh: true \}\)/)
  assert.match(src, /if \(f\.complete && session && session\.id === sid && session === sess\) \{[\s\S]{0,120}rememberGood\(sess, f\.sats\)/)
  assert.equal((src.match(/rememberGood\(/g) || []).length, 2, 'eine Definition + ein Aufruf')
  const lb = src.slice(src.indexOf("ipcMain.handle('chain:lastBalance'"), src.indexOf("ipcMain.handle('chain:lastBalance'") + 500)
  assert.doesNotMatch(lb, /setBalance|fetch|sessionFunds/)
  // Sperren/Wechsel löscht den Stand
  assert.match(src, /lastGood = null; lastPersistedBal = null; fundsInflight\.clear\(\)/)
  const preload = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8')
  assert.match(preload, /lastBalance: function \(\) \{ return call\('chain:lastBalance'\) \}/)
})

test('Fenster: „Saldo unbekannt“ nur ohne bekannten Stand; sonst Betrag + „Stand: hh:mm“ und automatischer neuer Versuch', () => {
  const r = fs.readFileSync(path.join(ROOT, 'renderer.js'), 'utf8')
  const fn = r.slice(r.indexOf('function balanceUnknownUi('), r.indexOf('async function refreshBalance('))
  const iShown = fn.indexOf('if (hasShownBal()) {')
  const iUnknown = fn.indexOf("'Saldo unbekannt'")
  assert.ok(iShown > 0 && iUnknown > iShown && /return\n  \}/.test(fn.slice(iShown, iUnknown)), 'erst der bekannte Stand, dann erst unbekannt')
  assert.match(fn, /scheduleBalanceRetry\(\)/)
  assert.match(r, /balStampUpd:'Stand: \{t\} · wird aktualisiert…'/)
  assert.match(r, /balStampUpd:'As of \{t\} · updating…'/)
  assert.match(r, /await primeBalance\(\)/)
  assert.doesNotMatch(r, /throw new Error\(t\('tlNoBalance'\)\)/)
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /id="balStamp"/)
})
