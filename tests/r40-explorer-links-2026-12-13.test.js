'use strict'
// 1.0.5: Mainnet-Transaktionslinks gehen zum Kallubi Explorer (wie Android), Testnet bleibt beim Test-Explorer.
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const KH = require('../ui-helpers.js')
const guard = require('../wallet-guard.cjs')
const cfg = require('../wallet-config.cjs')

const TX = 'ab'.repeat(32)
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')

test('txUrl: Mainnet -> Kallubi Explorer, Testnet -> Test-Explorer', () => {
  assert.strictEqual(KH.txUrl('main', TX), 'https://kallubi-bsv-explorer.de/?tx=' + TX)
  assert.strictEqual(KH.txUrl('test', TX), 'https://test.whatsonchain.com/tx/' + TX)
  assert.strictEqual(KH.txUrl('main', TX.toUpperCase()), 'https://kallubi-bsv-explorer.de/?tx=' + TX)
})

test('txUrl: ungueltige txid wird nie in die Adresse uebernommen', () => {
  for (const bad of ['', null, undefined, 'abc', '../../evil', TX + 'zz', TX + '&x=1', TX.slice(2)]) {
    assert.strictEqual(KH.txUrl('main', bad), 'https://kallubi-bsv-explorer.de/', String(bad))
    assert.strictEqual(KH.txUrl('test', bad), 'https://test.whatsonchain.com/', String(bad))
  }
})

test('Links aus txUrl darf der Hauptprozess oeffnen; alter Mainnet-Datendienst-Link nicht mehr', () => {
  assert.strictEqual(guard.isAllowedExternal(KH.txUrl('main', TX)), true)
  assert.strictEqual(guard.isAllowedExternal(KH.txUrl('test', TX)), true)
  assert.strictEqual(guard.isAllowedExternal(KH.txUrl('main', '')), true)
  assert.strictEqual(guard.isAllowedExternal('https://whatsonchain.com/tx/' + TX), false)
})

test('Konfiguration: Mainnet-Explorer-Link = Kallubi Explorer', () => {
  assert.strictEqual(cfg.WOC_EXPLORER.main, 'https://kallubi-bsv-explorer.de')
  assert.strictEqual(cfg.WOC_EXPLORER.test, 'https://test.whatsonchain.com')
})

test('Fenster-Code baut keine Mainnet-Link-Adresse mehr auf dem alten externen Dienst', () => {
  for (const f of ['renderer.js', 'ui-r3.js', 'ui-r5.js']) {
    const s = read(f)
    assert.ok(!/['"]https:\/\/whatsonchain\.com/.test(s), f + ': alter Mainnet-Link')
    if (f !== 'ui-r3.js') assert.ok(/KH\.txUrl\(/.test(s), f + ': nutzt KH.txUrl')
  }
})

test('Zahlung-gesendet-Fenster: nur ein Explorer-Knopf (Kallubi Explorer), kein zweiter Link-Knopf', () => {
  const html = read('index.html')
  const js = read('ui-r3.js')
  assert.ok(!/btnDoneWoc/.test(html + js), 'alter zweiter Explorer-Knopf entfernt')
  assert.ok(!/wocUrl/.test(js), 'keine Hilfsfunktion fuer den alten Link')
  const start = html.indexOf('id="btnDoneExplorer"')
  assert.ok(start > 0)
  const block = html.slice(html.lastIndexOf('<div', start), html.indexOf('</div>', start))
  assert.strictEqual((block.match(/<button/g) || []).length, 1, 'genau ein Knopf in der Link-Zeile')
  assert.ok(/doneExplorer/.test(block))
  assert.ok(/btnDoneExplorer'\)\.onclick = function \(\) \{ if \(done\) api\.openExternal\(explorerUrl\(done\.txid\)\)/.test(js))
  assert.ok(/kallubi-bsv-explorer\.de\/\?tx=' \+ txid \+ \(network === 'test' \? '&net=test' : ''\)/.test(js), 'Mainnet: Kallubi Explorer, Testnet: Test-Modus des Kallubi Explorers')
})
