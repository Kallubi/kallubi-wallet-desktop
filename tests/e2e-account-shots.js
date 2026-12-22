// Screenshot run (1.0.5, offline signer paired by its PUBLIC ACCOUNT KEY): real Electron window, disposable HOME,
// mocked chain (no network), throwaway runtime seed, image import instead of the camera. Never shows a seed or key.
// Aufruf: KALLUBI_SHOT_DIR=… xvfb-run -a node_modules/.bin/electron tests/e2e-account-shots.js
const { app, BrowserWindow } = require('electron')
const fs = require('fs'); const path = require('path'); const os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-acct-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(tmpHome, 'shots')
fs.mkdirSync(SHOT, { recursive: true })
const QR = require('qrcode')
const { HD, Mnemonic, Transaction } = require('@bsv/sdk')
const off = require(path.join(ROOT, 'vendor/kallubi-offline/kallubi-offline.js'))
globalThis.fetch = async function (u) { throw new Error('offline: ' + String(u && u.url || u)) }
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
// ---- signer side: throwaway seed made at runtime (never stored, never shown) ----
const acc = HD.fromSeed(Mnemonic.fromRandom().toSeed()).derive("m/44'/1'/0'")
const A = { network: 'testnet', deviceId: new Uint8Array(8), label: "m/44'/1'/0'", publicKey: Uint8Array.from(acc.pubKey.encode(true)), chainCode: Uint8Array.from(acc.chainCode) }
A.deviceId = off.computeDeviceId('testnet', off.accountPkh(A, 0, 0))
const rAddr = (i) => off.netAddressFromPkh(off.accountPkh(A, 0, i), 'testnet')
const cAddr = (i) => off.netAddressFromPkh(off.accountPkh(A, 1, i), 'testnet')
const keys = { derive: (c, i) => { const k = acc.deriveChild(c).deriveChild(i); return { secret: Uint8Array.from(k.privKey.toArray('be', 32)), publicKey: Uint8Array.from(k.pubKey.encode(true)) } } }
const pkhAt = (c, i) => off.accountPkh(A, c, i)
// ---- mocked chain ----
const USED = new Set(); const UTXOS = []; const RAWS = new Map(); const posted = []
function fund (address, value, label) {
  const pkh = off.accountPkh(A, 0, Number(label))
  const tx = { version: 1, inputs: [{ prevTxid: require('crypto').createHash('sha256').update('f' + label).digest(), prevVout: 0, scriptSig: new Uint8Array(0), sequence: 0xffffffff }], outputs: [{ satoshis: BigInt(value), script: off.p2pkhScript(pkh) }], lockTime: 0 }
  const txid = off.txidOf(tx); RAWS.set(txid, off.bytesToHex(off.serializeTx(tx)))
  UTXOS.push({ tx_hash: txid, tx_pos: 0, value, address }); USED.add(address)
}
chain.addressesUsed = async (a) => new Map(a.map((x) => [x, USED.has(x) ? 1 : 0]))
chain.balances = async (a) => new Map(a.map((x) => [x, UTXOS.filter((u) => u.address === x).reduce((s, u) => s + u.value, 0)]))
chain.utxosRaw = async (a) => UTXOS.filter((u) => u.address === a).map((u) => ({ tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value, height: 880000 }))
chain.utxosBulk = async (addrs) => { const m = new Map(); for (const a of addrs) m.set(a, await chain.utxosRaw(a)); return m }
chain.rawTx = async (txid) => { const r = RAWS.get(txid); if (!r) throw new Error('Quell-Transaktion nicht gefunden'); return r }
chain.price = async () => ({ USD: 41.37, EUR: 38.2, at: Date.now(), checked: true })
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }]))
chain.history = async (a) => (USED.has(a) ? [{ txid: 'ab'.repeat(32), height: 1 }] : []) // 1.0.5 Endrunde: Vorgriff-Treffer brauchen einen Verlaufs-Eintrag
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
core.broadcastRaw = async (raw) => { posted.push(raw); return { via: 'fake', txid: Transaction.fromHex(raw).id('hex') } }
// ---- helpers ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let win
const js = (c) => win.webContents.executeJavaScript(c, true)
const results = []
function check (name, ok, extra) { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' – ' + String(JSON.stringify(extra)).slice(0, 300))) }
async function shot (name) { await sleep(500); fs.writeFileSync(path.join(SHOT, name + '.png'), (await win.webContents.capturePage()).toPNG()); console.log('shot', name) }
async function waitFor (expr, ms, what) { const t0 = Date.now(); for (;;) { let v = false; try { v = await js(expr) } catch (e) {} if (v) return v; if (Date.now() - t0 > (ms || 20000)) throw new Error('Timeout: ' + (what || expr)); await sleep(200) } }
const click = (sel) => js('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return false;e.click();return true})()')
async function setFiles (selector, files) { const dbg = win.webContents.debugger; dbg.attach('1.3'); try { const doc = await dbg.sendCommand('DOM.getDocument', { depth: -1 }); const q = await dbg.sendCommand('DOM.querySelector', { nodeId: doc.root.nodeId, selector }); await dbg.sendCommand('DOM.setFileInputFiles', { nodeId: q.nodeId, files }) } finally { dbg.detach() } }
async function pngs (tag, frames) { const out = []; for (let i = 0; i < frames.length; i++) { const f = path.join(tmpHome, tag + '-' + i + '.png'); await QR.toFile(f, frames[i], { errorCorrectionLevel: 'L', width: 520, margin: 4 }); out.push(f) } return out }
function reseal (head) { return off.concat(head, off.sha256d ? off.sha256d(head).slice(0, 4) : require('crypto').createHash('sha256').update(require('crypto').createHash('sha256').update(head).digest()).digest().subarray(0, 4)) }
const offText = () => js("document.getElementById('offBody').textContent")
const offAddr = () => js("(function(){var e=document.getElementById('offRecvAddr'); return e ? e.getAttribute('data-address') : null})()")
async function cancel () { await js("(function(){var b=[].slice.call(document.querySelectorAll('#offBody button')).filter(function(x){return /Abbrechen|Cancel/.test(x.textContent)}).pop(); if(b) b.click()})()"); await sleep(600) }
async function openPair () { await click('#offAddSigner'); await waitFor("!!document.querySelector('.offScan input[type=file]')", 8000, 'Scanner') }
app.whenReady().then(async () => {
  try {
    await sleep(1500)
    win = BrowserWindow.getAllWindows()[0]; win.setSize(1180, 820); win.focus()
    await js("document.getElementById('discModal').classList.add('hidden')")
    await js("document.getElementById('btnDE').click()"); await sleep(300)
    await js("setNetwork('test')"); await sleep(500)
    await js("document.getElementById('btnOpenOffline').click()")
    await waitFor("!!document.getElementById('offAccept')", 8000, 'Haftungshinweis')
    await js("(function(){var c=document.getElementById('offAccept');c.checked=true;c.dispatchEvent(new Event('change'))})()")
    await js("document.getElementById('offAcceptBtn').click()")
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite')
    // --- error: a pairing code that carries a private key (xprv-style 0x00||key) ---
    const good = off.encodeAccountKey(A)
    const at = good.length - 4 - 65
    const privHead = off.concat(good.slice(0, at), Uint8Array.of(0), Uint8Array.from(acc.privKey.toArray('be', 32)), A.chainCode)
    await openPair()
    await setFiles('.offScan input[type=file]', await pngs('priv', off.splitIntoFrames(reseal(privHead))))
    await waitFor("/geheime Schlüsseldaten/.test(document.getElementById('offBody').textContent)", 20000, 'Fehlertext privater Schlüssel')
    check('Privater Schlüssel im Kopplungs-Code → abgelehnt mit deutschem Text', true)
    await shot('20_kopplung_privater_schluessel_abgelehnt_DE')
    await cancel()
    // --- error: a damaged public key (not a curve point) ---
    const badKey = Uint8Array.from(A.publicKey); badKey[0] = 0x02; for (let i = 1; i < 33; i++) badKey[i] = 0xff
    const badHead = off.concat(good.slice(0, at), badKey, A.chainCode)
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite')
    await openPair()
    await setFiles('.offScan input[type=file]', await pngs('bad', off.splitIntoFrames(reseal(badHead))))
    await waitFor("/keinen gültigen öffentlichen Schlüssel/.test(document.getElementById('offBody').textContent)", 20000, 'Fehlertext ungültiger Schlüssel')
    check('Ungültiger öffentlicher Schlüssel → abgelehnt mit deutschem Text', true)
    await shot('21_kopplung_ungueltiger_schluessel_abgelehnt_DE')
    await cancel()
    // --- pairing with the public account key ---
    await waitFor("!!document.getElementById('offAddSigner')", 8000, 'Startseite')
    await openPair()
    await shot('10_kopplung_scannen_DE')
    const frames = off.splitIntoFrames(good)
    check('Kopplungs-Code passt in höchstens 2 QR-Teile (' + frames.length + ')', frames.length <= 2)
    await setFiles('.offScan input[type=file]', await pngs('pair', frames))
    await waitFor("!!document.getElementById('offConfirmPair')", 30000, 'Kopplungs-Vorschau')
    const fpUi = await js("document.querySelector('.offWords').textContent")
    check('Prüfwörter Wallet = Signer (Kontoschlüssel)', fpUi === off.accountFingerprint(A.deviceId, A.publicKey, A.chainCode), fpUi)
    check('Vorschau zeigt die erste Empfangsadresse', (await offText()).replace(/\s+/g, '').includes(rAddr(0)))
    check('Vorschau zeigt keinen Schlüssel (kein xpub/hex)', !/[0-9a-f]{60}/.test(await offText()))
    await shot('11_kopplung_vorschau_pruefwoerter_DE')
    await js("(function(){var n=document.getElementById('offName');n.value='Handy-Signer';n.dispatchEvent(new Event('input'))})()")
    await click('#offConfirmPair')
    await waitFor("!!document.querySelector('.offSigner')", 8000, 'gekoppelter Signer')
    await shot('12_signer_gekoppelt_DE')
    // --- receive before / after a payment ---
    await click('.offSigner .btn.small:not(.primary):not(.danger)'); await sleep(3000)
    let oa = await offAddr()
    check('Empfangen: Adresse #0 solange unbenutzt', oa === rAddr(0), oa)
    await shot('13_empfangen_vor_zahlung_DE')
    fund(rAddr(0), 400000, '0')
    await sleep(12500); await sleep(2500)
    oa = await offAddr()
    const bal1 = await js("document.querySelector('.offBig') && document.querySelector('.offBig').textContent")
    check('Empfangen: nach der Zahlung von selbst #1 (10-s-Prüfung), Guthaben 0,004 BSV', oa === rAddr(1) && /0[.,]004/.test(String(bal1)), oa + ' ' + bal1)
    await shot('14_empfangen_nach_zahlung_DE')
    // --- many payments: past index 20, no re-pair hint ---
    for (let i = 1; i <= 24; i++) USED.add(rAddr(i))
    fund(rAddr(24), 250000, '24')
    await sleep(12500); await sleep(3000)
    oa = await offAddr()
    const t = await offText()
    check('Empfangen: Adresse #25 (über 20 hinaus) wird gezeigt', oa === rAddr(25), oa)
    check('kein Hinweis „neu koppeln“ beim Kontoschlüssel', !/neu koppeln/.test(t), t.slice(0, 200))
    const bal2 = await js("document.querySelector('.offBig') && document.querySelector('.offBig').textContent")
    check('Guthaben zählt auch Adresse #24 (0,0065 BSV)', /0[.,]0065/.test(String(bal2)), bal2)
    await shot('15_adresse_ueber_index_20_ohne_neu_koppeln_DE')
    const stPath = path.join(tmpHome, '.kallubi-bsv-wallet', 'offline', 'kallubi.offline.v1.json')
    check('Speicher enthält nur öffentliche Daten (kein Seed, kein privater Schlüssel)', !/mnemonic|seed|private|xprv/i.test(fs.readFileSync(stPath, 'utf8')))
  } catch (e) { console.log('E2E-FEHLER', e && e.stack || e); try { console.log('SEITE:', (await offText()).slice(0, 400)); await shot('fehler') } catch (x) {} results.push(['Ausnahme', false]) }
  const fails = results.filter((r) => !r[1])
  console.log('ACCOUNTSHOTS ' + (results.length - fails.length) + '/' + results.length + ' passed')
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (e) {}
  app.exit(fails.length ? 2 : 0)
})
setTimeout(() => { console.log('ACCOUNTSHOTS-TIMEOUT'); app.exit(3) }, 240000)
