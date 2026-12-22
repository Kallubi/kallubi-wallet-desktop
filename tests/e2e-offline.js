// Offline senden im ECHTEN Electron-Fenster (Ende-zu-Ende, ohne Netz): Kopplung per KAMERA (gefälschte Kamera zeigt die animierten QR-Teile des Signers),
// Anfrage bauen, Signer-Antwort per BILD-Import, Prüfung + Senden gegen eine nachgebaute Kette. Dazu Bildschirmfotos.
// Aufruf: SHOT_DIR=… xvfb-run -a node_modules/.bin/electron tests/e2e-offline.js   (r20: mit Sandbox; chrome-sandbox muss root:4755 sein)
const { app, BrowserWindow } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const ROOT = process.env.E2E_ROOT ? path.resolve(process.env.E2E_ROOT) : path.join(__dirname, '..')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-offline-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const QR = require('qrcode')
const { P2PKH, Spend, Transaction } = require('@bsv/sdk')
const { secp256k1 } = require('@noble/curves/secp256k1.js')
const { sha256 } = require('@noble/hashes/sha2.js')
const off = require(path.join(__dirname, '..', 'vendor/kallubi-offline/kallubi-offline.js'))

/* ---------- Signer-Seite (nur Protokollschicht, Wegwerf-Testnet-Schlüssel) ---------- */
const secretOf = (c, i) => sha256(new TextEncoder().encode('desktop e2e key/' + c + '/' + i))
const pkhOf = (c, i) => off.hash160(secp256k1.getPublicKey(secretOf(c, i), true))
const receive = Array.from({ length: 6 }, (_, i) => pkhOf(0, i)), change = Array.from({ length: 6 }, (_, i) => pkhOf(1, i))
const SET = { network: 'testnet', deviceId: off.computeDeviceId('testnet', receive[0]), label: "m/44'/0'/0' (test)", receive, change }
const keys = { derive: (c, i) => { const s = secretOf(c, i); return { secret: s, publicKey: secp256k1.getPublicKey(s, true) } } }
const addrR = (i) => off.addressFromPubKeyHash(receive[i])
const TO = off.addressFromPubKeyHash(off.hash160(secp256k1.getPublicKey(sha256(new TextEncoder().encode('recipient')), true)))
// K-8: echte (nachgebaute, Wegwerf-) Vorgänger-Transaktionen, damit die Wallet jede Münze gegen ihre Roh-Transaktion prüfen kann
const RAWS = new Map()
function fundCoin (label, vout, value, pkh) {
  const filler = { satoshis: 1000n, script: off.p2pkhScript(off.hash160(secp256k1.getPublicKey(sha256(new TextEncoder().encode('filler')), true))) }
  const tx = { version: 1, inputs: [{ prevTxid: sha256(new TextEncoder().encode(label)), prevVout: 0, scriptSig: new Uint8Array(0), sequence: 0xffffffff }], outputs: [...Array(vout).fill(filler), { satoshis: BigInt(value), script: off.p2pkhScript(pkh) }], lockTime: 0 }
  const txid = off.txidOf(tx)
  RAWS.set(txid, off.bytesToHex(off.serializeTx(tx)))
  return txid
}
const UTXOS = [{ tx_hash: fundCoin('fund-a', 0, 4000000, receive[0]), tx_pos: 0, value: 4000000, address: addrR(0) }, { tx_hash: fundCoin('fund-b', 1, 2500000, receive[1]), tx_pos: 1, value: 2500000, address: addrR(1) }]

/* ---------- gefälschte Kamera: y4m-Datei mit den QR-Teilen der Adressliste (läuft in Schleife) ---------- */
function qrGray (text, W, H) {
  const q = QR.create(text, { errorCorrectionLevel: 'L' }); const n = q.modules.size
  const scale = Math.max(2, Math.floor(Math.min(W, H) / (n + 8)))
  const Y = Buffer.alloc(W * H, 255)
  const ox = Math.floor((W - n * scale) / 2), oy = Math.floor((H - n * scale) / 2)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.data[r * n + c]) for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) Y[(oy + r * scale + dy) * W + ox + c * scale + dx] = 0
  return Y
}
function writeY4m (file, texts) {
  const W = 640, H = 480
  const parts = [Buffer.from('YUV4MPEG2 W' + W + ' H' + H + ' F5:1 Ip A1:1 C420jpeg\n')]
  texts.forEach((t) => { const Y = qrGray(t, W, H); parts.push(Buffer.from('FRAME\n'), Y, Buffer.alloc(W * H / 4, 128), Buffer.alloc(W * H / 4, 128)) })
  fs.writeFileSync(file, Buffer.concat(parts))
}
const pairFrames = off.splitIntoFrames(off.encodeAddressSet(SET))
const y4m = path.join(tmpHome, 'cam.y4m')
writeY4m(y4m, pairFrames)
app.commandLine.appendSwitch('use-fake-device-for-media-stream')
app.commandLine.appendSwitch('use-file-for-fake-video-capture', y4m)

/* ---------- App starten, Kette nachbauen ---------- */
globalThis.fetch = async function () { throw new Error('offline e2e') }
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const posted = []
chain.balances = async (a) => new Map(a.map((x) => [x, UTXOS.filter((u) => u.address === x).reduce((s, u) => s + u.value, 0)]))
chain.utxosRaw = async (a) => UTXOS.filter((u) => u.address === a).map((u) => ({ tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value, height: 880000 }))
chain.addressesUsed = async (a) => new Map(a.map((x) => [x, 0]))
chain.rawTx = async (txid) => { const r = RAWS.get(txid); if (!r) throw new Error('Quell-Transaktion nicht gefunden'); return r }
chain.price = async () => ({ USD: 41.37, EUR: null, at: Date.now(), checked: true }) // RC2 (M2): bestätigter Kurs (zwei Quellen)
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }])) // Nachtrag 9: Sammel-Verlauf (Attrappe, kein Netz)
chain.history = async () => []
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
core.broadcastRaw = async (raw) => { posted.push(raw); return { via: 'fake', txid: Transaction.fromHex(raw).id('hex') } }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DIR = path.resolve(process.env.SHOT_DIR || path.join(ROOT, 'screens-offline'))
fs.mkdirSync(DIR, { recursive: true })
let win
const js = (c) => win.webContents.executeJavaScript(c, true)
const results = []
function check (name, ok, extra) { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' – ' + extra : '')) }
async function shot (name) { await sleep(400); fs.writeFileSync(path.join(DIR, 'desktop-offline-' + name + '.png'), (await win.webContents.capturePage()).toPNG()) }
async function waitFor (expr, ms, what) {
  const t0 = Date.now()
  for (;;) {
    let v = false
    try { v = await js(expr) } catch (e) { /* weiter */ }
    if (v) return v
    if (Date.now() - t0 > (ms || 20000)) throw new Error('Timeout: ' + (what || expr))
    await sleep(200)
  }
}
const click = (sel) => js('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return false;e.click();return true})()')

async function setFiles (selector, files) {
  const dbg = win.webContents.debugger
  dbg.attach('1.3')
  try {
    const doc = await dbg.sendCommand('DOM.getDocument', { depth: -1 })
    const q = await dbg.sendCommand('DOM.querySelector', { nodeId: doc.root.nodeId, selector: selector })
    await dbg.sendCommand('DOM.setFileInputFiles', { nodeId: q.nodeId, files: files })
  } finally { dbg.detach() }
}

app.whenReady().then(async () => {
  try {
    await sleep(1500)
    win = BrowserWindow.getAllWindows()[0]
    win.setSize(1180, 800)
    await js("document.getElementById('discModal').classList.add('hidden')")
    // 0) Kamera ist ohne ausdrückliche Anforderung gesperrt
    const camBlocked = await js("navigator.mediaDevices.getUserMedia({video:true}).then(function(){return false}, function(){return true})")
    check('Kamera ist ohne Anforderung gesperrt', camBlocked)
    const micBlocked = await js("window.kallubi.offlineCamera(true).then(function(){return navigator.mediaDevices.getUserMedia({audio:true}).then(function(){return false}, function(){return true})}).finally(function(){return window.kallubi.offlineCamera(false)})")
    check('Mikrofon bleibt auch bei freigegebener Kamera gesperrt', micBlocked)
    // 1) Einstieg im Mainnet (seit 2.12.2026, PC-Signer) und im Testnet
    await js("setNetwork('main')")
    // R3 (Punkt 13): Mainnet-Einstieg nur mit KALLUBI_OFFLINE_MAINNET=1 (bis Karls Mainnet-Test KB-54)
    // 1.0.5 (14.12.): Offline-Signer in diesem Release ausgeblendet (OFFLINE_SIGNER_UI=false); nur mit KALLUBI_OFFLINE_UI=1 (unpaketiert) sichtbar
    const offUi = !app.isPackaged && process.env.KALLUBI_OFFLINE_UI === '1'
    if (!offUi) {
      check('1.0.5: Einstieg im Mainnet-Modus ausgeblendet', await js("document.getElementById('btnOpenOffline').classList.contains('hidden')"))
      await js("setNetwork('test')")
      check('1.0.5: Einstieg im Testnet ausgeblendet', await js("document.getElementById('btnOpenOffline').classList.contains('hidden')"))
      await shot('0-start')
    } else {
    if (true) check('Einstieg im Mainnet-Modus sichtbar (nur mit Schalter)', await js("!document.getElementById('btnOpenOffline').classList.contains('hidden')"))
    else check('R3: Einstieg im Mainnet-Modus AUS (Schalter aus)', await js("document.getElementById('btnOpenOffline').classList.contains('hidden')"))
    await js("setNetwork('test')")
    check('Einstieg im Testnet sichtbar', await js("!document.getElementById('btnOpenOffline').classList.contains('hidden')"))
    await shot('0-start')
    await js("document.getElementById('btnOpenOffline').click()")
    await waitFor("!!document.getElementById('offAccept')", 8000, 'Haftungshinweis')
    await shot('1-disclaimer')
    check('Haftungshinweis vor der Nutzung (Beta, nicht geprüft)', /BETA|NOT|NICHT/.test(await js("document.getElementById('offBody').textContent")))
    check('Start-Knopf gesperrt bis zur Bestätigung', await js("document.getElementById('offAcceptBtn').disabled"))
    await js("(function(){var c=document.getElementById('offAccept');c.checked=true;c.dispatchEvent(new Event('change'))})()")
    await js("document.getElementById('offAcceptBtn').click()")
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite')
    await shot('2-home-empty')
    // 2) Kopplung per Kamera
    await click('#offAddSigner')
    await waitFor("!!document.querySelector('.offScan .btn.primary')", 5000, 'Scanner')
    await shot('3-pair-scan')
    await click('.offScan .btn.primary')
    await waitFor("!!document.getElementById('offConfirmPair')", 60000, 'Kopplungs-Vorschau (Kamera)')
    const fpUi = await js("document.querySelector('.offWords').textContent")
    const asm = new off.FrameAssembler(); pairFrames.forEach((f) => asm.add(f))
    const expectFp = off.parsePairing(asm.message()).fingerprint
    check('Prüfwörter in der Wallet = Prüfwörter des Signers', fpUi === expectFp, fpUi)
    check('Kamera nach dem Scan wieder aus (kein Strom)', await js("!document.querySelector('.offScan video') || document.querySelector('.offScan video').srcObject === null"))
    await shot('4-pair-confirm')
    await js("(function(){var n=document.getElementById('offName');n.value='Altes Handy';n.dispatchEvent(new Event('input'))})()")
    await click('#offConfirmPair')
    await waitFor("!!document.querySelector('.offSigner')", 8000, 'gekoppelter Signer')
    await shot('5-home-paired')
    // 3) Saldo
    await click('.offSigner .btn.small:not(.primary):not(.danger)')
    await waitFor("document.querySelector('.offBig') && /0\\.065/.test(document.querySelector('.offBig').textContent)", 8000, 'Saldo')
    check('Saldo wird angezeigt (0.065 BSV)', true)
    await shot('6-balance')
    // 4) Zahlungsanfrage
    await js("document.getElementById('offBack').click()")
    await waitFor("!!document.querySelector('[id^=offSend-]')", 8000, 'Startseite')
    await click('[id^=offSend-]')
    await waitFor("!!document.getElementById('offPrepare')", 5000, 'Sendeformular')
    // UI-Fix 2.12.2026: Gebühr wählbar (Automatisch / Eigene Gebühr 100–1000 sat/kB)
    check('Gebühr: Automatisch ist vorgewählt, Feld für eigenen Satz verborgen', await js("document.getElementById('offFeeAuto').classList.contains('active') && document.getElementById('offFeeRate').classList.contains('hidden')"))
    await js("(function(){var t=document.getElementById('offTo');t.value='" + TO + "';var a=document.getElementById('offAmt');a.value='0,03';})()")
    await click('#offFeeCustom')
    check('Eigene Gebühr: Feld sichtbar + Hinweis 100–1000', await js("!document.getElementById('offFeeRate').classList.contains('hidden') && /1000/.test(document.getElementById('offFeeHint').textContent)"))
    for (const bad of ['99', '1001', '']) {
      await js("(function(){var r=document.getElementById('offFeeRate');r.value='" + bad + "';})()")
      await click('#offPrepare'); await sleep(300)
      check('Eigene Gebühr „' + bad + '“ → Fehlermeldung, nichts vorbereitet', /100/.test(await js("document.querySelector('.offErr').textContent")) && !(await js("!!document.getElementById('offQrImg')")))
    }
    await js("(function(){var r=document.getElementById('offFeeRate');r.value='250';})()")
    await shot('6b-send-fee-custom')
    await click('#offPrepare')
    await waitFor("!!document.getElementById('offQrImg') && document.getElementById('offQrImg').src.indexOf('data:image/png')===0", 15000, 'Anfrage-QR')
    await shot('7-request-qr')
    const shown = await js("document.getElementById('offBody').textContent")
    check('Anfrage zeigt Betrag 0.03000000 BSV und Empfänger', shown.includes('0.03000000') && shown.includes(TO))
    // 5) Signer signiert (Protokollschicht) → Antwort als Bilder
    const stored = JSON.parse(fs.readFileSync(path.join(tmpHome, '.kallubi-bsv-wallet', 'offline', 'kallubi.offline.v1.json'), 'utf8'))
    check('Speicher enthält nur eine offene Anfrage und keine Schlüssel', stored.pending.length === 1 && !/secret|mnemonic|seed|private/i.test(JSON.stringify(stored)))
    const reqFrames = off.splitIntoFrames(off.hexToBytes(stored.pending[0].requestHex))
    const a1 = new off.FrameAssembler(); reqFrames.forEach((f) => a1.add(f))
    const msg = off.decodeMessage(a1.message())
    const ansFrames = off.splitIntoFrames(off.encodeResponse(off.signOfflineRequest(msg.request, off.ownSetFrom(receive, change), keys).response))
    const pngs = []
    for (let i = 0; i < ansFrames.length; i++) { const f = path.join(tmpHome, 'ans-' + i + '.png'); await QR.toFile(f, ansFrames[i], { errorCorrectionLevel: 'L', width: 520, margin: 4 }); pngs.push(f) }
    await click('#offToAnswer')
    await waitFor("!!document.querySelector('.offScan input[type=file]')", 5000, 'Antwort-Scanner')
    await shot('8-answer-scan')
    await setFiles('.offScan input[type=file]', pngs)
    await waitFor("/Broadcast|Gesendet/.test(document.getElementById('offBody').textContent) && !!document.querySelector('.offTxid')", 30000, 'Erfolg')
    await shot('9-done')
    check('genau eine Transaktion gesendet', posted.length === 1)
    const raw = posted[0]; const tx = Transaction.fromHex(raw)
    const okSig = tx.inputs.every((inp, idx) => { const u = UTXOS.find((x) => x.tx_hash === inp.sourceTXID && x.tx_pos === inp.sourceOutputIndex); return u && new Spend({ sourceTXID: inp.sourceTXID, sourceOutputIndex: inp.sourceOutputIndex, sourceSatoshis: u.value, lockingScript: new P2PKH().lock(u.address), transactionVersion: tx.version, otherInputs: tx.inputs.filter((_, j) => j !== idx), outputs: tx.outputs, unlockingScript: inp.unlockingScript, inputSequence: inp.sequence, inputIndex: idx, lockTime: tx.lockTime }).validate() })
    check('BSV-Interpreter akzeptiert alle Signaturen', okSig)
    { // UI-Fix: die gewählte eigene Gebühr (250 sat/kB) steckt in der gesendeten Transaktion
      const ins = tx.inputs.reduce((t, inp) => { const u = UTXOS.find((x) => x.tx_hash === inp.sourceTXID && x.tx_pos === inp.sourceOutputIndex); return t + (u ? u.value : 0) }, 0)
      const outs = tx.outputs.reduce((t, o) => t + Number(o.satoshis), 0)
      const feePaid = ins - outs, bytes = raw.length / 2
      check('eigene Gebühr 250 sat/kB in der TX (' + feePaid + ' sats für ' + bytes + ' Byte)', feePaid >= Math.ceil(bytes * 0.25 * 0.9) && feePaid <= Math.ceil(bytes * 0.25 * 1.2) + 1 && feePaid >= 50, { feePaid, bytes })
    }
    check('Empfänger und Betrag stimmen (3 000 000 sats)', Number(tx.outputs[0].satoshis) === 3000000 && tx.outputs[0].lockingScript.toHex() === new P2PKH().lock(TO).toHex())
    check('angezeigte txid = gesendete txid', (await js("document.querySelector('.offTxid').textContent")) === tx.id('hex'))
    // 6) Antwort ein zweites Mal → abgelehnt, nichts gesendet
    await click('#offDoneBack')
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite')
    const again = await js("(async function(){var r;" + JSON.stringify(ansFrames) + ".forEach(function(){});for (const f of " + JSON.stringify(ansFrames) + ") r = await window.kallubi.offlineScan('answer', f); return r})()")
    check('zweites Einlösen derselben Antwort wird abgelehnt', again && again.error === 'ALREADY_DONE' && posted.length === 1, JSON.stringify(again))
    // 7) Sperren/Verlassen schließt den Bildschirm und die Kamera
    await js("window.__offlineOnLock()")
    check('Sperren schließt den Offline-Bildschirm', await js("document.getElementById('viewOffline').classList.contains('hidden')"))
    await js("document.getElementById('viewLock').classList.remove('hidden')")
    // DE
    await js("document.getElementById('btnDE').click()")
    await js("document.getElementById('btnOpenOffline').click()")
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite DE')
    await shot('10-home-de')
    check('Deutsche Oberfläche', /Signer hinzufügen/.test(await js("document.getElementById('offBody').textContent")))
    }
  } catch (e) { console.log('E2E-FEHLER', e && e.stack || e); try { console.log('SEITE:', await js("document.getElementById('offBody').textContent")); await shot('fehler') } catch (x) { /* egal */ } results.push(['Ausnahme', false]) }
  const fails = results.filter((r) => !r[1])
  console.log('ERGEBNIS: ' + (results.length - fails.length) + ' von ' + results.length + ' bestanden')
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (e) { /* egal */ }
  app.exit(fails.length ? 1 : 0)
})
setTimeout(() => { console.log('E2E-TIMEOUT'); app.exit(3) }, 170000)
