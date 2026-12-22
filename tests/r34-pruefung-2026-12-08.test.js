'use strict'
/**
 * 8.12.2026 (Karl-OK, Sicherheitsprüfung M1): NODE_USE_SYSTEM_CA würde Node/Electron zusätzlich allen Stammzertifikaten des
 * Betriebssystems vertrauen lassen (inkl. nachinstallierter). Das gepackte Programm startet dann – wie bei NODE_EXTRA_CA_CERTS – nicht.
 * Ungepackt (Quellcode/Test/E2E) setzt Electron die Variable selbst auf „1“ → dort NICHT prüfen.
 */
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const guard = require('../wallet-guard.cjs')

test('8.12.: gepackt + NODE_USE_SYSTEM_CA gesetzt → Start-Abbruch', () => {
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1' }, true), ['NODE_USE_SYSTEM_CA'])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: 'true' }, true), ['NODE_USE_SYSTEM_CA'])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '0' }, true), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '' }, true), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({}, true), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1', NODE_EXTRA_CA_CERTS: '/tmp/x.pem', NODE_TLS_REJECT_UNAUTHORIZED: '0' }, true),
    ['NODE_TLS_REJECT_UNAUTHORIZED', 'NODE_EXTRA_CA_CERTS', 'NODE_USE_SYSTEM_CA'])
  assert.ok(guard.UNSAFE_ENV_NAMES.includes('NODE_USE_SYSTEM_CA'))
  const t = guard.unsafeNetEnvText(['NODE_USE_SYSTEM_CA'], true)
  assert.match(t.body, /NODE_USE_SYSTEM_CA/)
  assert.match(guard.unsafeNetEnvText(['NODE_USE_SYSTEM_CA'], false).body, /NODE_USE_SYSTEM_CA/)
})

test('8.12.: ungepackt (Electron setzt NODE_USE_SYSTEM_CA selbst) → kein Abbruch; ohne Angabe wie ungepackt', () => {
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1' }, false), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1' }), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1' }, 'yes'), [])
  assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_USE_SYSTEM_CA: '1', NODE_EXTRA_CA_CERTS: '/x.pem' }, false), ['NODE_EXTRA_CA_CERTS'])
})

test('8.12.: bisherige Regeln unverändert (gepackt und ungepackt)', () => {
  for (const p of [true, false]) {
    assert.deepStrictEqual(guard.unsafeNetEnv({}, p), [])
    assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_TLS_REJECT_UNAUTHORIZED: '1', NODE_EXTRA_CA_CERTS: '' }, p), [])
    assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_TLS_REJECT_UNAUTHORIZED: '0' }, p), ['NODE_TLS_REJECT_UNAUTHORIZED'])
    assert.deepStrictEqual(guard.unsafeNetEnv({ NODE_EXTRA_CA_CERTS: '/x.pem' }, p), ['NODE_EXTRA_CA_CERTS'])
  }
})

test('8.12.: main.js übergibt app.isPackaged an die Prüfung', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8')
  assert.match(src, /guard\.unsafeNetEnv\(process\.env, app\.isPackaged\)/)
})
