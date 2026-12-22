'use strict'
// Sicherheitsrunde 5 (Desktop): Schlüssel-Überschreiben mit @bsv/sdk 1.10.4, Debug-Schalter, URL-Filter, Puffer-Nullung, Standard-Sperre
const { test } = require('node:test')
const assert = require('node:assert')
const { ABANDON } = require('./_helpers')
const guard = require('../wallet-guard.cjs')
const settings = require('../wallet-settings.cjs')
const store = require('../wallet-store.cjs')
const { PrivateKey } = require('@bsv/sdk')
const fs = require('fs')
const path = require('path')

test('R5-1: wipePrivateKey ersetzt den BigInt-Schlüssel (SDK 1.10.4) – vorher lief das Überschreiben nie', () => {
  const k = PrivateKey.fromRandom()
  assert.strictEqual(typeof k._magnitude, 'bigint', 'Annahme: SDK speichert BigInt (sonst Test anpassen)')
  assert.notStrictEqual(k._magnitude, 0n)
  assert.strictEqual(guard.wipePrivateKey(k), true)
  assert.strictEqual(k._magnitude, 0n)
  // Array-Form (ältere SDKs)
  const fake = { _magnitude: [1, 2, 3] }
  assert.strictEqual(guard.wipePrivateKey(fake), true)
  assert.deepStrictEqual(fake._magnitude, [0, 0, 0])
  assert.strictEqual(guard.wipePrivateKey(null), false)
  assert.strictEqual(guard.wipePrivateKey({}), false)
})

test('R5-1: wipeSession macht den Schlüssel des Session-Objekts unbrauchbar und kappt Seed/Passphrase', () => {
  const priv = PrivateKey.fromRandom()
  const keep = priv // zweite Referenz (z. B. in einem Zwischenspeicher)
  const s = { priv: priv, mnemonic: ABANDON, passphrase: 'x', dataKey: Buffer.alloc(32, 7), hd: { addresses: [{ wif: 'abc' }] } }
  const dk = s.dataKey
  guard.wipeSession(s)
  assert.strictEqual(keep._magnitude, 0n)
  assert.strictEqual(s.priv, null)
  assert.strictEqual(s.mnemonic, '')
  assert.ok(dk.every((b) => b === 0), 'Datenschlüssel-Puffer genullt')
})

test('R5-1: Wallet-Verschlüsselung bleibt kompatibel (Puffer-Nullung ändert nichts am Ergebnis)', () => {
  const r = store.saveNewWallet('t', 'ein-langes-passwort-12', ABANDON, '', 'test', 'bip44')
  const s1 = store.unlockWallet(r.id, 'ein-langes-passwort-12', 'test')
  assert.ok(s1.priv)
  assert.throws(() => store.unlockWallet(r.id, 'falsches-passwort-xx', 'test'), /Wrong password/)
  const s2 = store.unlockWallet(r.id, 'ein-langes-passwort-12', 'test')
  assert.strictEqual(s2.address, r.address)
})

test('R5-2: Debug-/Fernsteuer-Schalter werden erkannt, --no-sandbox bleibt erlaubt', () => {
  for (const a of ['--remote-debugging-port=9222', '--remote-debugging-pipe', '--remote-allow-origins=*', '--inspect', '--inspect=0', '--inspect-brk=9229', '--debug-port=5858', '--enable-node-inspector']) {
    assert.strictEqual(guard.hasDebugSwitch(['/app', a]), true, a)
  }
  for (const a of ['--no-sandbox', '--disable-gpu', '--ozone-platform=x11', '/path/with/inspect-thing']) assert.strictEqual(guard.hasDebugSwitch(['x', a]), false, a)
  assert.strictEqual(guard.hasDebugSwitch(null), false)
})

test('R5-3: externe Links – Datendienst nur /tx/<64 Hex>, Explorer-Parameter tx nur gültig', () => {
  const tx = 'ab'.repeat(32)
  const ok = ['https://test.whatsonchain.com/tx/' + tx, 'https://kallubi-bsv-explorer.de/?tx=' + tx, 'https://kallubi-bsv-explorer.de/?tx=' + tx + '&net=test&lang=en', 'https://kallubi-bsv-explorer.de/']
  const bad = ['https://whatsonchain.com/tx/' + tx, 'https://whatsonchain.com/', 'https://whatsonchain.com/tx/abc', 'https://whatsonchain.com/tx/' + tx + '/../x', 'https://whatsonchain.com/tx/' + tx + '?x=1', 'https://whatsonchain.com/tx/' + tx + '#a',
    'https://whatsonchain.com/address/1abc', 'https://kallubi-bsv-explorer.de/?tx=../../evil', 'https://kallubi-bsv-explorer.de/?tx=' + tx + 'zz']
  ok.forEach((u) => assert.strictEqual(guard.isAllowedExternal(u), true, u))
  bad.forEach((u) => assert.strictEqual(guard.isAllowedExternal(u), false, u))
})

test('R5-4: erweiterter privater Schlüssel (xprv) gilt als Geheimnis (Zwischenablage/QR)', () => {
  const { HD } = require('@bsv/sdk')
  const xprv = HD.fromRandom().toString()
  assert.ok(/^xprv/.test(xprv))
  assert.strictEqual(guard.isSecretLike(xprv), true)
  assert.strictEqual(guard.isSecretLike('xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8'), false)
})

test('R5-5: Standard der Auto-Sperre = 5 Minuten (wie Android)', () => {
  assert.strictEqual(settings.AUTOLOCK_DEFAULT, 5)
  assert.strictEqual(settings.normAutoLock(undefined), 5)
  assert.strictEqual(settings.normAutoLock(0), 5)
  assert.strictEqual(settings.normAutoLock(7), 7)
})

test('R5-6: main.js – Geheimnis-Wächter vorhanden (Quelltext-Prüfung)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.ok(/hasDebugSwitch\(process\.argv\)/.test(src), 'Debug-Schalter-Prüfung')
  assert.ok(/web-contents-created/.test(src), 'globaler WebContents-Wächter')
  assert.ok(/clearClipboardIfSecret/.test(src), 'Zwischenablage nach Import leeren')
  assert.ok(!/_magnitude\.fill/.test(src), 'kein totes Überschreiben mehr in main.js')
})
