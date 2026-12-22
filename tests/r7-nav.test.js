'use strict'
// r7: Vier-Tab-Navigation wie Android r4 (Übersicht · Verlauf · Kaufen · Mehr) – Aufbau, Wortlaut, Zugänge, keine Sackgassen
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
require('./_helpers')
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
const html = R('index.html'); const js = R('ui-r7.js')
const guard = require('../wallet-guard.cjs')

function dicts () {
  const src = R('renderer.js'); const a = src.indexOf('const I18N = {'); const b = src.indexOf('\nfunction t(k)')
  const stop = new Proxy({}, { get () { throw new Error('STOP') } })
  const ctx = vm.createContext({ document: stop, window: stop, console })
  vm.runInContext(src.slice(a, b).replace('const I18N', 'var I18N'), ctx)
  for (const f of ['ui-r3.js', 'ui-r4.js', 'ui-r5.js', 'ui-r5-restore.js', 'ui-r6.js', 'ui-r7.js']) { try { vm.runInContext(R(f), ctx) } catch (e) { if (!/STOP/.test(e.message)) throw e } }
  return ctx.I18N
}
function constObj (name) { const m = js.match(new RegExp('var ' + name + ' = (\\{[^}]*\\})')); assert.ok(m, name); return vm.runInNewContext('(' + m[1] + ')') }

test('Seitenleiste: genau vier Einträge in der Reihenfolge Übersicht · Verlauf · Kaufen · Mehr', () => {
  const nav = html.slice(html.indexOf('id="navApp"'), html.indexOf('</nav>', html.indexOf('id="navApp"')))
  const btns = [...nav.matchAll(/<button[^>]*data-view="([a-z]+)"/g)].map((m) => m[1])
  assert.deepStrictEqual(btns, ['overview', 'history', 'swap', 'more'])
  assert.strictEqual((nav.match(/<button/g) || []).length, 4, 'keine weiteren Knöpfe in der Leiste')
  const I = dicts()
  assert.deepStrictEqual(['overview', 'history', 'swap', 'more'].map((k) => I.de[k]), ['Übersicht', 'Verlauf', 'Kaufen', 'Mehr'])
  assert.deepStrictEqual(['overview', 'history', 'swap', 'more'].map((k) => I.en[k]), ['Overview', 'History', 'Buy', 'More'])
})

test('Kopfzeile: Zurück-Pfeil, Logo, Wallet-Name + Netz, beschrifteter „Sperren“-Knopf (btnLogout)', () => {
  const h = html.slice(html.indexOf('<header class="appHeader"'), html.indexOf('</header>'))
  for (const id of ['hdrBack', 'hdrMark', 'hdrName', 'hdrNet', 'btnLogout']) assert.ok(h.includes('id="' + id + '"'), id)
  assert.strictEqual((html.match(/id="btnLogout"/g) || []).length, 1)
  const I = dicts(); assert.strictEqual(I.de.lockShort, 'Sperren'); assert.strictEqual(I.en.lockShort, 'Lock')
  assert.ok(!/id="btnDE"[^>]*>[^<]*<\/button>[\s\S]{0,5}<button[^>]*id="btnEN"/.test(h), 'keine Sprachumschaltung in der Kopfzeile')
})

test('Jede Seite hat einen Tab und (außer den Tab-Wurzeln) ein Zurück-Ziel; alle Seiten-IDs gibt es', () => {
  const TAB = constObj('TAB_OF'); const BACK = constObj('BACK_OF')
  const pages = js.match(/var PAGES = \[([^\]]*)\]/)[1].split(',').map((x) => x.trim().replace(/'/g, ''))
  const rend = R('renderer.js').match(/\['overview','receive'[^\]]*\]\.forEach/)[0]
  for (const p of pages) {
    assert.ok(TAB[p], 'Tab für ' + p)
    assert.ok(rend.includes("'" + p + "'"), 'renderer.js blendet ' + p + ' aus')
    assert.ok(html.includes('id="page' + p[0].toUpperCase() + p.slice(1) + '"'), 'Seite ' + p)
    if (!['overview', 'history', 'swap', 'more'].includes(p)) assert.ok(BACK[p], 'Zurück für ' + p + ' (keine Sackgasse)')
  }
  for (const [k, v] of Object.entries(BACK)) assert.ok(pages.includes(v), k + ' → ' + v)
  assert.deepStrictEqual([TAB.send, TAB.receive], ['overview', 'overview'])
  for (const p of ['contacts', 'timelock', 'backup', 'settings', 'support', 'legal']) assert.strictEqual(TAB[p], 'more')
  assert.strictEqual(BACK.send, 'overview'); assert.strictEqual(BACK.contacts, 'more')
})

test('Mehr-Liste: Gruppen, Reihenfolge und Untertitel wie MENU.md/WORDING.md (DE+EN)', () => {
  const I = dicts()
  const rows = [['mContacts', 'Adressbuch', 'Gespeicherte Empfänger', 'Address book', 'Saved recipients'], ['mVault', 'Spar-Tresor', 'BSV bis zu einem Datum sperren', 'Savings vault', 'Lock BSV until a date'],
    ['mBackup', 'Sicherung', 'Seed-Wörter, Wallet-Datei speichern/importieren', 'Backup', 'Seed words, save/import wallet file'], ['mSupport', 'Hilfe & Support', 'Antwort meist innerhalb von 24 h', 'Help & support', 'Usually answered within 24 h'],
    ['mLegal', 'Rechtliches', 'Haftungshinweis, Quellcode', 'Legal', 'Disclaimer, source code']]
  for (const [k, td, dd, te, de2] of rows) { assert.strictEqual(I.de[k], td); assert.strictEqual(I.de[k + 'D'], dd); assert.strictEqual(I.en[k], te); assert.strictEqual(I.en[k + 'D'], de2) }
  assert.deepStrictEqual([I.de.mSecurity, I.de.mDisplay, I.de.mAdvanced, I.de.mAbout], ['Sicherheit', 'Anzeige', 'Erweitert', 'Über Kallubi & Updates'])
  assert.deepStrictEqual([I.en.mSecurity, I.en.mDisplay, I.en.mAdvanced, I.en.mAbout], ['Security', 'Display', 'Advanced', 'About Kallubi & updates'])
  assert.deepStrictEqual([I.de.grpFeatures, I.de.grpSettings, I.de.grpInfo], ['FUNKTIONEN', 'EINSTELLUNGEN', 'INFO'])
  const order = [...js.matchAll(/\{ id: '([a-z]+)', ic: '/g)].map((m) => m[1])
  assert.deepStrictEqual(order, ['contacts', 'timelock', 'offline', 'security', 'backup', 'display', 'advanced', 'support', 'legal', 'about'])
})

test('Jeder Mehr-Eintrag führt irgendwohin; Einstellungs-Karten gehören je zu genau einem Bereich', () => {
  const sections = js.match(/var SECTIONS = \[([^\]]*)\]/)[1].split(',').map((x) => x.trim().replace(/'/g, ''))
  const set = html.slice(html.indexOf('id="pageSettings"'), html.indexOf('<div class="modal-bg'))
  const cards = [...set.matchAll(/<div class="card[^"]*" (?:id="[^"]*" )?data-sec="([a-z]*)"/g)].map((m) => m[1])
  assert.ok(cards.length >= 7)
  for (const c of cards) assert.ok(sections.includes(c), 'Bereich ' + c)
  for (const s of sections) assert.ok(cards.includes(s), 'Bereich ohne Karte: ' + s)
  // jede Funktion der alten Einstellungen bleibt erreichbar
  for (const id of ['langSelect', 'advToggle', 'autoLockMin', 'nodeSource', 'walletNote', 'btnChPw', 'aboutSha', 'stApi']) assert.ok(set.includes('id="' + id + '"'), id)
  for (const row of [...js.matchAll(/\{ id: '([a-z]+)', ic/g)].map((m) => m[1])) assert.ok(sections.includes(row) || ['contacts', 'timelock', 'backup', 'support', 'legal', 'offline'].includes(row), row)
})

test('keine Inline-Styles/Handler, kein innerHTML, kein Netzwerk in ui-r7.js; Icons nur lokal', () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function|https?:\/\/(?!x\.com\/KallubiBSV)/)
  assert.doesNotMatch(js, /\.style\b|setAttribute\('style'/)
  assert.doesNotMatch(html, /\sstyle=|\sonclick=/)
  for (const m of js.matchAll(/ic: '(i-[a-z]+)'/g)) assert.ok(html.includes('<symbol id="' + m[1] + '"'), m[1])
})

test('Support-Link: nur das Profil x.com/KallubiBSV darf im System-Browser geöffnet werden', () => {
  assert.strictEqual(guard.isAllowedExternal('https://x.com/KallubiBSV'), true)
  for (const u of ['https://x.com/', 'https://x.com/evil', 'https://x.com/KallubiBSV/status/1', 'http://x.com/KallubiBSV', 'https://twitter.com/KallubiBSV', 'https://evilx.com/KallubiBSV', 'https://x.com.evil.de/KallubiBSV', 'https://u:p@x.com/KallubiBSV', 'https://x.com:444/KallubiBSV']) assert.strictEqual(guard.isAllowedExternal(u), false, u)
})

test('Hilfe/Rechtliches: DE und EN vollständig, kein Hinweis auf Datendienst-Namen im neuen Text', () => {
  const I = dicts()
  for (const lang of ['de', 'en']) {
    for (let i = 1; i <= 8; i++) { assert.ok(I[lang]['lg' + i + 'T'] && I[lang]['lg' + i]) }
    for (const k of ['spTitle', 'spReply', 'spNote', 'spFaq1', 'spFaq2', 'spFaq3', 'legalIntro', 'emptyHistT', 'emptyBookT', 'emptyVaultT', 'emptySwapT']) assert.ok(I[lang][k], lang + '.' + k)
    for (const [k, v] of Object.entries(I[lang])) if (/^(lg|sp|m[A-Z]|empty|sec)/.test(k)) {
      assert.doesNotMatch(String(v), /WhatsOnChain/i, lang + '.' + k)
      // Haftungshinweis Punkt 6 nennt den Drittanbieter wie Android (legal.ts) – Karl-OK Haftung 8.12.
      if (!/^lg6T?$/.test(k)) assert.doesNotMatch(String(v), /ChangeNOW|Exolix/i, lang + '.' + k)
    }
  }
  assert.strictEqual(I.de.spReply, 'Antwort meist innerhalb von 24 h (Ein-Personen-Projekt)')
  assert.strictEqual(I.en.spReply, 'Usually answered within 24 h (one-person project)')
})

test('Leerzustand-Karten (M3): Hook in Adressbuch, Spar-Tresor, Kauf-Verlauf; Verlauf per eigenem Wrapper; DE+EN-Texte', () => {
  for (const [f, kind] of [['ui-r3.js', 'book'], ['ui-r4.js', 'swap'], ['ui-r5.js', 'vault']]) assert.ok(R(f).includes("__r7Empty('" + kind + "')"), f)
  assert.ok(js.includes("window.__r7Empty('hist')") && js.includes('emptyCta'))
  const I = dicts()
  for (const lang of ['de', 'en']) for (const k of ['emptyHist', 'emptyBook', 'emptyVault', 'emptySwap']) for (const x of ['T', 'D', 'B']) if (!(k === 'emptyHist' && false)) assert.ok(I[lang][k + x], lang + '.' + k + x)
})

test('Design: Quellen-Links in Gold (nicht Browser-Blau), Produktname in der Leiste bricht nach „Kallubi“ um', () => {
  const css = R('styles.css')
  assert.match(css, /(^|\n)a\s*\{[^}]*color:\s*var\(--gold2\)/, 'globale Linkfarbe')
  assert.match(css, /\.brand\s+\.g\s*\{[^}]*display:\s*block/, 'zweiter Name-Teil (Wallet) in eigener Zeile')
  assert.match(R('index.html'), /<b>Kallubi <span class="g">Wallet<\/span><\/b>/)
  assert.doesNotMatch(R('index.html').replace(/<!--[\s\S]*?-->/g, ''), /Kallubi BSV Wallet/)
  assert.match(R('main.js'), /title: 'Kallubi Wallet'/)
  assert.match(css, /\.hdrNode\s*\{/)
  assert.match(css, /\.sfoot \.sideNode\s*\{[^}]*display:\s*none/)
})
