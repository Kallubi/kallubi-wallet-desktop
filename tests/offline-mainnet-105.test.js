'use strict'
// 1.0.5 (Vorbereitung, Offline-Mainnet-Beta): Protokoll-Bündel kallubi-sign 571748b (Staub/Wechselgeld hart abgelehnt) + Texte DE/EN.
// Der Mainnet-Schalter ist ab 1.0.5 (Test-Build) AN (BUILD_OFFLINE_MAINNET = true).
require('./_helpers')
const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const off = require('../vendor/kallubi-offline/kallubi-offline.js')
const svc = require('../wallet-offline.cjs')
const S = (() => { const w = {}; require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../offline-strings.js'), 'utf8'), { window: w }); return w.OFFLINE_STRINGS })()
const NEW = ['CHANGE_TOO_SMALL', 'DUST_OUTPUT', 'DUST_CHANGE', 'MISSING_CHANGE']

test('1.0.5: Protokoll-Bündel ist der Stand mit Staub-/Wechselgeld-Sperre und ohne 1-sat-Münzen offline', () => {
  const js = fs.readFileSync(path.join(__dirname, '../vendor/kallubi-offline/kallubi-offline.js'))
  assert.equal(crypto.createHash('sha256').update(js).digest('hex'), 'b43a32f3c955a4d87bf73662ee3345e26715d3f31016b3a479000c7a873d9d25')
  assert.equal(typeof off.unreturnedChangeSats, 'function')
  assert.equal(off.CHANGE_OUTPUT_BYTES, 34)
  assert.equal(off.DUST_LIMIT_SATS, 55n)
})

test('1.0.5: neue Codes haben Texte DE und EN, und Fehler werden zu diesen Texten', () => {
  for (const c of NEW) {
    const t = S['e_' + c]
    assert.ok(Array.isArray(t) && t.length === 2 && t[0].length > 20 && t[1].length > 20, c)
    assert.match(t[0], /Nichts wurde gesendet/); assert.match(t[1], /Nothing was sent/)
  }
  assert.deepEqual(svc.toResult(new off.KsError('CHANGE_TOO_SMALL', 'x')), { error: 'CHANGE_TOO_SMALL' })
})

test('1.0.5: Rest ohne Wechselgeld – unter 55 sats geht an die Gebühr, ab 55 sats fehlt Wechselgeld', () => {
  const bytes = 192
  const normal = off.normalFeeSats(bytes + off.CHANGE_OUTPUT_BYTES)
  assert.ok(off.unreturnedChangeSats(normal + 54n, bytes) < 55n)
  assert.ok(off.unreturnedChangeSats(normal + 55n, bytes) >= 55n)
})

test('1.0.5: Offline-Mainnet ist im Paket AN (Bau-Konstante), Umgebung ändert im Paket nichts; ohne Bau-Schalter nur ungepackt mit =1', () => {
  assert.equal(svc.BUILD_OFFLINE_MAINNET, true)
  assert.equal(svc._switchFor({ build: true, packaged: true, env: undefined }), true)
  assert.equal(svc._switchFor({ build: false, packaged: true, env: '1' }), false)
  assert.equal(svc._switchFor({ build: false, packaged: false, env: '1' }), true)
  assert.equal(svc._switchFor({ build: false, packaged: false, env: 'true' }), false)
})

test('1.0.5 M1: e_CHANGE_TOO_SMALL nennt die 54-sat-Grenze und die normale Gebühr (DE/EN)', () => {
  assert.match(S.e_CHANGE_TOO_SMALL[0], /höchstens 54 sats über der normalen Gebühr/)
  assert.match(S.e_CHANGE_TOO_SMALL[1], /at most 54 sats above the normal fee/)
  assert.doesNotMatch(S.e_CHANGE_TOO_SMALL[0], /Der Rest ist zu klein/)
})
