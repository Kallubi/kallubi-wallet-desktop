'use strict'
/** Runde 12: Seed-Entropie, Verschlüsselung, Sperre, Swap-Manipulation – gleiche Regeln wie Android r12. */
const { home, ABANDON } = require('./_helpers')
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const bip39 = require('bip39')
const store = require('../wallet-store.cjs')
const guard = require('../wallet-guard.cjs')
const settings = require('../wallet-settings.cjs')
const s = require('../wallet-swap.cjs')

const PW = 'passwort1234567'
const OWN = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'
const PAYIN = '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA'
const BTC = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq'

function flipHex (hex) {
  const b = Buffer.from(hex, 'hex')
  b[0] ^= 1
  return b.toString('hex')
}

test('R12 Seed: Quelle ist CSPRNG (bip39 → @noble/hashes randomBytes), kein Math.random', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'wallet-store.cjs'), 'utf8')
  const fn = src.split('function generateNewSeedWallet')[1].split('function findByAddress')[0]
  assert.match(fn, /bip39\.generateMnemonic\(bits\)/)
  assert.doesNotMatch(fn, /Math\.random/)
  const bip = fs.readFileSync(require.resolve('bip39/src/index.js'), 'utf8')
  assert.match(bip, /utils_1\.randomBytes/)
})

test('R12 Seed: 12- und 24-Wörter, BIP39-Prüfsumme, zweiter Rechenweg, Wiederherstellung, falsche Wörter abgelehnt', () => {
  const seen = new Set()
  for (const n of [12, 24]) {
    const a = store.generateNewSeedWallet('', 'test', 'bip44', undefined, n)
    const b = store.generateNewSeedWallet('', 'test', 'bip44', undefined, n)
    assert.equal(a.mnemonic.split(' ').length, n)
    assert.equal(b.mnemonic.split(' ').length, n)
    assert.ok(bip39.validateMnemonic(a.mnemonic))
    assert.ok(bip39.validateMnemonic(b.mnemonic))
    assert.notEqual(a.mnemonic, b.mnemonic)
    seen.add(a.mnemonic)
    seen.add(b.mnemonic)
    const w = store.saveNewWallet('R12-' + n, PW, a.mnemonic, '', 'test', 'bip44')
    const unlocked = store.unlockWallet(w.id, PW, 'test')
    assert.equal(unlocked.mnemonic, a.mnemonic)
    assert.equal(store.revealMnemonic(w.id, PW, 'test'), a.mnemonic)
    const words = a.mnemonic.split(' ')
    let badChk = ''
    for (const cand of ['zoo', 'about', 'ability', 'able', 'abort', 'above']) {
      if (cand === words[words.length - 1]) continue
      const t = words.slice(0, -1).concat(cand).join(' ')
      if (!bip39.validateMnemonic(t)) { badChk = t; break }
    }
    assert.ok(badChk)
    assert.equal(bip39.validateMnemonic(badChk), false)
    assert.throws(() => store.saveNewWallet('BadChk-' + n, PW, badChk, '', 'test', 'bip44'), /Invalid mnemonic/)
    const typo = words.slice()
    typo[0] = 'notaword'
    assert.throws(() => store.restoreFromMnemonic('Typo-' + n, PW, typo.join(' '), '', 'test', 'bip44'), /Invalid mnemonic/)
    assert.throws(() => store.unlockWallet(w.id, 'falsches-passwort-x', 'test'), /Wrong password/)
  }
  assert.equal(seen.size, 4)
})

test('R12 KDF: Schreiben ist scrypt N=32768 r=8 p=1, AES-256-GCM, frisches Salz/IV, Manipulation und falsches Passwort abgelehnt', () => {
  const inner = { mnemonic: ABANDON, passphrase: '', wif: 'x', address: 'x', derivationMode: 'bip44', derivationPath: "m/44'/0'/0'/0/0" }
  const a = store.encryptJson(inner, PW)
  const b = store.encryptJson(inner, PW)
  assert.equal(a.v, 2)
  assert.notEqual(a.salt, b.salt)
  assert.notEqual(a.iv, b.iv)
  assert.equal(Buffer.from(a.salt, 'hex').length, 16)
  assert.equal(Buffer.from(a.iv, 'hex').length, 12)
  assert.equal(Buffer.from(a.tag, 'hex').length, 16)
  assert.equal(store.decryptJson(a, PW).mnemonic, ABANDON)
  assert.throws(() => store.decryptJson(a, PW + 'x'))
  assert.throws(() => store.decryptJson(Object.assign({}, a, { data: flipHex(a.data) }), PW))
  assert.throws(() => store.decryptJson(Object.assign({}, a, { tag: flipHex(a.tag) }), PW))
  assert.throws(() => store.decryptJson(Object.assign({}, a, { iv: flipHex(a.iv) }), PW))
  const src = fs.readFileSync(path.join(__dirname, '..', 'wallet-store.cjs'), 'utf8')
  assert.match(src, /createCipheriv\('aes-256-gcm'/)
  assert.match(src, /N: 32768/)
  const ivs = new Set()
  for (let i = 0; i < 20; i++) ivs.add(store.encryptJson(inner, PW).iv)
  assert.equal(ivs.size, 20)
})

test('R12 Bremse: 4 frei, 5. Fehlversuch zählt und sperrt, Versuch vor der Prüfung, Erfolg setzt zurück', () => {
  assert.deepEqual([1, 2, 3, 4].map(guard.delayForFailures), [0, 0, 0, 0])
  assert.equal(guard.delayForFailures(5), 30 * 1000)
  assert.equal(guard.delayForFailures(6), 60 * 1000)
  assert.equal(guard.delayForFailures(40), 60 * 60 * 1000)
  let now = 1_000_000
  const lo = guard.createLockout({ now: () => now })
  let ran = 0
  for (let i = 0; i < 4; i++) {
    assert.throws(() => lo.run('w', function () { ran++; throw new Error('Wrong password') }), /Wrong password/)
  }
  assert.equal(ran, 4)
  // 5. Fehlversuch läuft noch, wird aber auf Too many umgebogen; danach ist die Prüfung gesperrt
  assert.throws(() => lo.run('w', function () { ran++; throw new Error('Wrong password') }), /Too many tries/)
  assert.equal(ran, 5)
  assert.throws(() => lo.run('w', function () { ran++; throw new Error('Wrong password') }), /Locked/)
  assert.equal(ran, 5)
  now += 30 * 1000
  assert.equal(lo.run('w', function () { return 'ok' }), 'ok')
  assert.equal(lo.waitMs('w'), 0)
})

test('R12 Auto-Sperre: 1–60 Minuten, „aus“ (0) gibt es nicht, Standard 5', () => {
  assert.equal(settings.AUTOLOCK_DEFAULT, 5)
  assert.equal(settings.normAutoLock(0), 5)
  assert.equal(settings.normAutoLock(-1), 5)
  assert.equal(settings.normAutoLock(1), 1)
  assert.equal(settings.normAutoLock(60), 60)
  assert.equal(settings.normAutoLock(99), 60)
})

test('R12 Zwischenablage: Seed, 64-Hex gelten als Geheimnis; Adresse und Text nicht', () => {
  assert.equal(guard.isSecretLike(ABANDON), true)
  assert.equal(guard.isSecretLike('hello world'), false)
  assert.equal(guard.isSecretLike('1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA'), false)
  assert.equal(guard.isSecretLike('a'.repeat(64)), true)
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(main, /clearClipboardIfSecret/)
  assert.match(main, /setContentProtection\(true\)/)
})

test('R12 ReAuth vor dem Senden: verifySendPassword nutzt denselben Zähler (run vor der Prüfung)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'wallet-guard.cjs'), 'utf8')
  assert.match(src, /function verifySendPassword/)
  assert.match(src, /lockout\.run\(pwKey\(sess\.id, sess\.network\)/)
})

test('R12 Swap: nur festgelegter Proxy; verfälschte Adresse/Betrag/Antwort werden abgelehnt', () => {
  const D = 'https://swap.kallubi-bsv-explorer.de/v1'
  assert.equal(s.DEFAULT_BASE, D)
  assert.equal(s.resolveBase('https://evil.example', false), D)
  assert.equal(s.resolveBase('https://swap.kallubi-bsv-explorer.de.evil.example', false), D)
  const st = { id: '3a2360771439a3', status: 'waiting', fromCurrency: 'bsv', payinAddress: PAYIN, refundAddress: OWN, expectedAmountFrom: 0.5 }
  assert.deepEqual(s.depositFromStatus(st, OWN, { payinAddress: PAYIN, sats: 50000000 }), { address: PAYIN, satoshis: 50000000 })
  assert.throws(() => s.depositFromStatus(Object.assign({}, st, { refundAddress: '1Other' }), OWN, null), /nicht zu dieser Wallet/)
  assert.throws(() => s.depositFromStatus(st, OWN, { payinAddress: OWN, sats: 50000000 }), /Einzahlungsadresse hat sich geändert/)
  assert.throws(() => s.depositFromStatus(st, OWN, { payinAddress: PAYIN, sats: 1 }), /Einzahlungsbetrag hat sich geändert/)
  assert.throws(() => s.depositFromStatus(Object.assign({}, st, { payinAddress: OWN }), OWN, null), /eigene Adresse/)
  const req = s.buildCreate({ from: 'bsv', to: 'btc', amount: '0.5', address: BTC }, OWN, 'main')
  assert.throws(() => s.checkCreated({ id: 'abc123def45678', payinAddress: PAYIN, payoutAddress: 'bc1qanderexxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' }, req))
})

test('R12 Update: Desktop hat keinen Auto-Updater; github.com nur als Browser-Link in der Allowlist', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.doesNotMatch(main, /autoUpdater|electron-updater|latest\.json/)
  const guardSrc = fs.readFileSync(path.join(__dirname, '..', 'wallet-guard.cjs'), 'utf8')
  // github.com darf in der Allowlist stehen, wird aber nicht für stilles Installieren genutzt
  assert.match(guardSrc, /github\.com/)
})
