// r6 Festung – End-to-End-Prüfung im ECHTEN Electron-Fenster (echter main.js, echte IPC, echtes Renderer-Fenster).
// Aufruf:  xvfb-run -a node_modules/.bin/electron tests/e2e-festung.js   (r20: mit Sandbox; chrome-sandbox muss root:4755 sein)
// Sicherheit: eigenes Wegwerf-HOME, Netzwerk gesperrt (fetch wirft), Kettendaten + Senden sind GEFÄLSCHT – es wird NICHTS gesendet.
const { app, BrowserWindow, ipcMain, dialog, clipboard } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond, extra }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + (extra === undefined ? '' : JSON.stringify(extra)))) }
const netTries = []
// Gefälschter Swap-Proxy (/v1): der Hauptprozess spricht NUR ihn an. Der echte Proxy wird nie erreicht.
const PROXY_V1 = 'https://swap.kallubi-bsv-explorer.de/v1/'
const SWAP_BUY_PAYIN = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq'
const SWAP_REFUND = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' // RC1: Rückerstattung ist Pflicht (öffentliche Beispieladresse)
const SWAP_FAKE = { id: 'ABCDEFGHIJKLMN', status: 'waiting', fromCurrency: 'btc', toCurrency: 'bsv', payoutAddress: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', payinAddress: SWAP_BUY_PAYIN, expectedAmountFrom: 0.001 }
let swapStatusCalls = 0
const proxyHits = []
let proxyBelowMin = false, proxyEvilPayout = false, proxyStatusId = null
const jres = (o, status) => ({ ok: (status || 200) < 400, status: status || 200, json: async () => o })
globalThis.fetch = async function (u, init) {
  const url = String(u && u.url || u)
  if (url.startsWith(PROXY_V1)) {
    proxyHits.push({ url, method: (init && init.method) || 'GET' })
    const path = url.slice(PROXY_V1.length).split('?')[0]; const q = new URL(url).searchParams
    if (path === 'capabilities') return jres({ ok: true, buy: { provider: 'changenow', configured: true }, sell: { provider: 'exolix', enabled: true, minBsv: 3 } }) // Proxy gibt Verkauf frei – die Wallet darf ihn trotzdem nie nutzen
    if (path === 'currencies') return jres({ ok: true, coins: [{ id: 'btc', listed: true, buy: true }, { id: 'eth', listed: true, buy: true }, { id: 'bsv', listed: true, buy: true }] })
    if (path === 'estimate') {
      if (q.get('from') === 'bsv') return jres({ ok: true, from: 'bsv', to: q.get('to'), active: true, provider: 'exolix', fromAmount: Number(q.get('amount')), minAmount: 3, belowMin: false, toAmount: 0.001 })
      return jres({ ok: true, from: q.get('from'), to: 'bsv', active: true, provider: 'changenow', fromAmount: Number(q.get('amount')), minAmount: 0.0005, belowMin: proxyBelowMin, toAmount: proxyBelowMin ? null : 4.6, speed: '5-30' })
    }
    if (path === 'exchange' && init && init.method === 'POST') {
      const b = JSON.parse(init.body)
      return jres({ ok: true, provider: 'changenow', id: 'ABCDEFGHIJKLMN', from: b.from, to: b.to, fromAmount: Number(b.amount), toAmount: 4.6, payinAddress: SWAP_BUY_PAYIN, payinExtraId: null, payoutAddress: proxyEvilPayout ? '1BoatSLRHtKNngkdXEeobR76b53LETtpyT' : b.address, refundAddress: b.refundAddress || '' })
    }
    if (path === 'exchange/status') { swapStatusCalls++; return jres(Object.assign({ ok: true, provider: 'changenow' }, SWAP_FAKE, proxyStatusId ? { id: proxyStatusId } : {})) }
    return jres({ ok: false, error: 'not_found' }, 404)
  }
  if (/kallubi-bsv-explorer\.de\/api\/swap/.test(url)) { netTries.push('ALTER-SWAP-PFAD ' + url); throw new Error('offline e2e') }
  netTries.push(url); throw new Error('offline e2e')
}

let protectionCalls = []
const origProt = BrowserWindow.prototype.setContentProtection
BrowserWindow.prototype.setContentProtection = function (v) { protectionCalls.push(v); return origProt.call(this, v) }

require(path.join(ROOT, 'main.js'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ADDR = '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA' // abandon…about, m/44'/0'/0'/0/0
const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const OTHER = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'
const EXO_ADDR = '1K6LZdwpKT5XkEZo2T2kW197aMXYbYMc4f' // abandon…about, m/44'/236'/0'/0/0 (Exodus-BSV-Pfad)
chain.addressesUsed = async (addrs) => { const m = new Map(); addrs.forEach((a) => { m.set(a, (a === ADDR || a === EXO_ADDR) ? 1 : 0) }); return m } // wie der echte Datendienst: JEDE angefragte Adresse kommt zurück
chain.balances = async (addrs) => { const m = new Map(); addrs.forEach((a) => m.set(a, a === ADDR ? 40000000 : (a === EXO_ADDR ? 5000 : 0))); return m }
chain.utxosRaw = async (a) => a === ADDR ? [{ tx_hash: 'e'.repeat(64), tx_pos: 0, value: 40000000, height: 880000 }] : []
chain.utxosBulk = async (addrs) => { const m = new Map(); for (const a of addrs) m.set(a, await chain.utxosRaw(a)); return m } // 1.0.5 bulk route: same simulated data
chain.price = async () => ({ USD: 41.37, EUR: null, at: Date.now(), checked: true }) // RC2 (M2): bestätigter Kurs (zwei Quellen)
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }])) // Nachtrag 9: Sammel-Verlauf (Attrappe, kein Netz)
chain.history = async () => []
nodeMod.getSyncStatus = async () => ({ available: true, synced: false, progress: 0.5 })
let broadcasts = 0, dialogCalls = 0, dialogAnswer = 1, lastDialog = null
let lastPrepOpts = null
const CHG0 = '1J3J6EvPrv8q6AC3VCjWV45Uf3nssNMRtH' // m/44'/0'/0'/1/0 (abandon…about) – erste Wechselgeld-Adresse (r8)
const CHG1 = '13vKxXzHXXd8HquAYdpkJoi9ULVXUgfpS5' // m/44'/0'/0'/1/1
core.prepareSend = async (opts) => {
  lastPrepOpts = opts
  const recs = core.normRecipients({ recipients: opts.recipients }, opts.network)
  const amount = recs.reduce((s, r) => s + r.satoshis, 0), fee = 226
  const txid = require('crypto').randomBytes(32).toString('hex')
  const change = 40000000 - amount - fee
  return { raw: '00', txid, network: opts.network, summary: { txid, network: opts.network, recipients: recs, amount, fee, total: amount + fee, size: 226, feeRate: 1000, change: change < 546 ? 0 : change, changeAddress: opts.change ? opts.change.address : ADDR, changeFresh: !!opts.change, inputs: 1 }, changeInfo: opts.change ? { path: opts.change.path, index: opts.change.index, address: opts.change.address } : null }
}
core.broadcastPrepared = async (prep) => { broadcasts++; return { txid: prep.txid, via: 'E2E (kein Senden)' } }
dialog.showMessageBox = async (w, o) => { dialogCalls++; lastDialog = o; return { response: dialogAnswer } }

let win
const js = (code) => win.webContents.executeJavaScript(code, true)
const call = async (expr) => { try { return { ok: true, v: await js('(async()=>{ return await (' + expr + ') })()') } } catch (e) { return { ok: false, e: String(e.message || e) } } }

async function run () {
  await sleep(1500)
  win = BrowserWindow.getAllWindows()[0]
  ok('Fenster geladen', !!win)
  const wp = win.webContents.getLastWebPreferences()
  ok('contextIsolation true, nodeIntegration false, sandbox true, webSecurity true', wp.contextIsolation === true && wp.nodeIntegration === false && wp.sandbox === true && wp.webSecurity !== false, wp)
  ok('Screenschutz setContentProtection(true) wurde gesetzt', protectionCalls.length >= 1 && protectionCalls.every((v) => v === true), protectionCalls)
  ok('kein require/process im Fenster', (await js('typeof require + "|" + typeof process + "|" + typeof module')) === 'undefined|undefined|undefined')
  // Fremdinhalt / Navigation
  const csp = await js('document.querySelector(\'meta[http-equiv="Content-Security-Policy"]\').content')
  ok('CSP strikt (default-src none, connect-src none)', /default-src 'none'/.test(csp) && /connect-src 'none'/.test(csp) && !/unsafe-/.test(csp), csp)
  const fetchRes = await js('fetch("https://example.com/x").then(()=>"loaded").catch(()=>"blocked")')
  ok('Renderer kann keine Netzwerk-Anfrage senden (fetch blockiert)', fetchRes === 'blocked', fetchRes)
  const imgRes = await js('new Promise(r=>{const i=new Image();i.onload=()=>r("loaded");i.onerror=()=>r("blocked");i.src="https://example.com/p.png";setTimeout(()=>r("timeout"),2500)})')
  ok('Fremdes Bild wird blockiert', imgRes === 'blocked', imgRes)
  const before = win.webContents.getURL()
  await js('location.href = "https://example.com/"').catch(() => {})
  await sleep(600)
  ok('Navigation zu Fremdseite blockiert', win.webContents.getURL() === before, win.webContents.getURL())
  const opened = await js('(function(){ const w = window.open("https://example.com/"); return w === null ? "denied" : "opened" })()')
  ok('window.open verweigert', opened === 'denied', opened)

  // Passwort-Regeln über echte IPC
  const kal = 'window.kallubi'
  let r = await call(kal + '.restoreWallet({ name: "T", password: "kurz1234567", mnemonic: "' + ABANDON + '", network: "main", mode: "bip44", path: "m/44\'/0\'/0\'/0/0" })')
  ok('Wallet mit 11-Zeichen-Passwort wird abgelehnt', !r.ok && /Password min\. 12/.test(r.e), r)
  r = await call(kal + '.restoreWallet({ name: "T", password: "richtig-langes-pw", mnemonic: "' + ABANDON + '", network: "main", mode: "bip44", path: "m/44\'/0\'/0\'/0/0" })')
  ok('Wallet mit 17-Zeichen-Passwort wird angelegt', r.ok && r.v.address === ADDR, r)
  const wid = r.ok && r.v.id
  r = await call(kal + '.unlockWallet({ id: "' + wid + '", password: "falsch", network: "main" })')
  ok('Falsches Passwort beim Entsperren', !r.ok && /Wrong password/.test(r.e), r)
  r = await call(kal + '.unlockWallet({ id: "' + wid + '", password: "richtig-langes-pw", network: "main" })')
  ok('Entsperren klappt', r.ok && r.v.address === ADDR, r)
  // IPC-Eingabeprüfung
  r = await call(kal + '.listWallets({ evil: 1 })'); ok('IPC: falscher Typ (Objekt statt Netz-Name) wird abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.history({ limit: "abc" })'); ok('IPC: history limit="abc" abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: -5 }], feeRate: "normal" })'); ok('IPC: negativer Betrag abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.prepareSend({ recipients: "x" })'); ok('IPC: recipients kein Array abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.openExternal("https://evil.example/")'); ok('IPC: fremde URL blockiert', !r.ok && /Blocked URL/.test(r.e), r)
  r = await call(kal + '.openExternal("https://github.com/evil/repo")'); ok('IPC: fremdes GitHub-Repo blockiert', !r.ok && /Blocked URL/.test(r.e), r)
  // Zwischenablage
  r = await call(kal + '.copy("' + ABANDON + '")'); ok('Seed-Wörter werden NICHT kopiert', !r.ok && /COPY_SECRET_BLOCKED/.test(r.e), r)
  r = await call(kal + '.copy(' + JSON.stringify(require('@bsv/sdk').PrivateKey.fromRandom().toWif()) + ')'); ok('WIF wird NICHT kopiert', !r.ok && /COPY_SECRET_BLOCKED/.test(r.e), r)
  r = await call(kal + '.copy("' + 'ab'.repeat(32) + '")'); ok('64-Hex ohne txid-Art wird NICHT kopiert', !r.ok && /COPY_SECRET_BLOCKED/.test(r.e), r)
  r = await call(kal + '.copy("' + 'ab'.repeat(32) + '", "txid")'); ok('64-Hex als txid darf kopiert werden', r.ok, r)
  r = await call(kal + '.qrDataUrl({ text: "' + ABANDON + '" })'); ok('Seed wird nicht als QR-Bild erzeugt', !r.ok && /COPY_SECRET_BLOCKED/.test(r.e), r)
  r = await call(kal + '.copy("' + ADDR + '")'); ok('Adresse darf kopiert werden (löscht sich nach 60 s)', r.ok && r.v.clearsInSec === 60, r)
  ok('Zwischenablage enthält die Adresse', (await clipboard.readText()) === ADDR)

  // Senden mit Passwort
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 1000 }], feeRate: "normal" })')
  ok('prepareSend: Netz-Abzeichen + keine Warnung bei kleinem Betrag', r.ok && r.v.network === 'main' && r.v.sendAll === false && r.v.large === false, r)
  ok('r8: Wechselgeld geht an eine NEUE Adresse …/1/0 (nicht an die Sendeadresse), Neuableitung wird mitgegeben', lastPrepOpts && lastPrepOpts.change && lastPrepOpts.change.address === CHG0 && lastPrepOpts.change.path === "m/44'/0'/0'/1/0" && lastPrepOpts.change.index === 0 && lastPrepOpts.change.address !== ADDR && typeof lastPrepOpts.rederive === 'function' && lastPrepOpts.rederive("m/44'/0'/0'/1/0") === CHG0 && r.v.changeAddress === CHG0 && r.v.changeFresh === true, lastPrepOpts && lastPrepOpts.change)
  const pid = r.v && r.v.prepareId
  let c = await call(kal + '.confirmSend({ prepareId: "' + pid + '", lang: "de" })')
  ok('confirmSend ohne Passwort → abgelehnt, nichts gesendet', !c.ok && /PASSWORD_MISSING/.test(c.e) && broadcasts === 0 && dialogCalls === 0, c)
  c = await call(kal + '.confirmSend({ prepareId: "' + pid + '", lang: "de", password: "falsch-falsch-1" })')
  ok('confirmSend mit falschem Passwort → abgelehnt, nichts gesendet, kein Dialog', !c.ok && /Wrong password/.test(c.e) && broadcasts === 0 && dialogCalls === 0, c)
  dialogAnswer = 0
  c = await call(kal + '.confirmSend({ prepareId: "' + pid + '", lang: "de", password: "richtig-langes-pw" })')
  ok('Richtiges Passwort, aber „Abbrechen“ im System-Dialog → nichts gesendet', !c.ok && /SEND_CANCELLED/.test(c.e) && broadcasts === 0 && dialogCalls === 1, c)
  ok('System-Dialog nennt Netz MAINNET und volle Adresse', lastDialog && /MAINNET/.test(lastDialog.detail) && lastDialog.detail.indexOf(OTHER) >= 0, lastDialog && lastDialog.detail)
  dialogAnswer = 1
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 1000 }], feeRate: "normal" })')
  c = await call(kal + '.confirmSend({ prepareId: "' + r.v.prepareId + '", lang: "de", password: "richtig-langes-pw" })')
  ok('r8: nach „Abbrechen“ rückt der Wechselgeld-Zähler NICHT vor (gleiche Adresse …/1/0)', lastPrepOpts.change.address === CHG0, lastPrepOpts.change)
  ok('Richtiges Passwort + „Jetzt senden“ → gesendet (gefälscht)', c.ok && broadcasts === 1, c)
  c = await call(kal + '.confirmSend({ prepareId: "' + r.v.prepareId + '", lang: "de", password: "richtig-langes-pw" })')
  ok('Dieselbe vorbereitete TX nicht zweimal sendbar', !c.ok && broadcasts === 1, c)
  const r2n = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 1000 }], feeRate: "normal" })')
  ok('r8: nach dem Senden nächste Wechselgeld-Adresse …/1/1 (nie dieselbe), Zähler verschlüsselt gespeichert', r2n.ok && lastPrepOpts.change.address === CHG1 && lastPrepOpts.change.index === 1, lastPrepOpts.change)
  // Alles senden / großer Betrag
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 39999774 }], feeRate: "normal" })')
  ok('prepareSend: Alles-senden wird markiert', r.ok && r.v.sendAll === true && r.v.large === true, r)
  dialogAnswer = 0; await call(kal + '.confirmSend({ prepareId: "' + r.v.prepareId + '", lang: "en", password: "richtig-langes-pw" })')
  ok('System-Dialog warnt bei ganzem Guthaben', lastDialog && /ENTIRE balance/.test(lastDialog.message), lastDialog && lastDialog.message)
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 20000000 }], feeRate: "normal" })')
  ok('prepareSend: großer Betrag (≥ 0,1 BSV) wird markiert, kein Alles-senden', r.ok && r.v.large === true && r.v.sendAll === false, r)

  // ---- Bedienung im Fenster: entsperren → senden → Passwortfeld im Bestätigen-Fenster ----
  const lst = await call(kal + '.listWallets("main")')
  if (!lst.ok) console.log('LIST FAIL', JSON.stringify(lst))
  const wid2 = lst.v[0].id
  // r7: alte Klartext-Daten (vor der Verschlüsselung) im localStorage – werden beim Entsperren sicher übernommen und gelöscht
  await js(`(function(){ localStorage.setItem('kallubi_contacts_v1_main', JSON.stringify([{ name: 'Alt-Kontakt Müller', address: '${OTHER}', note: 'alt' }]));
    localStorage.setItem('kallubi_recent_addrs_main', JSON.stringify(['${OTHER}']));
    localStorage.setItem('kallubi_swaps_v1_main', JSON.stringify([{ id: 'MINEMINE1', own: '${ADDR}', status: 'waiting', created: 1 }, { id: 'OTHERWALLET', own: '${OTHER}', status: 'waiting', created: 2 }])) })()`)
  await js(`(async function(){ selectedId = '${wid2}'; var pu = document.getElementById('pwUnlock'); pu.value = 'richtig-langes-pw'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
  await sleep(1500)
  ok('UI: Entsperren zeigt die App', await js('!document.getElementById("viewApp").classList.contains("hidden")'), await js('document.getElementById("lockErr").textContent'))
  await js("showAppPage('send')")
  ok('UI: Standard-Sendeeinheit ist BSV', await js('sendUnit === "bsv" && document.querySelector("#unitSeg [data-unit=bsv]").classList.contains("active") && !document.querySelector("#unitSeg [data-unit=sats]").classList.contains("active")'))
  // 1000 sats eintippen: zuerst auf sats umschalten (Standard ist BSV), sonst wäre „1000“ = 1000 BSV
  await js(`(function(){ document.querySelector('#unitSeg [data-unit="sats"]').click(); document.getElementById('sendAddr').value = '${OTHER}'; document.getElementById('sendAmt').value = '1000'; document.getElementById('sendAddr').dispatchEvent(new Event('input')); document.getElementById('sendAmt').dispatchEvent(new Event('input')) })()`)
  await sleep(500)
  dialogAnswer = 1
  const b0 = broadcasts
  await js(`document.getElementById('btnSend').click()`)
  await sleep(1500)
  ok('UI: Bestätigen-Fenster offen, Passwortfeld hat den Fokus', await js('!document.getElementById("sendModal").classList.contains("hidden") && document.activeElement && document.activeElement.id === "sendPw"'))
  if (process.env.E2E_SHOTS) { await js("document.getElementById('discModal').classList.add('hidden')"); await new Promise(r => setTimeout(r, 300)) }
  if (process.env.E2E_SHOTS) fs.writeFileSync(path.join(process.env.E2E_SHOTS, 'confirm.png'), (await win.webContents.capturePage()).toPNG())
  ok('UI: MAINNET-Abzeichen sichtbar', /MAINNET/.test(await js('document.getElementById("sendBadges").textContent')))
  const fullAddr = await js('(function(){ const e = document.querySelector("#sendModalBody .sumAddr"); return e ? e.textContent.replace(/\\s+/g,"") : "" })()')
  ok('UI: volle Empfänger-Adresse (nicht gekürzt)', fullAddr === OTHER, fullAddr)
  ok('UI: Dialog hat role=dialog und aria-modal', await js('(function(){ const m = document.querySelector("#sendModal .modal"); return m.getAttribute("role") === "dialog" && m.getAttribute("aria-modal") === "true" })()'))
  await js(`document.getElementById('sendYes').click()`); await sleep(300)
  ok('UI: ohne Passwort wird nicht gesendet, Hinweis erscheint', broadcasts === b0 && (await js('document.getElementById("sendPwErr").textContent')).length > 3)
  await js(`document.getElementById('sendPw').value = 'falsch-falsch-1'; document.getElementById('sendYes').click()`); await sleep(1200)
  ok('UI: falsches Passwort → Fenster bleibt offen, nichts gesendet, Fehlertext', broadcasts === b0 && await js('!document.getElementById("sendModal").classList.contains("hidden")') && /(Falsches|Wrong) /i.test(await js('document.getElementById("sendPwErr").textContent')))
  const enterBlocked = await js(`(function(){ const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); document.getElementById('sendPw').dispatchEvent(ev); return ev.defaultPrevented })()`)
  ok('UI: Enter im Passwortfeld löst kein Senden aus', enterBlocked === true && broadcasts === b0)
  await js(`document.getElementById('sendPw').value = 'richtig-langes-pw'; document.getElementById('sendYes').click()`); await sleep(1800)
  ok('UI: richtiges Passwort → gesendet, Quittung zeigt VOLLE Adresse', broadcasts === b0 + 1 && (await js('document.getElementById("doneTo").textContent')).indexOf(OTHER) >= 0, await js('document.getElementById("doneTo").textContent'))
  ok('UI: Passwortfeld nach dem Senden leer', (await js('document.getElementById("sendPw").value')) === '')
  await js(`document.getElementById('btnDoneClose').click()`)
  if (process.env.E2E_SHOTS) { await js("document.getElementById('discModal').classList.add('hidden')"); await new Promise(r => setTimeout(r, 300)) }
  if (process.env.E2E_SHOTS) fs.writeFileSync(path.join(process.env.E2E_SHOTS, 'overview.png'), (await win.webContents.capturePage()).toPNG())
  // Verbindungs-Hinweis, leere Zustände mit nächstem Schritt
  await js(`setStatus(false, false)`)
  ok('UI: Verbindungs-Hinweis erscheint, wenn der Daten-Dienst nicht antwortet', await js('!document.getElementById("netBanner").classList.contains("hidden")'))
  await js(`setStatus(true, true)`)
  ok('UI: Verbindungs-Hinweis verschwindet wieder', await js('document.getElementById("netBanner").classList.contains("hidden")'))
  await js(`renderRecentList([]); renderHistList([])`)
  ok('UI: leere Listen zeigen „Jetzt empfangen“', await js('document.querySelectorAll(".emptyCta").length >= 2'))
  await js(`setBalanceUi(0)`)
  ok('UI: Guthaben 0 zeigt Hinweis „zuerst empfangen“', (await js('document.getElementById("ovZeroHint").textContent')).length > 10)
  await js(`setBalanceUi(5000)`)
  ok('UI: Hinweis weg bei Guthaben', (await js('document.getElementById("ovZeroHint").textContent')) === '')
  // Einstellungen: Über-Karte
  await js(`showAppPage('settings')`); await sleep(500)
  ok('UI: Über zeigt Repo-Link, Apache-2.0 und Schutzstatus', /github\.com\/Kallubi\/kallubi-wallet-desktop/.test(await js('document.getElementById("aboutRepoLink").textContent')) && /Apache-2\.0/.test(await js('document.querySelector("[data-i18n=aboutRepo]").textContent')) && (await js('document.getElementById("aboutScreen").textContent')).length > 10)
  // ---- r7: Vier-Tab-Navigation wie Android (Übersicht · Verlauf · Kaufen · Mehr), Kopfzeile, Mehr-Liste, Zurück ----
  const vis = (id) => 'document.getElementById("' + id + '").offsetParent !== null'
  const pageNow = () => js('(function(){ var v = ["overview","receive","send","history","contacts","timelock","backup","settings","swap","more","support","legal"].filter(function(p){ return !document.getElementById("page"+p[0].toUpperCase()+p.slice(1)).classList.contains("hidden") }); return v.join(",") })()')
  const tabNow = () => js('(function(){ var a = document.querySelector("#navApp button.active"); return a ? a.dataset.tab : "" })()')
  await js(`document.getElementById('discOk').click()`) // Haftungshinweis bestätigen (sonst blockiert er Esc, wie gewollt)
  await js(`showAppPage('overview')`); await sleep(200)
  ok('r7: Leiste zeigt genau 4 Einträge: Übersicht · Verlauf · Kaufen · Mehr', JSON.stringify(await js('Array.from(document.querySelectorAll("#navApp button")).filter(function(b){return b.offsetParent!==null}).map(function(b){return b.textContent.trim()})')) === JSON.stringify(['Overview', 'History', 'Buy', 'More']))
  ok('r7: Kopfzeile: Wallet-Name, MAINNET-Punkt, „Lock“-Knopf; kein Zurück auf der Übersicht', await js(vis('hdrName') + ' && /MAINNET/.test(document.getElementById("hdrNet").textContent) && ' + vis('btnLogout') + ' && /Lock/.test(document.getElementById("btnLogout").textContent) && !' + vis('hdrBack') + ' && ' + vis('hdrMark')))
  await js(`document.getElementById('ovSend').click()`); await sleep(200)
  ok('r7: Senden ist Unterseite der Übersicht (Tab „Übersicht“ leuchtet, Zurück-Pfeil sichtbar)', (await pageNow()) === 'send' && (await tabNow()) === 'overview' && await js(vis('hdrBack') + ' && !' + vis('hdrMark')))
  await js(`document.getElementById('hdrBack').click()`); await sleep(200)
  ok('r7: Zurück-Pfeil führt von Senden zur Übersicht', (await pageNow()) === 'overview')
  await js(`document.getElementById('ovRecv').click()`); await sleep(200)
  ok('r7: Empfangen: Tab „Übersicht“, Esc führt zurück', (await tabNow()) === 'overview' && (await pageNow()) === 'receive' && await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })), document.getElementById("pageOverview").classList.contains("hidden") === false`))
  await js(`document.querySelector('#navApp [data-tab=history]').click()`); await sleep(200)
  ok('r7: Verlauf-Tab: Seite Verlauf, kein Zurück-Pfeil', (await pageNow()) === 'history' && (await tabNow()) === 'history' && await js('!' + vis('hdrBack')))
  await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await sleep(100)
  ok('r7: Esc auf einer Tab-Wurzel tut nichts', (await pageNow()) === 'history')
  await js(`document.querySelector('#navApp [data-tab=swap]').click()`); await sleep(300)
  ok('r7: Kaufen-Tab öffnet die Kaufen-Seite (Titel „Buy BSV“)', (await pageNow()) === 'swap' && (await tabNow()) === 'swap' && (await js('document.querySelector("#pageSwap h1").textContent')) === 'Buy BSV')
  await js(`document.querySelector('#navApp [data-tab=more]').click()`); await sleep(200)
  const offMain = false // 1.0.5 (14.12.): Offline-Signer in diesem Release ausgeblendet (OFFLINE_SIGNER_UI) -> kein Eintrag
  ok('r7: Mehr: gruppierte Liste in 3 Gruppen (R3: „Offline senden“ im Mainnet nur mit Schalter → ' + (offMain ? '10' : '9') + ' Einträge)', (await pageNow()) === 'more' && (await js('document.querySelectorAll("#moreHub .hubRow").length')) === (offMain ? 10 : 9) && (await js('!!document.getElementById("more-offline")')) === offMain && (await js('document.querySelectorAll("#moreHub .hubGroup").length')) === 3 && (await js('Array.from(document.querySelectorAll("#moreHub .hubLabel")).map(function(x){return x.textContent}).join("|")')) === 'FEATURES|SETTINGS|INFO')
  // jeder Eintrag öffnet seine Seite, hat Zurück zur Mehr-Liste (keine Sackgasse), Tab „Mehr“ leuchtet
  const wantPage = { contacts: 'contacts', timelock: 'timelock', security: 'settings', backup: 'backup', display: 'settings', advanced: 'settings', support: 'support', legal: 'legal', about: 'settings' }
  let hubOk = true; const hubBad = []
  for (const id of Object.keys(wantPage)) {
    await js(`showAppPage('more')`); await sleep(120)
    await js(`document.getElementById('more-${id}').click()`); await sleep(300)
    const good = (await pageNow()) === wantPage[id] && (await tabNow()) === 'more' && await js(vis('hdrBack'))
    await js(`document.getElementById('hdrBack').click()`); await sleep(150)
    const backOk = (await pageNow()) === 'more'
    if (!good || !backOk) { hubOk = false; hubBad.push(id) }
  }
  ok('r7: alle 9 Mehr-Einträge öffnen ihre Seite, Zurück führt zu „Mehr“', hubOk, hubBad)
  await js(`showAppPage('more'); document.getElementById('more-security').click()`); await sleep(300)
  ok('r7: Sicherheit zeigt Auto-Sperre + Passwort ändern, aber nicht Sprache/Datenquelle/Über', await js(vis('autoLockMin') + ' && ' + vis('chpwOld') + ' && !' + vis('btnDE3') + ' && !' + vis('aboutSha') + ' && document.getElementById("tSettingsTitle").textContent === "Security"'))
  await js(`showAppPage('more'); document.getElementById('more-display').click()`); await sleep(300)
  ok('r7: Anzeige zeigt Sprache, Textgröße, Privat-Modus, Notiz', await js(vis('btnDE3') + ' && ' + vis('r7Privacy') + ' && ' + vis('walletNote') + ' && document.querySelectorAll("#pageSettings .secHidden").length >= 3 && !' + vis('autoLockMin') + ' && document.querySelectorAll("#pageSettings [data-i18n=zoomTitle]")[0].offsetParent !== null'))
  await js(`document.getElementById('r7Privacy').click()`); await sleep(400)
  ok('r7: Privat-Modus-Schalter blendet den Saldo aus (und wieder ein)', (await js('hideBalance === true')) === true && (await js('document.getElementById("balSats").textContent')).indexOf('•') >= 0)
  await js(`document.getElementById('r7Privacy').click()`); await sleep(400)
  ok('r7: Privat-Modus wieder aus', (await js('hideBalance === false')) === true)
  await js(`showAppPage('more'); document.getElementById('more-advanced').click()`); await sleep(300)
  ok('r7: Erweitert zeigt den Schalter', await js(vis('advToggle') + ' && !' + vis('btnDE3')))
  await js(`showAppPage('more'); document.getElementById('more-about').click()`); await sleep(500)
  ok('r7: Über zeigt Version + Prüfsumme (Hook läuft weiter)', await js(vis('aboutSha') + ' && /^\\d+\\.\\d+/.test(document.getElementById("aboutVersion").textContent) && !' + vis('chpwOld')))
  await js(`showAppPage('more'); document.getElementById('more-legal').click()`); await sleep(300)
  ok('r7: Rechtliches: 8 Punkte + Quellcode-Link', (await js('document.querySelectorAll("#legalCard .lgT").length')) === 8 && await js(vis('legalRepoLink')))
  await js(`showAppPage('more'); document.getElementById('more-support').click()`); await sleep(300)
  r = await call(kal + '.openExternal("https://x.com/KallubiBSV")'); ok('r7: Support-Link x.com/KallubiBSV ist erlaubt', r.ok || /openExternal|spawn|xdg/i.test(r.e || ''), r)
  r = await call(kal + '.openExternal("https://x.com/someoneelse")'); ok('r7: andere x.com-Adressen bleiben blockiert', !r.ok && /Blocked URL/.test(r.e), r)
  // Modal offen: Esc navigiert nicht
  await js(`showAppPage('contacts')`); await sleep(150)
  await js(`document.getElementById('delModal').classList.remove('hidden'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await sleep(150)
  ok('r7: Esc bei offenem Dialog navigiert nicht', (await pageNow()) === 'contacts')
  await js(`document.getElementById('delModal').classList.add('hidden')`)
  // Sprache: Leiste + Mehr-Liste folgen
  await js(`document.getElementById('btnDE').click()`); await sleep(300)
  await js(`showAppPage('more')`); await sleep(200)
  ok('r7: Deutsch: Leiste Übersicht·Verlauf·Kaufen·Mehr, Kopfzeile „Sperren“, Mehr-Gruppen', JSON.stringify(await js('Array.from(document.querySelectorAll("#navApp button")).map(function(b){return b.textContent.trim()})')) === JSON.stringify(['Übersicht', 'Verlauf', 'Kaufen', 'Mehr']) && (await js('document.getElementById("btnLogout").textContent.trim()')) === 'Sperren' && (await js('Array.from(document.querySelectorAll("#moreHub .hubLabel")).map(function(x){return x.textContent}).join("|")')) === 'FUNKTIONEN|EINSTELLUNGEN|INFO')
  ok('r7: Deutsch: Untertitel Support „Antwort meist innerhalb von 24 h“', (await js('document.querySelector("#more-support .hubSub").textContent')) === 'Antwort meist innerhalb von 24 h')
  await js(`document.getElementById('btnEN').click()`); await sleep(300)
  ok('r7: Sprache zurück auf Englisch', (await js('document.querySelector("#navApp [data-tab=overview]").textContent.trim()')) === 'Overview')
  await js(`showAppPage('overview')`)
  if (process.env.E2E_SHOTS) { await js("document.getElementById('discModal').classList.add('hidden')") }
  // ---- r7: verschlüsselte Nutzerdaten (Adressbuch, zuletzt verwendet, Kauf-Verlauf) ----
  const udDir = path.join(tmpHome, '.kallubi-bsv-wallet', 'userdata', 'main'); const udFile = path.join(udDir, wid2 + '.json')
  ok('r7: Klartext-Schlüssel im localStorage sind nach dem Entsperren gelöscht (Kontakte, Zuletzt, eigener Tausch-Eintrag)', await js(`localStorage.getItem('kallubi_contacts_v1_main') === null && localStorage.getItem('kallubi_recent_addrs_main') === null`) === true)
  ok('r7: Tausch-Eintrag einer ANDEREN Wallet bleibt (wird erst von dieser Wallet übernommen), der eigene ist weg', await js(`(function(){ var a = JSON.parse(localStorage.getItem('kallubi_swaps_v1_main') || '[]'); return a.length === 1 && a[0].id === 'OTHERWALLET' })()`) === true)
  const W2 = 'walletId: "' + wid2 + '", '
  r = await call(kal + '.userdataLoad({ ' + W2 + '})')
  ok('r7: übernommene Daten liegen im Hauptprozess (Kontakt, Zuletzt, eigener Tausch-Eintrag)', r.ok && r.v.contacts.length === 1 && r.v.contacts[0].name === 'Alt-Kontakt Müller' && r.v.recent.indexOf(OTHER) >= 0 && r.v.swaps.map((x) => x.id).join() === 'MINEMINE1' && r.v.status === 'ok', JSON.stringify(r).slice(0, 300))
  ok('r7: Datei im Profil (0600), Inhalt verschlüsselt: weder Name noch Adressen noch Tausch-ID im Klartext', fs.existsSync(udFile) && (fs.statSync(udFile).mode & 0o777) === 0o600 && !/Müller|M\\u00fcller|MINEMINE1|1BoatSL|waiting/.test(fs.readFileSync(udFile, 'utf8')))
  ok('r7: Adressbuch im Fenster zeigt den übernommenen Kontakt', await js(`showAppPage('contacts'), document.getElementById('ctList').textContent.indexOf('Alt-Kontakt') >= 0`) === true)
  // neuen Kontakt über die Oberfläche anlegen
  await js(`document.getElementById('ctName').value = 'Neu-Kontakt'; document.getElementById('ctAddr').value = '${EXO_ADDR}'; document.getElementById('btnCtSave').click()`); await sleep(600)
  r = await call(kal + '.userdataLoad({ ' + W2 + '})')
  ok('r7: neuer Kontakt über die Oberfläche wird verschlüsselt gespeichert', r.ok && r.v.contacts.map((c) => c.name).sort().join() === 'Alt-Kontakt Müller,Neu-Kontakt' && !/Neu-Kontakt|1K6LZ/.test(fs.readFileSync(udFile, 'utf8')), JSON.stringify(r).slice(0, 200))
  ok('r7: nichts davon im localStorage', await js(`Object.keys(localStorage).filter(function(k){ return /contacts|recent|swaps/.test(k) && k !== 'kallubi_swaps_v1_main' }).length === 0 && !/Neu-Kontakt|Müller/.test(JSON.stringify(localStorage))`) === true)
  // IPC-Prüfung
  r = await call(kal + '.userdataSave({ walletId: "fremde-wallet", kind: "recent", list: [] })'); ok('r7: Anfrage für eine ANDERE Wallet wird abgelehnt (kein Schreiben in fremde Ablage)', !r.ok && /Locked/.test(r.e), r)
  r = await call(kal + '.userdataLoad({})'); ok('r7: Anfrage ohne Wallet-Kennung wird abgelehnt', !r.ok, r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "evil", list: [] })'); ok('r7: userdata:save – unbekannte Art abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "recent", list: "x" })'); ok('r7: userdata:save – Liste kein Array abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "recent", list: new Array(600).fill("' + OTHER + '") })'); ok('r7: userdata:save – zu viele Einträge abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "contacts", list: [{ name: "x", address: "kein-adresse" }, { name: "ok", address: "' + OTHER + '" }] })'); ok('r7: userdata:save – ungültige Adresse wird verworfen, gültige bleibt', r.ok && r.v.length === 1 && r.v[0].name === 'ok', r)
  r = await call(kal + '.userdataMigrate({ ' + W2 + 'contacts: "x" })'); ok('r7: userdata:migrate – falscher Typ abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "contacts", list: [{ name: "Neu-Kontakt", address: "' + EXO_ADDR + '" }, { name: "Alt-Kontakt Müller", address: "' + OTHER + '" }] })'); ok('r7: Kontakte für die Tests zurückgesetzt', r.ok && r.v.length === 2, r)
  // Senden über die Oberfläche merkt den Empfänger (verschlüsselt) – „Zuletzt“
  r = await call(kal + '.userdataLoad({ ' + W2 + '})'); ok('r7: „Zuletzt verwendet“ enthält den Empfänger der Quittung', r.ok && r.v.recent[0] === OTHER, JSON.stringify(r).slice(0, 200))
  // Sperren leert den Zwischenspeicher im Fenster; Daten sind nach erneutem Entsperren wieder da
  await js(`document.getElementById('btnLogout').click()`); await sleep(500)
  ok('r7: Sperren leert den Zwischenspeicher (kein Kontakt mehr im Fenster)', await js(`UD.ready() === false && UD.get('contacts').length === 0 && UD.get('recent').length === 0`) === true)
  r = await call(kal + '.userdataLoad({ ' + W2 + '})'); ok('r7: ohne Entsperren kein Zugriff auf die Nutzerdaten (Locked)', !r.ok && /Locked/.test(r.e), r)
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "recent", list: [] })'); ok('r7: ohne Entsperren kein Speichern (Locked)', !r.ok && /Locked/.test(r.e), r)
  await js(`(async function(){ selectedId = '${wid2}'; var pu = document.getElementById('pwUnlock'); pu.value = 'richtig-langes-pw'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`); await sleep(1500)
  ok('r7: nach erneutem Entsperren sind die Kontakte wieder da', await js(`UD.get('contacts').length === 2`) === true)
  // beschädigte Datei: beiseitegelegt, App läuft weiter, Hinweis, nichts gelöscht
  await js(`document.getElementById('btnLogout').click()`); await sleep(400)
  fs.writeFileSync(udFile, '{"v":1,"salt":"zz"}')
  await js(`(async function(){ selectedId = '${wid2}'; var pu = document.getElementById('pwUnlock'); pu.value = 'richtig-langes-pw'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`); await sleep(1500)
  ok('r7: beschädigte Nutzerdaten: Entsperren klappt, Listen leer', await js(`!document.getElementById('viewApp').classList.contains('hidden') && UD.get('contacts').length === 0`) === true, await js(`document.getElementById('lockErr').textContent`))
  ok('r7: beschädigte Nutzerdaten: Hinweis sichtbar', await js(`!document.getElementById('r5Toast').classList.contains('hidden') && document.getElementById('r5Toast').textContent.length > 20`) === true, await js(`document.getElementById('r5Toast').textContent + '|' + document.getElementById('r5Toast').className`))
  ok('r7: beschädigte Nutzerdaten: alte Datei beiseitegelegt (nicht gelöscht)', fs.existsSync(path.join(udDir, 'corrupt')) && fs.readdirSync(path.join(udDir, 'corrupt')).length === 1, fs.existsSync(path.join(udDir, 'corrupt')) && fs.readdirSync(path.join(udDir, 'corrupt')))
  r = await call(kal + '.userdataSave({ ' + W2 + 'kind: "recent", list: ["' + OTHER + '"] })'); ok('r7: danach wird wieder normal gespeichert', r.ok && r.v[0] === OTHER, r)
  // r7: Leerzustand als Karte mit nächstem Schritt (Verlauf, Adressbuch, Spar-Tresor, Kauf-Verlauf)
  await js(`showAppPage('contacts')`); await sleep(300)
  ok('r7: leeres Adressbuch: Karte mit „Ersten Kontakt anlegen“, Knopf fokussiert das Namensfeld', await js(`(function(){ var c = document.querySelector('#ctList .emptyCard[data-empty=book]'); if (!c) return false; c.querySelector('button').click(); return document.activeElement && document.activeElement.id === 'ctName' && /Add first contact/.test(c.textContent) })()`) === true)
  await js(`showAppPage('timelock')`); await sleep(500)
  ok('r7: leerer Spar-Tresor: Karte mit „Create vault“, Knopf fokussiert den Betrag', await js(`(function(){ var c = document.querySelector('#tlList .emptyCard[data-empty=vault]'); if (!c) return false; c.querySelector('button').click(); return document.activeElement && document.activeElement.id === 'tlAmount' && /Create vault/.test(c.textContent) })()`) === true)
  await js(`showAppPage('swap')`); await sleep(600)
  ok('r7: leerer Kauf-Verlauf: Karte mit „Enter an amount“', await js(`(function(){ var c = document.querySelector('#swHist .emptyCard[data-empty=swap]'); if (!c) return false; c.querySelector('button').click(); return document.activeElement && document.activeElement.id === 'swAmt' })()`) === true)
  require('../wallet-history.cjs').clearLocal() // 1.0.5: the fake send above left a local just-sent entry; this check needs an empty wallet history
  await js(`renderHistList([]); showAppPage('history')`); await sleep(200)
  ok('r7: leerer Verlauf: Karte „Receive now“ führt zu Empfangen', await js(`(function(){ var c = document.querySelector('#histBox .emptyCard[data-empty=hist]'); if (!c) return false; c.querySelector('button').click(); return !document.getElementById('pageReceive').classList.contains('hidden') })()`) === true)
  ok('r7: Leerzustand-Karten gibt es auf Deutsch („Jetzt empfangen“)', await js(`(function(){ document.getElementById('btnDE').click(); var c = window.__r7Empty('hist'); var ok = /Jetzt empfangen/.test(c.textContent); document.getElementById('btnEN').click(); return ok })()`) === true)
  // Wallet löschen entfernt ihre Nutzerdaten-Datei
  await call(kal + '.logout()')
  r = await call(kal + '.restoreWallet({ name: "Weg", password: "weg-weg-weg-1234", mnemonic: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", passphrase: "TREZOR", network: "main", mode: "bip44", path: "m/44\'/0\'/0\'/0/0" })')
  const wDel = r.ok && r.v.id
  await call(kal + '.unlockWallet({ id: "' + wDel + '", password: "weg-weg-weg-1234", network: "main" })')
  r = await call(kal + '.userdataSave({ walletId: "' + wDel + '", kind: "recent", list: ["' + OTHER + '"] })')
  ok('r7: Wegwerf-Wallet hat eine eigene Nutzerdaten-Datei', r.ok && fs.existsSync(path.join(udDir, wDel + '.json')) && fs.existsSync(udFile), r)
  await call(kal + '.logout()')
  r = await call(kal + '.deleteWallet({ id: "' + wDel + '", password: "weg-weg-weg-1234", network: "main" })')
  ok('r7: Wallet löschen entfernt ihre Nutzerdaten, andere Wallets bleiben', r.ok && !fs.existsSync(path.join(udDir, wDel + '.json')) && fs.existsSync(udFile), r)
  r = await call(kal + '.unlockWallet({ id: "' + wid2 + '", password: "richtig-langes-pw", network: "main" })'); ok('r7: Haupt-Wallet danach unverändert entsperrbar', r.ok, r)
  const sessPub = await call(kal + '.session()'); ok('r7: Sitzung nach außen enthält nur öffentliche Felder (kein dataKey/priv/mnemonic/wif)', sessPub.ok && Object.keys(sessPub.v).sort().join() === 'address,derivationMode,derivationPath,hasMnemonic,id,name,network,note', sessPub)
  // Seed-Anzeige nach manuellem Sperren: Passwort-Eingaben leer
  await js(`document.getElementById('btnLogout').click()`); await sleep(500)
  // ---- r9: Kaufen über den neuen Swap-Proxy – NUR Kaufen; Verkauf/Einzahlung ist im Hauptprozess hart gesperrt ----
  const lst4 = await call(kal + '.listWallets("main")')
  const w4 = lst4.v.find((w) => w.address === ADDR) || lst4.v[0]
  await call(kal + '.unlockWallet({ id: "' + w4.id + '", password: "richtig-langes-pw", network: "main" })')
  r = await call(kal + '.swapConfig()')
  ok('r9 Swap: Konfiguration vom neuen Proxy; Verkauf bleibt AUS, obwohl der Proxy ihn „freigibt“', r.ok && r.v.configured === true && r.v.sellEnabled === false && r.v.coins.map((c) => c.id).join() === 'btc,eth', JSON.stringify(r).slice(0, 200))
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.001", refundAddress: "' + SWAP_REFUND + '" })')
  ok('r9 Swap: Anlegen OHNE vorherige Schätzung wird im Hauptprozess abgelehnt', !r.ok && /Schätzung/.test(r.e), r)
  r = await call(kal + '.swapQuote({ from: "btc", to: "bsv", amount: "0.001" })')
  ok('r9 Swap: Schätzung (BTC → BSV) kommt vom Proxy', r.ok && r.v.toAmount === 4.6 && r.v.active === true, r)
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.002", refundAddress: "' + SWAP_REFUND + '" })')
  ok('r9 Swap: Anlegen mit anderem Betrag als die Schätzung wird abgelehnt', !r.ok && /Schätzung/.test(r.e), r)
  r = await call(kal + '.swapQuote({ from: "btc", to: "bsv", amount: "0.001" })')
  { const posts0 = proxyHits.filter((h) => /exchange|create/.test(h.url) && h.method === 'POST').length
    r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.001", refundAddress: "   " })')
    ok('RC1 Swap: Kauf OHNE eigene Rückerstattungsadresse wird im Hauptprozess abgelehnt, kein Proxy-Aufruf', !r.ok && /Rückerstattungsadresse fehlt/.test(r.e) && proxyHits.filter((h) => /exchange|create/.test(h.url) && h.method === 'POST').length === posts0, r) }
  r = await call(kal + '.swapQuote({ from: "btc", to: "bsv", amount: "0.001" })')
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.001", address: "' + OTHER + '", refundAddress: "' + SWAP_BUY_PAYIN + '" })')
  { const rc = await call(kal + '.receiveAddress()') // 1.0.5: buy pays out to the CURRENT receive address (rotates after payments)
    ok('r9 Swap: Kauf angelegt – eingetippte Auszahlungsadresse wird ignoriert, BSV gehen an die EIGENE aktuelle Empfangsadresse', r.ok && rc.ok && r.v.payoutAddress === rc.v.address && r.v.ownAddress === rc.v.address && r.v.walletAddress === ADDR && r.v.payoutAddress !== OTHER && r.v.payinAddress === SWAP_BUY_PAYIN, JSON.stringify(r).slice(0, 250) + ' / ' + JSON.stringify(rc).slice(0, 120)) }
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.001", refundAddress: "' + SWAP_REFUND + '" })')
  ok('r9 Swap: dieselbe Schätzung gilt nur EINMAL (zweites Anlegen / Doppelklick wird abgelehnt)', !r.ok && /Schätzung/.test(r.e), r)
  proxyBelowMin = true
  await call(kal + '.swapQuote({ from: "btc", to: "bsv", amount: "0.00001" })')
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.00001", refundAddress: "' + SWAP_REFUND + '" })')
  ok('r9 Swap: unter dem Mindestbetrag wird nicht angelegt', !r.ok && /Mindestbetrag/.test(r.e), r)
  proxyBelowMin = false
  proxyEvilPayout = true
  await call(kal + '.swapQuote({ from: "btc", to: "bsv", amount: "0.001" })')
  r = await call(kal + '.swapCreate({ from: "btc", to: "bsv", amount: "0.001", refundAddress: "' + SWAP_REFUND + '" })')
  ok('r9 Swap: Proxy-Antwort mit FREMDER Auszahlungsadresse wird verworfen', !r.ok && /Auszahlungsadresse/.test(r.e), r)
  proxyEvilPayout = false
  const hitsBeforeSell = proxyHits.length
  r = await call(kal + '.swapQuote({ from: "bsv", to: "btc", amount: "5" })')
  ok('r9 Swap: Verkaufs-Schätzung (BSV → X) wird im Hauptprozess abgelehnt, ohne Proxy-Aufruf für die Schätzung', !r.ok && /sell_disabled/.test(r.e) && !proxyHits.slice(hitsBeforeSell).some((h) => /estimate/.test(h.url)), r)
  r = await call(kal + '.swapCreate({ from: "bsv", to: "btc", amount: "5", address: "' + SWAP_BUY_PAYIN + '" })')
  ok('r9 Swap: Verkauf anlegen (BSV → X) wird abgelehnt (Build-Schalter aus)', !r.ok && /sell_disabled/.test(r.e), r)
  r = await call(kal + '.swapPrepareDeposit({ id: "ABCDEFGHIJKLMN" })')
  ok('r9 Swap: BSV-Einzahlung vorbereiten ist gesperrt (kein Weg, BSV an einen Anbieter zu senden)', !r.ok && /sell_disabled/.test(r.e), r)
  r = await call(kal + '.swapStatus({ id: "ABCDEFGHIJKLMN" })')
  ok('r9 Swap: Status eines Kaufs wird über den Hauptprozess geholt', r.ok && r.v.status === 'waiting' && swapStatusCalls >= 1, r)
  proxyStatusId = 'ZZZZZZZZZZZZZZ'
  r = await call(kal + '.swapStatus({ id: "ABCDEFGHIJKLMN" })')
  ok('r9 Swap: Status mit anderer Swap-Nummer als angefragt wird abgelehnt', !r.ok && /ungültige Antwort|unexpected|unerwartete/i.test(r.e), r)
  proxyStatusId = null
  ok('r9 Swap: es wurde ausschließlich der neue Proxy (/v1) gefragt, nie der alte Pfad', proxyHits.length > 5 && !netTries.some((u) => /ALTER-SWAP-PFAD/.test(u)))
  await js(`showAppPage('swap')`); await sleep(700)
  ok('r9 Swap-Seite: Standard = Kaufen (Richtung andere Coin → BSV), Richtungswahl und Verkaufsfelder versteckt', await js(`(function(){ var h = function(i){ return document.getElementById(i).classList.contains('hidden') }; return document.getElementById('swTitle').textContent === 'Buy BSV' && h('swDirSeg') && h('swOutBox') && !h('swInBox') && !h('swThird') })()`) === true)
  ok('r9 Swap-Seite: Hinweis auf Drittanbieter ChangeNOW + Zustimmungstext wie Android', await js(`(function(){ return /ChangeNOW/.test(document.getElementById('swThirdT').textContent) && /not by Kallubi/.test(document.getElementById('swThirdN').textContent) && /ChangeNOW is a third-party service/.test(document.getElementById('swAgreeTxt').textContent) })()`) === true)
  await js(`(function(){ var s = document.getElementById('swAmt'); s.value = '0.001'; s.dispatchEvent(new Event('input', { bubbles: true })) })()`); await sleep(1400)
  ok('r9 Swap-Seite: Schätzung erscheint; „Tausch anlegen“ erst nach Zustimmung', await js(`(function(){ return /4\.6/.test(document.getElementById('swQGet').textContent) && document.getElementById('btnSwCreate').disabled === true })()`) === true)
  await js(`(function(){ var c = document.getElementById('swAgree'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })) })()`); await sleep(200)
  ok('RC1 Swap-Seite: mit Zustimmung, aber OHNE Rückerstattungsadresse bleibt „Tausch anlegen“ gesperrt (Pflichtfeld)', await js(`document.getElementById('btnSwCreate').disabled === true && /\\(required\\)/.test(document.getElementById('swRefundLbl').textContent)`) === true)
  await js(`(function(){ var s = document.getElementById('swRefund'); s.value = '` + SWAP_REFUND + `'; s.dispatchEvent(new Event('input', { bubbles: true })) })()`); await sleep(200)
  ok('r9 Swap-Seite: nach Zustimmung ist „Tausch anlegen“ aktiv', await js(`document.getElementById('btnSwCreate').disabled === false`) === true)
  await js(`document.getElementById('btnSwCreate').click()`); await sleep(1200)
  ok('r9 Swap-Seite: Kauf angelegt – Einzahlungsadresse der Quell-Coin sichtbar, KEIN „BSV-Einzahlung senden“-Knopf', await js(`(function(){ var h = function(i){ return document.getElementById(i).classList.contains('hidden') }; return !h('swActive') && document.getElementById('swAPayin').textContent === '${SWAP_BUY_PAYIN}' && h('btnSwPay') })()`) === true)
  await call(kal + '.logout()')

  // Sperre nach 5 Fehlversuchen beim Senden
  await call(kal + '.unlockWallet({ id: "' + wid + '", password: "richtig-langes-pw", network: "main" })')
  r = await call(kal + '.prepareSend({ recipients: [{ address: "' + OTHER + '", satoshis: 1000 }], feeRate: "normal" })')
  let last
  for (let i = 0; i < 5; i++) last = await call(kal + '.confirmSend({ prepareId: "' + r.v.prepareId + '", lang: "de", password: "x-falsch-' + i + '" })')
  ok('Runde 2: 4 freie Fehlversuche, der 5. löst die Sperre aus – „Too many tries“', !last.ok && /Too many tries/.test(last.e), last)
  await sleep(300)
  const sess = await call(kal + '.session()')
  ok('Nach 5 Fehlversuchen ist die Sitzung gesperrt (Schlüssel verworfen)', sess.ok && sess.v === null, sess)
  const viewLockVisible = await js('!document.getElementById("viewLock").classList.contains("hidden")')
  ok('Fenster zeigt den Sperrbildschirm', viewLockVisible === true)
  ok('Nichts wurde während der Fehlversuche gesendet', broadcasts === 2, broadcasts) // UI + IPC (die Tausch-Einzahlung gibt es in diesem Build nicht mehr)
  ok('Zwischenablage nach dem Sperren geleert', (await clipboard.readText()) === '', await clipboard.readText())
  r = await call(kal + '.unlockWallet({ id: "' + wid + '", password: "richtig-langes-pw", network: "main" })')
  ok('Runde 2: auch das RICHTIGE Passwort wird während der Wartezeit abgewiesen (ein Zähler für alle Wege)', !r.ok && /Locked \d+s/.test(r.e), r)
  ok('Runde 2: Fehlversuch-Zähler liegt auf der Platte (überlebt Neustart)', fs.existsSync(path.join(tmpHome, '.kallubi-bsv-wallet', 'lockout')) && fs.readdirSync(path.join(tmpHome, '.kallubi-bsv-wallet', 'lockout')).length >= 1)
  await sleep(31000)



  // ---- Sicherungsdatei nur mit Passwort ----
  const lst5 = await call(kal + '.listWallets("main")')
  await call(kal + '.unlockWallet({ id: "' + (lst5.v.find((w) => w.address === ADDR) || lst5.v[0]).id + '", password: "richtig-langes-pw", network: "main" })')
  const dlg0 = dialogCalls
  r = await call(kal + '.exportEncrypted({})'); ok('Export ohne Passwort abgelehnt (kein Dateidialog)', !r.ok && /PASSWORD_MISSING/.test(r.e), r)
  r = await call(kal + '.exportEncrypted({ password: "falsch-falsch-1" })'); ok('Export mit falschem Passwort abgelehnt', !r.ok && /Wrong password/.test(r.e), r)
  const expFile = path.join(tmpHome, 'export-test.json')
  dialog.showSaveDialog = async () => ({ canceled: false, filePath: expFile })
  dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [expFile] })
  r = await call(kal + '.exportEncrypted({ password: "richtig-langes-pw" })')
  ok('Export mit richtigem Passwort: Datei geschrieben (0600, flaches Format: salt/iv/tag/data oben, kein Klartext)', r.ok && r.v.saved && (fs.statSync(expFile).mode & 0o777) === 0o600 && (() => { const j = JSON.parse(fs.readFileSync(expFile, 'utf8')); return j.salt && j.iv && j.tag && j.data && j.v >= 2 && !/abandon|wif/i.test(fs.readFileSync(expFile, 'utf8')) })(), r)
  r = await call(kal + '.importEncrypted({ name: "Zweit", password: "richtig-langes-pw", network: "main" })')
  ok('Import derselben Datei: erkannt, aber „schon vorhanden“ (nichts doppelt)', !r.ok && /WALLET_EXISTS/.test(r.e), r)
  r = await call(kal + '.importEncrypted({ name: "Zweit", password: "falsch-falsch-1", network: "main" })')
  ok('Import mit falschem Passwort abgelehnt', !r.ok && /Wrong password/.test(r.e), r)
  await call(kal + '.logout()')

  // ---- Wiederherstellen über die echten IPC-Wege: BIP39-Vektor auf dem Exodus-Pfad ----
  const EXO = ABANDON
  r = await call(kal + '.scanAll(' + JSON.stringify({ mnemonic: EXO, passphrase: '', network: 'main' }) + ')')
  ok('Exodus-Pfad: Suche findet Vorlage bsv236 mit der Adresse 1K6LZ… (und coin 0 bleibt die beste Vorlage)', r.ok && r.v.best !== 'bsv236' && r.v.templates.find((t) => t.id === 'bsv236').hits[0].address === EXO_ADDR, JSON.stringify(r).slice(0, 200))
  const hits = r.ok ? r.v.templates.find((t) => t.id === 'bsv236').hits : []
  r = await call(kal + '.restoreWallet(' + JSON.stringify({ name: 'Exodus', password: 'lang-genug-1234', mnemonic: EXO, passphrase: '', network: 'main', template: 'bsv236', found: hits }) + ')')
  ok('Exodus-Pfad: Wiederherstellen mit Vorlage ergibt 1K6LZ…', r.ok && r.v.address === EXO_ADDR, JSON.stringify(r).slice(0, 200))
  r = await call(kal + '.restoreWallet(' + JSON.stringify({ name: 'X', password: 'lang-genug-1234', mnemonic: EXO, network: 'main', template: '../evil' }) + ')')
  ok('Wiederherstellen: unbekannte Vorlage wird abgelehnt', !r.ok, JSON.stringify(r))
  r = await call(kal + '.restoreWallet(' + JSON.stringify({ name: 'X', password: 'kurz', mnemonic: EXO, network: 'main' }) + ')')
  ok('Wiederherstellen: zu kurzes Passwort (<12) wird im Hauptprozess abgelehnt', !r.ok, JSON.stringify(r))

  // Seed-Fläche: nicht kopierbar, nicht markierbar, Sperren leert alles
  await js(`(function(){ document.getElementById('seedPreview').textContent = '${ABANDON}'; document.getElementById('restorePw').value = 'geheimgeheim1234'; window.__r6SeedShown && window.__r6SeedShown() })()`)
  const us = await js('getComputedStyle(document.getElementById("seedPreview")).userSelect')
  ok('Seed-Fläche user-select: none', us === 'none', us)
  const copyBlocked = await js(`(function(){ const ev = new Event('copy', { bubbles: true, cancelable: true }); document.getElementById('seedPreview').dispatchEvent(ev); return ev.defaultPrevented })()`)
  ok('Copy-Ereignis auf dem Seed wird verhindert', copyBlocked === true)
  const cutBlocked = await js(`(function(){ const ev = new Event('cut', { bubbles: true, cancelable: true }); document.getElementById('seedPreview').dispatchEvent(ev); return ev.defaultPrevented })()`)
  ok('Cut-Ereignis auf dem Seed wird verhindert', cutBlocked === true)
  const ctxBlocked = await js(`(function(){ const ev = new Event('contextmenu', { bubbles: true, cancelable: true }); document.getElementById('seedPreview').dispatchEvent(ev); return ev.defaultPrevented })()`)
  ok('Kontextmenü auf dem Seed verhindert', ctxBlocked === true)
  ok('Kein „Seed kopieren“-Knopf mehr', (await js('!document.getElementById("btnCopySeed") && !document.getElementById("btnCopyBackupSeed")')) === true)
  // Sperren per Hauptprozess-Ereignis
  win.webContents.send('session:locked')
  await sleep(300)
  const cleared = await js('document.getElementById("seedPreview").textContent === "" && document.getElementById("restorePw").value === "" && document.getElementById("backupSeed").textContent === ""')
  ok('Sperren leert Seed, Backup-Seed und Passwortfelder', cleared === true)
  // Auto-Sperre einstellbar, ohne „aus“
  r = await call(kal + '.setSettings({ autoLockMin: 0 })'); ok('Auto-Sperre 0 („aus“) wird abgelehnt', !r.ok && /IPC_INVALID/.test(r.e), r)
  r = await call(kal + '.setSettings({ autoLockMin: 3 })'); ok('Auto-Sperre 3 Min. gespeichert', r.ok && r.v.autoLockMin === 3, r)
  await js("(function(){ const i = document.getElementById('autoLockMin'); i.value = '4'; i.dispatchEvent(new Event('change')) })()")
  await sleep(500)
  const sb = await js('document.getElementById("sbLock").textContent')
  ok('Statusleiste zeigt den Wert aus dem Hauptprozess (4 min), nie „aus“', /4/.test(sb) && !/aus|off/i.test(sb), sb)
  // Über
  r = await call(kal + '.about()'); ok('Über: Version + Repo-Link', r.ok && /^\d+\.\d+\.\d+/.test(r.v.version) && r.v.repo === 'https://github.com/Kallubi/kallubi-wallet-desktop', r)
  // Zoom
  r = await call(kal + '.setZoom({ dir: "in" })'); ok('Textgröße +10 %', r.ok && Math.abs(r.v - 1.1) < 1e-9, r)
  r = await call(kal + '.setZoom({ dir: "reset" })'); ok('Textgröße zurück auf 100 %', r.ok && r.v === 1, r)
  r = await call(kal + '.setZoom({ dir: "x" })'); ok('Textgröße: ungültig abgelehnt', !r.ok, r)

  // ---- Auto-Sperre: Hintergrund-Abfragen verlängern die Sitzung NICHT (Fund der Fehlersuche); Bedienung schon ----
  if (!process.env.E2E_FAST) {
    await call(kal + '.setSettings({ autoLockMin: 1 })')
    const lst3 = await call(kal + '.listWallets("main")')
    await call(kal + '.unlockWallet({ id: "' + lst3.v[0].id + '", password: "richtig-langes-pw", network: "main" })')
    const t0 = Date.now()
    let lockedAt = null
    while (Date.now() - t0 < 80000) {
      await sleep(10000)
      await call(kal + '.nodeStatus()'); await call(kal + '.price()') // Hintergrund-Abfragen
      const se = await call(kal + '.session()')
      if (!se.v) { lockedAt = Date.now() - t0; break }
    }
    ok('Auto-Sperre (1 min) greift trotz Hintergrund-Abfragen (node:status, price)', lockedAt !== null && lockedAt <= 75000, lockedAt)
    await call(kal + '.setSettings({ autoLockMin: 10 })')
  }
  // Netzwerk: nur wir selbst (gefälscht) – der Renderer hat nichts angefragt
  ok('Während des Tests kein Netzwerkzugriff des Hauptprozesses', netTries.length === 0, netTries)

  const failed = results.filter((x) => !x.pass)
  console.log('\nE2E: ' + (results.length - failed.length) + ' bestanden, ' + failed.length + ' fehlgeschlagen')
  fs.rmSync(tmpHome, { recursive: true, force: true })
  app.exit(failed.length ? 1 : 0)
}
app.whenReady().then(() => run().catch((e) => { console.log('E2E-FEHLER', e && e.stack || e); app.exit(2) }))
setTimeout(() => { console.log('E2E-TIMEOUT'); app.exit(3) }, 360000)
