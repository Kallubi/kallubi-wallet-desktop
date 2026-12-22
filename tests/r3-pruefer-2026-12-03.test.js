'use strict'
/** R3 Zweit-Prüfer + Karls OK (3.12.2026): A4, A5, B1, B2, B6, B8, B10 – Desktop gleich wie Android. Offline. */
require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const KH = require('../ui-helpers.js')
const R = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8') }

// gleiche Tabelle wie Android tests/r3-pruefer-2026-12-03.test.ts (formatFiat)
const FIAT = [
  [1234.567, 'EUR', 'DE', '1.234,57 €'], [1234.567, 'USD', 'DE', '$1.234,57'], [1234.567, 'USD', 'EN', '$1,234.57'],
  [0.0034, 'EUR', 'DE', '0,0034 €'], [0.0034, 'USD', 'EN', '$0.0034'], [0.00001, 'EUR', 'DE', '< 0,0001 €'], [0.00001, 'USD', 'EN', '< $0.0001'],
  [0, 'USD', 'EN', '$0.00'], [0.01, 'EUR', 'DE', '0,01 €'], [-2.5, 'EUR', 'DE', '−2,50 €'],
]
test('A5: Fiat-Anzeige gleich wie Android formatFiat (auch unter 1 Cent)', () => {
  for (const [v, c, l, want] of FIAT) assert.equal(KH.formatFiat(v, c, l), want, v + ' ' + c + ' ' + l)
  assert.match(R('renderer.js'), /return KH\.formatFiat\(Number\(sats\) \/ 1e8 \* rate, cur/)
  assert.match(R('ui-r4.js'), /return KH\.formatFiat\(sats \/ 1e8 \* rate, cur/)
  assert.doesNotMatch(R('ui-r4.js'), /maximumSignificantDigits/)
})
test('A4: Privat-Modus blendet die Wert-Zeile beim Tausch aus', () => {
  assert.match(R('ui-r4.js'), /hideBalance \? \(network === 'main' \? '≈ ••••' : ''\)/)
})
test('B1: Offline-Mainnet im Paket per Bau-Konstante (1.0.5: AN) – Umgebungsvariable wirkt nur aus dem Quellordner', () => {
  const off = require('../wallet-offline.cjs')
  assert.equal(off.BUILD_OFFLINE_MAINNET, true)
  const S = off._switchFor
  assert.equal(S({ build: true, packaged: true, env: undefined }), true)
  assert.equal(S({ build: false, packaged: true, env: '1' }), false)
  assert.equal(S({ build: false, packaged: true, env: undefined }), false)
  assert.equal(S({ build: false, packaged: false, env: '1' }), true)
  assert.equal(S({ build: false, packaged: false, env: 'true' }), false)
  assert.equal(S({ build: true, packaged: true, env: '' }), true)
})
test('B2: eigene Wallet-Adressen im Rückerstattungs-/Zielfeld abgelehnt (Main-Prozess + Anzeige), DE/EN-Meldung erklärt warum', () => {
  const m = R('main.js')
  assert.match(m, /function swapOwnSet \(s\)/)
  assert.match(m, /sweep\.sessionAddresses\(s\)/)
  assert.match(m, /changeMod\.ownChangeAddresses\(s, changeDeps\)/)
  assert.match(m, /body\.from !== 'bsv' && ownSet\.has\(String\(body\.refundAddress\)\.trim\(\)\)\) throw new Error\('Swap: refund_is_own'\)/)
  // Prüfung VOR Schätzung und Anlegen beim Anbieter
  assert.ok(m.indexOf("throw new Error('Swap: refund_is_own')") < m.indexOf('swapLib.checkEstimateFor(est, body)'))
  assert.match(R('preload.js'), /swapIsOwn: function \(opts\) \{ return call\('swap:isOwn', opts\) \}/)
  const u = R('ui-r4.js')
  assert.match(u, /swErrRefundMine: 'Das ist eine Adresse deiner Kallubi-Wallet \(BSV\), keine \{c\}-Adresse\. BSV-Adressen sehen aus wie alte BTC- oder BCH-Adressen/)
  assert.match(u, /swErrRefundMine: 'This is an address of your Kallubi wallet \(BSV\), not a \{c\} address\./)
  assert.match(u, /if \(isOwnAddr\(r\)\) return tf\('swErrRefundMine'/)
  const E = require('../i18n-errors.js')
  const tr = E.translateError || E.errText || E.translate
  if (typeof tr === 'function') assert.match(String(tr('Swap: refund_is_own', 'de')), /Kallubi-Wallet/)
})
test('B6: Verbindungs-Hinweis nicht durchklickbar, Platz unten frei', () => {
  const css = R('styles.css')
  const nb = css.slice(css.indexOf('#netBanner{'), css.indexOf('}', css.indexOf('#netBanner{')))
  assert.doesNotMatch(nb, /pointer-events\s*:\s*none/)
  assert.match(R('ui-r6.js'), /mn\.style\.paddingBottom = want/)
})
test('B8/B10: Tresor-Text nennt die Geräte-Uhr, Mindestbetrag in BSV und sats', () => {
  const t = R('ui-r8.js')
  assert.match(t, /die Uhrzeit des Geräts vorstellt/); assert.match(t, /sets the device clock forward/)
  const e = R('i18n-errors.js')
  assert.match(e, /mind\. 0,00001 BSV \(1\.000 sats\)/); assert.match(e, /at least 0\.00001 BSV \(1,000 sats\)/)
})
