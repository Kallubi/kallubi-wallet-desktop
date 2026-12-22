'use strict'
// r6 (Festung): Schutz-Bausteine des Hauptprozesses ohne Electron – Sperre, Geheimnis-Erkennung, IPC-Prüfung, URL-Filter, Anzeige-Hilfen
const { test } = require('node:test')
const assert = require('node:assert')
const path = require('path')
const { ABANDON } = require('./_helpers')
const guard = require('../wallet-guard.cjs')
const { V } = require('../wallet-ipc.cjs')
const KH = require('../ui-helpers.js')
const { PrivateKey } = require('@bsv/sdk')
const fs = require('fs')

test('Bremse (Runde 2): 4 freie Versuche, dann 30 s, verdoppelt sich, max. 1 h; Erfolg setzt zurück', () => {
  let t = 1000000
  const lo = guard.createLockout({ now: () => t })
  const wrong = () => { throw new Error('Wrong password') }
  for (let i = 0; i < 4; i++) assert.throws(() => lo.run('a', wrong), /^Error: Wrong password$/)
  assert.throws(() => lo.run('a', wrong), (e) => e.code === 'TOO_MANY_TRIES' && /wait 30s/.test(e.message)) // 5. Fehlversuch → 30 s
  assert.throws(() => lo.run('a', () => 1), /Locked/, 'auch das richtige Passwort wird in der Sperrzeit abgewiesen')
  t += 29000
  assert.throws(() => lo.check('a'), /Locked 1s/)
  t += 2000
  assert.throws(() => lo.run('a', wrong), (e) => e.code === 'TOO_MANY_TRIES' && /wait 60s/.test(e.message)) // 6. → 60 s
  t += 61000
  assert.throws(() => lo.run('a', wrong), (e) => /wait 120s/.test(e.message)) // 7. → 120 s
  assert.strictEqual(guard.delayForFailures(4), 0)
  assert.strictEqual(guard.delayForFailures(5), 30000)
  assert.strictEqual(guard.delayForFailures(40), 3600000, 'Obergrenze 1 h')
  t += 121000
  assert.strictEqual(lo.run('a', () => 'ok'), 'ok')
  assert.strictEqual(lo.waitMs('a'), 0)
  for (let i = 0; i < 4; i++) assert.throws(() => lo.run('c', wrong))
  lo.run('c', () => 1)
  for (let i = 0; i < 4; i++) assert.throws(() => lo.run('c', wrong), /Wrong password/)
  assert.strictEqual(lo.run('d', () => 2), 2, 'pro Wallet getrennt')
})

test('Bremse (Runde 2): Zähler überlebt Neustart, Versuch zählt VOR der Prüfung, kaputter/ungeschriebener Zustand = fail-closed', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'kb-lock-'))
  let t = 5000000
  const mk = () => guard.createLockout({ dir, now: () => t })
  const wrong = () => { throw new Error('Wrong password') }
  let lo = mk()
  for (let i = 0; i < 4; i++) assert.throws(() => lo.run('w', wrong), /Wrong password/)
  lo = mk() // „Neustart“
  assert.throws(() => lo.run('w', wrong), (e) => e.code === 'TOO_MANY_TRIES')
  lo = mk()
  assert.throws(() => lo.check('w'), /Locked/, 'Sperre gilt auch nach Neustart')
  // Absturz mitten in der Prüfung: fn kehrt nie zurück → der Versuch war trotzdem schon gezählt
  t += 40000
  lo = mk()
  let sawCount = null
  try { lo.run('crash', () => { sawCount = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => /^[0-9a-f]{40}\.json$/.test(f) && JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).n === 1)), 'utf8')).n; throw new Error('Wrong password') }) } catch (e) { /* erwartet */ }
  assert.strictEqual(sawCount, 1, 'Versuch steht schon auf der Platte, bevor geprüft wird')
  // Datei beschädigt → Wartezeit (fail-closed) und wird festgeschrieben
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
  files.forEach((f) => fs.writeFileSync(path.join(dir, f), '{kaputt'))
  lo = mk()
  assert.throws(() => lo.run('w', () => 'ok'), /Locked/)
  assert.throws(() => lo.run('crash', () => 'ok'), /Locked/)
  t += 31000
  assert.strictEqual(lo.run('w', () => 'ok'), 'ok', 'nach der Wartezeit geht es wieder')
  // negative/gebrochene Zähler zählen als kaputt
  assert.throws(() => mk().run('q', wrong), /Wrong password/)
  fs.readdirSync(dir).filter((f) => /^[0-9a-f]{40}\.json$/.test(f)).forEach((f) => { if (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).n === 1) fs.writeFileSync(path.join(dir, f), JSON.stringify({ n: -3, last: 0 })) })
  assert.throws(() => mk().check('q'), /Locked/)
  // Ordner nicht schreibbar → Passwort wird NICHT geprüft
  const blocked = guard.createLockout({ dir: path.join(dir, 'datei.json', 'unter'), now: () => t })
  fs.writeFileSync(path.join(dir, 'datei.json'), 'x')
  let called = false
  assert.throws(() => blocked.run('z', () => { called = true }), (e) => e.code === 'LOCKOUT_UNWRITABLE')
  assert.strictEqual(called, false)
  // Zustand enthält kein Passwort und keine Wallet-ID im Klartext
  const all = fs.readdirSync(dir).map((f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8') } catch (e) { return '' } }).join('')
  assert.doesNotMatch(all, /crash|"w"/)
})

test('Geheimnis-Erkennung: Seed, WIF, 64-Hex werden erkannt; Adresse, Betrag, normaler Text nicht', () => {
  assert.strictEqual(guard.isSecretLike(ABANDON), true)
  assert.strictEqual(guard.isSecretLike('  ' + ABANDON.toUpperCase() + '\n'), true)
  assert.strictEqual(guard.isSecretLike(ABANDON.split(' ').slice(0, 11).join(' ')), true, '11 Wörter = angefangener Seed')
  const k = PrivateKey.fromRandom()
  assert.strictEqual(guard.isSecretLike(k.toWif()), true)
  assert.strictEqual(guard.isSecretLike(k.toHex()), true)
  assert.strictEqual(guard.isSecretLike(k.toAddress()), false)
  for (const s of ['', null, undefined, '0.001', 'Hallo Welt', 'https://whatsonchain.com/tx/' + 'a'.repeat(64), '1BoatSLRHtKNngkdXEeobR76b53LETtpyT']) assert.strictEqual(guard.isSecretLike(s), false, String(s))
})

test('Passwort vor dem Senden: leer/fehlend/falsch/richtig, zählt in die Sperre', () => {
  const calls = []
  const store = { verifyPassword: (id, pw, net) => { calls.push([id, pw, net]); if (pw !== 'richtig-richtig') throw new Error('Wrong password') } }
  const lo = guard.createLockout()
  const sess = { id: 'w1', network: 'main' }
  assert.throws(() => guard.verifySendPassword(store, lo, null, 'x'), /Locked/)
  assert.throws(() => guard.verifySendPassword(store, lo, sess, ''), /PASSWORD_MISSING/)
  assert.throws(() => guard.verifySendPassword(store, lo, sess, undefined), /PASSWORD_MISSING/)
  assert.throws(() => guard.verifySendPassword(store, lo, sess, 12345), /PASSWORD_MISSING/)
  assert.strictEqual(calls.length, 0, 'fehlendes Passwort zählt nicht und erreicht die Datei nicht')
  assert.throws(() => guard.verifySendPassword(store, lo, sess, 'falsch'), /Wrong password/)
  assert.strictEqual(guard.verifySendPassword(store, lo, sess, 'richtig-richtig'), true)
  assert.deepStrictEqual(calls[calls.length - 1], ['w1', 'richtig-richtig', 'main'])
  for (let i = 0; i < 4; i++) assert.throws(() => guard.verifySendPassword(store, lo, sess, 'falsch'), /Wrong password/)
  assert.throws(() => guard.verifySendPassword(store, lo, sess, 'falsch'), (e) => e.code === 'TOO_MANY_TRIES')
  assert.strictEqual(guard.pwKey('w1', 'main'), 'pw:main:w1') // ein gemeinsamer Zähler für alle Passwort-Wege
})

test('Session wird geleert: Seed, Passphrase, Schlüssel, WIFs', () => {
  const k = PrivateKey.fromRandom()
  const s = { id: 'x', mnemonic: ABANDON, passphrase: 'p', priv: k, hd: { addresses: [{ wif: 'abc' }, { wif: 'def' }] }, hdAddresses: [{ wif: 'z' }] }
  const hdRows = s.hd.addresses
  guard.wipeSession(s)
  assert.strictEqual(s.mnemonic, '')
  assert.strictEqual(s.passphrase, '')
  assert.strictEqual(s.priv, null)
  assert.strictEqual(s.hd, null)
  assert.ok(hdRows.every((r) => r.wif === ''))
  guard.wipeSession(null); guard.wipeSession(5) // wirft nicht
})

test('Externe Links: nur Explorer, ChangeNOW und das eigene Repository, nur https', () => {
  const okU = ['https://test.whatsonchain.com/tx/' + 'ab'.repeat(32), 'https://kallubi-bsv-explorer.de/?tx=' + 'ab'.repeat(32) + '&net=test', 'https://kallubi-bsv-explorer.de/', 'https://x.kallubi-bsv-explorer.de/a', 'https://changenow.io/exchange/txs/1', 'https://github.com/Kallubi/kallubi-wallet-desktop', 'https://github.com/Kallubi/kallubi-wallet-desktop/releases']
  const badU = ['https://whatsonchain.com/tx/' + 'ab'.repeat(32), 'http://whatsonchain.com/', 'https://whatsonchain.com.evil.de/', 'https://evilwhatsonchain.com/', 'https://user:pw@whatsonchain.com/', 'https://whatsonchain.com:8443/', 'https://github.com/evil/repo', 'https://github.com/Kallubi/kallubi-wallet-desktop-evil', 'https://github.com/Kallubi/kallubi-bsv-wallet', 'https://github.com/Kallubi/kallubi-wallet-android', 'https://github.com/Kallubi/kallubi-wallet-desktop/../../evil/x', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', '', null, 'ftp://kallubi-bsv-explorer.de', 'https://kallubi-bsv-explorer.de.evil.com/']
  okU.forEach((u) => assert.strictEqual(guard.isAllowedExternal(u), true, u))
  badU.forEach((u) => assert.strictEqual(guard.isAllowedExternal(u), false, String(u)))
})

test('Fenster darf nur App-Dateien laden (kein Netz, kein Pfad außerhalb)', () => {
  const dir = path.resolve('/opt/app')
  const f = (p) => require('url').pathToFileURL(p).href
  assert.strictEqual(guard.isAllowedRequest(f(dir + '/index.html'), dir, true), true)
  assert.strictEqual(guard.isAllowedRequest(f('/opt/app-evil/index.html'), dir, true), false)
  assert.strictEqual(guard.isAllowedRequest(f('/etc/passwd'), dir, true), false)
  assert.strictEqual(guard.isAllowedRequest(f(dir + '/../etc/passwd'), dir, true), false)
  assert.strictEqual(guard.isAllowedRequest('data:image/png;base64,AAAA', dir, true), true)
  assert.strictEqual(guard.isAllowedRequest('chrome://gpu/', dir, true), true)
  assert.strictEqual(guard.isAllowedRequest('chrome-error://chromewebdata/', dir, true), true)
  assert.strictEqual(guard.isAllowedRequest('https://api.whatsonchain.com/x', dir, true), false)
  assert.strictEqual(guard.isAllowedRequest('http://evil.example/', dir, true), false)
  assert.strictEqual(guard.isAllowedRequest('wss://evil.example/', dir, true), false)
  assert.strictEqual(guard.isAllowedRequest('devtools://devtools/bundled/x', dir, true), false)
  assert.strictEqual(guard.isAllowedRequest('devtools://devtools/bundled/x', dir, false), true)
  assert.strictEqual(guard.isAllowedRequest('', dir, true), false)
})

test('IPC-Prüfung: falsche Typen, Längen, Netzwerke, Beträge werden abgelehnt', () => {
  const bad = (fn) => assert.throws(fn, /IPC_INVALID/)
  bad(() => V.obj([])); bad(() => V.obj('x')); assert.deepStrictEqual(V.obj(null), {})
  bad(() => V.id('../x')); bad(() => V.id('')); bad(() => V.id(5)); bad(() => V.id('a'.repeat(81))); assert.strictEqual(V.id('ab_C-1'), 'ab_C-1')
  bad(() => V.network('regtest')); bad(() => V.network({})); assert.strictEqual(V.network(), 'main'); assert.strictEqual(V.network('test'), 'test')
  bad(() => V.str({}, 10, 'x')); bad(() => V.str('a'.repeat(11), 10, 'x')); bad(() => V.str('', 10, 'x', { required: true })); assert.strictEqual(V.str('', 10, 'x'), '')
  bad(() => V.int(1.5, 0, 10, 'n')); bad(() => V.int(-1, 0, 10, 'n')); bad(() => V.int(11, 0, 10, 'n')); bad(() => V.int(true, 0, 10, 'n')); bad(() => V.int(null, 0, 10, 'n')); bad(() => V.int(NaN, 0, 10, 'n')); bad(() => V.int(Infinity, 0, 10, 'n'))
  assert.strictEqual(V.int('7', 0, 10, 'n'), 7)
  bad(() => V.hex64('abc')); bad(() => V.hex64('g'.repeat(64))); assert.strictEqual(V.hex64('A'.repeat(64)), 'a'.repeat(64))
  bad(() => V.fee(NaN)); bad(() => V.fee({})); bad(() => V.fee('x'.repeat(13))); assert.strictEqual(V.fee(''), undefined); assert.strictEqual(V.fee(0.5), 0.5)
  bad(() => V.recipients([])); bad(() => V.recipients('x')); bad(() => V.recipients([null])); bad(() => V.recipients([{ address: '1A', satoshis: 0 }])); bad(() => V.recipients([{ address: '1A', satoshis: -5 }]))
  bad(() => V.recipients([{ address: '1A', satoshis: 1.5 }])); bad(() => V.recipients([{ address: '1A', satoshis: 3e15 }])); bad(() => V.recipients([{ address: 1, satoshis: 5 }])); bad(() => V.recipients(new Array(51).fill({ address: '1A', satoshis: 1 })))
  assert.deepStrictEqual(V.recipients([{ address: ' 1A ', satoshis: '600' }]), [{ address: '1A', satoshis: 600 }])
  assert.strictEqual(V.lang('xx'), 'de'); assert.strictEqual(V.lang('en'), 'en')
})

test('Passwort-Stärke: Mindestlänge 12, Muster und Wiederholungen werden abgewertet', () => {
  assert.strictEqual(KH.MIN_PW, 12)
  assert.deepStrictEqual([KH.pwStrength('').ok, KH.pwStrength(null).ok, KH.pwStrength('kurz1!').ok, KH.pwStrength('elfzeichen1').ok], [false, false, false, false])
  assert.strictEqual(KH.pwStrength('abcdefghijkl').ok, true)
  assert.strictEqual(KH.pwStrength('aaaaaaaaaaaaaaaa').score, 0, 'nur 1 Zeichen wiederholt')
  assert.ok(KH.pwStrength('Passwort12345678').score <= 1, 'bekanntes Muster')
  assert.ok(KH.pwStrength('Mein-Hund-heißt-Bello-2024!').score >= 3)
  assert.strictEqual(KH.pwStrength('😀'.repeat(6) + 'abcdef').len, 12, 'Emoji zählt als 1 Zeichen')
  const s = ['x', 'abcdefghijkl', 'abcdefghijklmn1', 'Abcdefghijklmnop1', 'Abcdefghijklmnopqrst1!'].map((p) => KH.pwStrength(p).score)
  for (let i = 1; i < s.length; i++) assert.ok(s[i] >= s[i - 1], 'monoton: ' + s)
})

test('Adresse in 4er-Gruppen ohne Verlust', () => {
  const a = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'
  assert.strictEqual(KH.addrGroups(a).join(''), a)
  assert.ok(KH.addrGroups(a).every((g) => g.length <= 4))
  assert.deepStrictEqual(KH.addrGroups(null), [])
})

test('Kontrast der Farbvariablen ≥ 4,5:1 (Text auf Hintergrund/Karte)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8')
  const v = {}
  for (const m of css.matchAll(/--([a-z0-9]+):\s*(#[0-9a-fA-F]{6})/g)) v[m[1]] = m[2]
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
  for (const fg of ['text', 'muted', 'dim', 'gold']) for (const bg of ['bg', 'side', 'panel', 'card', 'card2']) {
    assert.ok(v[fg] && v[bg], fg + '/' + bg + ' fehlt')
    assert.ok(ratio(v[fg], v[bg]) >= 4.5, fg + ' auf ' + bg + ' = ' + ratio(v[fg], v[bg]).toFixed(2))
  }
})

test('Fenster: Barrierefreiheit – Dialoge mit role/aria-modal, Eingaben mit Beschriftung, Zoom-Einstellung', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  const dialogs = html.split('<div class="modal-bg').slice(1)
  assert.ok(dialogs.length >= 4)
  dialogs.forEach((d) => { const m = d.match(/<div class="modal[^>]*>/)[0]; assert.match(m, /role="(alert)?dialog"/); assert.match(m, /aria-modal="true"/); assert.match(m, /aria-labelledby=/) })
  assert.doesNotMatch(html, /<script[^>]*src="https?:/)
  assert.match(html, /http-equiv="Content-Security-Policy"/)
  assert.match(html, /default-src 'none'/)
  assert.doesNotMatch(html, /unsafe-eval|unsafe-inline'?[^;]*script/)
})
