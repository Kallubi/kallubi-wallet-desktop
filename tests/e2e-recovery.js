// r21 – Wiederherstellen über das ECHTE Formular (Tippen → Prüfen → Suche → Wiederherstellen) im echten Electron-Fenster.
// Aufruf: xvfb-run -a node_modules/.bin/electron tests/e2e-recovery.js
// Sicherheit: Wegwerf-HOME, Netz gesperrt, Kettendaten gefälscht, nur Wegwerf-Seed + „abandon … about“. Es wird NICHTS gesendet.
const { app, BrowserWindow, dialog, clipboard } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-rec-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra === undefined ? '' : extra))) }
const netTries = []
globalThis.fetch = async function (u) { netTries.push(String(u && u.url || u)); throw new Error('offline e2e') }
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const bip39 = require('bip39')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const SEED = bip39.generateMnemonic(128) // Wegwerf-Seed nur für diesen Lauf
const W = SEED.split(' ')
// r22 (Prio Kallubi 11:01): Guthaben über MEHRERE Adressen, Wechselgeld UND mehrere Wallet-Arten/Pfade verteilt
const FUND_PATHS = { "m/44'/0'/0'/0/0": 1000, "m/44'/0'/0'/0/120": 2000, "m/44'/0'/0'/1/3": 3000, "m/44'/236'/0'/0/2": 4100, "m/0'/0/1": 5200, 'm/0/4': 1300, "m/44'/0'/2'/1/1": 700 }
const FUND = {}
Object.keys(FUND_PATHS).forEach((p) => { FUND[derive.deriveBip32(SEED, '', p, 'main').address] = FUND_PATHS[p] })
const FUND_TOTAL = Object.values(FUND_PATHS).reduce((a, b) => a + b, 0) // 17.300 sats auf 7 Adressen in 5 Wallet-Arten
// r23: ElectrumSV-„Standard“-Seed = öffentlicher Electrum-Testvektor (spesmilo/electrum 4.0.3 test_wallet_vertical
// test_electrum_seed_standard; im Seed-Wächter r18 ausdrücklich erlaubt). Guthaben nur gefälscht, nie echtes Geld.
const EL_SEED = 'cycle rocket west magnet parrot shuffle foot correct salt library feed song'
const EL_PATHS = { 'm/0/0': 1111, 'm/0/42': 2222, 'm/1/3': 3333 }
Object.keys(EL_PATHS).forEach((p) => { FUND[derive.deriveBip32(derive.ELECTRUM_PREFIX + EL_SEED, '', p, 'main').address] = EL_PATHS[p] })
const EL_TOTAL = 6666
// echte Quell-TX je Adresse (damit „Alles senden“ wirklich gebaut + signiert werden kann – gesendet wird NICHTS)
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
chain.utxosBulk = async (addrs) => { const m = new Map(); for (const a of addrs) m.set(a, await chain.utxosRaw(a)); return m } // 1.0.5 bulk route: same simulated data
chain.rawTx = async (id) => { if (!SRC.has(id)) throw new Error('HTTP 404'); return SRC.get(id) }
require(path.join(ROOT, 'wallet-node.cjs')).getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }])) // Nachtrag 9: Sammel-Verlauf (Attrappe, kein Netz)
chain.history = async () => []
chain.price = async () => ({ USD: 40, EUR: null, at: Date.now(), checked: true }) // RC2 (M2): bestätigter Kurs (zwei Quellen)
let win
const js = (code) => win.webContents.executeJavaScript(code, true)
const val = (id) => js('document.getElementById(' + JSON.stringify(id) + ').value')
const txt = (id) => js('(document.getElementById(' + JSON.stringify(id) + ')||{}).textContent||""')
async function typeSeed (s) { await js('(()=>{const e=document.getElementById("restoreMnemonic");e.value=' + JSON.stringify(s) + ';e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("blur"))})()'); await sleep(700) }
async function run () {
  await sleep(1500)
  win = BrowserWindow.getAllWindows()[0]
  ok('Fenster geladen', !!win)
  await js('document.getElementById("btnSeed").click()'); await sleep(300)
  // falsche Eingaben → klare Meldung, kein Wiederherstellen
  await typeSeed([W[0] + 'x', ...W.slice(1)].join(' '))
  ok('Tippfehler: „Wort Nr. 1 steht nicht in der Liste“', /Nr\. 1|no\. 1/.test(await txt('seedStatus')), await txt('seedStatus'))
  await typeSeed([W[1], W[0], ...W.slice(2)].join(' '))
  const cs = await txt('seedStatus')
  ok('Vertauschte Wörter: Prüfsumme falsch (oder zufällig gültig, 1:16)', /Prüfsumme|checksum|Gültiger|Valid/.test(cs), cs)
  await typeSeed(W.slice(0, 11).join(' '))
  ok('11 Wörter: „weiter tippen“ / Wortzahl', /11/.test(await txt('seedStatus')), await txt('seedStatus'))
  ok('Wiederherstellen-Knopf bleibt aus, solange der Seed falsch ist', await js('document.getElementById("btnRestore").disabled === true || document.getElementById("btnScanAll").disabled === true'))
  // gültig, mit Großbuchstaben + Zeilenumbrüchen + doppelten Leerzeichen; vorher Seed als nummerierte Liste in die Zwischenablage
  clipboard.writeText(W.map((x, i) => (i + 1) + '. ' + x).join('\n'))
  await typeSeed('  ' + W.map((x) => x.toUpperCase()).join('\n  ') + '  ')
  ok('Gültiger Seed erkannt (12 Wörter, Prüfsumme stimmt)', /12/.test(await txt('seedStatus')) && /✓/.test(await txt('seedStatus')), await txt('seedStatus'))
  let picked = ''
  for (let i = 0; i < 40 && !picked; i++) { await sleep(500); picked = await js('/[0-9] used address|[0-9] benutzte/.test(document.body.innerText) ? "ja" : ""') }
  await sleep(1500)
  const body = await js('document.body.innerText')
  ok('Automatische Suche (Gap 200) findet im BIP44-Konto alle 3 Adressen (…/0/0, …/0/120, Wechselgeld …/1/3) = 6.000 sats', /3 used address|3 benutzte/.test(body) && /6[.,]000\s*sats/.test(body), body.slice(0, 400))
  ok('r22: Suche findet auch die anderen Wallet-Arten (coin 236, Rock m/0\', Twetch m/0, BIP44 Konto 3)', /4[.,]100\s*sats/.test(body) && /5[.,]200\s*sats/.test(body) && /1[.,]300\s*sats/.test(body) && /700\s*sats/.test(body), body.slice(0, 600))
  await js('(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))};s("restoreName","E2E Rec");s("restorePw","e2e-recovery-pw-123");s("restorePw2","e2e-recovery-pw-123")})()')
  await sleep(300)
  await js('document.getElementById("btnRestore").click()'); await sleep(2500)
  const list = await js('window.kallubi.listWallets("main")')
  const w = list.find((x) => x.name === 'E2E Rec')
  ok('Wallet wiederhergestellt: richtige Adresse (m/44\'/0\'/0\'/0/0)', w && w.address === derive.deriveBip32(SEED, '', "m/44'/0'/0'/0/0", 'main').address, list)
  ok('Seed-Feld + Passphrase + Passwortfelder nach dem Wiederherstellen leer', (await val('restoreMnemonic')) === '' && (await val('restoreBip')) === '' && (await val('restorePw')) === '' && (await val('restorePw2')) === '')
  const html = (await js('document.documentElement.outerHTML')).toLowerCase()
  ok('Kein Seed-Wort-Paar mehr im Fenster (DOM)', !html.includes((W[0] + ' ' + W[1]).toLowerCase()) && !html.includes((W[5] + ' ' + W[6]).toLowerCase()))
  ok('Zwischenablage: nummerierte Seed-Liste nach dem Wiederherstellen geleert', (await clipboard.readText()) === '', 'Länge ' + (await clipboard.readText()).length)
  // Saldo nach Entsperren zählt alle Funde
  await js('window.kallubi.unlockWallet({ id: "' + w.id + '", password: "e2e-recovery-pw-123", network: "main" })')
  const bal = await js('window.kallubi.getBalance({})').catch((e) => ({ err: String(e) }))
  ok('Saldo nach dem Wiederherstellen = Summe ALLER Funde über alle Pfade (' + FUND_TOTAL + ' sats)', bal && Number(bal.sats) === FUND_TOTAL, bal && { sats: bal.sats, complete: bal.complete })
  // r22 (Prio Kallubi 11:01): „Alles senden“ nimmt ALLE Münzen aller Pfade; angezeigter Saldo = Höchstbetrag + Gebühr
  const mx = await js('window.kallubi.maxSend({ feeRate: "auto" })').catch((e) => ({ err: String(e) }))
  ok('Alles senden: alle 7 Münzen, Höchstbetrag + Gebühr = Saldo', mx && mx.inputs === 7 && mx.sats + mx.fee === FUND_TOTAL, mx)
  const DEST = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'
  const pr = await js('window.kallubi.prepareSend({ recipients: [{ address: "' + DEST + '", satoshis: ' + (mx && mx.sats) + ' }], feeRate: "auto" })').catch((e) => ({ err: String(e) }))
  ok('Alles senden gebaut + signiert (NICHT gesendet): 7 Eingänge aus 7 Adressen, kein Wechselgeld, Betrag + Gebühr = Saldo', pr && pr.inputs === 7 && pr.fromAddresses && pr.fromAddresses.length === 7 && pr.change === 0 && pr.amount + pr.fee === FUND_TOTAL && pr.amount === mx.sats, pr && { inputs: pr.inputs, change: pr.change, amount: pr.amount, fee: pr.fee, err: pr.err })
  // Kopieren eines Seeds als nummerierte Liste ist blockiert
  const cp = await js('window.kallubi.copy(' + JSON.stringify(W.map((x, i) => (i + 1) + ') ' + x).join(' ')) + ').then(()=>"kopiert").catch(e=>String(e.message))')
  ok('Seed (nummerierte Liste) lässt sich nicht kopieren', /COPY_SECRET_BLOCKED/.test(cp), cp)
  // manipulierte Sicherungsdatei über den echten Import-Weg
  await js('window.kallubi.logout()')
  const f = path.join(tmpHome, 'kaputt.json')
  fs.writeFileSync(f, JSON.stringify({ v: 3, kdf: { name: 'scrypt', N: 1 << 22, r: 8, p: 1 }, salt: 'a'.repeat(32), iv: 'b'.repeat(24), tag: 'c'.repeat(32), data: 'dd' }))
  dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] })
  const t0 = Date.now()
  const r = await js('window.kallubi.importEncrypted({ name: "X", password: "egal-egal-1234", network: "main" }).then(()=>"importiert").catch(e=>String(e.message))')
  ok('Speicherbomben-Datei: sofort abgelehnt als „keine gültige Sicherung“', /IMPORT_FORMAT/.test(r) && Date.now() - t0 < 3000, r)
  // r23: ElectrumSV-Standard-Seed über das echte Formular
  await js('location.reload()'); await sleep(1800)
  await js('document.getElementById("btnSeed").click()'); await sleep(300)
  await typeSeed(EL_SEED)
  const est = await txt('seedStatus')
  ok('r23: ElectrumSV-Seed erkannt (Standard-Seed, kein BIP39)', /ElectrumSV/.test(est) && /✓/.test(est), est)
  let elFound = ''
  for (let i = 0; i < 40 && !elFound; i++) { await sleep(500); elFound = await js('/[0-9] used address|[0-9] benutzte/.test(document.body.innerText) ? "ja" : ""') }
  await sleep(1200)
  const ebody = await js('document.body.innerText')
  ok('r23: Suche findet die ElectrumSV-Wallet (m/0/0, m/0/42, Wechselgeld m/1/3) = 6.666 sats', /3 used address|3 benutzte/.test(ebody) && /6[.,]666\s*sats/.test(ebody), ebody.slice(0, 500))
  await js('(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))};s("restoreName","E2E ESV");s("restorePw","e2e-recovery-pw-123");s("restorePw2","e2e-recovery-pw-123")})()')
  await sleep(300)
  await js('document.getElementById("btnRestore").click()'); await sleep(2500)
  const el = (await js('window.kallubi.listWallets("main")')).find((x) => x.name === 'E2E ESV')
  ok('r23: ElectrumSV-Wallet wiederhergestellt: Adresse = offizieller Vektor m/0/0 (1NNkttn1…)', el && el.address === '1NNkttn1YvVGdqBW4PR6zvc3Zx3H5owKRf', el)
  if (el) {
    await js('window.kallubi.unlockWallet({ id: "' + el.id + '", password: "e2e-recovery-pw-123", network: "main" })')
    const eb = await js('window.kallubi.getBalance({})').catch((e) => ({ err: String(e) }))
    const em = await js('window.kallubi.maxSend({ feeRate: "auto" })').catch((e) => ({ err: String(e) }))
    ok('r23: Saldo = alle 3 Electrum-Adressen, „Alles senden“ nimmt alle 3 Münzen', eb && Number(eb.sats) === EL_TOTAL && em && em.inputs === 3 && em.sats + em.fee === EL_TOTAL, { b: eb && eb.sats, m: em })
    await js('window.kallubi.logout()')
  }
  ok('Kein Netzwerkzugriff', netTries.length === 0, netTries)
  const failed = results.filter((x) => !x.pass)
  console.log('\nE2E-Recovery: ' + (results.length - failed.length) + ' bestanden, ' + failed.length + ' fehlgeschlagen')
  fs.rmSync(tmpHome, { recursive: true, force: true })
  app.exit(failed.length ? 1 : 0)
}
app.whenReady().then(() => run().catch((e) => { console.log('E2E-FEHLER', e && e.stack || e); app.exit(2) }))
setTimeout(() => { console.log('E2E-TIMEOUT'); app.exit(3) }, 180000)
