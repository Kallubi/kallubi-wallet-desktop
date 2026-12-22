'use strict'
// i18n-105: 10 additional languages – completeness, placeholders, fallback, forbidden words, wiring (desktop)
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const ROOT = path.join(__dirname, '..')
const KL = require(path.join(ROOT, 'locales', 'langs.js'))
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const PH = /\{[A-Za-z0-9_]+\}|\$T?\d/g
const ph = (s) => (String(s).match(PH) || []).slice().sort().join(',')
const KEYS = Object.keys(KL.data.fr)

test('i18n-105: 12 languages, names in their own language', () => {
  assert.deepStrictEqual(KL.LANGS.slice().sort(), ['de', 'en', 'es', 'fr', 'id', 'ja', 'ko', 'pt-BR', 'ru', 'tr', 'vi', 'zh-Hans'])
  assert.strictEqual(KL.NAMES['zh-Hans'], '中文'); assert.strictEqual(KL.NAMES['pt-BR'], 'Português (Brasil)'); assert.strictEqual(KL.NAMES.id, 'Bahasa Indonesia')
  assert.strictEqual(KL.NAMES.vi, 'Tiếng Việt'); assert.strictEqual(KL.NAMES.de, 'Deutsch'); assert.strictEqual(KL.NAMES.en, 'English')
  assert.strictEqual(KL.EXTRA.length, 10)
})

test('i18n-105: every language has every key, none empty', () => {
  assert.ok(KEYS.length >= 1070, 'keys ' + KEYS.length)
  for (const l of KL.EXTRA) {
    assert.deepStrictEqual(Object.keys(KL.data[l]).sort(), KEYS.slice().sort(), l)
    for (const k of KEYS) assert.ok(typeof KL.data[l][k] === 'string' && KL.data[l][k].trim() !== '', l + ' ' + k)
  }
})

test('i18n-105: placeholders identical to the English source in every language', () => {
  for (const l of KL.EXTRA) for (const k of KEYS) {
    const en = KL.srcEn[k]
    assert.strictEqual(ph(KL.data[l][k]), ph(en), l + ' ' + k + ': ' + en + ' | ' + KL.data[l][k])
  }
})

test('i18n-105: error table and offline strings are covered key by key', () => {
  const ctx = { lang: 'en', KL }
  vm.createContext(ctx)
  const ERRS = []
  vm.runInContext(read('i18n-errors.js') + '\n;this.__map = typeof ERR_MAP !== "undefined" ? ERR_MAP : null', ctx)
  if (ctx.__map) assert.strictEqual(ctx.__map.length, KL.errKeys.length)
  assert.strictEqual(KL.errKeys.length, 191)
  for (const k of KL.errKeys) assert.ok(k in KL.data.vi, k)
  const w = { window: {} }
  vm.createContext(w)
  vm.runInContext(read('offline-strings.js'), w)
  const S = w.window.OFFLINE_STRINGS
  assert.ok(Object.keys(S).length >= 140)
  for (const k of Object.keys(S)) for (const l of KL.EXTRA) assert.ok(typeof KL.data[l]['offline.' + k] === 'string', l + ' offline.' + k)
})

test('i18n-105: pick() – German/English unchanged, additional languages by key, English fallback per key', () => {
  assert.strictEqual(KL.pick('de', 'x.none', 'Hallo', 'Hello'), 'Hallo')
  assert.strictEqual(KL.pick('en', 'x.none', 'Hallo', 'Hello'), 'Hello')
  assert.strictEqual(KL.pick('fr', 'x.none', 'Hallo', 'Hello'), 'Hello')
  assert.strictEqual(KL.pick('fr', 'sendConfirm.yes', 'Bestätigen und senden', 'Confirm & send'), KL.data.fr['sendConfirm.yes'])
  assert.strictEqual(KL.data.fr['sendConfirm.yes'], 'Confirmer et envoyer')
  const saved = KL.data.ja['sendConfirm.yes']; KL.data.ja['sendConfirm.yes'] = ''
  try { assert.strictEqual(KL.pick('ja', 'sendConfirm.yes', 'a', 'Confirm & send'), 'Confirm & send') } finally { KL.data.ja['sendConfirm.yes'] = saved }
  assert.strictEqual(KL.isLang('zz'), false); assert.strictEqual(KL.isLang('vi'), true); assert.strictEqual(KL.isExtra('de'), false)
})

test('i18n-105: wiring – picker in Settings, saved language, setLang accepts all 12, native dialog, package files', () => {
  const html = read('index.html')
  assert.match(html, /<select id="langSelect" class="langSel"/)
  assert.ok(html.indexOf('locales/langs.js') > 0 && html.indexOf('locales/langs.js') < html.indexOf('i18n-errors.js'))
  assert.doesNotMatch(html, /id="btn(DE|EN)[23]?"/)
  assert.match(html, /<select id="langSelectLock" class="langSel langSelCompact"/)
  assert.match(html, /class="langGlobe"/)
  const r = read('renderer.js')
  assert.match(r, /lang = \(l === 'de' \|\| \(window\.KL && KL\.isLang\(l\)\)\) \? l : 'en'/)
  assert.match(r, /localStorage\.setItem\(LANG_KEY, lang\)/)
  assert.match(r, /sl\.onchange = function\(\)\{ setLang\(sl\.value\) \}/)
  assert.match(r, /savedLang === .de. \|\| \(window\.KL && KL\.isLang\(savedLang\)\)\) \? savedLang : .en./)
  const ipc = read('wallet-ipc.cjs')
  const V = {}; vm.runInNewContext('var out = {}; ' + ipc.slice(ipc.indexOf('const NATIVE_LANGS')).split('\n')[0].replace('const ', 'var ') + '; out.langs = NATIVE_LANGS', V)
  assert.strictEqual(V.out.langs.length, 10)
  assert.match(ipc, /lang: function \(v\) \{ return v === 'en' \? 'en' : \(NATIVE_LANGS\.indexOf\(v\) >= 0 \? v : 'de'\) \}/)
  assert.ok(JSON.parse(read('package.json')).build.files.includes('locales/langs.js'))
})

test('i18n-105: native send confirmation in an additional language (placeholders, buttons)', () => {
  const src = read('main.js')
  const body = src.slice(src.indexOf('function nativeConfirmText'), src.indexOf("ipcMain.handle('chain:confirmSend'"))
  const ctx = { NATIVE_I18N: KL }
  vm.createContext(ctx)
  vm.runInContext(body + '\n;this.fn = nativeConfirmText', ctx)
  const sum = { recipients: [{ address: '1ABC', satoshis: 150000000 }], fee: 120, total: 150000120 }
  const de = ctx.fn(sum, 'de', 'main', {}); const en = ctx.fn(sum, 'en', 'main', {}); const fr = ctx.fn(sum, 'fr', 'main', { sendAll: true })
  assert.strictEqual(de.buttons[1], 'Jetzt senden'); assert.strictEqual(en.buttons[1], 'Send now')
  assert.strictEqual(fr.buttons[1], KL.data.fr['native.sendNow']); assert.notStrictEqual(fr.buttons[1], 'Send now')
  assert.ok(fr.detail.includes('1ABC') && fr.detail.includes('1.50000000') || fr.detail.includes('1,50000000'))
  assert.ok(fr.message.startsWith(KL.data.fr['native.warnAll']))
  const odd = ctx.fn(sum, 'xx', 'main', {}); assert.strictEqual(odd.buttons[1], 'Send now') // unknown → English, as before
})

test('i18n-105: startup dialog in an additional language, German/English as before', () => {
  const g = require(path.join(ROOT, 'wallet-guard.cjs'))
  const de = g.unsafeNetEnvText(['SSL_CERT_FILE'], true), en = g.unsafeNetEnvText(['SSL_CERT_FILE'], false)
  assert.match(de.title, /startet nicht/); assert.match(en.title, /will not start/)
  const vi = g.unsafeNetEnvText(['SSL_CERT_FILE'], 'vi')
  assert.strictEqual(vi.title, KL.data.vi['startup.title']); assert.ok(vi.body.includes('SSL_CERT_FILE')); assert.ok(!vi.body.includes('{vars}'))
  assert.strictEqual(g.unsafeNetEnvText(['A'], 'zz').title, en.title)
})

const FORBIDDEN = /\baudit|unaudited|\bindependent|unabhängig|quantensicher|quantum[- ]safe|100 ?% ?sicher|100 ?% ?safe|unhackbar|unhackable|нельзя взломать|взломоустойчив|аудит|независим|квантово|无法破解|不可破解|量子安全|审计|审核|独立|人工智能|監査|量子|ハッキング不可|감사(?!합니다)|독립|양자|해킹 ?불가|denetim|bağımsız|kuantum|hacklenemez|independiente|cuántic|inhackeable|independente|quântic|inhackeável|indépendant|quantique|inpiratable|tak dapat diretas|independen|kiểm toán|độc lập|lượng tử|không thể bị hack/i
const ABBR = /(?<![\p{L}\p{M}])(AI|KI|IA|ИИ)(?![\p{L}\p{M}])/u
test('i18n-105: forbidden words are absent in all additional languages', () => {
  const bad = []
  for (const l of KL.EXTRA) for (const k of KEYS) {
    const v = KL.data[l][k]
    if ((FORBIDDEN.test(v) && !FORBIDDEN.test(KL.srcEn[k])) || ABBR.test(v)) bad.push(l + ' ' + k + ': ' + v.slice(0, 80))
  }
  assert.strictEqual(bad.join(' ## '), '')
})

test('i18n-105: WhatsOnChain not mentioned; BSV Association only in Legal/Privacy texts', () => {
  const woc = /whatsonchain/i
  const assoc = /BSV Association|BSV-Vereinigung|BSV 협회|BSV協会|BSV 协会|Asociación BSV|Association BSV|BSV Derne|Asosiasi BSV|Hiệp hội BSV|Ассоциаци/i
  const legalKeys = /^(legal|disc|priv|lg\d|privacy|offline\.disclaimer|liability)/i
  for (const l of KL.EXTRA) for (const k of KEYS) {
    const v = KL.data[l][k]
    assert.ok(!woc.test(v), 'WhatsOnChain ' + l + ' ' + k)
    if (assoc.test(v)) assert.ok(legalKeys.test(k) || /(legal|priv|disc)/i.test(k), 'BSV Association outside Legal/Privacy: ' + l + ' ' + k)
  }
})

test('i18n-105: layout – wrapping allowed for translated labels, system fonts for CJK/Vietnamese, nothing bundled', () => {
  const css = read('styles.css')
  assert.match(css, /button,\.btn,\.nav button,\.lang button,\.chip,\.seg button\{white-space:normal;overflow-wrap:anywhere/)
  assert.match(css, /'Microsoft YaHei UI'/); assert.match(css, /'Yu Gothic UI'/); assert.match(css, /'Malgun Gothic'/); assert.match(css, /'Segoe UI'/)
  assert.ok(!/@font-face/.test(css), 'no bundled fonts')
})
