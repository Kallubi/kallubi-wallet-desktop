'use strict'
// Launch-Fix 9.12.2026 (Kallubi-OK): Hinweis bei auffaellig hoher Gebuehr im Senden-Bestaetigungsdialog – gleiche Schwellen/Texte wie Android feeHelper.feeWarning
require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const KH = require('../ui-helpers.js')
const cfg = require('../wallet-config.cjs')
const fee = require('../wallet-fee.cjs')
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
const W = KH.feeWarning

test('Schwelle high: > 5 % UND > 200 sats (genau 5 % / genau 200 sats = keine Warnung)', () => {
  assert.equal(W(200, 1000), 'none') // 20 %, aber nicht > 200 sats
  assert.equal(W(201, 1000), 'high')
  assert.equal(W(201, 4020), 'none') // genau 5 % (201 / 4020) -> nicht > 5 %
  assert.equal(W(201, 4019), 'high') // knapp ueber 5 %
  assert.equal(W(250, 5000), 'none') // genau 5 %
  assert.equal(W(250, 4999), 'high')
  assert.equal(W(1000, 20000), 'none') // genau 5 %
  assert.equal(W(1000, 19999), 'high')
  assert.equal(W(100, 100), 'none') // kleine Gebuehr, grosse Quote = normal (Mindestgebuehr)
  assert.equal(W(50, 1), 'none')
})
test('Schwelle veryHigh im Einzelnen', () => {
  assert.equal(W(1000, 10000), 'high') // 10 %, fee nicht > 1000 -> faellt auf high (> 5 % und > 200)
  assert.equal(W(1001, 100100), 'none') // genau 1 % -> nicht > 1 %; 1 % < 5 % -> keine
  assert.equal(W(1001, 100099), 'veryHigh') // knapp ueber 1 %
  assert.equal(W(1001, 10000), 'veryHigh')
  assert.equal(W(1000, 99999), 'none') // 1,00001 % aber fee nicht > 1000, nicht > 5 %
  assert.equal(W(5000, 100000), 'veryHigh') // genau 5 % aber > 1 % und > 1000 -> veryHigh
  assert.equal(W(5000, 1e9), 'none') // 0,0005 %
  assert.equal(W(10000, 100000000), 'none') // 0,01 %
})
test('Grenzfaelle: Obergrenze, Nullbetrag, ungueltige Zahlen', () => {
  assert.equal(KH.FEE_WARN_MAX_FEE_SATS, cfg.MAX_FEE_SATS) // gleicher Wert wie die harte Obergrenze (10000)
  assert.equal(cfg.MAX_FEE_SATS, 10000); assert.equal(cfg.MAX_FEE_RATE, 5000) // unveraendert
  assert.equal(W(10000, 1e9), 'none') // genau an der Obergrenze: erlaubt
  assert.equal(W(10001, 1e9), 'blocked')
  assert.equal(W(NaN, 1000), 'blocked'); assert.equal(W(Infinity, 1000), 'blocked'); assert.equal(W(undefined, 1000), 'blocked')
  assert.equal(W(1500, 0), 'none') // Betrag 0: keine Quote (wie Android)
  assert.equal(W(1500, -5), 'none')
  assert.equal(W(1500, NaN), 'none')
  assert.equal(W(0, 1000), 'none')
})
test('Dust-an-Gebuehr (kein Wechselgeld): Warnung folgt der echten Gebuehr', () => {
  // Fall aus dem Fuzz (Satz 4999 sat/kB): 1 Eingang 2104, 331 + 420 -> kein Wechselgeld, Gebuehr 1353
  const p = fee.planCoins([2104], 751, 2, 4999)
  assert.equal(p.change, 0); assert.equal(p.fee, 1353)
  assert.equal(W(p.fee, 751), 'veryHigh')
  // Normalsatz 110: Rest unter Staubgrenze faellt an die Gebuehr, Gebuehr bleibt klein -> keine Warnung
  for (const sum of [3050, 3060, 3070, 3080]) {
    const q = fee.planCoins([sum], 3000, 1, 110)
    if (q.change === 0) assert.ok(q.fee < 200 && W(q.fee, 3000) === 'none', 'Gebuehr ' + q.fee)
  }
  // Satz 1000, Betrag 3700: Summen durchlaufen; jeder Fall ohne Wechselgeld hat Gebuehr = Summe - Betrag, Warnung nach den Schwellen
  let seen = 0
  for (let sum = 3700 + 192; sum <= 3700 + 400; sum++) {
    const q = fee.planCoins([sum], 3700, 1, 1000)
    if (q.change !== 0) continue
    seen++
    assert.equal(q.fee, sum - 3700)
    assert.equal(W(q.fee, 3700), q.fee > 200 && q.fee / 3700 * 100 > 5 ? 'high' : 'none')
  }
  assert.ok(seen > 20)
})
test('Normale Gebuehr (Auto 110 sat/kB) loest nie eine Warnung aus, ausser bei winzigem Betrag mit grosser Gebuehr', () => {
  for (const amt of [1000, 10000, 100000, 1e6, 1e8]) {
    const p = fee.planCoins([amt * 2 + 5000], amt, 1, 110)
    if (amt >= 5000) assert.equal(W(p.fee, amt), 'none', amt + ' / ' + p.fee)
  }
  // Mindestgebuehr 50 sats bei kleinem Betrag: nie > 200 sats
  assert.equal(W(50, 331), 'none')
})
test('Paritaet zu Android: feeWarning gleiche Antwort auf einem dichten Raster', () => {
  const A = process.env.KALLUBI_ANDROID || path.join(__dirname, '..', '..', 'android')
  const reg = path.join(A, 'scripts/ts-register.js')
  if (!fs.existsSync(reg)) return // nur pruefbar, wenn die Android-Quelle daneben liegt
  require(reg)
  const AF = require(path.join(A, 'src/services/feeHelper.ts'))
  const fees = [0, 1, 50, 199, 200, 201, 250, 999, 1000, 1001, 1353, 2000, 5000, 9999, 10000, 10001, 20000, NaN, Infinity]
  const amts = [-1, 0, 1, 50, 100, 331, 751, 999, 1000, 2000, 4019, 4020, 5000, 9999, 10000, 19999, 20000, 99999, 100000, 100099, 100100, 1e6, 1e8, 2.1e15]
  let n = 0
  for (const f of fees) for (const a of amts) { assert.equal(W(f, a), AF.feeWarning(f, a), f + '/' + a); n++ }
  for (let i = 0; i < 3000; i++) { const f = Math.floor(Math.random() * 12000); const a = Math.floor(Math.random() * Math.pow(10, 1 + Math.random() * 8)); assert.equal(W(f, a), AF.feeWarning(f, a), f + '/' + a); n++ }
  assert.ok(n > 3400)
})
test('Texte: gleich wie Android (DE + EN), Obergrenze eingesetzt', () => {
  const A = process.env.KALLUBI_ANDROID || path.join(__dirname, '..', '..', 'android')
  const f = path.join(A, 'src/i18n/r4.ts')
  assert.equal(KH.feeWarningText('high', 'de'), 'Die Gebühr ist im Verhältnis zum Betrag auffällig hoch. Prüfe sie, bevor du sendest.')
  assert.equal(KH.feeWarningText('veryHigh', 'en'), 'Warning: the fee is very high compared with the amount. Check carefully that this is right.')
  assert.equal(KH.feeWarningText('blocked', 'de'), 'Gebühr über der Sicherheitsgrenze (10000 sats) – Senden wird blockiert.')
  assert.equal(KH.feeWarningText('none', 'de'), '')
  if (!fs.existsSync(f)) return
  const src = fs.readFileSync(f, 'utf8')
  for (const lang of ['de', 'en']) for (const k of ['high', 'veryHigh', 'blocked']) {
    const key = { high: 'fhWarnHigh', veryHigh: 'fhWarnVeryHigh', blocked: 'fhBlocked' }[k]
    const raw = KH.feeWarningText(k, lang).replace('10000', '{max}')
    const hits = src.split('\n').filter((l) => l.includes(key + ": '" + raw + "'"))
    assert.ok(hits.length >= 1, lang + ' ' + key)
  }
})
test('Einbau: Hinweis im Bestaetigungsdialog, kein Zusatz-Klick, Senden/Gebuehr/Satzgrenzen unveraendert', () => {
  const r = read('renderer.js')
  assert.ok(/KH\.feeWarning\(prep\.fee, prep\.amount\)/.test(r))
  assert.ok(/role', 'alert'/.test(r.slice(r.indexOf('KH.feeWarning(prep.fee'), r.indexOf('KH.feeWarning(prep.fee') + 600)))
  assert.ok(!/sendYes'\)\.disabled\s*=\s*fw/.test(r)) // kein Sperren/Extra-Klick durch den Hinweis
  assert.ok(/feeRate >= 100 && feeRate <= 5000/.test(r)) // Satzgrenze der Oberflaeche unveraendert
  assert.ok(/MAX_FEE_SATS = 10000/.test(read('wallet-config.cjs')) && /MAX_FEE_RATE = 5000/.test(read('wallet-config.cjs')))
  assert.ok(read('package.json').includes('"version": "1.0.5"'))
})
