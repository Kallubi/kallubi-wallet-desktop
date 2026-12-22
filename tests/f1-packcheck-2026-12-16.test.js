'use strict'
/** F1 (16.12.2026): Startprüfung nach dem Packen erkennt falsch zusammengelegte Abhängigkeiten (bip39 → @noble/hashes 2.x). */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const pc = require('../scripts/after-pack-check.cjs')

function tree (hashesTop, nested) {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), 'packcheck-'))
  const w = (p, o) => { fs.mkdirSync(path.dirname(path.join(r, p)), { recursive: true }); fs.writeFileSync(path.join(r, p), JSON.stringify(o)) }
  w('package.json', { name: 'app', dependencies: { bip39: '3.1.0', '@scure/bip32': '2.3.0' } })
  w('node_modules/bip39/package.json', { name: 'bip39', version: '3.1.0', dependencies: { '@noble/hashes': '^1.2.0' } })
  w('node_modules/@scure/bip32/package.json', { name: '@scure/bip32', version: '2.3.0', dependencies: { '@noble/hashes': '2.3.0' } })
  w('node_modules/@noble/hashes/package.json', { name: '@noble/hashes', version: hashesTop })
  if (nested) w(nested + '/package.json', { name: '@noble/hashes', version: nested.includes('bip39') ? '1.8.0' : '2.3.0' })
  return r
}

test('F1: hoisted @noble/hashes 2.3.0 under bip39 is reported', function () {
  const r = pc.checkTree(tree('2.3.0'))
  assert.ok(r.problems.some((p) => /bip39 → @noble\/hashes braucht \^1\.2\.0, gefunden 2\.3\.0/.test(p)), r.problems.join('; '))
})

test('F1: correct layout (1.8.0 on top, 2.3.0 nested under @scure/bip32) passes', function () {
  const r = pc.checkTree(tree('1.8.0', 'node_modules/@scure/bip32/node_modules/@noble/hashes'))
  assert.deepEqual(r.problems, [])
})

test('F1: nested 1.x under bip39 (layout of 1.0.4) passes', function () {
  const r = pc.checkTree(tree('2.3.0', 'node_modules/bip39/node_modules/@noble/hashes'))
  assert.deepEqual(r.problems.filter((p) => /bip39/.test(p)), [])
})

test('F1: a missing dependency is reported', function () {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), 'packcheck-'))
  fs.writeFileSync(path.join(r, 'package.json'), JSON.stringify({ name: 'app', dependencies: { qrcode: '1.5.4' } }))
  fs.mkdirSync(path.join(r, 'node_modules', 'qrcode'), { recursive: true })
  fs.writeFileSync(path.join(r, 'node_modules', 'qrcode', 'package.json'), JSON.stringify({ name: 'qrcode', version: '1.5.4', dependencies: { pngjs: '^5.0.0' } }))
  assert.ok(pc.checkTree(r).problems.some((p) => /pngjs fehlt/.test(p)))
})

test('F1: afterPack runs the start check before the fuses', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'after-pack.cjs'), 'utf8')
  const i = src.indexOf("require('./after-pack-check.cjs').checkAsar(asars[0])")
  assert.ok(i > 0 && i < src.indexOf('return fuses.default(context)'))
})
