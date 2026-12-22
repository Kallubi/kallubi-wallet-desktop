// Unabhängige Prüfung 2026-11: Signaturprüfung, Preis-Plausibilität, kein stiller Testnet-Rückfall, keine eingebauten Wallets.
'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { PrivateKey, P2PKH, Transaction, UnlockingScript } = require('@bsv/sdk')
const core = require('../wallet-core.cjs')
const price = require('../wallet-price.cjs')

async function signedFixture (sats) {
  const key = PrivateKey.fromRandom() // nur im Speicher, nie gespeichert
  const addr = key.toPublicKey().toAddress('mainnet')
  const src = new Transaction()
  src.addInput({ sourceTXID: '00'.repeat(32), sourceOutputIndex: 0, unlockingScript: new UnlockingScript(), sequence: 0xffffffff })
  src.addOutput({ satoshis: sats, lockingScript: new P2PKH().lock(addr) })
  const tx = new Transaction()
  tx.addInput({ sourceTransaction: src, sourceOutputIndex: 0, unlockingScriptTemplate: new P2PKH().unlock(key), sequence: 0xffffffff })
  tx.addOutput({ satoshis: sats - 100, lockingScript: new P2PKH().lock(addr) })
  await tx.sign()
  return { raw: tx.toHex(), lock: new P2PKH().lock(addr).toHex(), sats: sats }
}

test('Signaturprüfung: echte BIP143/FORKID-Signatur wird angenommen', async () => {
  const f = await signedFixture(10000)
  assert.equal(core.verifySignedInputs(f.raw, [{ satoshis: f.sats, lockingScriptHex: f.lock }]), true)
})

test('Signaturprüfung: falscher Betrag (BIP143 bindet den Betrag) wird abgelehnt', async () => {
  const f = await signedFixture(10000)
  assert.throws(() => core.verifySignedInputs(f.raw, [{ satoshis: f.sats + 1, lockingScriptHex: f.lock }]), /Signaturprüfung fehlgeschlagen/)
})

test('Signaturprüfung: fremdes Sperrskript wird abgelehnt', async () => {
  const f = await signedFixture(10000)
  const other = new P2PKH().lock(PrivateKey.fromRandom().toPublicKey().toAddress('mainnet')).toHex()
  assert.throws(() => core.verifySignedInputs(f.raw, [{ satoshis: f.sats, lockingScriptHex: other }]), /Schlüssel passt nicht/)
})

test('Signaturprüfung: Sighash-Byte ≠ 0x41 wird abgelehnt', async () => {
  const f = await signedFixture(10000)
  const tx = Transaction.fromHex(f.raw)
  const pubHex = Buffer.from(tx.inputs[0].unlockingScript.chunks[1].data).toString('hex')
  const i = f.raw.indexOf('4121' + pubHex)
  assert.ok(i > 0)
  const raw = f.raw.slice(0, i) + '0121' + pubHex + f.raw.slice(i + 4 + pubHex.length) // SIGHASH_ALL ohne FORKID
  assert.throws(() => core.verifySignedInputs(raw, [{ satoshis: f.sats, lockingScriptHex: f.lock }]), /Sighash/)
})

test('Signaturprüfung: veränderter Ausgang nach dem Signieren wird abgelehnt', async () => {
  const f = await signedFixture(10000)
  const t0 = Transaction.fromHex(f.raw)
  const tx = new Transaction(t0.version, t0.inputs, [{ satoshis: t0.outputs[0].satoshis - 1, lockingScript: t0.outputs[0].lockingScript }], t0.lockTime)
  assert.notEqual(tx.toHex(), f.raw)
  assert.throws(() => core.verifySignedInputs(tx.toHex(), [{ satoshis: f.sats, lockingScriptHex: f.lock }]), /Eingang 1/)
})

test('Signaturprüfung: falsche Anzahl Quellen wird abgelehnt', async () => {
  const f = await signedFixture(10000)
  assert.throws(() => core.verifySignedInputs(f.raw, []), /Eingänge/)
})

test('listUtxos: ohne Netz kein stiller Testnet-Rückfall', async () => {
  await assert.rejects(core.listUtxos('1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA'), /NETWORK_REQUIRED/)
})

test('Preis: EUR/USD-Verhältnis muss plausibel sein (sonst verworfen)', () => {
  assert.ok(price.parseCoinGecko({ 'bitcoin-cash-sv': { eur: 30, usd: 33 } }))
  assert.equal(price.parseCoinGecko({ 'bitcoin-cash-sv': { eur: 30, usd: 3300 } }), null)
  assert.equal(price.parseCoinGecko({ 'bitcoin-cash-sv': { eur: 3000, usd: 33 } }), null)
})

/* ---------------- Keine eingebauten Wallets ---------------- */
const ROOT = path.join(__dirname, '..')
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
function b58check (s) {
  let n = 0n
  for (const c of s) { const i = B58.indexOf(c); if (i < 0) return null; n = n * 58n + BigInt(i) }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex
  let b = Buffer.from(n === 0n ? '' : hex, 'hex')
  const pad = s.length - s.replace(/^1+/, '').length
  b = Buffer.concat([Buffer.alloc(pad), b])
  if (b.length < 5) return null
  const body = b.subarray(0, b.length - 4)
  const sum = crypto.createHash('sha256').update(crypto.createHash('sha256').update(body).digest()).digest().subarray(0, 4)
  return sum.equals(b.subarray(b.length - 4)) ? body : null
}
// Ausgelieferte Dateien = Build-Allowlist aus package.json (genau das landet im Programm)
const shipped = require('../package.json').build.files.filter(function (f) { return !/[*!]/.test(f) })
// Einzige erlaubte Adresse im Programmcode: die bekannte „Brenn“-Adresse (ohne Schlüssel) für die Swap-Vorschau
const ALLOWED = new Set(['1111111111111111111114oLvT2'])

test('Keine eingebauten Wallets: Programmdateien enthalten keine Adresse, keinen WIF/xprv und keine Wörterliste-Phrase', () => {
  const words = new Set(require('bip39').wordlists.english)
  const hits = []
  shipped.forEach(function (rel) {
    const p = path.join(ROOT, rel)
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory() || /\.(png|jpg|ico|svg)$/i.test(p)) return
    const t = fs.readFileSync(p, 'utf8')
    ;(t.match(/[1-9A-HJ-NP-Za-km-z]{26,112}/g) || []).forEach(function (s) {
      if (ALLOWED.has(s)) return
      const d = b58check(s)
      if (!d) return
      if ((d.length === 21) || (d.length >= 33 && (d[0] === 0x80 || d[0] === 0xef)) || d.length === 78) hits.push(rel + ': ' + s.slice(0, 4) + '…')
    })
    // Seed-Phrase = 12–24 Wörter der BIP39-Liste, nur durch Leerzeichen getrennt (eine Wortliste als Array zählt nicht)
    ;(t.match(/[a-z]+(?: [a-z]+){11,23}/g) || []).forEach(function (m) {
      const ws = m.split(' ')
      let run = 0
      ws.forEach(function (w) { run = words.has(w) ? run + 1 : 0; if (run === 12) hits.push(rel + ': 12 Seed-Wörter am Stück') })
    })
  })
  assert.deepEqual(hits, [])
})

test('Keine eingebauten Wallets: keine Wallet-Dateien im Repo oder in der Build-Liste', () => {
  const bad = /(^|\/)(wallet\.enc\.json.*|wallets-index.*\.json|timelocks\.json|.*\.wif|.*seed-neu.*)$/i
  const files = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean)
  assert.deepEqual(files.filter(function (f) { return bad.test(f) }), [])
  assert.deepEqual(shipped.filter(function (f) { return bad.test(f) }), [])
})

// Bekannte echte Adressen (Projekt/Test-Wallets/alte Builds) nur als SHA-256 – so steht keine davon im Code.
const DENY_SHA256 = new Set(require('./vectors/deny-addresses.json').sha256)
test('Keine eingebauten Wallets: keine bekannte echte Adresse irgendwo im Repo (auch Tests)', () => {
  const files = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean)
  const hits = []
  files.forEach(function (rel) {
    const p = path.join(ROOT, rel)
    if (!fs.existsSync(p) || fs.statSync(p).size > 5e6) return
    const t = fs.readFileSync(p).toString('latin1')
    ;(t.match(/[1-9A-HJ-NP-Za-km-z]{25,35}/g) || []).forEach(function (s) {
      if (DENY_SHA256.has(crypto.createHash('sha256').update(s).digest('hex'))) hits.push(rel)
    })
  })
  assert.deepEqual(hits, [])
})
