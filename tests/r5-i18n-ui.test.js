'use strict'
// r5: jede im Fenster benutzte Text-ID gibt es auf Deutsch UND Englisch (#27–#35, DE+EN)
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
require('./_helpers')
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
const UI = ['renderer.js', 'hd-boot.js', 'ui-r2.js', 'ui-r3.js', 'ui-r4.js', 'ui-r5.js', 'ui-r5-restore.js', 'ui-r6.js', 'ui-r7.js']

function loadDicts () {
  const src = R('renderer.js')
  const a = src.indexOf('const I18N = {'); const b = src.indexOf('\nfunction t(k)')
  assert.ok(a > 0 && b > a, 'I18N-Block in renderer.js gefunden')
  const stop = new Proxy({}, { get () { throw new Error('STOP') } })
  const ctx = vm.createContext({ document: stop, window: stop, console })
  vm.runInContext(src.slice(a, b).replace('const I18N', 'var I18N'), ctx)
  for (const f of ['ui-r3.js', 'ui-r4.js', 'ui-r5.js', 'ui-r5-restore.js', 'ui-r6.js', 'ui-r7.js']) {
    try { vm.runInContext(R(f), ctx) } catch (e) { if (!/STOP/.test(e.message)) throw e }
  }
  return ctx.I18N
}

test('DE und EN haben dieselben Text-IDs', () => {
  const I = loadDicts()
  const de = Object.keys(I.de); const en = Object.keys(I.en)
  assert.deepStrictEqual(de.filter(k => !(k in I.en)), [], 'nur DE')
  assert.deepStrictEqual(en.filter(k => !(k in I.de)), [], 'nur EN')
  assert.ok(de.length > 300, 'viele Texte: ' + de.length)
})

test('alle t()/tf()-Aufrufe zeigen auf vorhandene Texte, keine leeren Texte', () => {
  const I = loadDicts()
  const used = new Set()
  for (const f of UI) for (const m of R(f).matchAll(/\bt[f]?\(\s*'([A-Za-z0-9_]+)'/g)) if (!m[1].endsWith('_')) used.add(m[1])
  const missing = [...used].filter(k => !(k in I.de) || !(k in I.en))
  assert.deepStrictEqual(missing, [])
  for (const lang of ['de', 'en']) for (const [k, v] of Object.entries(I[lang])) assert.ok(String(v).trim().length > 0, lang + '.' + k + ' leer')
})

test('K1–K3 Texte vorhanden und sinnvoll', () => {
  const I = loadDicts()
  assert.match(I.de.copied, /Kopiert ✓/); assert.match(I.en.copied, /Copied ✓/)
  assert.match(I.de.copiedSecret, /\{s\}/); assert.match(I.en.copiedSecret, /\{s\}/)
  for (const k of ['rsDeepCancelled', 'rsCancelled', 'rsWhySeed']) { assert.ok(I.de[k]); assert.ok(I.en[k]) }
  assert.notStrictEqual(I.de.rsWhySeed, I.en.rsWhySeed)
})

test('jede Betrags-Fehlerart aus parseAmount hat einen Text (DE+EN)', () => {
  const I = loadDicts()
  for (const e of ['empty', 'format', 'satsInt', 'decimals', 'zero', 'price', 'tooBig']) { assert.ok(I.de['amtErr_' + e], e); assert.ok(I.en['amtErr_' + e], e) }
})

test('Texte (#27–#35): einheitlicher Name, keine Reste wie „> 0“, „Downloads“, „Daten fehlen“, „12 oder 24“', () => {
  const I = loadDicts()
  const bad = []
  for (const lang of ['de', 'en']) {
    for (const [k, v] of Object.entries(I[lang])) {
      const s = String(v)
      if (/Kallubi BSV Wallet/.test(s)) bad.push(lang + '.' + k + ': Name')
      if (/[<>]\s?0\b/.test(s)) bad.push(lang + '.' + k + ': > 0')
      if (/Downloads/.test(s)) bad.push(lang + '.' + k + ': Downloads')
      if (/Daten fehlen|Missing data/.test(s)) bad.push(lang + '.' + k + ': Daten fehlen')
      if (/12 (oder|or) 24/.test(s)) bad.push(lang + '.' + k + ': 12/24')
      if (lang === 'de' && /„Restore“|"Restore"/.test(s)) bad.push(lang + '.' + k + ': Restore')
    }
  }
  assert.deepStrictEqual(bad, [])
})

// r6: keine Sprachmischung – EN-Oberfläche ohne Deutsch, DE-Oberfläche ohne englische Sätze; index.html ohne Text-Reste
test('r6: EN-Texte ohne deutsche Wörter/Umlaute, DE-Texte ohne englische Funktionswörter, index.html ohne deutsche Reste', () => {
  const I = loadDicts()
  const DEW = /\b(und|oder|nicht|bitte|der|die|das|ist|mit|für|wird|werden|eine?n?|deine?[mnrs]?|Guthaben|Zeichen|Schlüssel|ändern|prüfen|Fehler|Sicherung|Gebühr|Betrag|gesperrt)\b|[äöüß]/
  const ENW = /\b(the|and|or|please|your|with|for|will|are|you|balance|check|error|backup|amount|locked|change)\b/i
  const badEn = Object.entries(I.en).filter(([k, v]) => DEW.test(String(v))).map(([k]) => k)
  assert.deepStrictEqual(badEn, [], 'Deutsch in EN: ' + badEn)
  // Haftungstext = Android-Wortlaut („dein Backup“, Karl-OK Haftung 8.12.): „backup“ in lg3/discText erlaubt
  const badDe = Object.entries(I.de).filter(([k, v]) => ENW.test(/^(lg3|discText)$/.test(k) ? String(v).replace(/\bBackup\b/g, 'Sicherung') : String(v))).map(([k]) => k)
  assert.deepStrictEqual(badDe, [], 'Englisch in DE: ' + badDe)
  const html = R('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  const text = html.replace(/<[^>]+>/g, ' ')
  assert.doesNotMatch(text, /[äöüÄÖÜß]/, 'deutsche Umlaute im sichtbaren HTML-Text')
  assert.doesNotMatch(html, /(placeholder|title|aria-label)="[^"]*[äöüß][^"]*"/i)
})

test('r6: Verlaufs-Hinweis nennt die echte Grenze (500) – gleich wie im Code', () => {
  const I = loadDicts()
  assert.match(I.de.histMax, /500/); assert.match(I.en.histMax, /500/)
  assert.match(R('ui-r5.js'), /histLimit < 500/)
  assert.match(R('wallet-history.cjs'), /500\)/)
})

test('r6: Wortwahl wie Android – keine Namen öffentlicher Datendienste in Bedientexten (nur im Haftungs-/Nicht-verbunden-Text); Leerzustand nennt den nächsten Schritt', () => {
  const I = loadDicts()
  for (const lang of ['de', 'en']) for (const [k, v] of Object.entries(I[lang])) {
    if (/WhatsOnChain/i.test(String(v))) assert.ok(/^(footNote|discText)$/.test(k), lang + '.' + k + ' nennt einen Datendienst: ' + v)
  }
  assert.match(I.de.noTx, /Empfangen/); assert.match(I.en.noTx, /Receive/)
  const html = R('index.html').replace(/<!--[\s\S]*?-->/g, '')
  assert.doesNotMatch(html.replace(/data-i18n="footNote">[^<]*/, ''), />\s*WhatsOnChain|opens WhatsOnChain/)
})
