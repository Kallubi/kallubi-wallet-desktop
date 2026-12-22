'use strict'
// 1.0.5: Offline-Signer-Kopplung über den öffentlichen Kontoschlüssel – unbegrenzte Empfangsadressen, Wechselgeld-Kette, alte Liste als Rückfall
const test = require('node:test')
const assert = require('node:assert/strict')
const { HD, Mnemonic, Utils } = require('@bsv/sdk')
const off = require('../vendor/kallubi-offline/kallubi-offline.js')
const R = require('../wallet-receive.cjs')

const WORDS = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const root = HD.fromSeed(Mnemonic.fromString(WORDS).toSeed())
function accountFor (net, path) {
  const acc = root.derive(path)
  const a = { network: net, deviceId: new Uint8Array(8), label: path, publicKey: Uint8Array.from(acc.pubKey.encode(true)), chainCode: Uint8Array.from(acc.chainCode) }
  a.deviceId = off.computeDeviceId(net, off.accountPkh(a, 0, 0))
  return a
}
const sdkAddr = (path, net) => root.derive(path).pubKey.toAddress(net === 'mainnet' ? [0x00] : [0x6f])

test('Kontoschlüssel: Adressen stimmen mit @bsv/sdk überein (Testnet und Mainnet, Empfang und Wechselgeld)', () => {
  for (const [net, p] of [['testnet', "m/44'/1'/0'"], ['mainnet', "m/44'/236'/0'"]]) {
    const a = accountFor(net, p)
    for (const [c, i] of [[0, 0], [0, 21], [0, 250], [1, 0], [1, 33]]) {
      assert.equal(off.netAddressFromPkh(off.accountPkh(a, c, i), net), sdkAddr(p + '/' + c + '/' + i, net), net + ' ' + c + '/' + i)
    }
    const back = off.decodeMessage(off.encodeAccountKey(a))
    assert.equal(back.type, off.TYPE_ACCOUNT_KEY)
    assert.equal(off.parsePairing(off.encodeAccountKey(a)).kind, 'account')
  }
})

test('Kontoschlüssel: privater Schlüssel im Kopplungs-Code wird abgelehnt', () => {
  const a = accountFor('testnet', "m/44'/1'/0'")
  const priv = Uint8Array.from(root.derive("m/44'/1'/0'").privKey.toArray('be', 32))
  assert.throws(() => off.encodeAccountKey(Object.assign({}, a, { publicKey: priv })), (e) => e instanceof off.KsError)
  const raw = off.encodeAccountKey(a)
  const at = raw.length - 4 - 65
  const head = off.concat(raw.slice(0, at), Uint8Array.of(0), priv, a.chainCode)
  const bad = off.concat(head, Utils.toArray(Utils.toHex(require('node:crypto').createHash('sha256').update(require('node:crypto').createHash('sha256').update(head).digest()).digest().subarray(0, 4)), 'hex'))
  assert.throws(() => off.decodeMessage(Uint8Array.from(bad)), (e) => e instanceof off.KsError && e.code === 'PRIVATE_MATERIAL')
})

test('Live-Prüfung Kontoschlüssel: läuft über die 20 hinaus, nie „erschöpft“; alte Liste bleibt bei 20 mit Hinweis', async () => {
  R.offlineClear()
  const a = accountFor('testnet', "m/44'/1'/0'")
  const addr = (i) => off.netAddressFromPkh(off.accountPkh(a, 0, i), 'testnet')
  const used = new Set(Array.from({ length: 27 }, (_, i) => addr(i)))
  const list = Array.from({ length: 20 }, (_, i) => addr(i))
  let saved = 0
  let calls = 0
  const deps = { isUsed: async (w) => { calls++; return new Map(w.map((x) => [x, used.has(x) ? 1 : 0])) }, hasHistory: async (x) => used.has(x), getPersisted: () => saved, savePersisted: (_f, i) => { saved = i } }
  const more = async (from) => Array.from({ length: 20 }, (_, k) => addr(from + k))
  let r = await R.offlineCheck(list, deps, more)
  r = await R.offlineCheck(list, deps, more)
  assert.equal(r.exhausted, false)
  assert.equal(r.address, addr(27))
  assert.equal(r.index, 27)
  assert.ok(calls <= 2, 'one bulk request per check')
  R.offlineClear()
  saved = 0
  const old = await R.offlineCheck(list, deps)
  assert.equal(old.exhausted, true)
  assert.equal(old.index, 19)
})
