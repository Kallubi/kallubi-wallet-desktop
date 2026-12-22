// i18n-105: language picker (12 languages), saved language after restart, English fallback, layout probe in all languages.
// UI-Fix 2.12.2026 – Desktop: eigene Gebühr für alle + Kaufen-Auswahl (42 Coins, Suche, Gruppen, Netz, Memo-Hinweis), DE/EN, Fenstergrößen.
const { app, BrowserWindow, dialog } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-i18n-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra === undefined ? '' : extra).slice(0, 400))) }
const netTries = []
globalThis.fetch = async (u) => { netTries.push(String(u && u.url || u)); throw new Error('offline e2e') }
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const bip39 = require('bip39')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const S = bip39.generateMnemonic(128); const W = S.split(' ')
const PATH_T = "m/44'/236'/0'/0/0", PATH_M = "m/44'/0'/0'/0/0"
const TADDR = derive.deriveBip32(S, '', PATH_T, 'test').address
const FUND = { [TADDR]: 1000000 }
const { Transaction, P2PKH, LockingScript, Utils } = require(path.join(ROOT, 'node_modules/@bsv/sdk'))
const SRC = new Map(); const UTXO = {}
Object.keys(FUND).forEach((a, i) => {
  const t = new Transaction()
  t.addInput({ sourceTXID: Utils.toHex(Array.from(require('crypto').randomBytes(32))), sourceOutputIndex: i, unlockingScript: LockingScript.fromHex('51'), sequence: 0xffffffff })
  t.addOutput({ satoshis: FUND[a], lockingScript: new P2PKH().lock(a) })
  const id = t.id('hex'); SRC.set(id, t.toHex()); UTXO[a] = [{ tx_hash: id, tx_pos: 0, value: FUND[a], height: 880000 }]
})
chain.addressesUsed = async (a) => new Map(a.map((x) => [x, FUND[x] ? 1 : 0]))
chain.balances = async (a) => new Map(a.map((x) => [x, FUND[x] || 0]))
chain.utxosRaw = async (a) => (UTXO[a] || []).map((u) => Object.assign({}, u))
chain.rawTx = async (id) => { if (!SRC.has(id)) throw new Error('HTTP 404'); return SRC.get(id) }
let broadcasts = 0
chain.broadcast = async () => { broadcasts++; throw new Error('blocked in test') }
require(path.join(ROOT, 'wallet-node.cjs')).getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }]))
chain.history = async () => []
chain.price = async () => ({ USD: 40, EUR: null, at: Date.now(), checked: true }) // RC2 (M2): bestätigter Kurs (zwei Quellen)
let dialogs = 0
dialog.showMessageBox = async () => { dialogs++; return { response: 1 } }

let win
const js = (code) => win.webContents.executeJavaScript(code, true)
const PW = 'i18n-pw-2026-x'
const call = (expr) => js('(' + expr + ').then(v=>({ok:true,v}),e=>({ok:false,e:String(e&&e.message||e)}))')
const OUT = process.env.I18N_OUT || path.join(os.tmpdir(), 'kallubi-i18n-shots')
fs.mkdirSync(OUT, { recursive: true })
const LANGS = ['de', 'en', 'zh-Hans', 'es', 'pt-BR', 'ru', 'fr', 'ja', 'ko', 'tr', 'id', 'vi']
const PROBE = '(function(){var out=[];var all=document.querySelectorAll("body *");for(var i=0;i<all.length;i++){var e=all[i];if(!e.offsetParent)continue;var r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;var txt=(e.textContent||"").trim();if(!txt)continue;var leaf=Array.prototype.every.call(e.children,function(c){return /^(svg|use|path)$/i.test(c.tagName)});if(!leaf)continue;var cs=getComputedStyle(e);var clipped=e.scrollWidth>e.clientWidth+1&&(cs.overflowX==="hidden"||cs.overflowX==="clip");var off=r.right>innerWidth+1||r.left<-1;if(clipped||off)out.push({tag:e.tagName,id:e.id,cls:String(e.className).slice(0,30),t:txt.slice(0,50),clipped:clipped,off:off,page:(e.closest("[id^=page]")||{}).id||""})}return out})()'
async function shot (name) { await sleep(300); fs.writeFileSync(path.join(OUT, name + '.png'), (await win.webContents.capturePage()).toPNG()) }
async function run () {
  await sleep(1500)
  win = BrowserWindow.getAllWindows()[0]
  await js("document.getElementById('discModal').classList.add('hidden')")
  // ---- picker in Settings: 12 languages, own names
  const opts = await js("Array.prototype.map.call(document.querySelectorAll('#langSelect option'),function(o){return o.value+'='+o.textContent})")
  ok('Picker: 12 Sprachen', opts.length === 12, opts)
  const names = { de: 'Deutsch', en: 'English', 'zh-Hans': '中文', es: 'Español', 'pt-BR': 'Português (Brasil)', ru: 'Русский', fr: 'Français', ja: '日本語', ko: '한국어', tr: 'Türkçe', id: 'Bahasa Indonesia', vi: 'Tiếng Việt' }
  ok('Picker: Namen in eigener Sprache', LANGS.every(function (l) { return opts.indexOf(l + '=' + names[l]) >= 0 }), opts)
  ok('Standard bleibt Englisch (nichts gespeichert)', await js("lang === 'en' && document.getElementById('langSelect').value === 'en'"))
  // ---- every language: select → applied, saved, every key present
  for (const L of LANGS) {
    await js("(function(){var s=document.getElementById('langSelect');s.value='" + L + "';s.dispatchEvent(new Event('change'))})()"); await sleep(250)
    const st = await js("({lang:lang,saved:localStorage.getItem('kallubi_lang_v1'),html:document.documentElement.lang,sel:document.getElementById('langSelect').value,title:document.getElementById('tSettingsTitle').textContent})")
    ok(L + ': Auswahl wirkt, wird gespeichert', st.lang === L && st.saved === L && st.html === L && st.sel === L, st)
    if (L !== 'de' && L !== 'en') {
      const miss = await js("Object.keys(I18N.en).filter(function(k){return typeof I18N['" + L + "'][k] !== 'string' || I18N['" + L + "'][k] === ''})")
      ok(L + ': jeder Schlüssel der Oberfläche übersetzt (' + miss.length + ' fehlen)', miss.length === 0, miss.slice(0, 5))
      ok(L + ': Titel nicht Englisch', st.title !== (await js("I18N.en.settings")), st.title)
    }
  }
  // ---- fallback per key to English
  await js("setLang('fr')")
  ok('Fallback: fehlender Schlüssel → Englisch', await js("(function(){var s=I18N.fr.send;delete I18N.fr.send;var r=t('send');I18N.fr.send=s;return r===I18N.en.send})()"))
  ok('Fallback: unbekannte Sprache im Speicher → Englisch', await js("(function(){localStorage.setItem('kallubi_lang_v1','xx');return true})()"))
  await win.webContents.reload(); await sleep(1800)
  await js("document.getElementById('discModal').classList.add('hidden')")
  ok('Unbekannter gespeicherter Wert → Englisch', await js("lang === 'en'"))
  // ---- persistence after restart
  for (const L of ['vi', 'zh-Hans', 'ru', 'de']) {
    await js("localStorage.setItem('kallubi_lang_v1','" + L + "')")
    await win.webContents.reload(); await sleep(1800)
    await js("document.getElementById('discModal').classList.add('hidden')")
    const st = await js("({lang:lang,sel:document.getElementById('langSelect').value,title:document.getElementById('tSettingsTitle').textContent})")
    ok('Neustart: ' + L + ' bleibt', st.lang === L && st.sel === L && (L === 'en' || st.title !== ''), st)
  }
  // ---- layout probe (clipped text / outside window) in all languages on the main pages
  await js("setLang('en')")
  let r = await call("window.kallubi.restoreWallet({ name: 'I18n', password: '" + PW + "', mnemonic: " + JSON.stringify(S) + ", passphrase: '', network: 'main', mode: 'bip44', path: \"" + PATH_M + "\" })")
  ok('Wegwerf-Wallet angelegt', r.ok, r.e)
  const mid = r.v && r.v.id
  await js("(function(){ selectedId = '" + mid + "'; var pu = document.getElementById('pwUnlock'); pu.value = '" + PW + "'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()")
  await sleep(3000)
  const pages = ['overview', 'send', 'receive', 'history', 'swap', 'timelock', 'contacts', 'backup', 'settings', 'more', 'support', 'legal']
  const report = {}
  for (const size of [[1280, 800], [960, 640]]) {
    win.setSize(size[0], size[1]); await sleep(400)
    for (const L of LANGS) {
      await js("setLang('" + L + "')"); await sleep(200)
      for (const p of pages) {
        try { await js("showAppPage('" + p + "')") } catch (e) { continue }
        await sleep(150)
        const o = await js(PROBE)
        if (o.length) report[size[0] + '|' + L + '|' + p] = o
        if (size[0] === 960 && ['fr', 'ru', 'vi', 'zh-Hans'].indexOf(L) >= 0 && ['overview', 'send', 'settings'].indexOf(p) >= 0) await shot(L + '-' + p)
      }
    }
  }
  fs.writeFileSync(path.join(OUT, 'layout-report.json'), JSON.stringify(report, null, 1))
  // i18n-105: node status in the header must show its full text in all 12 languages (no cut-off), in every node state and window size
  const NODE_STATES = {
    checking: { available: true, synced: true },
    offline: { available: false },
    synced: { available: true, synced: true, blocks: 928317 },
    syncing: { available: true, synced: false, progress: 0.42 }
  }
  const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
  const nodeBad = []
  let nodeChecks = 0
  for (const size of [[1280, 800], [960, 640], [800, 600]]) {
    win.setSize(size[0], size[1]); await sleep(300)
    for (const stName of Object.keys(NODE_STATES)) {
      nodeMod.getSyncStatus = async () => NODE_STATES[stName]
      for (const L of LANGS) {
        await js("setLang('" + L + "')")
        await js("showAppPage('overview')").catch(function () {})
        await js("typeof refreshNodeUi==='function'?refreshNodeUi():null").catch(function () {})
        await sleep(250)
        const m = await js("(function(){var h=document.getElementById('hdrNode'),t=document.getElementById('hdrNodeText');if(!h||!t||!h.offsetParent)return {hidden:true};var r=t.getBoundingClientRect(),hr=h.getBoundingClientRect();var rg=document.createRange();rg.selectNodeContents(t);var tr=rg.getBoundingClientRect();return {text:t.textContent,sw:t.scrollWidth,cw:t.clientWidth,sh:t.scrollHeight,ch:t.clientHeight,textW:tr.width,boxW:r.width,right:hr.right,left:hr.left,win:innerWidth,fits:tr.right<=hr.right+1&&tr.left>=hr.left-1}})()")
        nodeChecks++
        if (m.hidden || m.sw > m.cw + 1 || m.sh > m.ch + 1 || !m.fits || m.right > m.win + 1 || m.left < -1) nodeBad.push(size[0] + '|' + stName + '|' + L + ' ' + JSON.stringify(m))
        if (stName === 'checking' && size[0] === 960 && L === 'vi') await shot('node-pill-vi-960')
      }
    }
  }
  nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
  fs.writeFileSync(path.join(OUT, 'node-pill-report.json'), JSON.stringify(nodeBad, null, 1))
  ok('Node-Status im Kopf: vollständiger Text in 12 Sprachen, 4 Zuständen, 3 Fenstergrößen (' + nodeChecks + ' Prüfungen)', nodeChecks === 144 && nodeBad.length === 0, nodeBad.slice(0, 6))
  let n = 0; for (const k in report) n += report[k].length
  console.log('LAYOUT-HITS ' + Object.keys(report).length + ' views, ' + n + ' elements (report: ' + path.join(OUT, 'layout-report.json') + ')')
  const pass = results.filter(function (x) { return x.pass }).length
  console.log('E2E-I18N: ' + pass + ' bestanden, ' + (results.length - pass) + ' fehlgeschlagen')
  app.exit(pass === results.length ? 0 : 1)
}
app.whenReady().then(function () { run().catch(function (e) { console.error('ERR', e); app.exit(3) }) })
