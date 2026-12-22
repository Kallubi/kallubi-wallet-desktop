// 1.0.5 (14.12.): screenshots + checks for the history fix, CSV/filters and the hidden Offline-Signer entry.
// Real Electron window, disposable HOME, mocked chain (no network), throwaway runtime seed (never shown).
// Aufruf: KALLUBI_SHOT_DIR=… xvfb-run -a node_modules/.bin/electron tests/e2e-history-shots.js
const { app, BrowserWindow, dialog } = require('electron')
const fs = require('fs'); const path = require('path'); const os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-hist-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(tmpHome, 'shots')
fs.mkdirSync(SHOT, { recursive: true })
const { Mnemonic, Transaction, P2PKH, UnlockingScript } = require('@bsv/sdk')
globalThis.fetch = async function (u) { throw new Error('offline: ' + String(u && u.url || u)) }
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const store = require(path.join(ROOT, 'wallet-store.cjs'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const words = Mnemonic.fromRandom().toString() // throwaway, never printed
const BASE = "m/44'/0'/0'"
const R = (i) => derive.deriveBip32(words, '', BASE + '/0/' + i, 'main').address
const C = (i) => derive.deriveBip32(words, '', BASE + '/1/' + i, 'main').address
const OTHER = '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2'
// ---- ledger (the reported pattern: payments on rotated receive addresses, sends that spend change only) ----
const TXS = []; const RAWS = new Map(); const H = new Map(); const TIME = new Map(); const UTXOS = []
function addTx (inputs, outputs, height, time) {
  const t = new Transaction()
  inputs.forEach((i) => t.addInput({ sourceTXID: i.txid, sourceOutputIndex: i.vout, unlockingScript: new UnlockingScript(), sequence: 0xffffffff }))
  outputs.forEach((o) => t.addOutput({ satoshis: o.sats, lockingScript: new P2PKH().lock(o.address) }))
  const id = t.id('hex'); RAWS.set(id, t.toHex()); H.set(id, height); if (time) TIME.set(id, time)
  TXS.push({ id, inputs, outputs }); return id
}
const touches = (tx, a) => tx.outputs.some((o) => o.address === a) || tx.inputs.some((i) => { const p = TXS.find((x) => x.id === i.txid); return p && p.outputs[i.vout] && p.outputs[i.vout].address === a })
const day = (s) => Math.floor(Date.parse(s) / 1000)
const f1 = addTx([{ txid: 'aa'.repeat(32), vout: 0 }], [{ address: R(0), sats: 9000 }], 979001, day('2026-12-10T10:00:00'))
const s0 = addTx([{ txid: f1, vout: 0 }], [{ address: OTHER, sats: 1000 }, { address: C(0), sats: 7820 }], 979500, day('2026-12-12T15:30:00'))
const s1 = addTx([{ txid: s0, vout: 1 }], [{ address: OTHER, sats: 1000 }, { address: C(1), sats: 6730 }], 0)
const in1 = addTx([{ txid: 'bb'.repeat(32), vout: 1 }], [{ address: R(3), sats: 1000 }, { address: OTHER, sats: 500000 }], 0)
UTXOS.push({ address: C(1), tx_hash: s1, tx_pos: 1, value: 6730 }, { address: R(3), tx_hash: in1, tx_pos: 0, value: 1000 })
let balanceDelay = 9000
chain.addressesUsed = async (a) => new Map(a.map((x) => [x, TXS.some((t) => touches(t, x)) ? 1 : 0]))
chain.balances = async (a) => { await new Promise((r) => setTimeout(r, balanceDelay)); return new Map(a.map((x) => [x, UTXOS.filter((u) => u.address === x).reduce((s, u) => s + u.value, 0)])) }
chain.utxosRaw = async (a) => UTXOS.filter((u) => u.address === a).map((u) => ({ tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value, height: H.get(u.tx_hash) || 0 }))
chain.utxosBulk = async (addrs) => { const m = new Map(); for (const a of addrs) m.set(a, await chain.utxosRaw(a)); return m }
chain.rawTx = async (txid) => { const r = RAWS.get(txid); if (!r) throw new Error('Quell-Transaktion nicht gefunden'); return r }
chain.txTime = async (txid) => TIME.get(txid) || null
chain.price = async () => ({ USD: 41.37, EUR: 38.2, at: Date.now(), checked: true })
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: TXS.filter((t) => touches(t, a)).map((t) => ({ txid: t.id, height: H.get(t.id) })), truncated: false }]))
chain.history = async (a) => TXS.filter((t) => touches(t, a)).map((t) => ({ txid: t.id, height: H.get(t.id) }))
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
const posted = []
nodeMod.sendRaw = async (raw, txid) => { posted.push(raw); return { via: 'kallubi-node', txid: txid } } // node accepts; it does NOT list the tx yet
const csvFile = path.join(tmpHome, 'export.csv')
dialog.showSaveDialog = async () => ({ canceled: false, filePath: csvFile })
dialog.showMessageBox = async () => ({ response: 1 })
// ---- helpers ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let win
const js = (c) => win.webContents.executeJavaScript(c, true)
const results = []
function check (name, ok, extra) { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' – ' + String(JSON.stringify(extra)).slice(0, 300))) }
async function shot (name) { await sleep(500); fs.writeFileSync(path.join(SHOT, name + '.png'), (await win.webContents.capturePage()).toPNG()); console.log('shot', name) }
async function waitFor (expr, ms, what) { const t0 = Date.now(); for (;;) { let v = false; try { v = await js(expr) } catch (e) {} if (v) return v; if (Date.now() - t0 > (ms || 20000)) throw new Error('Timeout: ' + (what || expr)); await sleep(200) } }
const histText = () => js("document.getElementById('histBox').textContent")
const recentText = () => js("document.getElementById('ovTxList').textContent")
const rowsShown = () => js("document.querySelectorAll('#histBox .hist-item').length")
const hasTx = (id) => js("!!document.querySelector('#histBox a[title=\"" + id + "\"]')")
const setDate = (id, v) => js("(function(){var e=document.getElementById('" + id + "');e.value='" + v + "';e.dispatchEvent(new Event('change'))})()")
const offlineTextVisible = () => js("(function(){var b=document.getElementById('btnOpenOffline');var vis=b&&b.offsetParent!==null&&!b.classList.contains('hidden');var t=document.body.innerText;return {entry:!!vis, words:/Offline senden|Offline sending|Signer/i.test(t)}})()")
app.whenReady().then(async () => {
  const PW = 'hist-shot-pw-2026'
  try {
    const w = store.restoreFromMnemonic('Verlauf-Test', PW, words, '', 'main', 'bip44', BASE + '/0/0')
    await sleep(1500)
    win = BrowserWindow.getAllWindows()[0]; win.setSize(1180, 820); win.focus()
    await js("document.getElementById('discModal').classList.add('hidden')")
    await js("document.getElementById('btnDE').click()"); await sleep(300)
    // ---- start screen: no Offline-Signer entry (mainnet and testnet) ----
    let o = await offlineTextVisible()
    check('Startseite Mainnet: kein Offline-Signer-Einstieg/Text', !o.entry && !o.words, o)
    await shot('01_start_mainnet_ohne_signer_DE')
    await js("setNetwork('test')"); await sleep(800)
    o = await offlineTextVisible()
    check('Startseite Testnet: kein Offline-Signer-Einstieg/Text', !o.entry && !o.words, o)
    await shot('02_start_testnet_ohne_signer_DE')
    await js("window.__offlineOpen && window.__offlineOpen('lock')"); await sleep(500)
    check('Direkter Aufruf öffnet den Signer-Bildschirm nicht', await js("document.getElementById('viewOffline').classList.contains('hidden')"))
    await js("setNetwork('main')"); await sleep(800)
    // ---- unlock: recent list BEFORE the balance load (balance mock waits 9 s) ----
    await js("selectedId = " + JSON.stringify(w.id) + "; document.getElementById('pwUnlock').value = " + JSON.stringify(PW) + "; updateUnlockBtn(); document.getElementById('btnUnlock').click()")
    await waitFor("!document.getElementById('viewApp').classList.contains('hidden')", 15000, 'App offen')
    await sleep(2500)
    const balLoading = await js("typeof balanceBusy !== 'undefined' && !!balanceBusy")
    const rt = await recentText()
    const nRecent = await js("document.querySelectorAll('#ovTxList .tx').length")
    check('Übersicht vor dem Saldo-Laden: Saldo lädt noch', balLoading)
    check('Letzte Transaktionen vor dem Saldo-Laden: 4 Einträge inkl. Senden nur über Wechselgeld', nRecent === 4, { nRecent, rt: rt.slice(0, 200) })
    await shot('03_uebersicht_vor_saldo_letzte_tx_DE')
    await waitFor("!balanceBusy", 30000, 'Saldo fertig'); await sleep(1500)
    await shot('04_uebersicht_nach_saldo_DE')
    balanceDelay = 300
    // ---- history page ----
    await js("showAppPage('history')"); await waitFor("document.querySelectorAll('#histBox .hist-item').length >= 4", 20000, 'Verlauf'); await sleep(3500)
    check('Verlauf: alle 4 TX (2 gesendet, 2 empfangen)', (await rowsShown()) === 4 && await hasTx(s1) && await hasTx(s0) && await hasTx(in1) && await hasTx(f1))
    check('Verlauf: Filter + Von/Bis + CSV-Knopf sichtbar', await js("!!document.getElementById('histSeg') && !!document.getElementById('histFrom') && !!document.getElementById('histTo') && document.getElementById('btnHistCsv').offsetParent !== null"))
    const ht = await histText()
    check('Verlauf: Gesendet mit Betrag und Gebühr', /Gesendet/.test(ht) && /Gebühr/.test(ht), ht.slice(0, 300))
    check('Verlauf: bestätigte Einträge mit Datum', /12\.12\.2026/.test(ht) && /10\.12\.2026/.test(ht), ht.slice(0, 400))
    await shot('05_verlauf_alle_DE')
    await js("document.querySelector('#histSeg [data-hf=out]').click()"); await sleep(800)
    check('Filter Ausgang: nur die 2 gesendeten', (await rowsShown()) === 2 && await hasTx(s0) && await hasTx(s1))
    await shot('06_verlauf_filter_ausgang_DE')
    await js("document.querySelector('#histSeg [data-hf=in]').click()"); await sleep(800)
    check('Filter Eingang: nur die 2 empfangenen', (await rowsShown()) === 2 && await hasTx(in1) && await hasTx(f1))
    await shot('07_verlauf_filter_eingang_DE')
    await js("document.querySelector('#histSeg [data-hf=all]').click()")
    await setDate('histFrom', '2026-12-12'); await setDate('histTo', '2026-12-12'); await sleep(800)
    check('Von/Bis 12.12.: nur die TX dieses Tages (unbestätigte ohne Zeit fallen raus, wie Android)', (await rowsShown()) === 1 && await hasTx(s0))
    await shot('08_verlauf_zeitraum_DE')
    await setDate('histFrom', '2026-12-13'); await setDate('histTo', '2026-12-13'); await sleep(800)
    check('Von/Bis ohne Treffer: Hinweis statt Liste', (await rowsShown()) === 0 && /Keine Transaktionen für diese Auswahl/.test(await histText()))
    await shot('09_verlauf_zeitraum_leer_DE')
    await setDate('histFrom', ''); await setDate('histTo', ''); await sleep(500)
    // ---- CSV ----
    await js("document.querySelector('#histSeg [data-hf=out]').click()"); await sleep(500)
    await js("document.getElementById('btnHistCsv').click()")
    await waitFor("/CSV gespeichert/.test(document.getElementById('histCsvNote').textContent)", 20000, 'CSV gespeichert')
    const csv = fs.readFileSync(csvFile, 'utf8').split('\n')
    check('CSV: Kopf wie Android', csv[0] === 'date,direction,amount_bsv,fee_bsv,change_bsv,txid,height', csv[0])
    check('CSV: nur gefilterte Zeilen (2× out), 7 Spalten', csv.length === 3 && csv.slice(1).every((l) => l.split(',').length === 7 && l.split(',')[1] === 'out'), csv)
    const row0 = csv.find((l) => l.indexOf(s0) >= 0) || ''
    check('CSV: Werte (Datum ISO, 0.00001000, Gebühr, Wechselgeld, Höhe)', row0 === '2026-12-12T14:30:00.000Z,out,0.00001000,0.00000180,0.00007820,' + s0 + ',979500', row0)
    await shot('10_verlauf_csv_gespeichert_DE')
    await js("document.querySelector('#histSeg [data-hf=all]').click()"); await sleep(500)
    // ---- send without restart: shows at once (local entry), node does not list it yet ----
    const prep = await js("window.kallubi.prepareSend({ recipients: [{ address: '" + OTHER + "', satoshis: 1500 }], feeRate: 'auto' })")
    const pid = prep.prepareId || prep.id
    await js("doBroadcast(" + JSON.stringify(pid) + ", [{ address: '" + OTHER + "', satoshis: 1500 }], null, " + JSON.stringify(PW) + ")")
    const sentId = Transaction.fromHex(posted[posted.length - 1]).id('hex')
    await js("document.getElementById('doneModal') && document.getElementById('doneModal').classList.add('hidden'); var x=document.querySelector('.r3Done'); if (x) x.classList.add('hidden')")
    await sleep(2500)
    check('Nach dem Senden (ohne Neustart): neue TX sofort im Verlauf, ganz oben', await hasTx(sentId) && await js("document.querySelector('#histBox .hist-item a').title") === sentId)
    await shot('11_verlauf_direkt_nach_senden_DE')
    await js("showAppPage('overview')"); await sleep(2500)
    check('Nach dem Senden: neue TX sofort in „Letzte Transaktionen“', await js("[].slice.call(document.querySelectorAll('#ovTxList .tx')).some(function(r){return r.title===" + JSON.stringify(sentId) + "})"))
    await shot('12_uebersicht_direkt_nach_senden_DE')
    // ---- More menu: no offline item (mainnet) ----
    await js("showAppPage('more')"); await sleep(800)
    o = await offlineTextVisible()
    check('Mehr-Menü: kein „Offline senden“', !o.words, o)
    await shot('13_mehr_ohne_offline_DE')
    // ---- English texts ----
    await js("document.getElementById('btnEN') && document.getElementById('btnEN').click()"); await sleep(400)
    await js("showAppPage('history')"); await sleep(2500)
    check('EN: Filter/CSV-Texte', /Export CSV/.test(await js("document.getElementById('btnHistCsv').textContent")) && /From \/ to/.test(await js("document.getElementById('histRangeL').textContent")))
    await shot('14_history_en')
  } catch (e) { console.log('E2E-FEHLER', e && e.stack || e); try { await shot('fehler') } catch (x) {} results.push(['Ausnahme', false]) }
  const fails = results.filter((r) => !r[1])
  console.log('HISTSHOTS ' + (results.length - fails.length) + '/' + results.length + ' passed')
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (e) {}
  app.exit(fails.length ? 2 : 0)
})
setTimeout(() => { console.log('HISTSHOTS-TIMEOUT'); app.exit(3) }, 240000)
