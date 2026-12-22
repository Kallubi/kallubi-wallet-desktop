'use strict'
/**
 * Prüfung 2026-11, Entscheidungen K-9 (freie Betragseingabe ab 55 sats, klarer Hinweis darunter) und
 * K-12 (Eingabe in USD und EUR, gleiche Regeln wie Android: ganze sats, Kurs der gewählten Währung, Kurs-Alter).
 */
require('./_helpers')
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const KH = require('../ui-helpers.js')
const cfg = require('../wallet-config.cjs')
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
const NOW = 1_800_000_000_000

test('K-9: Untergrenze der Eingabe = Staubgrenze der Wallet (55 sats)', () => {
  assert.equal(KH.MIN_SEND_SATS, cfg.DUST_LIMIT_SATS)
  assert.equal(KH.MIN_SEND_SATS, 55)
})

test('K-9: jeder Betrag ab 55 sats geht (sats und BSV), darunter klarer Hinweis „dust“', () => {
  for (const n of [55, 56, 100, 300, 500, 545, 546, 1000, 123456789]) {
    assert.deepEqual(KH.parseSendAmount(String(n), 'sats'), { ok: true, sats: n }, String(n))
  }
  assert.deepEqual(KH.parseSendAmount('0,000003', 'bsv'), { ok: true, sats: 300 })
  assert.deepEqual(KH.parseSendAmount('0.00000055', 'bsv'), { ok: true, sats: 55 })
  for (const n of ['1', '54']) assert.equal(KH.parseSendAmount(n, 'sats').err, 'dust', n)
  assert.equal(KH.parseSendAmount('0.00000054', 'bsv').err, 'dust')
  assert.equal(KH.parseSendAmount('0', 'sats').err, 'zero')
  assert.equal(KH.parseSendAmount('', 'sats').err, 'empty')
  // parseAmount selbst bleibt ohne Untergrenze (Timelock-Stunden nutzen es)
  assert.deepEqual(KH.parseAmount('5', 'sats'), { ok: true, sats: 5 })
})

test('K-9: das Senden-Feld nutzt die Untergrenze; Hinweistexte DE+EN', () => {
  const r = read('renderer.js')
  assert.match(r, /function sendAmountOf\(val, unit\)\{ return KH\.parseSendAmount\(val, unit, fiatPriceFor\(unit\), priceAt\) \}/)
  assert.match(r, /let amtRes = sendAmountOf\(amtRaw, sendUnit\)/)
  assert.match(r, /const r = sendAmountOf\(val, unit\)/)
  const u = read('ui-r5.js')
  assert.match(u, /amtErr_dust: 'Mindestens 55 sats/)
  assert.match(u, /amtErr_dust: 'At least 55 sats/)
  assert.match(u, /amtErr_priceOld: 'Der Kurs ist veraltet/)
  assert.match(u, /amtErr_priceOld: 'The price is out of date/)
})

test('K-12: USD und EUR – Kurs der gewählten Währung, ganze sats (kaufmännisch gerundet), höchstens 2 Nachkommastellen', () => {
  assert.deepEqual(KH.parseSendAmount('25', 'eur', 40, NOW, NOW), { ok: true, sats: 62_500_000 })
  assert.deepEqual(KH.parseSendAmount('25', 'usd', 50, NOW, NOW), { ok: true, sats: 50_000_000 })
  assert.deepEqual(KH.parseSendAmount('0,01', 'usd', 41.37, NOW, NOW), { ok: true, sats: 24_172 }) // 24171.62… → 24172
  assert.deepEqual(KH.parseSendAmount('1.5', 'eur', 3, NOW, NOW), { ok: true, sats: 50_000_000 })
  assert.equal(KH.parseSendAmount('1,234', 'eur', 40, NOW, NOW).err, 'ambiguous') // i18n-105: 1,234 = 1,234 oder 1234?
  assert.equal(KH.parseSendAmount('1e3', 'usd', 40, NOW, NOW).err, 'format')
  assert.equal(KH.parseSendAmount('0,00', 'usd', 40, NOW, NOW).err, 'zero')
  // winziger Fiat-Betrag ergibt weniger als 55 sats → klarer Hinweis
  assert.equal(KH.parseSendAmount('0,01', 'usd', 1e6, NOW, NOW).err, 'dust')
  for (const v of ['0,01', '1', '19,99', '25', '1234,56']) {
    const r = KH.parseSendAmount(v, 'eur', 37.21, NOW, NOW)
    assert.ok(r.ok && Number.isSafeInteger(r.sats), v)
  }
})

test('K-12: ohne Kurs, mit unsinnigem, zu altem oder zukünftigem Kurs wird NICHT umgerechnet', () => {
  for (const p of [null, undefined, 0, -1, NaN, Infinity, 2e7, '40']) assert.equal(KH.parseSendAmount('5', 'eur', p, NOW, NOW).err, 'price', String(p))
  assert.equal(KH.parseSendAmount('5', 'usd', 40, NOW - KH.MAX_FIAT_RATE_AGE_MS - 1, NOW).err, 'priceOld')
  assert.equal(KH.parseSendAmount('5', 'usd', 40, 0, NOW).err, 'priceOld')
  assert.equal(KH.parseSendAmount('5', 'usd', 40, NOW + 120_000, NOW).err, 'priceOld')
  assert.equal(KH.parseSendAmount('5', 'usd', 40, NOW - KH.MAX_FIAT_RATE_AGE_MS, NOW).ok, true)
  assert.equal(KH.MAX_FIAT_RATE_AGE_MS, 15 * 60 * 1000)
})

test('K-12: Einheitenwechsel EUR ⇄ sats/BSV behält den Wert; Anzeige mit 2 Nachkommastellen', () => {
  assert.equal(KH.amountInputText(100_000_000, 'eur', 37.21, 'de'), '37,21')
  assert.equal(KH.amountInputText(100_000_000, 'eur', 37.21, 'en'), '37.21')
  assert.equal(KH.amountInputText(100_000_000, 'eur', null, 'de'), '')
  const back = KH.parseAmount(KH.amountInputText(62_500_000, 'eur', 40, 'de'), 'eur', 40)
  assert.deepEqual(back, { ok: true, sats: 62_500_000 })
})

test('K-12: Oberfläche – EUR-Knopf neben USD, EUR auch bei weiteren Empfängern, Max/Zahlungslink springen auf BSV (exakt)', () => {
  const h = read('index.html')
  assert.match(h, /<button type="button" data-unit="usd">≈ USD<\/button>\s*<button type="button" data-unit="eur">≈ EUR<\/button>/)
  const r = read('renderer.js')
  assert.match(r, /\['usd','≈ USD'\],\['eur','≈ EUR'\]/)
  assert.match(r, /if \(u === 'eur'\) return priceEur > 0 \? priceEur : null/)
  assert.match(r, /if \(network !== 'main'\) return null/) // Testnet: nie ein Kurs
  const u = read('ui-r5.js')
  assert.equal((u.match(/if \(isFiatUnit\(sendUnit\)\) \{/g) || []).length, 2)
})

test('K-12: Kursquelle unverändert – CoinGecko zuerst (EUR+USD), Rückfall nur USD, unstimmige EUR/USD-Paare verworfen', () => {
  const P = require('../wallet-price.cjs')
  assert.match(P.COINGECKO_URL, /vs_currencies=eur,usd/)
  assert.deepEqual(Object.keys(P.parseCoinGecko({ 'bitcoin-cash-sv': { eur: 30, usd: 35 } }, 1)).sort(), ['EUR', 'USD', 'at', 'source'])
  assert.equal(P.parseCoinGecko({ 'bitcoin-cash-sv': { eur: 30, usd: 300 } }, 1), null)
  assert.equal(P.parseWocUsd({ rate: 35 }, 1).EUR, null)
})

test('Standard-Sendeeinheit ist BSV; eine gespeicherte gültige Wahl bleibt, Ungültiges fällt auf BSV zurück', () => {
  assert.equal(KH.DEFAULT_SEND_UNIT, 'bsv')
  assert.deepEqual(KH.AMOUNT_UNITS, ['sats', 'bsv', 'usd', 'eur'])
  assert.equal(KH.SEND_UNIT_KEY, 'kallubi_send_unit_v1')
  assert.equal(KH.isAmountUnit('bsv'), true)
  assert.equal(KH.isAmountUnit('sats'), true)
  assert.equal(KH.isAmountUnit('usd'), true)
  assert.equal(KH.isAmountUnit('eur'), true)
  assert.equal(KH.isAmountUnit('BTC'), false)
  assert.equal(KH.isAmountUnit(''), false)
  assert.equal(KH.parseSavedSendUnit(undefined), 'bsv')
  assert.equal(KH.parseSavedSendUnit(null), 'bsv')
  assert.equal(KH.parseSavedSendUnit(''), 'bsv')
  assert.equal(KH.parseSavedSendUnit('nope'), 'bsv')
  assert.equal(KH.parseSavedSendUnit('BSV'), 'bsv')
  assert.equal(KH.parseSavedSendUnit('sats'), 'sats')
  assert.equal(KH.parseSavedSendUnit(' usd '), 'usd')
  assert.equal(KH.parseSavedSendUnit('EUR'), 'eur')
  const r = read('renderer.js')
  assert.match(r, /var sendUnit = loadSendUnit\(\)/)
  assert.match(r, /function loadSendUnit\(\)\{\s*try \{ return KH\.parseSavedSendUnit\(localStorage\.getItem\(KH\.SEND_UNIT_KEY\)\)/)
  assert.match(r, /function saveSendUnit\(u\)\{/)
  assert.match(r, /saveSendUnit\(to\)/)
  assert.match(r, /row\.querySelector\('\.r-unit'\)\.value = unit \|\| KH\.DEFAULT_SEND_UNIT/)
  assert.doesNotMatch(r, /var sendUnit = 'sats'/)
  const h = read('index.html')
  assert.match(h, /<button type="button" data-unit="sats">sats<\/button>\s*<button type="button" data-unit="bsv" class="active">BSV<\/button>/)
  assert.doesNotMatch(h, /data-unit="sats" class="active"/)
})

test('Über und Lizenz: Apache-2.0, nicht MIT (Drittanbieter-MIT in vendor bleibt)', () => {
  const u = read('ui-r6.js')
  assert.match(u, /aboutRepo: 'Quellcode \(Open Source, Apache-2\.0\)'/)
  assert.match(u, /aboutRepo: 'Source code \(open source, Apache-2\.0\)'/)
  assert.doesNotMatch(u, /Open Source, MIT/)
  const h = read('index.html')
  assert.equal((h.match(/open source, Apache-2\.0/g) || []).length, 2)
  assert.doesNotMatch(h, /open source, MIT/)
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.license, 'Apache-2.0')
  assert.ok(pkg.build.files.includes('LICENSE') && pkg.build.files.includes('NOTICE'))
  assert.match(read('LICENSE'), /Apache License/)
  assert.doesNotMatch(read('LICENSE'), /^MIT License/m)
  assert.match(read('NOTICE'), /Apache License, Version 2\.0/)
})
