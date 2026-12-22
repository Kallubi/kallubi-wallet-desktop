// Screenshot run (1.0.5 rotating receive): real Electron window, disposable HOME, mocked chain (no network), nothing sent.
const { app, BrowserWindow } = require('electron')
const fs = require('fs'); const path = require('path'); const os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-rot-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(tmpHome, 'shots')
fs.mkdirSync(SHOT, { recursive: true })
globalThis.fetch = async function (u) { throw new Error('offline: ' + String(u && u.url || u)) }
require(path.join(ROOT, 'main.js'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const off = require(path.join(ROOT, 'vendor/kallubi-offline/kallubi-offline.js'))
const { secp256k1 } = require('@noble/curves/secp256k1.js')
const { sha256 } = require('@noble/hashes/sha2.js')
const SEED_K = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const SEED_B = require('@bsv/sdk').Mnemonic.fromRandom().toString() // throwaway seed, only for this run
const PW = 'richtig-langes-pw'
const BASE = "m/44'/0'/0'"
const USED = new Set(); const FUNDED = {}
const pay = (a, v) => { USED.add(a); FUNDED[a] = (FUNDED[a] || 0) + v }
chain.addressesUsed = async (addrs) => { const m = new Map(); addrs.forEach((a) => m.set(a, USED.has(a) ? 1 : 0)); return m }
chain.balances = async (addrs) => { const m = new Map(); addrs.forEach((a) => m.set(a, FUNDED[a] || 0)); return m }
chain.utxosRaw = async (a) => FUNDED[a] ? [{ tx_hash: require('crypto').createHash('sha256').update(a + FUNDED[a]).digest('hex'), tx_pos: 0, value: FUNDED[a], height: 900000 }] : []
chain.utxosBulk = async (addrs) => { const m = new Map(); for (const a of addrs) m.set(a, await chain.utxosRaw(a)); return m }
chain.price = async () => ({ USD: 41.37, EUR: 38.2, at: Date.now(), checked: true })
chain.historyBulk = async () => { throw new Error('HTTP 429') }
chain.history = async (a) => (USED.has(a) ? [{ txid: 'ab'.repeat(32), height: 1 }] : []) // 1.0.5 Endrunde: Vorgriff-Treffer brauchen einen Verlaufs-Eintrag
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1, blocks: 900100, headers: 900100 })
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : ' → ' + JSON.stringify(extra).slice(0, 300))) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let win; const js = (c) => win.webContents.executeJavaScript(c, true).catch(function (e) { console.log('JSERR in: ' + c.slice(0, 120)); throw e })
async function shot (name) { await sleep(400); fs.writeFileSync(path.join(SHOT, name + '.png'), (await win.webContents.capturePage()).toPNG()); console.log('shot', name) }
const recvState = () => js("({ addr: document.getElementById('recvAddr').textContent, box: document.getElementById('addrBox').textContent, path: document.getElementById('addrPathReceive').textContent, hint: !document.getElementById('recvRotateHint').classList.contains('hidden'), qr: qrShownFor, bal: lastGoodBalance ? lastGoodBalance.sats : null })")
async function unlock (name) {
  await js('renderWalletList && renderWalletList()'); await sleep(400)
  const l = await js('window.kallubi.listWallets("main")'); const w = l.find((x) => x.name === name)
  await js("(function(){ selectedId = '" + w.id + "'; var pu = document.getElementById('pwUnlock'); pu.value = '" + PW + "'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()")
  await sleep(3500); return w
}
async function lock () { await js("document.getElementById('btnLogout').click()"); await sleep(800) }
app.whenReady().then(async () => {
  try {
    await sleep(1500)
    win = BrowserWindow.getAllWindows()[0]; win.setSize(1180, 820); win.focus()
    win.webContents.on('console-message', function (e, lvl, msg) { if (lvl >= 2) console.log('RENDERER', String(msg).slice(0, 200)) })
    await js("document.getElementById('discModal').classList.add('hidden')")
    await js("(function(){ var tg=document.getElementById('advToggleLock'); if(tg && !tg.checked){ tg.click() } })()")
    await js('setLang("en")'); await sleep(200)
    const K = derive.deriveKallubi(SEED_K, '', 'main').address
    const kr = (i) => derive.deriveBip32(SEED_K, '', BASE + '/0/' + i, 'main').address
    const br = (i) => derive.deriveBip32(SEED_B, '', BASE + '/0/' + i, 'main').address
    await js('window.kallubi.restoreWallet({ name: "Kallubi Test", password: "' + PW + '", mnemonic: "' + SEED_K + '", network: "main", mode: "kallubi", path: "kallubi" }).catch(function(e){ return { err: String(e && e.message || e) } })').then(function(x){ console.log("restore", JSON.stringify(x).slice(0,200)) })
    await js('window.kallubi.restoreWallet({ name: "BIP44 Test", password: "' + PW + '", mnemonic: "' + SEED_B + '", network: "main", mode: "bip44", path: "' + BASE + '/0/0" }).catch(function(e){ return { err: String(e && e.message || e) } })').then(function(x){ console.log("restore", JSON.stringify(x).slice(0,200)) })
    // --- Kallubi original wallet ---
    await unlock('Kallubi Test')
    await shot('01_kallubi_overview_before_EN')
    await js("showAppPage('receive')"); await sleep(1500)
    let s = await recvState()
    ok('Kallubi: Receive shows the Kallubi address while unused', s.addr === K && s.qr === K && s.hint, s)
    await shot('02_kallubi_receive_before_EN')
    pay(K, 1000)
    await sleep(12500) // the 10 s check on the open Receive screen
    s = await recvState()
    ok('Kallubi: after the payment Receive moved to BIP44 /0/0 by itself (10 s check), QR matches', s.addr === kr(0) && s.qr === kr(0) && /\/0\/0/.test(s.path), s)
    await sleep(2500); s = await recvState()
    ok('Kallubi: balance reloaded and complete (1000 sats)', s.bal === 1000, s)
    await shot('03_kallubi_receive_after_payment_EN')
    await js("showAppPage('overview')"); await sleep(1500)
    await shot('04_kallubi_overview_after_payment_EN')
    pay(kr(0), 2000)
    await js("showAppPage('receive')"); await sleep(4000)
    s = await recvState()
    ok('Kallubi: second payment → /0/1, balance 3000 incl. the Kallubi address', s.addr === kr(1) && s.qr === kr(1) && s.bal === 3000, s)
    await js('setLang("de")'); await sleep(400)
    await shot('05_kallubi_receive_second_payment_DE')
    await js("showAppPage('overview')"); await sleep(1200)
    const fundedTxt = await js("document.getElementById('hdListBox').textContent")
    ok('DE overview: funded-address line is German', /Adressen mit Guthaben/.test(fundedTxt) && !/funded/.test(fundedTxt), fundedTxt)
    await shot('06_kallubi_overview_balance_3000_DE')
    await js("showAppPage('swap')"); await sleep(2500)
    const payTxt = await js("document.getElementById('swPayoutOwn').textContent")
    ok('Buy: payout shows the current rotated receive address (/0/1)', payTxt === kr(1), payTxt)
    await shot('06b_kallubi_buy_payout_rotated_DE')
    await js('setLang("en")'); await sleep(300); await js("showAppPage('overview')"); await sleep(800)
    const fundedEn = await js("document.getElementById('hdListBox').textContent")
    ok('EN overview: funded-address line is English after switching', /funded addresses/.test(fundedEn), fundedEn)
    await shot('06c_kallubi_overview_funded_line_EN')
    await js('setLang("de")')
    await lock()
    // lock/unlock: still the latest address
    await unlock('Kallubi Test'); await js("showAppPage('receive')"); await sleep(1500)
    s = await recvState()
    ok('Kallubi: after lock/unlock still /0/1 (never back)', s.addr === kr(1), s)
    await lock()
    // --- BIP44 wallet ---
    await js('setLang("en")')
    await unlock('BIP44 Test'); await js("showAppPage('receive')"); await sleep(1500)
    s = await recvState()
    ok('BIP44: Receive shows /0/0', s.addr === br(0) && s.qr === br(0), s)
    await shot('07_bip44_receive_before_EN')
    pay(br(0), 5000)
    await sleep(12500); await sleep(2500)
    s = await recvState()
    ok('BIP44: after payment /0/1 by itself, QR matches, balance 5000', s.addr === br(1) && s.qr === br(1) && s.bal === 5000, s)
    await shot('08_bip44_receive_after_payment_EN')
    await js("showAppPage('overview')"); await sleep(1200)
    await shot('09_bip44_overview_after_payment_EN')
    await js('setLang("de")'); await js("showAppPage('receive')"); await sleep(800)
    await shot('10_bip44_receive_after_payment_DE')
    await lock()
    // --- Restore the Kallubi seed again (fresh wallet, no cursor) → all funds found ---
    { const l = await js('window.kallubi.listWallets("main")'); const w = l.find((x) => x.name === 'Kallubi Test'); await js('window.kallubi.deleteWallet({ id: "' + w.id + '", network: "main", password: "' + PW + '" })'); }
    await js('window.kallubi.restoreWallet({ name: "Kallubi Restore", password: "' + PW + '", mnemonic: "' + SEED_K + '", network: "main", mode: "kallubi", path: "kallubi" }).catch(function(e){ return { err: String(e && e.message || e) } })').then(function(x){ console.log("restore", JSON.stringify(x).slice(0,200)) })
    await unlock('Kallubi Restore')
    await shot('11_kallubi_restore_overview_all_funds_DE')
    await js("showAppPage('receive')"); await sleep(1500)
    s = await recvState()
    ok('Restore: balance 3000 (Kallubi address + /0/0), Receive shows /0/1', s.bal === 3000 && s.addr === kr(1), s)
    await shot('12_kallubi_restore_receive_next_unused_DE')
    // small window
    win.setSize(820, 640); await sleep(800)
    await shot('13_kallubi_receive_small_window_DE')
    await lock()
    // --- Paired Offline Signer (watch-only, throwaway testnet keys, small set of 4 receive addresses to show the exhausted case) ---
    const pkh = (c, i) => off.hash160(secp256k1.getPublicKey(sha256(new TextEncoder().encode('rot shots key/' + c + '/' + i)), true))
    const recvP = Array.from({ length: 4 }, (_, i) => pkh(0, i)), chgP = Array.from({ length: 4 }, (_, i) => pkh(1, i))
    const SET = { network: 'testnet', deviceId: off.computeDeviceId('testnet', recvP[0]), label: "m/44'/0'/0' (test)", receive: recvP, change: chgP }
    const offA = (i) => off.addressFromPubKeyHash(recvP[i])
    await js("setNetwork('test')"); await sleep(600)
    await js("document.getElementById('btnOpenOffline').click()"); await sleep(1200)
    await js("(function(){var c=document.getElementById('offAccept');if(c){c.checked=true;c.dispatchEvent(new Event('change'));var b=document.getElementById('offAcceptBtn');if(b)b.click()}})()"); await sleep(1000)
    let pr = null
    for (const fr of off.splitIntoFrames(off.encodeAddressSet(SET))) pr = await js('window.kallubi.offlineScan("pair", ' + JSON.stringify(fr) + ')')
    const pp = await js('window.kallubi.offlinePair(' + JSON.stringify(pr.token) + ', "Altes Handy")')
    ok('Offline signer paired (4 receive addresses)', pp && pp.ok, pp)
    await js("document.getElementById('offBack') && document.getElementById('offBack').click()"); await sleep(600) // close the offline view
    win.setSize(1180, 820); await sleep(400)
    await js("document.getElementById('btnOpenOffline').click()"); await sleep(1500) // reopen → home lists the paired signer
    const offView = async function () { await js("(function(){var b=document.querySelector('.offSigner .btn.small:not(.primary):not(.danger)'); if(b) b.click()})()"); await sleep(3000) }
    const offAddr = () => js("(function(){var e=document.getElementById('offRecvAddr'); return e ? e.getAttribute('data-address') : null})()")
    await offView()
    let oa = await offAddr()
    ok('Offline signer: shows set address #0 while unused', oa === offA(0), oa)
    await shot('14_offline_signer_receive_before_DE')
    pay(offA(0), 4000)
    await sleep(12500); await sleep(1500)
    oa = await offAddr()
    const offBal = await js("document.querySelector('.offBig') && document.querySelector('.offBig').textContent")
    ok('Offline signer: after payment moves to #1 by itself (10 s), balance reloaded (0.00004 BSV)', oa === offA(1) && /0[.,]00004/.test(String(offBal)), oa + ' ' + offBal)
    await shot('15_offline_signer_receive_after_payment_DE')
    pay(offA(1), 1); pay(offA(2), 1); pay(offA(3), 1)
    await sleep(12500)
    oa = await offAddr()
    const exh = await js("(document.querySelector('.offList') || document.body).textContent")
    ok('Offline signer: all 4 used → last address + re-pair hint', oa === offA(3) && /neu koppeln/.test(exh), oa)
    await shot('16_offline_signer_all_used_repair_hint_DE')
  } catch (e) { ok('crashed', false, String(e && e.stack || e)) }
  const fail = results.filter((r) => !r.pass)
  console.log('ROTSHOTS ' + (results.length - fail.length) + '/' + results.length + ' passed')
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (e) {}
  app.exit(fail.length ? 2 : 0)
})
setTimeout(() => { console.log('ROTSHOTS-TIMEOUT'); app.exit(3) }, 200000)
