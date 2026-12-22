// Thorough user-flow E2E (Nachtrag 6): real Electron window, disposable HOME, mocked chain, nothing sent.
// Includes restored Electrum SV (official test vector) with many addresses and a flaky second balance fetch,
// which used to show "Balance unknown" in the vault while the overview was already correct.
const { app, BrowserWindow, dialog } = require('electron')
const fs = require('fs')
const path = require('path')
const os = require('os')
const REAL_HOME = os.homedir() // vor dem Umsetzen von HOME merken, sonst landen die Bilder im Wegwerf-HOME

const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-flow-'))
process.env.HOME = tmpHome
process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))

const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(REAL_HOME, 'Downloads', 'Kallubi-SavingsVault-Check', 'e2e-userflow')
fs.mkdirSync(SHOT, { recursive: true })

globalThis.fetch = async function (u) { throw new Error('offline e2e-userflow: ' + String(u && u.url || u)) }

require(path.join(ROOT, 'main.js'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))

const EL_SEED = 'cycle rocket west magnet parrot shuffle foot correct salt library feed song'
const EL_SECRET = derive.ELECTRUM_PREFIX + EL_SEED
const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const PW = 'richtig-langes-pw'
const OTHER = 'n2tiBwrzMwvXQwf7mxPUpqpNRwdyxwbNqT' // will be overwritten if needed; testnet-looking dest
const results = []
function ok (name, cond, extra) {
  results.push({ name, pass: !!cond, extra })
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + (extra === undefined ? '' : JSON.stringify(extra).slice(0, 400))))
}

// Many Electrum SV testnet addresses (receive + change), as on a restored wallet
const FUNDED = {}
function elAddr (p) { return derive.deriveBip32(EL_SECRET, '', p, 'test').address }
const EL_PATHS = {
  'm/0/0': 50000000,
  'm/0/1': 20000000,
  'm/0/5': 15000000,
  'm/0/12': 8000000,
  'm/0/20': 6000000,
  'm/0/40': 3494287,
  'm/1/0': 1000000,
  'm/1/3': 0
}
// 50e6+20e6+15e6+8e6+6e6+3494287+1e6 = 103494287
const USED_PATHS = new Set()
Object.keys(EL_PATHS).forEach((p) => { const a = elAddr(p); if (EL_PATHS[p]) FUNDED[a] = EL_PATHS[p]; USED_PATHS.add(a) })
const EL0 = elAddr('m/0/0')
const USED = USED_PATHS
const TOTAL = Object.values(EL_PATHS).reduce((s, n) => s + n, 0)

let failFunds = false
chain.addressesUsed = async (addrs) => {
  const m = new Map()
  addrs.forEach((a) => { m.set(a, USED.has(a) ? 1 : 0) })
  return m
}
chain.balances = async (addrs) => {
  if (failFunds) throw new Error('429 Too Many Requests')
  const m = new Map()
  addrs.forEach((a) => m.set(a, FUNDED[a] || 0))
  return m
}
chain.utxosRaw = async (a) => {
  if (failFunds) throw new Error('429 Too Many Requests')
  const v = FUNDED[a]
  if (!v) return []
  return [{ tx_hash: require('crypto').createHash('sha256').update(a).digest('hex'), tx_pos: 0, value: v, height: 1600000 }]
}
chain.price = async () => ({ USD: 41.37, EUR: null, at: Date.now(), checked: true }) // RC2 (M2): bestätigter Kurs (zwei Quellen)
chain.historyBulk = async () => { throw new Error('HTTP 429') } // N9: Sammel-Verlauf nicht verfügbar → Rückfall auf chain.history (Attrappe)
chain.history = async () => failFunds ? (() => { throw new Error('HTTP 429') })() : [
  { txid: 'a'.repeat(64), height: 1600001, time: Math.floor(Date.now() / 1000) - 3600, delta: TOTAL }
]
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1, blocks: 1600100, headers: 1600100 })

let broadcasts = 0
core.prepareSend = async (opts) => {
  const recs = core.normRecipients({ recipients: opts.recipients }, opts.network)
  const amount = recs.reduce((s, r) => s + r.satoshis, 0)
  const fee = 226
  const txid = require('crypto').randomBytes(32).toString('hex')
  return { raw: '00', txid, network: opts.network, summary: { txid, network: opts.network, recipients: recs, amount, fee, total: amount + fee, size: 226, feeRate: 1000, change: 1000, changeAddress: EL0, changeFresh: false, inputs: 1 } }
}
core.broadcastPrepared = async (prep) => { broadcasts++; return { txid: prep.txid, via: 'E2E (kein Senden)' } }
dialog.showMessageBox = async () => ({ response: 0 }) // confirm

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let win
const js = (c) => win.webContents.executeJavaScript(c, true)
async function shot (name) {
  await sleep(250)
  const f = path.join(SHOT, name + '.png')
  fs.writeFileSync(f, (await win.webContents.capturePage()).toPNG())
  console.log('shot', name)
  return f
}
function pageNow () {
  return js('(function(){ var v = ["overview","receive","send","history","contacts","timelock","backup","settings","swap","more","support","legal"].filter(function(p){ return !document.getElementById("page"+p[0].toUpperCase()+p.slice(1)).classList.contains("hidden") }); return v.join(",") })()')
}
async function openMore (id) {
  await js("showAppPage('more')")
  await sleep(200)
  await js(`document.getElementById(${JSON.stringify('more-' + id)}).click()`)
  await sleep(400)
}

app.whenReady().then(async () => {
  try {
    await sleep(1500)
    win = BrowserWindow.getAllWindows()[0]
    win.setSize(1180, 780)
    await js("document.getElementById('discModal').classList.add('hidden')")
    await js("document.getElementById('btnNetTest') && document.getElementById('btnNetTest').click()")
    await sleep(400)

    // --- Restore official Electrum SV test vector (testnet) ---
    const restored = await js(`window.kallubi.restoreWallet({ name: "Restore Kallubi Electrum SV Ordinet", password: "${PW}", mnemonic: "${EL_SEED}", network: "test", mode: "bip44", path: "m/0/0" })`)
    ok('Electrum SV restore returns a wallet', !!(restored && restored.id), restored)
    await js('renderWalletList && renderWalletList()')
    await sleep(400)
    const lst = await js('window.kallubi.listWallets("test")')
    ok('Wallet appears in testnet list', Array.isArray(lst) && lst.length >= 1 && lst[0].address === EL0, lst && lst[0] && lst[0].address)
    await js(`(function(){ selectedId = '${lst[0].id}'; var pu = document.getElementById('pwUnlock'); pu.value = '${PW}'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
    await sleep(3000)
    const ov = await js(`({ page: (function(){ var v=["overview","receive","send","history","contacts","timelock","backup","settings","swap","more","support","legal"].filter(function(p){ return !document.getElementById("page"+p[0].toUpperCase()+p.slice(1)).classList.contains("hidden") }); return v.join(",") })(), bal: document.getElementById('balSats') && document.getElementById('balSats').textContent, state: typeof balState==='string'?balState:null, last: typeof lastGoodBalance==='object'&&lastGoodBalance?lastGoodBalance.sats:null, net: document.getElementById('hdrNet') && document.getElementById('hdrNet').textContent })`)
    ok('After unlock: overview is open', ov.page === 'overview', ov)
    ok('Overview shows the full Electrum multi-address balance (1.03494287 BSV)', ov.last === TOTAL || /1[.,]03494287/.test(String(ov.bal || '')), ov)
    await shot('01-overview-electrum-balance')

    // --- Reported bug: second fetch fails, vault lock must still work via 20s cache ---
    failFunds = true
    await setLangSafe('en')
    await js("showAppPage('timelock')")
    await sleep(700)
    await js(`(function(){ (function(s,h){var d=new Date(Date.now()+h*3600000+60000);function p(n){return String(n).padStart(2,'0')}document.getElementById('tlAmount').value=String(s/1e8);document.getElementById('tlDate').value=p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear();document.getElementById('tlTime').value=p(d.getHours())+':'+p(d.getMinutes())})(5000,1); document.getElementById('tlErr').textContent=''; document.getElementById('btnTlLock').click() })()`)
    await sleep(2000)
    const lock1 = await js(`({ err: document.getElementById('tlErr').textContent, list: document.getElementById('tlList').innerText })`)
    ok('Vault lock 5000/1 succeeds while fresh fetch is flaky (cache fallback)', !lock1.err && /0[.,]00005/.test(lock1.list) && /Release early|Vorzeitig/.test(lock1.list), lock1)
    ok('No "Balance unknown" after lock with known overview balance', !/Balance unknown|Saldo gerade unbekannt/i.test(lock1.err || ''), lock1)
    await shot('02-vault-lock-with-flaky-fetch')

    // Refresh should call refreshBalance (will fail while failFunds, should show a reason, not hang)
    await js("document.getElementById('btnTlRefresh').click()")
    await sleep(1500)
    const afterRef = await js(`({ err: document.getElementById('tlErr').textContent, list: document.getElementById('tlList').innerText })`)
    ok('Vault Refresh still shows the existing lock', /0[.,]00005/.test(afterRef.list), afterRef)
    await shot('03-vault-refresh-while-flaky')

    // Nachtrag 9: overview refresh while the data service fails → last complete balance stays visible with "As of hh:mm", never "Balance unknown"
    await js("showAppPage('overview')")
    await sleep(300)
    await js("document.getElementById('btnRefresh').click()")
    await sleep(3500)
    const ovFail = await js(`({ bal: document.getElementById('balSats').textContent, stamp: document.getElementById('balStamp').textContent, fiat: document.getElementById('balFiat').textContent })`)
    ok('N9: failed refresh keeps last balance (1.03494287 BSV) visible', /1[.,]0[0-9]*/.test(ovFail.bal) && !/unknown|unbekannt/i.test(ovFail.bal + ovFail.fiat), ovFail)
    ok('N9: stamp says "As of hh:mm" + automatic retry', /^As of \d{1,2}:\d{2} · .*retrying automatically/.test(ovFail.stamp), ovFail)
    const txFail = await js(`document.getElementById('ovTxList').innerText`)
    ok('N9: Recent transactions keep the last list (no "…") with "As of hh:mm"', !/^\s*…\s*$/.test(txFail) && /As of \d{1,2}:\d{2}/.test(txFail) && /aaaaaa|confirmed|block|\d/.test(txFail), txFail)
    await shot('03b-overview-refresh-failed-keeps-balance')
    await js("showAppPage('timelock')")
    await sleep(400)

    // After the main-process last-good balance is older than 10 minutes, a new lock must show the real reason
    const realNow = Date.now
    Date.now = () => realNow() + 11 * 60 * 1000
    await js(`(function(){ (function(s,h){var d=new Date(Date.now()+h*3600000+60000);function p(n){return String(n).padStart(2,'0')}document.getElementById('tlAmount').value=String(s/1e8);document.getElementById('tlDate').value=p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear();document.getElementById('tlTime').value=p(d.getHours())+':'+p(d.getMinutes())})(1000,1); document.getElementById('tlErr').textContent=''; document.getElementById('btnTlLock').click() })()`)
    await sleep(2500)
    const stale = await js('document.getElementById("tlErr").textContent')
    ok('Stale cache + flaky fetch: error names the real reason (429), English only', /Balance unknown right now/.test(stale) && /Reason: Balance:/.test(stale) && /429/.test(stale) && !/Saldo|Grund:|Anfrage-Limit/.test(stale), stale)
    await shot('04-vault-error-with-reason')

    await setLangSafe('de')
    await js(`(function(){ (function(s,h){var d=new Date(Date.now()+h*3600000+60000);function p(n){return String(n).padStart(2,'0')}document.getElementById('tlAmount').value=String(s/1e8);document.getElementById('tlDate').value=p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear();document.getElementById('tlTime').value=p(d.getHours())+':'+p(d.getMinutes())})(1000,1); document.getElementById('tlErr').textContent=''; document.getElementById('btnTlLock').click() })()`)
    await sleep(2500)
    const staleDe = await js('document.getElementById("tlErr").textContent')
    ok('DE vault error is German only (reason includes 429, no English Balance/Reason)', /Saldo gerade unbekannt/.test(staleDe) && /Grund:/.test(staleDe) && /429/.test(staleDe) && !/Reason:|Balance:|Too Many Requests/.test(staleDe), staleDe)
    await shot('04b-vault-error-with-reason-de')
    await setLangSafe('en')
    Date.now = realNow

    failFunds = false
    await js("document.getElementById('btnTlRefresh').click()")
    await sleep(2000)
    const recovered = await js(`({ err: document.getElementById('tlErr').textContent, balState: typeof balState==='string'?balState:null })`)
    ok('After Refresh with healthy fetch, balance is ok again', recovered.balState === 'ok' || recovered.err === '', recovered)

    // DE language on vault
    await setLangSafe('de')
    await js("showAppPage('timelock')")
    await sleep(500)
    const deVault = await js(`({ title: document.getElementById('tTimelock').textContent, list: document.getElementById('tlList').innerText })`)
    ok('DE: page title is Spar-Tresor, lock list in German', /Spar-Tresor/.test(deVault.title) && /Vorzeitig freigeben|noch /.test(deVault.list), deVault)
    await shot('05-vault-de-active')

    // UI-Fix 2.12. Runde 2: eigenes Datum + Uhrzeit (1 Minute), ungültige Uhrzeit, zu früh, Ablauf + Einlösen
    const call = (expr) => js(`(${expr}).then(v=>({ok:true,v}),e=>({ok:false,e:String(e&&e.message||e)}))`)
    const pad2 = (n) => String(n).padStart(2, '0')
    let dt = new Date(Date.now() + 3 * 60 * 1000)
    const dTxt = pad2(dt.getDate()) + '.' + pad2(dt.getMonth() + 1) + '.' + dt.getFullYear(), tTxt = pad2(dt.getHours()) + ':' + pad2(dt.getMinutes())
    const tlTry = async (d, t, sats) => { await js(`(function(){ document.getElementById('tlAmount').value=String(Number(${JSON.stringify(sats || '1000')})/1e8); document.getElementById('tlDate').value=${JSON.stringify(d)}; document.getElementById('tlTime').value=${JSON.stringify(t)}; document.getElementById('tlErr').textContent=''; document.getElementById('btnTlLock').click() })()`); await sleep(2000); return js(`({ err: document.getElementById('tlErr').textContent, list: document.getElementById('tlList').innerText, d: document.getElementById('tlDate').value })`) }
    const vis = await js(`({ d: !!document.getElementById('tlDate') && document.getElementById('tlDate').offsetParent !== null, t: !!document.getElementById('tlTime') && document.getElementById('tlTime').offsetParent !== null, lbl: document.querySelector('[data-i18n="vtDate"]').textContent + ' | ' + document.querySelector('[data-i18n="vtTime"]').textContent })`)
    ok('Tresor DE: Felder Eigenes Datum + Uhrzeit sichtbar und deutsch beschriftet', vis.d && vis.t && /Eigenes Datum/.test(vis.lbl) && /Uhrzeit/.test(vis.lbl), vis)
    const bad1 = await tlTry(dTxt, '25:00')
    ok('Tresor: ungültige Uhrzeit 25:00 → deutscher Hinweis, nichts angelegt', /mindestens eine Minute/.test(bad1.err), bad1)
    const past = new Date(Date.now() - 60 * 60 * 1000)
    const bad2 = await tlTry(pad2(past.getDate()) + '.' + pad2(past.getMonth() + 1) + '.' + past.getFullYear(), pad2(past.getHours()) + ':' + pad2(past.getMinutes()))
    ok('Tresor: Zeitpunkt in der Vergangenheit abgelehnt', /mindestens eine Minute/.test(bad2.err), bad2)
    const before = (await js(`document.getElementById('tlList').innerText`)).split('\n').length
    // recompute right before creating: earlier steps can take more than a minute, then '+2 min' from the block start is < 1 min ahead
    dt = new Date(Date.now() + 3 * 60 * 1000)
    const dTxt2 = pad2(dt.getDate()) + '.' + pad2(dt.getMonth() + 1) + '.' + dt.getFullYear(), tTxt2 = pad2(dt.getHours()) + ':' + pad2(dt.getMinutes())
    const good = await tlTry(dTxt2, tTxt2)
    ok('Tresor: eigenes Datum + Uhrzeit (+2 Min.) angelegt, Felder geleert', !good.err && good.d === '' && good.list.split('\n').length > before && good.list.includes(tTxt2), good)
    const raw = await call(`window.kallubi.locks()`)
    const mine = raw.ok ? raw.v.filter((l) => Math.abs(Number(l.lockUnix) * 1000 - dt.setSeconds(0, 0)) < 1000) : []
    ok('Tresor: Main speichert genau das gewählte Ende (Sekunde 0)', mine.length === 1, raw)
    const direct = await call(`window.kallubi.createLock({ lockSats: 1000, untilUnix: Math.floor(Date.now()/1000) + 30 })`)
    ok('Tresor Main: < 1 Minute wird auch im Hauptprozess abgelehnt (TL_DURATION)', !direct.ok && /TL_DURATION|1 Minute/.test(direct.e), direct)
    await shot('05b-vault-date-time-de')
    // 1-Minuten-Tresor: läuft ab und lässt sich danach einlösen (vorher nicht)
    const one = await call(`window.kallubi.createLock({ lockSats: 1000, untilUnix: Math.floor(Date.now()/1000) + 62 })`)
    ok('Tresor 1 Minute angelegt (Main)', one.ok, one)
    const early = one.ok ? await call(`window.kallubi.unlockLock({ lockEntry: ` + JSON.stringify(one.v) + ` })`) : { ok: true }
    ok('Tresor 1 Minute: vor Ablauf NICHT einlösbar (TL_NOT_EXPIRED)', !early.ok && /NOT_EXPIRED|noch nicht|not yet/i.test(early.e || ''), early)
    await sleep(66000)
    const late = one.ok ? await call(`window.kallubi.unlockLock({ lockEntry: ` + JSON.stringify(one.v) + ` })`) : { ok: false }
    ok('Tresor 1 Minute: nach Ablauf einlösbar', late.ok, late)

    // Overview locked row
    await js("showAppPage('overview')")
    await sleep(800)
    const ovL = await js(`({ locked: document.getElementById('ovLocked') && document.getElementById('ovLocked').textContent, hidden: document.getElementById('ovLockedRow') && document.getElementById('ovLockedRow').classList.contains('hidden') })`)
    ok('Overview shows 6000 sats in the savings vault (5000 + 1000 Datum/Uhrzeit-Tresor)', !ovL.hidden && /6[.,]000/.test(String(ovL.locked || '')), ovL)
    await shot('06-overview-locked')

    // Receive
    await js("showAppPage('receive')")
    await sleep(600)
    const recv = await js(`({ page: document.getElementById('pageReceive') && !document.getElementById('pageReceive').classList.contains('hidden'), addr: document.getElementById('recvAddr') && document.getElementById('recvAddr').textContent })`)
    // 1.0.5: rotating receive address = first unused receive address of this wallet (after m/0/40 that is m/0/41); must be the wallet's own current receive address
    const rcU = await js('window.kallubi.receiveAddress()')
    ok('Receive shows the current rotating Electrum receive address (m/0/41) of this wallet', recv.page && recv.addr === elAddr('m/0/41') && rcU && rcU.address === recv.addr && recv.addr !== OTHER, { recv: recv, current: rcU })
    await shot('07-receive')

    // History
    await js("showAppPage('history')")
    await sleep(700)
    ok('History page opens', (await pageNow()) === 'history')
    await shot('08-history')

    // Send page opens (no broadcast in this branch unless we click through; we only open and fill)
    await js("showAppPage('send')")
    await sleep(500)
    ok('Send page opens', (await pageNow()) === 'send')
    await shot('09-send')

    // Buy / swap
    await js("showAppPage('swap')")
    await sleep(600)
    ok('Buy/swap page opens', (await pageNow()) === 'swap')
    await shot('10-swap')

    // Every More button
    const moreIds = ['contacts', 'timelock', 'security', 'backup', 'display', 'advanced', 'support', 'legal', 'about']
    const want = { contacts: 'contacts', timelock: 'timelock', security: 'settings', backup: 'backup', display: 'settings', advanced: 'settings', support: 'support', legal: 'legal', about: 'settings' }
    for (const id of moreIds) {
      await openMore(id)
      const p = await pageNow()
      ok('More → ' + id + ' opens ' + want[id], p === want[id], p)
      if (['timelock', 'backup', 'support', 'legal', 'about', 'security'].includes(id)) await shot('11-more-' + id)
    }
    // Backup: do not reveal seed (no screenshot of words)
    await openMore('backup')
    const seedBox = await js('document.getElementById("backupSeed") && document.getElementById("backupSeed").textContent')
    ok('Backup seed box is empty until explicitly shown', !seedBox || !/\b(cycle|abandon|rocket)\b/i.test(seedBox), 'len=' + String(seedBox || '').length)

    // Settings / language already tested; lock the app and unlock again
    await js("showAppPage('overview')")
    await sleep(300)
    await js("document.getElementById('btnLogout').click()")
    await sleep(800)
    const locked = await js('document.getElementById("viewLock") && !document.getElementById("viewLock").classList.contains("hidden")')
    ok('Lock wallet returns to the lock screen', locked)
    await shot('12-locked')

    // Nachtrag 9: unlock again while the data service fails → the stored (encrypted) last balance shows immediately with "As of hh:mm"
    failFunds = true
    const lstA = await js('window.kallubi.listWallets("test")')
    const elW = lstA.find((w) => w.address === EL0)
    await js(`(function(){ selectedId = '${elW.id}'; var pu = document.getElementById('pwUnlock'); pu.value = '${PW}'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
    await sleep(1500)
    const fast = await js(`({ bal: document.getElementById('balSats').textContent, stamp: document.getElementById('balStamp').textContent, fiat: document.getElementById('balFiat').textContent })`)
    ok('N9: after unlock the stored balance shows at once (no "unknown") while fetch fails', /1[.,]0[0-9]*/.test(fast.bal) && /(As of|Stand:) \d{1,2}:\d{2}/.test(fast.stamp) && !/unknown|unbekannt/i.test(fast.bal + fast.fiat), fast)
    await shot('12b-unlock-shows-stored-balance')
    failFunds = false
    await js("document.getElementById('btnRefresh').click()")
    await sleep(2000)
    const fresh2 = await js(`({ bal: document.getElementById('balSats').textContent, stamp: document.getElementById('balStamp').textContent })`)
    ok('N9: healthy refresh clears the stamp', /1[.,]0[0-9]*/.test(fresh2.bal) && fresh2.stamp === '', fresh2)
    await js("document.getElementById('btnLogout').click()")
    await sleep(800)

    // Second wallet (BIP39 abandon, testnet) and switch
    await js(`window.kallubi.restoreWallet({ name: "Alltag", password: "${PW}", mnemonic: "${ABANDON}", network: "test", mode: "bip44", path: "m/44'/0'/0'/0/0" })`)
    await js('renderWalletList && renderWalletList()')
    await sleep(500)
    const lst2 = await js('window.kallubi.listWallets("test")')
    ok('Two wallets on testnet after second restore', Array.isArray(lst2) && lst2.length === 2, lst2 && lst2.map((w) => w.name))
    const everyday = (lst2 || []).find((w) => w.name === 'Alltag')
    ok('Everyday wallet is in the list', !!everyday, everyday && everyday.address)
    if (everyday) {
      await js(`(function(){ selectedId = '${everyday.id}'; var pu = document.getElementById('pwUnlock'); pu.value = '${PW}'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
      await sleep(2500)
      const sw = await js(`({ name: document.getElementById('hdrName') && document.getElementById('hdrName').textContent, last: typeof lastGoodBalance==='object'&&lastGoodBalance?lastGoodBalance.sats:null })`)
      ok('Switched to Everyday wallet (empty / not the 1.03 BSV Electrum balance)', /Alltag/.test(String(sw.name || '')) && sw.last !== TOTAL, sw)
      await shot('13-switched-everyday')
    }

    // EN/DE toggle still works after switch
    await setLangSafe('en')
    const enOv = await js('document.getElementById("tOverview") ? document.getElementById("tOverview").textContent : (document.querySelector("[data-i18n=overview]") && document.querySelector("[data-i18n=overview]").textContent)')
    ok('Language can be set back to English', !/Übersicht/.test(String(enOv || '')) || /Overview/.test(String(enOv || '')), enOv)

    await js("document.getElementById('btnLogout').click()")
    await sleep(400)
  } catch (e) {
    ok('E2E crashed', false, String(e && e.stack || e))
  }

  const fail = results.filter((r) => !r.pass)
  console.log('USERFLOW ' + (results.length - fail.length) + '/' + results.length + ' passed')
  fs.writeFileSync(path.join(SHOT, 'results.json'), JSON.stringify({ tmpHomeGone: true, passed: results.length - fail.length, total: results.length, results }, null, 2))
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (e) {}
  app.exit(fail.length ? 2 : 0)
})

async function setLangSafe (l) {
  await js('setLang(' + JSON.stringify(l) + ')')
  await sleep(250)
}

setTimeout(() => { console.log('USERFLOW-TIMEOUT'); app.exit(3) }, 240000)
