'use strict'
// r5: reine Fenster-Hilfen (ui-helpers.js) – Adressprüfung, Beträge, Zahlungs-Links
const { test } = require('node:test')
const assert = require('node:assert')
require('./_helpers')
const KH = require('../ui-helpers.js')
const core = require('../wallet-core.cjs')
const { PrivateKey } = require('@bsv/sdk')
const crypto = require('crypto')

test('SHA-256 entspricht node:crypto', () => {
  for (const len of [0, 1, 55, 56, 63, 64, 65, 200]) {
    const b = crypto.randomBytes(len)
    assert.strictEqual(Buffer.from(KH.sha256(new Uint8Array(b))).toString('hex'), crypto.createHash('sha256').update(b).digest('hex'))
  }
})

test('Adressprüfung im Fenster = wallet-core (zufällige Schlüssel, Tippfehler, falsches Netz)', () => {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  for (let i = 0; i < 40; i++) {
    const k = PrivateKey.fromRandom()
    for (const [net, pfx] of [['main', [0x00]], ['test', [0x6f]]]) {
      const a = k.toAddress(pfx)
      assert.strictEqual(KH.isValidAddress(a, net), true, a)
      assert.strictEqual(KH.isValidAddress(a, net === 'main' ? 'test' : 'main'), false)
      const pos = 5 + (i % 20)
      const ch = a[pos] === 'z' ? 'y' : alphabet[(alphabet.indexOf(a[pos]) + 1) % 58]
      const typo = a.slice(0, pos) + ch + a.slice(pos + 1)
      assert.strictEqual(KH.isValidAddress(typo, net), false, 'Tippfehler ' + typo)
      if (typeof core.isValidAddress === 'function') {
        assert.strictEqual(!!core.isValidAddress(a, net), true)
        assert.strictEqual(!!core.isValidAddress(typo, net), KH.isValidAddress(typo, net))
      }
    }
  }
  assert.strictEqual(KH.isValidAddress('', 'main'), false)
  assert.strictEqual(KH.isValidAddress('3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy', 'main'), false) // P2SH nicht erlaubt
  assert.strictEqual(KH.isValidAddress('1BoatSLRHtKNngkdXEeobR76b53LETtpyT', 'main'), true)
})

test('Beträge: streng, keine stille Rundung (#7/#9)', () => {
  const ok = (s, u, sats, p) => assert.deepStrictEqual(KH.parseAmount(s, u, p), { ok: true, sats })
  const bad = (s, u, err, p) => assert.strictEqual(KH.parseAmount(s, u, p).err, err, s + ' ' + u)
  ok('5000', 'sats', 5000); ok(' 1 000 ', 'sats', 1000)
  bad('', 'sats', 'empty'); bad('1,5', 'sats', 'satsInt'); bad('abc', 'sats', 'format'); bad('0', 'sats', 'zero'); bad('-5', 'sats', 'format')
  bad('2100000000000001', 'sats', 'tooBig')
  ok('0,5', 'bsv', 50000000); ok('0.00000001', 'bsv', 1); ok('1', 'bsv', 100000000); ok('21000000', 'bsv', 21e14)
  bad('0,000000001', 'bsv', 'decimals'); ok('1.000.000', 'bsv', 100000000000000) /* i18n-105: wiederholter Trenner = Tausender, eindeutig */; bad('1.000', 'bsv', 'ambiguous'); bad('1,000', 'bsv', 'ambiguous'); bad('0', 'bsv', 'zero'); bad('21000001', 'bsv', 'tooBig'); bad('1e5', 'bsv', 'format')
  ok('41,37', 'usd', 100000000, 41.37); bad('1,234', 'usd', 'ambiguous', 41) /* i18n-105 */; bad('1,2345', 'usd', 'decimals', 41); bad('1', 'usd', 'price', 0); bad('0,00', 'usd', 'zero', 40)
})

test('Einheitenwechsel behält den Wert (#5)', () => {
  for (const sats of [1, 5000, 123456789, 21e14]) {
    for (const lang of ['de', 'en']) {
      const t = KH.amountInputText(sats, 'bsv', 0, lang)
      assert.strictEqual(KH.parseAmount(t, 'bsv').sats, sats, t)
      assert.strictEqual(KH.parseAmount(KH.amountInputText(sats, 'sats', 0, lang), 'sats').sats, sats)
    }
  }
  assert.strictEqual(KH.amountInputText(0, 'bsv', 0, 'de'), '')
  assert.strictEqual(KH.amountInputText(100000000, 'usd', 41.37, 'de'), '41,37')
})

test('Formate DE/EN', () => {
  assert.strictEqual(KH.formatBsv(52000000, 'de'), '0,52000000\u00a0BSV')
  assert.strictEqual(KH.formatBsv(52000000, 'en'), '0.52000000\u00a0BSV')
  assert.strictEqual(KH.formatBsv(-5000226, 'de'), '−0,05000226\u00a0BSV')
  assert.strictEqual(KH.formatSats(1234567, 'de'), '1.234.567\u00a0sats')
  assert.strictEqual(KH.formatSats(1234567, 'en'), '1,234,567\u00a0sats')
})

test('Zahlungs-Links aus QR-Codes (#15) – Runde 2: streng', () => {
  const A = '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA'
  const ok = (a) => KH.isValidAddress(a, 'main')
  assert.deepStrictEqual(KH.parsePaymentUri('bitcoin:' + A + '?amount=0.001', ok), { address: A, sats: 100000, label: '', message: '' })
  assert.strictEqual(KH.parsePaymentUri('BITCOINSV:' + A + '?label=x&amount=1', ok).sats, 100000000)
  assert.strictEqual(KH.parsePaymentUri(' ' + A + ' ', ok).sats, null)
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=%E0%A4%A', ok), { code: 'QR_INVALID' })
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=-1', ok), { code: 'QR_BAD_AMOUNT' })
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=0.000000001', ok), { code: 'QR_BAD_AMOUNT' })
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=1e3', ok), { code: 'QR_BAD_AMOUNT' })
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=0,5', ok), { code: 'QR_BAD_AMOUNT' }, 'Komma ist kein BIP21-Dezimaltrenner')
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + A + '?amount=0', ok), { code: 'QR_BAD_AMOUNT' })
})
