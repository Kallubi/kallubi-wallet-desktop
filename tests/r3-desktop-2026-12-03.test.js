'use strict'
/** R3 (3.12.2026): Desktop gleich wie Android – Punkte 4 (Tresor), 9 (Knöpfe), 10 (Nachkommastellen), 11 (Rückerstattung), 12 (USD), 13 (Offline-Mainnet-Schalter). Alles offline, Wegwerf-HOME. */
require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const cp = require('child_process')
const KH = require('../ui-helpers.js')
const timelock = require('../wallet-timelock.cjs')
const R = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8') }

test('Punkt 10: limitAmountInput – BSV 8, USD/EUR 2, sats ganz; Einfügen, Komma/Punkt, mehrere Trenner, Leerzeichen, führende Nullen', () => {
  const L = KH.limitAmountInput
  assert.equal(KH.maxDecimals('bsv'), 8); assert.equal(KH.maxDecimals('usd'), 2); assert.equal(KH.maxDecimals('eur'), 2); assert.equal(KH.maxDecimals('sats'), 0)
  assert.equal(L('0.123456789', 8, ''), '0.12345678')          // eingefügt, zu lang → gekürzt
  assert.equal(L('0,000000001', 8, '0,00000000'), '0,00000000')  // getippte 9. Stelle wird nicht angenommen
  assert.equal(L('12,345', 2, '12,34'), '12,34')
  assert.equal(L('12.345', 2, ''), '12.34')
  assert.equal(L('1 000,50', 2, ''), '1000,50')
  assert.equal(L('1\u00a0000\u202f5', 0, ''), '10005')
  assert.equal(L('0007', 8, ''), '7')
  assert.equal(L('00,5', 8, ''), '0,5')
  assert.equal(L(',5', 8, ''), '0,5')
  assert.equal(L('1,2,', 8, '1,2'), '1,2')                      // zweiter Trenner getippt → ignoriert
  assert.equal(L('1.234,56', 2, ''), '1.234,56')                // eingefügt, mehrdeutig → bleibt, Prüfung meldet Fehler
  assert.equal(KH.parseAmount('1.234,56', 'eur', 0.9).ok, true) // i18n-105: Punkt und Komma zusammen = eindeutig (1.234,56)
  assert.equal(L('12.', 0, '12'), '12')                         // sats: getippter Trenner ignoriert
  assert.equal(L('12.5', 0, ''), '12.5')                        // sats eingefügt → Prüfung „nur ganze Zahlen“
  assert.equal(KH.parseAmount('12.5', 'sats', null).err, 'satsInt')
  assert.equal(L('0,5', 8, '', true), '0.5')                    // Tresor/Tausch: immer Punkt
  assert.equal(L('abc', 8, ''), '')
  // Einheit wechseln mit vorhandenem Wert: Umrechnung liefert gültigen Text
  const r = KH.parseAmount('0,12345678', 'bsv', null); assert.ok(r.ok)
  assert.equal(KH.amountInputText(r.sats, 'sats', null, 'de'), '12345678')
  // Tausende Zufallseingaben: Ergebnis hat nie mehr Nachkommastellen als erlaubt und nie Leerzeichen
  for (let i = 0; i < 3000; i++) {
    const chars = '0123456789., \u00a0'; let s = ''
    for (let k = 0; k < 1 + (i % 14); k++) s += chars[Math.floor(Math.random() * chars.length)]
    for (const max of [0, 2, 8]) {
      const v = L(s, max, '')
      assert.ok(!/\s/.test(v))
      const seps = (v.match(/[.,]/g) || []).length
      if (seps === 1 && max > 0) assert.ok(v.split(/[.,]/)[1].length <= max, s + ' → ' + v)
    }
  }
})

test('Punkt 10: Desktop-Felder begrenzt (Senden, weitere Empfänger, Offline, Tresor, Tausch)', () => {
  const r8 = R('ui-r8.js'), r4 = R('ui-r4.js')
  assert.match(r8, /inp\.id === 'sendAmt'/); assert.match(r8, /r-amt/); assert.match(r8, /offAmt/)
  assert.match(r8, /\['tlAmount', 'tlGoal'\][\s\S]{0,200}limitAmountInput\(i\.value, 8, prev, true\)/)
  assert.match(r4, /\$\('swAmt'\)\.addEventListener\('input', function \(\) \{[^\n]*limitAmountInput/)
})

test('Punkt 4: Tresor wie Android – Felder, Schnellwahl, Ziel, Abkühlzeit, Aufstocken, Freigabe, Verlauf', () => {
  const html = R('index.html')
  for (const id of ['tlName', 'tlAmount', 'tlGoal', 'tlPreset-1w', 'tlPreset-1m', 'tlPreset-3m', 'tlPreset-6m', 'tlPreset-1y', 'tlDate', 'tlTime', 'btnTlLock', 'tlErr', 'tlAvail', 'tlList']) assert.match(html, new RegExp('id="' + id + '"'), id)
  assert.doesNotMatch(html, /id="tlSats"|id="tlHours"/)
  assert.match(html, /<script src="ui-r8\.js"><\/script>/)
  assert.ok(JSON.parse(R('package.json')).build.files.includes('ui-r8.js'))
  // Texte gleich wie Android (vt*-Schlüssel)
  const an = path.join(__dirname, '..', '..', 'android', 'src', 'i18n')
  if (fs.existsSync(an)) {
    const all = fs.readdirSync(an).map(function (f) { return fs.readFileSync(path.join(an, f), 'utf8') }).join('\n')
    for (const k of ['vtName', 'vtAmount', 'vtGoal', 'vtUntil', 'vtCreate', 'vtTopUp', 'vtEarly']) assert.match(all, new RegExp(k + '\\s*:'), 'Android kennt ' + k)
  }
  const now = Date.now()
  const a = timelock.createTimelock({ address: '1V', lockSats: 2000, preset: '1w', name: '  Urlaub\u200b  ', goalSats: 5000, availableSats: 10000 })
  assert.equal(a.name, 'Urlaub'); assert.equal(a.goalSats, 5000); assert.equal(a.status, 'active')
  assert.ok(Math.abs(a.lockUnix - Math.floor(now / 1000) - 7 * 86400) < 5)
  assert.throws(() => timelock.createTimelock({ address: '1V', lockSats: 2000, preset: '2w', availableSats: 10000 }), /TL_DURATION/)
  assert.throws(() => timelock.createTimelock({ address: '1V', lockSats: 2000, preset: '1m', goalSats: 1000, availableSats: 10000 }), /TL_GOAL/)
  assert.throws(() => timelock.createTimelock({ address: '1V', lockSats: 999, preset: '1m', availableSats: 10000 }), /TL_AMOUNT/)
  assert.throws(() => timelock.createTimelock({ address: '1V', lockSats: 20000, preset: '1m', availableSats: 10000 }), /TL_TOO_MUCH/)
  // vorzeitig: erst nach 24 h Abkühlzeit
  assert.equal(timelock.releaseState(a, now), 'locked')
  const e = timelock.requestEarly({ id: a.id, address: '1V' })
  assert.equal(timelock.releaseState(e, now + 3600000), 'cooling')
  assert.equal(timelock.releaseState(e, e.earlyRequestedAt + 24 * 3600000), 'ready')
  assert.throws(() => timelock.unlockTimelock({ lockEntry: { id: a.id }, address: '1V' }), /TL_NOT_EXPIRED/)
  assert.equal(timelock.cancelEarly({ id: a.id, address: '1V' }).earlyRequestedAt, undefined)
  assert.throws(() => timelock.requestEarly({ id: a.id, address: '1X' }), /No lock/)
  // aufstocken nur bis zum freien Guthaben
  assert.equal(timelock.topUp({ id: a.id, address: '1V', addSats: 500, availableSats: 600 }).lockSats, 2500)
  assert.throws(() => timelock.topUp({ id: a.id, address: '1V', addSats: 700, availableSats: 600 }), /TL_TOO_MUCH/)
  assert.throws(() => timelock.topUp({ id: a.id, address: '1V', addSats: 1, availableSats: null }), /TL_BALANCE_UNKNOWN/)
  assert.equal(timelock.getLockedSats('1V'), 2500)
  // Freigabe → Verlauf, zählt nicht mehr
  const list = timelock.loadLocks(); const i = list.findIndex(function (l) { return l.id === a.id }); list[i].lockUnix = 1000
  fs.writeFileSync(timelock.FILE, JSON.stringify(list))
  assert.equal(timelock.unlockTimelock({ lockEntry: { id: a.id }, address: '1V' }), true)
  assert.equal(timelock.getLockedSats('1V'), 0)
  assert.throws(() => timelock.topUp({ id: a.id, address: '1V', addSats: 1, availableSats: 10 }), /TL_CLOSED/)
  // IPC + Preload vorhanden, Main holt den Saldo selbst
  const main = R('main.js'), pre = R('preload.js')
  for (const ch of ['timelock:early', 'timelock:earlyCancel', 'timelock:topup']) { assert.match(main, new RegExp("ipcMain.handle\\('" + ch + "'")); assert.match(pre, new RegExp("'" + ch + "'")) }
  // UI: Zustände und Knöpfe wie Android
  const r8 = R('ui-r8.js')
  for (const k of ['vtRelease', 'vtEarly', 'vtEarlyCancel', 'vtTopUp', 'vtCooling', 'vtReady', 'vtLocked', 'vtGoalProg']) assert.match(r8, new RegExp("t\\('" + k + "'\\)|tf\\('" + k + "'"), k)
  assert.doesNotMatch(r8, /\.innerHTML\s*=/)
})

test('Punkt 9: Knöpfe – sofort gedrückt (:active ohne Übergang), Spinner bei Arbeit, Trefferfläche', () => {
  const css = R('styles.css')
  assert.match(css, /\.btn:active:not\(:disabled\),\.chip:active[^{]*\{[^}]*transition:none/)
  assert.match(css, /\.btn\{min-height:44px\}/)
  assert.match(css, /\.btn\.busy::before\{[^}]*animation:kspin/)
  assert.match(R('ui-r8.js'), /MutationObserver[\s\S]{0,900}attributeFilter: \['disabled'\]/)
})

test('Punkt 11/12: Rückerstattungs-Hinweis, eigene Meldung bei BSV-Adresse, Wert der BSV-Seite auch in USD', () => {
  const r4 = R('ui-r4.js'), html = R('index.html')
  assert.match(html, /id="swRefundHint"/); assert.match(html, /id="swRefundIsBsv"/); assert.match(html, /id="swQVal"/)
  assert.match(r4, /swRefundHint: 'Deine eigene \{c\}-Adresse \(\{n\}\{x\}\), von der du sendest\. Nicht deine BSV-Adresse\.'/)
  assert.match(r4, /swRefundHint: 'Your own \{c\} address \(\{n\}\{x\}\) that you send from\. Not your BSV address\.'/)
  assert.match(r4, /swErrIsBsv: 'This is a BSV address\. Here you need your \{c\} address\.'/)
  // Prüfung unverändert: ADDR_RE entscheidet, BSV-Erkennung nur für die Meldung
  assert.match(r4, /if \(!\(ADDR_RE\[c\.id\] \|\| \/\^\$\/\)\.test\(r\)\) return tf\(looksLikeBsv\(r\) \? 'swErrIsBsv' : 'swErrRefund'/)
  // Präfixe gleich wie Android
  const an = path.join(__dirname, '..', '..', 'android', 'src', 'services', 'swap.ts')
  if (fs.existsSync(an)) {
    const a = fs.readFileSync(an, 'utf8')
    const pa = /const PREFIX[^{]*\{([\s\S]*?)\};/.exec(a)[1].replace(/\s+/g, '').replace(/,$/, '')
    const pd = /var PREFIX = \{([\s\S]*?)\}\n/.exec(r4)[1].replace(/\s+/g, '')
    assert.equal(pd, pa)
  }
  assert.match(r4, /var usd = f\(priceUsd, 'USD'\)/)
  assert.match(r4, /'≈ ' \+ \[usd, own\]\.filter\(Boolean\)\.join\(' · '\)/)
})

test('Punkt 13: Offline-Signer im Mainnet ab 1.0.5 AN per Bau-Konstante (und Protokoll-Freigabe); Umgebung ohne Wirkung auf den Wert', () => {
  const code = "const w=require('./wallet-offline.cjs');let a,b;try{w.walletNetOf('mainnet');a='ok'}catch(e){a=e.code}try{b=w.walletNetOf('testnet')}catch(e){b=e.code}process.stdout.write(JSON.stringify([w.mainnetAllowed(),a,b]))"
  const run = function (env) { return JSON.parse(cp.execFileSync(process.execPath, ['-e', code], { cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { KALLUBI_OFFLINE_MAINNET: '' }, env) }).toString()) }
  assert.deepEqual(run({}), [true, 'ok', 'test'])
  assert.deepEqual(run({ KALLUBI_OFFLINE_MAINNET: 'true' }), [true, 'ok', 'test'])
  assert.deepEqual(run({ KALLUBI_OFFLINE_MAINNET: '1' }), [true, 'ok', 'test'])
  // Haftungshinweis je Netz
  assert.match(R('wallet-offline.cjs'), /DISCLAIMER_KEY \+ \(walletNet === 'main' \? '\.main' : ''\)/)
})
