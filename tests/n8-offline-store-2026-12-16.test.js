'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const svc = require('../wallet-offline.cjs')

function fake () {
  const key = Buffer.from('n8-test-key-not-a-secret')
  return {
    isEncryptionAvailable () { return true },
    encryptString (s) {
      const b = Buffer.from(s, 'utf8')
      const out = Buffer.alloc(b.length)
      for (let i = 0; i < b.length; i++) out[i] = b[i] ^ key[i % key.length]
      return out
    },
    decryptString (b) {
      const out = Buffer.alloc(b.length)
      for (let i = 0; i < b.length; i++) out[i] = b[i] ^ key[i % key.length]
      return out.toString('utf8')
    }
  }
}

test('N8: Offline-Ablage liegt verschlüsselt auf der Platte und wird wieder gelesen', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-n8-'))
  const kv = svc.fileKv(dir, fake())
  const plain = JSON.stringify({ v: 1, signers: [{ xpub: 'xpub-public-account-marker' }], pending: [], done: [] })
  await kv.set('kallubi.offline.v1', plain)
  const disk = fs.readFileSync(path.join(dir, 'kallubi.offline.v1.json'), 'utf8')
  assert.equal(disk.includes('xpub-public-account-marker'), false)
  assert.equal(JSON.parse(disk).kallubiEnc, 1)
  assert.equal(await kv.get('kallubi.offline.v1'), plain)
})

test('N8: alte Klartext-Datei wird gelesen und beim Lesen verschlüsselt', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-n8-'))
  const file = path.join(dir, 'kallubi.offline.v1.json')
  const plain = JSON.stringify({ v: 1, signers: [{ xpub: 'legacy-marker' }], pending: [], done: [] })
  fs.writeFileSync(file, plain)
  const kv = svc.fileKv(dir, fake())
  assert.equal(await kv.get('kallubi.offline.v1'), plain)
  const disk = fs.readFileSync(file, 'utf8')
  assert.equal(disk.includes('legacy-marker'), false)
  assert.equal(JSON.parse(disk).kallubiEnc, 1)
  assert.equal(await kv.get('kallubi.offline.v1'), plain)
})

test('N8: ohne Verschlüsselung bleibt Klartext lesbar (Test ohne Electron)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-n8-'))
  const kv = svc.fileKv(dir, null)
  await kv.set('kallubi.offline.v1', '{"v":1}')
  assert.equal(fs.readFileSync(path.join(dir, 'kallubi.offline.v1.json'), 'utf8'), '{"v":1}')
  assert.equal(await kv.get('kallubi.offline.v1'), '{"v":1}')
})
