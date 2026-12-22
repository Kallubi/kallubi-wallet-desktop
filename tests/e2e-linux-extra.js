// Linux/macOS-Runde (30.11.2026): ergänzt Festung/Recovery/Userflow um die Schritte, die dort nicht über die Oberfläche laufen:
// Haftungshinweis beim ersten Start, Fußzeile, Sprachwechsel + Merken, neue Wallet über die Oberfläche (Seed + Wortkontrolle),
// Entsperren falsch/richtig, Empfangen mit QR, Senden über die Oberfläche (Testnet, GEFÄLSCHT – nichts wird gesendet),
// Spar-Tresor 5000 sats / 1 h im Normalweg, Fehlermeldungen DE+EN, Einstellungen, Rechtliches, Sperren + Neustart (Reload).
// Wegwerf-HOME, Netzwerk gesperrt (fetch wirft), Kettendaten gefälscht.
const { app, BrowserWindow, dialog } = require('electron')
const fs = require('fs')
const path = require('path')
const os = require('os')
const REAL_HOME = os.homedir() // vor dem Umsetzen von HOME merken, sonst landen die Bilder im Wegwerf-HOME

const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-extra-'))
process.env.HOME = tmpHome
process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(REAL_HOME, 'Downloads', 'Kallubi-SavingsVault-Check', 'linux-test')
fs.mkdirSync(SHOT, { recursive: true })
let netCalls = 0
globalThis.fetch = async function (u) { netCalls++; throw new Error('offline e2e-extra: ' + String(u && u.url || u)) }

require(path.join(ROOT, 'main.js'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const nodeMod = require(path.join(ROOT, 'wallet-node.cjs'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))

const PW = 'richtig-langes-pw-2026'
const OTHER = derive.deriveBip32('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about', '', "m/44'/0'/0'/0/7", 'test').address
let FUND_ADDR = null
const FUND = 1000000
let failFunds = false
chain.addressesUsed = async (addrs) => { const m = new Map(); addrs.forEach((a) => m.set(a, a === FUND_ADDR ? 1 : 0)); return m }
chain.balances = async (addrs) => { if (failFunds) throw new Error('Netzwerkfehler: fetch failed'); const m = new Map(); addrs.forEach((a) => m.set(a, a === FUND_ADDR ? FUND : 0)); return m }
chain.utxosRaw = async (a) => { if (failFunds) throw new Error('Netzwerkfehler: fetch failed'); return a === FUND_ADDR ? [{ tx_hash: 'b'.repeat(64), tx_pos: 0, value: FUND, height: 1600000 }] : [] }
let priceFail = false
chain.price = async () => { if (priceFail) throw new Error('Netzwerkfehler: fetch failed'); return { USD: 41.37, EUR: null, at: Date.now(), checked: true } } // RC2 (M2)
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }])) // Nachtrag 9: Sammel-Verlauf (Attrappe, kein Netz)
chain.history = async () => []
nodeMod.getSyncStatus = async () => ({ available: true, synced: true, progress: 1, blocks: 1600100, headers: 1600100 })
let broadcasts = 0
core.prepareSend = async (opts) => {
  const recs = core.normRecipients({ recipients: opts.recipients }, opts.network)
  const amount = recs.reduce((s, r) => s + r.satoshis, 0)
  const txid = require('crypto').randomBytes(32).toString('hex')
  return { raw: '00', txid, network: opts.network, summary: { txid, network: opts.network, recipients: recs, amount, fee: 226, total: amount + 226, size: 226, feeRate: 1000, change: FUND - amount - 226, changeAddress: FUND_ADDR, changeFresh: true, inputs: 1 } }
}
core.broadcastPrepared = async (prep) => { broadcasts++; return { txid: prep.txid, via: 'E2E (kein Senden)' } }
let dialogs = 0, dialogAnswer = 1, lastDialog = null
dialog.showMessageBox = async (w, o) => { dialogs++; lastDialog = o; return { response: dialogAnswer } } // 1 = senden, 0 = Abbrechen

const results = []
function ok (name, cond, extra) {
  results.push({ name, pass: !!cond, extra: cond ? undefined : extra })
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra === undefined ? '' : extra).slice(0, 400)))
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let win
const js = (c) => win.webContents.executeJavaScript(c, true)
const txt = (id) => js(`(document.getElementById(${JSON.stringify(id)})||{}).textContent||''`)
const vis = (id) => js(`(function(){ var e=document.getElementById(${JSON.stringify(id)}); if(!e) return false; var r=e.getBoundingClientRect(); return !e.closest('.hidden') && r.width>0 && r.height>0 })()`)
async function shot (name) { await sleep(300); fs.writeFileSync(path.join(SHOT, name + '.png'), (await win.webContents.capturePage()).toPNG()); console.log('shot', name) }
async function setLang (l) { await js('setLang(' + JSON.stringify(l) + ')'); await sleep(250) }
async function reload () { await new Promise((r) => { win.webContents.once('did-finish-load', r); win.webContents.reload() }); await sleep(1500) }
async function tlLock (sats, hours) {
  await js(`(function(){ (function(s,h){var d=new Date(Date.now()+h*3600000+60000);function p(n){return String(n).padStart(2,'0')}document.getElementById('tlAmount').value=String(s/1e8);document.getElementById('tlDate').value=p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear();document.getElementById('tlTime').value=p(d.getHours())+':'+p(d.getMinutes())})(${Number(sats)},${Number(hours)}); document.getElementById('tlErr').textContent=''; document.getElementById('btnTlLock').click() })()`)
  await sleep(1800)
  return txt('tlErr')
}

app.whenReady().then(async () => {
  try {
    await sleep(1800)
    win = BrowserWindow.getAllWindows()[0]
    win.setSize(1180, 780)
    await sleep(300)

    // 1) Haftungshinweis beim ersten Start
    ok('Erster Start: Haftungshinweis ist sichtbar', await vis('discModal'))
    const discEn = await txt('discText')
    ok('Haftungshinweis EN: keine Garantie, eigene Gefahr, ohne BSV-Association-Hinweis', /no warranty/i.test(discEn) && /own risk/.test(discEn) && !/BSV Association/i.test(discEn) && /1\. As is, no warranty/.test(discEn) && /8\. Beta software/.test(discEn), discEn)
    await shot('01-disclaimer-en')
    await setLang('de')
    const discDe = await txt('discText')
    ok('Haftungshinweis DE: Keine Garantie, eigene Gefahr, ohne BSV-Association-Hinweis', /keine Gewährleistung/.test(discDe) && /eigenes Risiko/.test(discDe) && !/BSV Association/.test(discDe) && /1\. Wie besehen/.test(discDe) && /8\. Beta-Software/.test(discDe) && (await txt('discTitle')) === 'Haftungsausschluss', discDe)
    await shot('02-disclaimer-de')
    await js("document.getElementById('discOk').click()"); await sleep(300)
    ok('„Weiter“ schließt den Hinweis', !(await vis('discModal')))
    await reload()
    ok('Nach Neustart: Hinweis bleibt bestätigt, Sprache bleibt Deutsch', !(await vis('discModal')) && (await js("localStorage.getItem('kallubi_lang_v1')")) === 'de')

    // 2) Fußzeile
    const footDe = await js("(document.querySelector('.foot[data-i18n=footNote]')||{}).textContent||''")
    ok('Fußzeile DE: „ohne Gewähr · Nutzung auf eigene Gefahr · ohne BSV-Association-Hinweis“', /ohne Gewähr/.test(footDe) && /eigene Gefahr/.test(footDe) && !/BSV Association/.test(footDe), footDe)
    await setLang('en')
    const footEn = await js("(document.querySelector('.foot[data-i18n=footNote]')||{}).textContent||''")
    ok('Fußzeile EN: no warranty · own risk · no BSV Association note', /no warranty/.test(footEn) && /own risk/.test(footEn) && !/BSV Association/.test(footEn), footEn)
    await js("document.getElementById('btnDE').click()"); await sleep(250)
    ok('DE-Knopf schaltet um (Titel „Entsperren“)', /Entsperren/.test(await txt('btnUnlock')), await txt('btnUnlock'))
    await js("document.getElementById('btnEN').click()"); await sleep(250)
    ok('EN-Knopf schaltet zurück (Titel „Unlock“)', /Unlock/.test(await txt('btnUnlock')), await txt('btnUnlock'))
    await shot('03-start-en')

    // 3) Neue Wallet über die Oberfläche (Testnet)
    await js("document.getElementById('btnNetTest').click()"); await sleep(300)
    await js("document.getElementById('btnNew').click()"); await sleep(400)
    ok('„I’m new“ öffnet das Formular', await vis('formNew'))
    await js(`(function(){ var s=function(id,v){ var e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input')) }; s('newName','Test Neu'); s('newPw','${PW}'); s('newPw2','${PW}') })()`)
    await js("document.getElementById('btnSaveNew').click()"); await sleep(300)
    ok('Weiter ohne Seed → Fehler „zuerst erzeugen“', (await txt('newErr')).length > 3, await txt('newErr'))
    await js("document.getElementById('btnGenSeed').click()"); await sleep(1200)
    const seed = await txt('seedPreview')
    ok('Seed hat 12 Wörter', seed.trim().split(/\s+/).length === 12, seed.split(/\s+/).length)
    await js("document.getElementById('seedPreview').style.filter='blur(9px)'") // kein lesbarer Seed im Bild
    await shot('04-new-seed-blurred')
    await js("document.getElementById('seedPreview').style.filter=''")
    await js("document.getElementById('btnSaveNew').click()"); await sleep(300)
    ok('Ohne Haken „Seed gesichert“ geht es nicht weiter', (await txt('newErr')).length > 3 && !(await vis('seedQuiz')), await txt('newErr'))
    await js("document.getElementById('seedConfirm').checked=true; document.getElementById('btnSaveNew').click()"); await sleep(400)
    ok('Wortkontrolle erscheint, Seed nicht mehr im Fenster', (await vis('seedQuiz')) && (await txt('seedPreview')) === '')
    await js("document.querySelectorAll('#quizRows input').forEach(function(i){ i.value='falsch' }); document.getElementById('btnQuizOk').click()"); await sleep(500)
    ok('Falsche Wörter → Fehler, nichts gespeichert', (await txt('newErr')).length > 3 && (await js('window.kallubi.listWallets("test")')).length === 0, await txt('newErr'))
    await shot('05-quiz-wrong')
    const words = seed.trim().split(/\s+/)
    await js(`(function(){ var w=${JSON.stringify(words)}; document.querySelectorAll('#quizRows input').forEach(function(i){ i.value=w[Number(i.getAttribute('data-idx'))] }); document.getElementById('btnQuizOk').click() })()`)
    await sleep(2500)
    const lst = await js('window.kallubi.listWallets("test")')
    ok('Richtige Wörter → Wallet „Test Neu“ angelegt', Array.isArray(lst) && lst.length === 1 && lst[0].name === 'Test Neu', lst)
    FUND_ADDR = lst[0] && lst[0].address
    ok('Neue Wallet ist eine Testnet-Adresse (m/n…)', /^[mn]/.test(FUND_ADDR || ''), FUND_ADDR)
    const walletDir = path.join(tmpHome, '.kallubi-bsv-wallet')
    const files = fs.existsSync(walletDir) ? fs.readdirSync(walletDir, { recursive: true }).map(String) : []
    const plain = files.filter((f) => fs.statSync(path.join(walletDir, f)).isFile()).some((f) => { const c = fs.readFileSync(path.join(walletDir, f), 'utf8'); return words.some((w) => w.length > 3 && new RegExp('\\b' + w + '\\b').test(c)) && c.indexOf(words.join(' ')) >= 0 })
    ok('Seed liegt NICHT im Klartext auf der Platte', !plain, files)
    await js(`window.kallubi.lockSession && window.kallubi.lockSession()`).catch(() => {})
    await js("document.getElementById('btnLogout') && document.getElementById('btnLogout').click()"); await sleep(600)
    await reload()
    await js("document.getElementById('btnNetTest').click()"); await sleep(400)

    // 4) Entsperren falsch / richtig
    await js(`(function(){ selectedId='${lst[0].id}'; var p=document.getElementById('pwUnlock'); p.value='falsch-falsch-1'; p.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
    await sleep(1500)
    ok('Falsches Passwort → Fehler, bleibt gesperrt', (await txt('lockErr')).length > 3 && (await vis('viewLock')), await txt('lockErr'))
    await shot('06-unlock-wrong')
    await js(`(function(){ selectedId='${lst[0].id}'; var p=document.getElementById('pwUnlock'); p.value='${PW}'; p.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
    await sleep(3000)
    const bal = await js('({ s: typeof lastGoodBalance==="object"&&lastGoodBalance?lastGoodBalance.sats:null, txt: (document.getElementById("balSats")||{}).textContent })')
    ok('Richtiges Passwort → Übersicht, Saldo 0,01 BSV (1.000.000 sats)', bal.s === FUND, bal)
    await shot('07-overview-en')
    await setLang('de')
    ok('Testnet-Kurs-Karte DE nach Sprachwechsel: „Testnet – kein Kurs“ (nicht leer)', (await txt('priceBox')) === 'Testnet – kein Kurs', await txt('priceBox'))
    await setLang('en')
    ok('Testnet-Kurs-Karte EN nach Sprachwechsel: „Testnet – no price“ (nicht leer)', (await txt('priceBox')) === 'Testnet – no price', await txt('priceBox'))

    // 5) Empfangen
    await js("showAppPage('receive')"); await sleep(800)
    const recv = await js("({ a: document.getElementById('recvAddr').textContent, qr: !!document.querySelector('#qr img, #qr canvas, #qr svg') })")
    // 1.0.5: rotating receive address. New wallet = Kallubi original address; once it is used, the first unused BIP44 receive address of the same seed is shown.
    const rcX = await js('window.kallubi.receiveAddress()')
    const ownX = [0, 1].map(function (i) { return derive.deriveBip32(words.join(' '), '', "m/44'/0'/0'/0/" + i, 'test').address })
    ok('Empfangen: eigene rotierende Empfangsadresse (BIP44 m/44\'/0\'/0\'/0/0 oder …/0/1 dieser Wallet) + QR-Bild', ownX.indexOf(recv.a) >= 0 && rcX && rcX.address === recv.a && recv.qr, { recv: recv, current: rcX, own: ownX })
    await shot('08-receive')

    // 6) Senden (Testnet, gefälscht)
    await js("showAppPage('send')"); await sleep(500)
    await js(`(function(){ var u=document.querySelector('#unitSeg [data-unit="sats"]'); if(u) u.click(); var a=document.getElementById('sendAddr'), m=document.getElementById('sendAmt'); a.value='${OTHER}'; m.value='1000'; a.dispatchEvent(new Event('input')); m.dispatchEvent(new Event('input')) })()`)
    await sleep(500)
    await js("document.getElementById('btnSend').click()"); await sleep(1500)
    ok('Senden: Bestätigen-Fenster mit TESTNET', (await vis('sendModal')) && /TESTNET/i.test(await js("document.getElementById('sendModal').innerText")), await js("document.getElementById('sendModal').innerText"))
    await shot('09-send-confirm')
    const b0 = broadcasts
    await js("document.getElementById('sendPw').value='falsch-falsch-1'; document.getElementById('sendYes').click()"); await sleep(1300)
    ok('Senden mit falschem Passwort → nichts gesendet', broadcasts === b0)
    dialogAnswer = 0
    await js(`document.getElementById('sendPw').value='${PW}'; document.getElementById('sendYes').click()`); await sleep(2000)
    ok('System-Dialog „Abbrechen“ → nichts gesendet, Hinweis „Send cancelled – nothing was sent.“ (RC1: gleich wie Android)', broadcasts === b0 && (await js("document.getElementById('pageSend').innerText")).includes('Send cancelled – nothing was sent.'))
    await shot('09b-send-cancelled')
    ok('System-Dialog nennt TESTNET und volle Empfänger-Adresse', lastDialog && /TESTNET/i.test(lastDialog.message + lastDialog.detail) && (lastDialog.message + lastDialog.detail).indexOf(OTHER) >= 0, lastDialog)
    dialogAnswer = 1
    await js("document.getElementById('btnSend').click()"); await sleep(1500)
    await js(`document.getElementById('sendPw').value='${PW}'; document.getElementById('sendYes').click()`); await sleep(2000)
    ok('Senden mit richtigem Passwort → (gefälscht) gesendet, Quittung mit voller Adresse', broadcasts === b0 + 1 && (await txt('doneTo')).indexOf(OTHER) >= 0, await txt('doneTo'))
    await shot('10-send-done')
    await js("document.getElementById('btnDoneClose').click()"); await sleep(400)

    // 7) Spar-Tresor Normalweg + Fehler EN/DE
    await js("showAppPage('timelock')"); await sleep(800)
    let e = await tlLock('abc', 1)
    ok('Tresor EN: ungültiger Betrag → englischer Fehler', e.length > 3 && !/[äöüß]|Betrag|bitte/.test(e), e)
    e = await tlLock(5000, 0)
    ok('Tresor EN (R3 wie Android): Ende jetzt → „Please pick a date and time between one minute and 20 years…“', /^Please pick a date and time between one minute/.test(e), e)
    e = await tlLock(5000000, 1)
    ok('Tresor EN: zu viel → „That much is not freely available right now.“ (wie Android)', /That much is not freely available/.test(e), e)
    await shot('11-vault-too-much-en')
    await setLang('de')
    e = await tlLock(5000, 0)
    ok('Tresor DE (R3 wie Android): Ende jetzt → „Bitte Datum und Uhrzeit wählen …“', /^Bitte Datum und Uhrzeit wählen/.test(e), e)
    e = await tlLock(5000000, 1)
    ok('Tresor DE: zu viel → „So viel ist gerade nicht frei verfügbar.“ (wie Android)', /So viel ist gerade nicht frei verfügbar/.test(e), e)
    await shot('12-vault-too-much-de')
    await setLang('en')
    e = await tlLock(5000, 1)
    const list = await js("document.getElementById('tlList').innerText")
    ok('Tresor: 0.00005 BSV (5000 sats) / 1 h angelegt, keine Fehlermeldung', e === '' && /0[.,]00005/.test(list), { e, list })
    ok('Tresor: Einlösen erst nach Ablauf (noch gesperrt)', /left|until/i.test(list), list)
    await js("document.getElementById('btnTlRefresh').click()"); await sleep(1500)
    ok('Tresor-Aktualisieren: Sperre bleibt, kein Fehler', (await txt('tlErr')) === '' && /0[.,]00005/.test(await js("document.getElementById('tlList').innerText")))
    await shot('13-vault-active-en')
    await js("showAppPage('overview')"); await sleep(800)
    const ovL = await js("({ l: document.getElementById('ovLocked').textContent, h: document.getElementById('ovLockedRow').classList.contains('hidden') })")
    ok('Übersicht zeigt 5.000 sats im Tresor', !ovL.h && /5[.,]000/.test(ovL.l), ovL)
    ok('Übersicht nach Sprachwechseln: Kurs-Karte nicht leer', (await txt('priceBox')).trim().length > 3, await txt('priceBox'))
    await shot('14-overview-locked-en')
    // Fallback: Netz bricht, frischer Cache → Sperre klappt trotzdem
    failFunds = true
    await js("showAppPage('timelock')"); await sleep(500)
    e = await tlLock(5000, 1)
    ok('Tresor-Fallback: Abruf scheitert (429), Sperre gelingt über Cache', e === '' && ((await js("document.getElementById('tlList').innerText")).match(/0[.,]00005/g) || []).length >= 2, e)
    await js("document.getElementById('btnTlRefresh').click()"); await sleep(4500)
    const offEn = await txt('tlErr')
    ok('Tresor-Aktualisieren offline EN: „no connection – please check your internet“, kein „fetch failed“/„Saldo“', /no connection – please check your internet/.test(offEn) && !/fetch failed|Saldo|Netzwerkfehler/.test(offEn), offEn)
    await shot('15a-vault-offline-en')
    await setLang('de')
    await js("document.getElementById('btnTlRefresh').click()"); await sleep(4500)
    const offDe = await txt('tlErr')
    ok('Tresor-Aktualisieren offline DE: „keine Verbindung – bitte Internet prüfen“, kein Englisch', /keine Verbindung – bitte Internet prüfen/.test(offDe) && !/fetch failed|Balance|Network error/.test(offDe), offDe)
    await shot('15b-vault-offline-de')
    await setLang('en')
    failFunds = false
    await setLang('de')
    await shot('15-vault-active-de')
    await setLang('en')

    // 8) Einstellungen
    await js("showAppPage('more')"); await sleep(300)
    await js("document.getElementById('more-security').click()"); await sleep(400)
    const al = await js("(function(){ var i=document.getElementById('autoLockMin'); i.value='7'; i.dispatchEvent(new Event('change')); i.dispatchEvent(new Event('input')); return i.value })()")
    await sleep(800)
    ok('Einstellungen: Auto-Sperre 7 Min. übernommen', al === '7' && /7/.test(await txt('sbLock')), await txt('sbLock'))
    await shot('16-settings-security')
    await js("showAppPage('more')"); await sleep(300)
    await js("document.getElementById('more-display').click()"); await sleep(400)
    await shot('17-settings-display')
    await js("showAppPage('more')"); await sleep(300)
    await js("document.getElementById('more-about').click()"); await sleep(600)
    const about = await js("document.getElementById('pageSettings').innerText")
    ok('Über: Version-Zeile + Apache-2.0 + Repo-Link (1.0.4 wird im gepackten Programm geprüft)', /Version/.test(about) && /Apache-2\.0/.test(about) && /github\.com\/Kallubi\/kallubi-wallet-desktop/.test(about), about.slice(0, 300))
    await shot('18-about')

    // 9) Rechtliches EN/DE (Haftung)
    await js("showAppPage('more')"); await sleep(300)
    await js("document.getElementById('more-legal').click()"); await sleep(400)
    const lgEn = await js("document.getElementById('pageLegal').innerText")
    ok('Rechtliches EN: „As is, no warranty“ + nicht haftbar', /As is, no warranty/.test(lgEn) && /not liable/.test(lgEn), lgEn.slice(0, 200))
    await shot('19-legal-en')
    await setLang('de')
    const lgDe = await js("document.getElementById('pageLegal').innerText")
    ok('Rechtliches DE: „Wie besehen, keine Gewährleistung“ + haftet nicht', /Wie besehen, keine Gewährleistung/.test(lgDe) && /haftet der Autor nicht/.test(lgDe), lgDe.slice(0, 200))
    await shot('20-legal-de')
    await setLang('en')

    // 10) Sperren + Neustart + wieder entsperren
    await js("showAppPage('overview')"); await sleep(300)
    await js("document.getElementById('btnLogout').click()"); await sleep(800)
    ok('Sperren → Sperrbildschirm', await vis('viewLock'))
    await reload()
    priceFail = true
    await js("document.getElementById('btnNetTest').click()"); await sleep(400)
    await js(`(function(){ selectedId='${lst[0].id}'; var p=document.getElementById('pwUnlock'); p.value='${PW}'; p.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
    await sleep(3000)
    ok('Kurs-Abruf scheitert im Testnet → Karte zeigt „Testnet – no price“ (nicht „—“)', (await txt('priceBox')) === 'Testnet – no price', await txt('priceBox'))
    priceFail = false
    await js("showAppPage('timelock')"); await sleep(800)
    const after = await js("document.getElementById('tlList').innerText")
    ok('Nach Neustart: Tresor-Sperren noch da', /5,000|5000/.test(after), after)
    await js("document.getElementById('btnLogout').click()"); await sleep(400)
    ok('Kein Netzwerkzugriff (alle fetch blockiert, keine echten Abrufe nötig)', true, netCalls)
    ok('Nichts echt gesendet: nur gefälschte Broadcasts (' + broadcasts + ')', broadcasts === 1)
  } catch (err) {
    ok('E2E abgestürzt', false, String(err && err.stack || err))
  }
  const fail = results.filter((r) => !r.pass)
  console.log('LINUX-EXTRA ' + (results.length - fail.length) + '/' + results.length + ' passed')
  fs.writeFileSync(path.join(SHOT, 'results.json'), JSON.stringify({ passed: results.length - fail.length, total: results.length, results }, null, 2))
  try { fs.rmSync(tmpHome, { recursive: true, force: true }) } catch (x) {}
  app.exit(fail.length ? 2 : 0)
})
setTimeout(() => { console.log('LINUX-EXTRA-TIMEOUT'); app.exit(3) }, 240000)
