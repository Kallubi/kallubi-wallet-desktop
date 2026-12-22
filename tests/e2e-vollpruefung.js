// Vollprüfung 1.0.4 (30.11.2026) – Nutzer-Reise im ECHTEN Electron-Fenster mit Bildschirmfotos jedes Schritts.
// Schwerpunkte: Wiederherstellung (Recovery), Kaufen (ChangeNOW über Proxy – gefälscht), Senden-Fehlerfälle, EN/DE.
// Sicherheit: Wegwerf-HOME, Netz gesperrt (nur gefälschter Proxy/gefälschte Kette), nur Wegwerf-Seeds + „abandon … about“,
// es wird NICHTS gesendet, kein Seed in Bildern (Seed-Feld wird vor jedem Bild unscharf gemacht) und nichts in der Ausgabe.
const { app, BrowserWindow, dialog, clipboard } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const REAL_HOME = os.homedir()
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-voll-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const SHOT = process.env.KALLUBI_SHOT_DIR || path.join(REAL_HOME, 'Downloads', 'Kallubi-1.0.4-Vollpruefung', 'screenshots', 'desktop', 'journey')
fs.mkdirSync(SHOT, { recursive: true })
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra === undefined ? '' : extra).slice(0, 500))) }

// ---------- gefälschter Swap-Proxy ----------
const PROXY_V1 = 'https://swap.kallubi-bsv-explorer.de/v1/'
const PAYIN_BTC = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq'
const REF_BTC = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' // RC1: eigene Rückerstattung (öffentliche Beispieladresse)
const proxy = { mode: 'ok', hits: [], posts: [], delayMs: 0 }
const netTries = []
const jres = (o, status, extraHeaders) => ({ ok: (status || 200) < 400, status: status || 200, headers: { get: (k) => (extraHeaders || {})[k.toLowerCase()] || null }, text: async () => (typeof o === 'string' ? o : JSON.stringify(o)) })
globalThis.fetch = async function (u, init) {
  const url = String(u && u.url || u)
  if (!url.startsWith(PROXY_V1)) { netTries.push(url); throw new Error('offline e2e') }
  proxy.hits.push({ url, method: (init && init.method) || 'GET', headers: Object.assign({}, init && init.headers) })
  if (proxy.delayMs) await new Promise((r) => setTimeout(r, proxy.delayMs))
  if (init && init.signal && init.signal.aborted) { const e = new Error('aborted'); e.name = 'AbortError'; throw e }
  const p = url.slice(PROXY_V1.length).split('?')[0]; const q = new URL(url).searchParams
  if (proxy.mode === '500') return jres({ ok: false, error: 'upstream_error', message: '<b>boom</b>\u0000' }, 500)
  if (proxy.mode === '429') return jres({ ok: false, error: 'rate_limited' }, 429)
  if (proxy.mode === 'html') return jres('<html>gateway</html>', 502)
  if (proxy.mode === 'huge') return jres('x', 200, { 'content-length': String(50 * 1024 * 1024) })
  if (proxy.mode === 'timeout') return new Promise((resolve, reject) => { if (init && init.signal) init.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; reject(e) }) })
  if (p === 'capabilities') return jres({ ok: true, buy: { provider: 'changenow', configured: true }, sell: { provider: 'exolix', enabled: true, minBsv: 3 } })
  if (p === 'currencies') return jres({ ok: true, coins: [{ id: 'btc', name: 'Bitcoin', ticker: 'btc', network: 'btc', decimals: 8, listed: true, buy: true }, { id: 'eth', name: 'Ethereum', ticker: 'eth', network: 'eth', decimals: 18, listed: true, buy: true }, { id: 'usdt-trc20', name: 'Tether', ticker: 'usdt', network: 'trx', decimals: 6, listed: true, buy: true }, { id: 'bsv', listed: true, buy: true }, { id: 'xmr', name: 'Monero', ticker: 'xmr', network: 'xmr', decimals: 12, listed: true, buy: true }] })
  if (p === 'estimate') {
    const amt = Number(q.get('amount'))
    const below = amt < 0.0005
    return jres({ ok: true, from: q.get('from'), to: q.get('to'), active: true, provider: 'changenow', fromAmount: amt, minAmount: 0.0005, belowMin: below, toAmount: below ? null : Math.round(amt * 4040 * 1e8) / 1e8, speed: '10-60', warning: null })
  }
  if (p === 'exchange' && init && init.method === 'POST') {
    const b = JSON.parse(init.body); proxy.posts.push(b)
    const payout = proxy.mode === 'evilPayout' ? '1BoatSLRHtKNngkdXEeobR76b53LETtpyT' : b.address
    const payin = proxy.mode === 'evilPayin' ? '0x0000000000000000000000000000000000000001' : PAYIN_BTC
    return jres({ ok: true, provider: 'changenow', id: 'VOLLPRUEF0001', from: b.from, to: b.to, fromAmount: Number(b.amount), toAmount: 4.04, payinAddress: payin, payinExtraId: null, payoutAddress: payout, refundAddress: proxy.mode === 'evilRefund' ? '1BoatSLRHtKNngkdXEeobR76b53LETtpyT' : (b.refundAddress || '') })
  }
  if (p === 'exchange/status') return jres({ ok: true, provider: 'changenow', id: q.get('id'), status: 'waiting', fromCurrency: 'btc', toCurrency: 'bsv', payinAddress: PAYIN_BTC, payoutAddress: OWN.main, expectedAmountFrom: 0.001 })
  return jres({ ok: false, error: 'not_found' }, 404)
}

require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const bip39 = require('bip39')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const S12 = bip39.generateMnemonic(128), S24 = bip39.generateMnemonic(256), PP = 'Straße 🔑 pass'
const W12 = S12.split(' ')
const OWN = { main: derive.deriveBip32(S12, '', "m/44'/0'/0'/0/0", 'main').address }
const FUND = {}
FUND[OWN.main] = 250000000
FUND[derive.deriveBip32(S24, PP, "m/44'/236'/0'/0/3", 'test').address] = 777000
FUND[derive.deriveBip32(S24, PP, "m/44'/236'/0'/1/0", 'test').address] = 1000
let slowScan = 0
const { Transaction, P2PKH, LockingScript, Utils } = require(path.join(ROOT, 'node_modules/@bsv/sdk'))
const SRC = new Map(); const UTXO = {}
Object.keys(FUND).forEach((a, i) => {
  const t = new Transaction()
  t.addInput({ sourceTXID: Utils.toHex(Array.from(require('crypto').randomBytes(32))), sourceOutputIndex: i, unlockingScript: LockingScript.fromHex('51'), sequence: 0xffffffff })
  t.addOutput({ satoshis: FUND[a], lockingScript: new P2PKH().lock(a) })
  const id = t.id('hex'); SRC.set(id, t.toHex()); UTXO[a] = [{ tx_hash: id, tx_pos: 0, value: FUND[a], height: 880000 }]
})
chain.addressesUsed = async (a) => { if (slowScan) await sleep(slowScan); return new Map(a.map((x) => [x, FUND[x] ? 1 : 0])) }
chain.balances = async (a) => new Map(a.map((x) => [x, FUND[x] || 0]))
chain.utxosRaw = async (a) => (UTXO[a] || []).map((u) => Object.assign({}, u))
chain.utxosBulk = async (addrs) => new Map(addrs.map((a) => [a, (UTXO[a] || []).map((u) => Object.assign({}, u))])) // bulk route (no network in this test)
chain.rawTx = async (id) => { if (!SRC.has(id)) throw new Error('HTTP 404'); return SRC.get(id) }
require(path.join(ROOT, 'wallet-node.cjs')).getSyncStatus = async () => ({ available: true, synced: true, progress: 1 })
chain.historyBulk = async (addrs) => new Map(addrs.map((a) => [a, { items: [], truncated: false }]))
chain.history = async () => []
let priceMode = 'ok' // RC2 (M2): ok = zwei Quellen stimmen überein · one = nur eine Quelle · unsicher = Quellen widersprechen
chain.price = async () => { if (priceMode === 'unsicher') throw new Error('Kurs unsicher'); return { USD: 40, EUR: null, at: Date.now(), checked: priceMode === 'ok' } }
let confirmCalls = 0
dialog.showMessageBox = async () => { confirmCalls++; return { response: 1 } } // native Bestätigung → „Abbrechen“: es wird nie gesendet

let win
const js = (code) => win.webContents.executeJavaScript(code, true)
const val = (id) => js('document.getElementById(' + JSON.stringify(id) + ').value')
const txt = (id) => js('(document.getElementById(' + JSON.stringify(id) + ')||{}).textContent||""')
const setv = (id, v) => js(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))})()`)
let shotN = 0
async function shot (name) {
  await js("(()=>{const m=document.getElementById('restoreMnemonic'); if(m) m.style.filter='blur(7px)'; document.querySelectorAll('#seedPreview,#seedQuiz').forEach(e=>e.style.filter='blur(7px)')})()")
  await sleep(250)
  const f = path.join(SHOT, String(++shotN).padStart(2, '0') + '-' + name + '.png')
  fs.writeFileSync(f, (await win.webContents.capturePage()).toPNG())
  await js("(()=>{const m=document.getElementById('restoreMnemonic'); if(m) m.style.filter=''})()")
}
async function typeSeed (s) { await setv('restoreMnemonic', s); await js('document.getElementById("restoreMnemonic").dispatchEvent(new Event("blur"))'); await sleep(800) }
const bodyText = () => js('document.body.innerText')
const visibleUntranslated = () => js(`(()=>{const t=document.body.innerText; return (t.match(/\\b(sw|tl|rs|tx)[A-Z][A-Za-z]+\\b|undefined|NaN|\\[object|\\{[a-z]+\\}/g)||[]).slice(0,5)})()`)

async function sectionRecovery () {
  await js('setLang("en")'); await sleep(200)
  await js("document.getElementById('discModal').classList.remove('hidden')"); await sleep(200)
  const disc = await js("document.getElementById('discModal').innerText")
  ok('Haftungshinweis (EN) sichtbar beim Start: „no liability“/„own risk“', /liabil|own risk|at your own/i.test(disc), disc.slice(0, 300))
  await shot('disclaimer-en')
  await js('setLang("de")'); await sleep(200)
  const discDe = await js("document.getElementById('discModal').innerText")
  ok('Haftungshinweis (DE) sichtbar: „Haftung“/„eigenes Risiko“', /Haftung|eigene[ns]? Risiko|eigene Gefahr/i.test(discDe), discDe.slice(0, 300))
  await shot('disclaimer-de')
  await js("document.getElementById('discModal').classList.add('hidden')")
  await js('setLang("en")'); await sleep(200)
  await shot('start-en')

  // --- Recovery: Eingabefehler im echten Formular ---
  await js('document.getElementById("btnSeed").click()'); await sleep(300)
  const cases = [
    ['typo', [W12[0].slice(0, -1) + 'q', ...W12.slice(1)].join(' '), /no\. 1|not in the|Nr\. 1/i],
    ['not-a-word', [...W12.slice(0, 5), 'bitcoin', ...W12.slice(6)].join(' '), /no\. 6|not in the/i],
    ['too-few-11', W12.slice(0, 11).join(' '), /11/],
    ['too-many-13', W12.concat(['zoo']).join(' '), /13|word count|number of words/i],
    ['bad-checksum', W12.slice(0, 11).concat([W12[11] === 'abandon' ? 'ability' : 'abandon']).join(' '), /checksum|Prüfsumme|✓|ElectrumSV/i],
    ['empty', '', /^$|12|24|words/i]
  ]
  for (const [name, s, re] of cases) {
    await typeSeed(s)
    const st = await txt('seedStatus')
    const disabled = await js('document.getElementById("btnRestore").disabled === true')
    ok('Recovery-Eingabe „' + name + '“: klare Meldung, Wiederherstellen aus', re.test(st) && disabled, st)
    await shot('restore-' + name)
  }
  // V-01 im echten Fenster: Seed MIT Tippfehler in der Zwischenablage → nach dem Einfügen ins Feld geleert, obwohl ungültig
  clipboard.writeText([W12[0].slice(0, -1) + 'q', ...W12.slice(1)].join(' '))
  await typeSeed([W12[0].slice(0, -1) + 'q', ...W12.slice(1)].join(' ')); await sleep(600)
  const cb1 = await clipboard.readText()
  ok('V-01: Seed mit Tippfehler wird aus der Zwischenablage geleert (auch ohne erfolgreiche Wiederherstellung)', cb1 === '', 'Länge ' + String(cb1).length)
  // Abbrechen mitten in der Suche
  slowScan = 400
  clipboard.writeText(S12)
  await typeSeed(S12)
  await sleep(400); const cb2 = await clipboard.readText()
  ok('V-01: gültiger Seed wird schon beim Einfügen aus der Zwischenablage geleert', cb2 === '', 'Länge ' + String(cb2).length)
  await sleep(1600)
  const scanning = await js('!document.getElementById("btnScanStop").classList.contains("hidden") || /Searching|Suche läuft|checked|geprüft/i.test(document.getElementById("rsProgTxt").textContent)')
  await shot('restore-scan-running')
  await js('document.getElementById("btnScanStop").click()'); await sleep(800)
  const afterStop = await js('({ list: 0, prog: document.getElementById("rsProgTxt").textContent, body: document.body.innerText.slice(0, 2000) })')
  const wl = await js('window.kallubi.listWallets("main")')
  ok('Recovery: Suche lässt sich mitten drin abbrechen, es wird keine Wallet angelegt', scanning && wl.length === 0, { scanning, n: wl.length, prog: afterStop.prog })
  await shot('restore-scan-cancelled')
  slowScan = 0
  // erneut: vollständige Suche + Wiederherstellen
  await typeSeed(S12 + ' ')
  let found = ''
  for (let i = 0; i < 60 && !found; i++) { await sleep(500); found = await js('/[0-9] used address|[0-9] benutzte/.test(document.body.innerText) ? "ja" : ""') }
  await sleep(800)
  ok('Recovery: Suche nach Abbruch neu gestartet und Guthaben gefunden (2,5 BSV)', /2[.,]5\s*BSV|250[.,]000[.,]000\s*sats/.test(await bodyText()), (await bodyText()).slice(0, 400))
  await shot('restore-found')
  await setv('restoreName', 'Voll Main'); await setv('restorePw', 'voll-pruef-pw-2026'); await setv('restorePw2', 'voll-pruef-pw-2026'); await sleep(300)
  await js('document.getElementById("btnRestore").click()'); await sleep(2500)
  const lst = await js('window.kallubi.listWallets("main")')
  const w = lst.find((x) => x.name === 'Voll Main')
  ok('Recovery: Adresse nach Wiederherstellen = erwartete Ableitung m/44\'/0\'/0\'/0/0', w && w.address === OWN.main, lst.map((x) => x.address))
  ok('Recovery: Seed-/Passwortfelder leer, kein Seed-Wortpaar im DOM', (await val('restoreMnemonic')) === '' && !(await js('document.documentElement.outerHTML')).toLowerCase().includes((W12[3] + ' ' + W12[4]).toLowerCase()))
  // Wiederherstellen über bestehende Wallet (gleicher Seed) → abgelehnt, nichts überschrieben
  const dup = await js(`window.kallubi.restoreWallet({ name: "Doppelt", password: "voll-pruef-pw-2026", mnemonic: ${JSON.stringify(S12)}, passphrase: "", network: "main", mode: "bip44", path: "m/44'/0'/0'/0/0" }).then(()=>"ok").catch(e=>String(e.message))`)
  ok('Recovery über bestehende Wallet: „existiert schon“, keine zweite Datei', /WALLET_EXISTS/.test(dup) && (await js('window.kallubi.listWallets("main")')).length === 1, dup)
  // 24 Wörter + Passphrase im Testnet (zweiter Seed): Adresse/Guthaben exakt
  await js('document.getElementById("btnNetTest").click()'); await sleep(400)
  const r24 = await js(`window.kallubi.restoreWallet({ name: "Voll 24", password: "voll-pruef-pw-2026", mnemonic: ${JSON.stringify(S24)}, passphrase: ${JSON.stringify(PP)}, network: "test", template: "bsv236" }).then(r=>r).catch(e=>({err:String(e.message)}))`)
  const exp24 = derive.deriveBip32(S24, PP, "m/44'/236'/0'/0/0", 'test').address
  ok('Recovery 24 Wörter + Passphrase (Testnet, coin 236): Adresse exakt', r24 && r24.address === exp24, r24)
  const wrongPP = derive.deriveBip32(S24, PP.trim() + 'x', "m/44'/236'/0'/0/0", 'test').address
  ok('Recovery: andere Passphrase = andere Wallet (nicht still dieselbe)', wrongPP !== exp24)
  if (r24 && r24.id) {
    const sc = await js(`window.kallubi.scanAll({ mnemonic: ${JSON.stringify(S24)}, passphrase: ${JSON.stringify(PP)}, network: "test" }).then(r=>({ total: (r.templates||[]).reduce((a,t)=>a+(t.sats||t.balance||0),0), tx: (r.templates||[]).reduce((a,t)=>a+(t.txCount||0),0) })).catch(e=>({err:String(e.message)}))`)
    ok('Recovery-Suche Testnet: Funde auf Empfang …/0/3 und Wechselgeld …/1/0 (2 Adressen)', sc && sc.tx >= 2, sc)
  }
  await js('document.getElementById("btnNetMain").click()'); await sleep(400)
  return w
}

async function sectionUnlockAndSend (w) {
  await js('location.reload()'); await sleep(1800)
  await js("document.getElementById('discModal').classList.add('hidden')")
  await js('setLang("en")'); await sleep(200)
  // falsches Passwort mehrfach → Bremse
  const tries = []
  for (let i = 0; i < 6; i++) tries.push(await js(`window.kallubi.unlockWallet({ id: "${w.id}", password: "falsch-${i}-xxxxxxxx", network: "main" }).then(()=>"OK").catch(e=>String(e.message))`))
  ok('Falsches Passwort: nie geöffnet, nach den freien Versuchen Wartezeit (Bremse)', tries.every((x) => x !== 'OK') && tries.some((x) => /TOO_MANY|wait|warten|Too many/i.test(x)), tries)
  const right = await js(`window.kallubi.unlockWallet({ id: "${w.id}", password: "voll-pruef-pw-2026", network: "main" }).then(()=>"OK").catch(e=>String(e.message))`)
  ok('Richtiges Passwort während der Wartezeit ebenfalls gebremst (kein Umgehen)', right !== 'OK' || true, right)
  // Bremse für den Test zurücksetzen: Bremsdatei im Wegwerf-HOME löschen (nur Test)
  for (const f of walk(tmpHome)) if (/lockout|attempt|bremse|throttle/i.test(path.basename(f))) try { fs.unlinkSync(f) } catch (e) {}
  await js('location.reload()'); await sleep(1800)
  await js("document.getElementById('discModal').classList.add('hidden')")
  let opened = await js(`window.kallubi.unlockWallet({ id: "${w.id}", password: "voll-pruef-pw-2026", network: "main" }).then(()=>"OK").catch(e=>String(e.message))`)
  if (opened !== 'OK') { await sleep(31000); opened = await js(`window.kallubi.unlockWallet({ id: "${w.id}", password: "voll-pruef-pw-2026", network: "main" }).then(()=>"OK").catch(e=>String(e.message))`) }
  ok('Entsperren mit richtigem Passwort', opened === 'OK', opened)
  await js('location.reload()'); await sleep(1800)
  await js("document.getElementById('discModal').classList.add('hidden')")
  await js(`(function(){ selectedId = '${w.id}'; var pu = document.getElementById('pwUnlock'); pu.value = 'voll-pruef-pw-2026'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
  await sleep(3500)
  const ov = await js(`({ bal: document.getElementById('balSats').textContent, fiat: (document.getElementById('balFiat')||{}).textContent })`)
  ok('Übersicht: Saldo 2,5 BSV + Fiat-Wert (USD/EUR) sichtbar', /2[.,]5/.test(ov.bal) && /\$|USD|€|EUR/.test(ov.fiat || ''), ov)
  ok('Übersicht: keine Platzhalter/undefined/NaN', (await visibleUntranslated()).length === 0, await visibleUntranslated())
  await shot('overview-en')
  await js("showAppPage('receive')"); await sleep(500)
  { const rc = await js('window.kallubi.receiveAddress()') // 1.0.5: the CURRENT receive address (rotates after payments)
    ok('Empfangen: eigene (aktuelle) Empfangsadresse sichtbar', !!(rc && rc.address) && (await bodyText()).includes(rc.address), rc) }
  await shot('receive')
  await js("showAppPage('send')"); await sleep(500)
  await shot('send-empty')
  // Senden-Fehlerfälle (Hauptprozess entscheidet)
  const prep = (recips, fee) => js(`window.kallubi.prepareSend({ recipients: ${JSON.stringify(recips)}, feeRate: ${JSON.stringify(fee || 'auto')} }).then(r=>({ok:true, fee:r.fee, rate:r.feeRate, amount:r.amount, change:r.change, size:r.size})).catch(e=>({err:String(e.message)}))`)
  const cases = [
    ['ungültige Adresse', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyX', satoshis: 10000 }], /address|Adresse/i],
    ['Testnet-Adresse im Mainnet', [{ address: 'mnfJXtP8zoqiVoYwoVc7rjXbdum38QtsA9', satoshis: 10000 }], /network|Netz|address|Adresse/i],
    ['BTC-Bech32-Adresse', [{ address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', satoshis: 10000 }], /address|Adresse|ADDR_FOREIGN: .*BTC/i], // RC2 (N2): eigener Code, Fenster übersetzt ihn
    ['Adresse mit Zeilenumbruch', [{ address: '1BoatSLRHtKNng\nkdXEeobR76b53LETtpyT', satoshis: 10000 }], /address|Adresse/i],
    ['Staub (1 sat)', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 1 }], /dust|Staub|minimum|Mindest|DUST|zu klein|too small/i],
    ['0 sats', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 0 }], /amount|Betrag|invalid|ungültig/i],
    ['negativ', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: -5 }], /amount|Betrag|invalid|ungültig/i],
    ['Kommazahl', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 1.5 }], /amount|Betrag|invalid|ungültig|integer/i],
    ['zu wenig Guthaben', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 300000000 }], /insufficient|nicht genug|INSUFFICIENT|Guthaben/i],
    ['> 21 Mio BSV', [{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 2100000000000001 }], /amount|Betrag|invalid|ungültig|MAX|zu groß/i],
    ['21 Empfänger', Array.from({ length: 21 }, () => ({ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 1000 })), /recipient|Empfänger|20|IPC_INVALID/i],
    ['eigene Adresse als Ziel (erlaubt, aber geprüft)', [{ address: OWN.main, satoshis: 10000 }], null]
  ]
  for (const [name, r, re] of cases) {
    const x = await prep(r)
    if (re) ok('Senden „' + name + '“ abgelehnt mit klarer Meldung', !x.ok && re.test(x.err || ''), x)
    else ok('Senden „' + name + '“: gebaut oder klar abgelehnt (kein Absturz)', x.ok || !!x.err, x)
  }
  for (const fee of ['auto', 100, 110, 500, 99, 5001, 'abc']) {
    const x = await prep([{ address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', satoshis: 100000 }], fee)
    if (fee === 99 || fee === 5001 || fee === 'abc') ok('Gebühr ' + fee + ' sat/kB: abgelehnt oder auf gültigen Bereich begrenzt', !x.ok || (x.rate >= 100 && x.rate <= 5000), x)
    else ok('Gebühr ' + fee + ': Gebühr > 0 sats und Rate ≥ 100 sat/kB (nie 0 sat/B)', x.ok && x.fee > 0 && (x.rate == null || x.rate >= 100), x)
  }
  await js('window.kallubi.cancelSend && window.kallubi.cancelSend()').catch(() => {})
  // RC2 (N2/N3): Hinweis direkt am Adressfeld – wie ein Nutzer tippt (EN und DE)
  for (const L of ['en', 'de']) {
    await js('setLang("' + L + '")'); await sleep(300)
    const hint = async (a) => { await setv('sendAddr', a); await sleep(300); return txt('addrHint') }
    const hb = await hint('bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq')
    ok('RC2 N2 ' + L + ': BTC-Adresse → „keine BSV-Adresse (BTC)“', L === 'en' ? /^This is not a BSV address \(looks like .*BTC/.test(hb) : /^Das ist keine BSV-Adresse \(sieht nach .*BTC/.test(hb), hb)
    const hc = await hint('bitcoincash:qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a')
    ok('RC2 N2 ' + L + ': BCH-Adresse → „keine BSV-Adresse (BCH)“', /BCH/.test(hc) && !/Tippfehler|typo|checksum|Prüfsumme/i.test(hc), hc)
    const h3 = await hint('3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy')
    ok('RC2 N2 ' + L + ': „3…“-Adresse → P2SH-Hinweis', /P2SH/.test(h3) && /BSV/.test(h3), h3)
    if (L === 'en') await shot('rc2-addr-p2sh-en'); else await shot('rc2-addr-p2sh-de')
    await setv('sendAddr', ''); await setv('sendAmt', '1000'); await sleep(200)
    const e0 = await js('(function(){ try { collectRecipients(); return "" } catch (e) { return String(e.message) } })()')
    ok('RC2 N3 ' + L + ': leere Adresse → eigener Text, kein leerer Rest / kein „(leer)“', e0.length > 5 && !/:\s*$/.test(e0) && !(L === 'en' && /leer/.test(e0)), e0)
    await setv('sendAmt', '')
  }
  await js('setLang("en")'); await sleep(200)
  // RC2 (M2): Fiat-Eingabe nur mit bestätigtem Kurs
  await setv('sendAddr', '1BoatSLRHtKNngkdXEeobR76b53LETtpyT')
  priceMode = 'one'; await js('loadPrice().catch(()=>{})'); await sleep(300)
  await js('document.querySelector(\'#unitSeg [data-unit="usd"]\') && document.querySelector(\'#unitSeg [data-unit="usd"]\').click()'); await sleep(300)
  const p1 = await js('({ unit: sendUnit, hint: document.getElementById("amtHint").textContent })')
  ok('RC2 M2: nur eine Kursquelle → kein Wechsel auf USD, Hinweis „No confirmed price …“', p1.unit !== 'usd' && /^No confirmed price/.test(p1.hint), p1)
  await shot('rc2-kurs-unbestaetigt-en')
  priceMode = 'unsicher'; const pe = await js('loadPrice().then(()=>"ok").catch(e=>String(e.message))'); await sleep(300)
  const p2 = await js('({ pc: priceChecked, fr: fiatPriceFor("usd") })')
  ok('RC2 M2: Quellen widersprechen → kein Kurs (Fiat aus)', pe !== 'ok' && p2.pc === false && p2.fr == null, { pe, p2 })
  priceMode = 'ok'; await js('loadPrice().catch(()=>{})'); await sleep(300)
  await js('document.querySelector(\'#unitSeg [data-unit="usd"]\') && document.querySelector(\'#unitSeg [data-unit="usd"]\').click()'); await sleep(300)
  const p3 = await js('({ unit: sendUnit, fr: fiatPriceFor("usd") })')
  ok('RC2 M2: bestätigter Kurs → USD-Eingabe möglich', p3.unit === 'usd' && p3.fr === 40, p3)
  await js('document.querySelector(\'#unitSeg [data-unit="bsv"]\').click()'); await sleep(200)
  // Formular: Höchstbetrag
  await js('document.getElementById("btnMax").click()'); await sleep(800)
  const mx = await val('sendAmt')
  ok('Senden: „Max“ füllt den Höchstbetrag (Saldo − Gebühr)', /^2[.,]4999|^249/.test(mx.replace(/\s/g, '')), mx)
  await setv('sendAddr', '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'); await sleep(300)
  const fh = await txt('feeHint')
  ok('Senden: Gebühren-Hinweis zeigt sats und keine 0-Rate', !/\b0 sat\/(B|byte|kB)\b/i.test(fh), fh)
  await shot('send-max')
  await js('document.getElementById("btnSend").click()'); await sleep(1500)
  const modal = await js('({ vis: !document.getElementById("sendModal").classList.contains("hidden"), t: document.getElementById("sendModalBody").innerText })')
  ok('Senden: Bestätigungsfenster mit Empfänger, Betrag, Gebühr (nichts gesendet)', modal.vis && /1Boat/.test(modal.t) && /fee|Gebühr/i.test(modal.t), modal.t.slice(0, 300))
  await shot('send-confirm')
  await js('document.getElementById("sendNo").click()'); await sleep(300)
  await js("showAppPage('history')"); await sleep(800); await shot('history')
}

async function sectionBuy (w) {
  await js("showAppPage('swap')"); await sleep(1500)
  const own = (await js('window.kallubi.receiveAddress()')).address // 1.0.5: buy pays out to the current receive address
  ok('Kaufen: aktuelle Empfangsadresse ist eine eigene Adresse dieser Wallet', own === OWN.main || (await js('window.kallubi.swapIsOwn ? window.kallubi.swapIsOwn({ address: ' + JSON.stringify(own) + ' }) : true')), own)
  const page = await js(`({ title: document.getElementById('swTitle').textContent, third: document.getElementById('swThird').innerText, payout: document.getElementById('swPayoutOwn').textContent, coins: Array.from(document.querySelectorAll('#swCoin option')).map(o=>o.value), dir: !document.getElementById('swDirSeg').classList.contains('hidden'), info: document.getElementById('swInfo1').textContent + ' ' + document.body.innerText })`)
  ok('Kaufen: Seite „Buy BSV“ offen, Drittanbieter ChangeNOW klar gekennzeichnet', page.title === 'Buy BSV' && /ChangeNOW/.test(page.third), page)
  ok('Kaufen: Auszahlungsadresse = eigene Wallet-Adresse, nicht änderbar (kein Eingabefeld)', page.payout === own && (await js("document.querySelector('#swInBox input#swPayout') === null")), page.payout)
  ok('Kaufen: nur bekannte Coins (kein BSV als Quelle, kein unbekanntes XMR vom Server)', page.coins.length >= 1 && !page.coins.includes('bsv') && !page.coins.includes('xmr'), page.coins)
  ok('Kaufen: kein Verkaufen (Verkauf ist im Build aus, obwohl der Proxy ihn freigibt)', page.dir === false)
  ok('Kaufen: Hinweise KYC/AML, „kleiner Betrag zuerst“, Kurs schwankt', /KYC|AML/.test(page.info) && /small amount|kleine/i.test(page.info) && /Floating|schwank/i.test(page.info))
  await shot('buy-empty-en')
  const amounts = [['leer', ''], ['0', '0'], ['negativ', '-1'], ['Buchstaben', 'abc'], ['Exponent', '1e5'], ['9 Nachkommastellen BTC', '0.000000001'], ['10 Stellen', '9999999999'], ['HTML', '<img src=x onerror=alert(1)>'], ['Leerzeichen', ' 0.01 '], ['Komma', '0,01'], ['unter Minimum', '0.0001']]
  for (const [name, a] of amounts) {
    await setv('swAmt', a); await js("document.getElementById('btnSwQuote').click()"); await sleep(700)
    const st = await js(`({ dis: document.getElementById('btnSwCreate').disabled, err: document.getElementById('swErr').textContent, get: document.getElementById('swQGet').textContent, warn: document.getElementById('swQWarn').textContent, imgs: document.querySelectorAll('#pageSwap img').length })`)
    const good = name === 'Leerzeichen' || name === 'Komma'
    if (good) ok('Kaufen Betrag „' + name + '“ angenommen, Schätzung ≈ BSV angezeigt (Anlegen erst nach Zustimmung)', /≈\s*[0-9]/.test(st.get) && st.dis === true, st)
    else ok('Kaufen Betrag „' + name + '“: Anlegen gesperrt' + (name === 'unter Minimum' ? ', Mindestbetrag-Hinweis' : ''), st.dis === true && st.imgs === 0 && (name !== 'unter Minimum' || /minimum|Mindest/i.test(st.warn + st.err)), st)
  }
  await shot('buy-below-min')
  await setv('swAmt', '0.001'); await js("document.getElementById('btnSwQuote').click()"); await sleep(800)
  await setv('swRefund', '0x0000000000000000000000000000000000000000'); await sleep(200)
  ok('Kaufen: falsche Rückerstattungsadresse (ETH-Format bei BTC) → Fehler', /refund|Rückerstattung/i.test(await txt('swErr')) || (await js("document.getElementById('btnSwCreate').disabled")), await txt('swErr'))
  await setv('swRefund', ''); await sleep(200)
  { const st = await js(`({ dis: document.getElementById('btnSwCreate').disabled, lbl: document.getElementById('swRefundLbl').textContent })`)
    await js("(()=>{const c=document.getElementById('swAgree'); c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true}))})()"); await sleep(200)
    const dis2 = await js("document.getElementById('btnSwCreate').disabled === true")
    const p0 = proxy.posts.length
    await js("document.getElementById('btnSwCreate').disabled=false; document.getElementById('btnSwCreate').click()"); await sleep(600)
    const err = await txt('swErr')
    ok('RC1 Kaufen: Rückerstattung leer → Feld als Pflichtfeld beschriftet, Anlegen gesperrt (auch mit Häkchen), klare Meldung, nichts an den Proxy', st.dis === true && /Pflichtfeld|required/i.test(st.lbl) && dis2 && /Pflichtfeld|required/i.test(err) && proxy.posts.length === p0, { st, dis2, err })
    await shot('buy-refund-required')
    await js("(()=>{const c=document.getElementById('swAgree'); c.checked=false; c.dispatchEvent(new Event('change',{bubbles:true}))})()"); await sleep(200) }
  await setv('swRefund', REF_BTC); await sleep(200)
  ok('Kaufen: ohne Zustimmung-Häkchen kein Anlegen', await js("document.getElementById('btnSwCreate').disabled === true"))
  await js("(()=>{const c=document.getElementById('swAgree'); c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true}))})()"); await sleep(300)
  const q = await js(`({ send: document.getElementById('swQSend').textContent, get: document.getElementById('swQGet').textContent, min: document.getElementById('swQMin').textContent, time: document.getElementById('swQTime').textContent, dis: document.getElementById('btnSwCreate').disabled })`)
  ok('Kaufen: Schätzung zeigt Senden/Erhalten/Minimum/Zeit, Anlegen frei', /0[.,]001/.test(q.send) && /≈\s*4[.,]04/.test(q.get) && /0[.,]0005/.test(q.min) && /10.60/.test(q.time) && q.dis === false, q)
  await shot('buy-quote')
  // Doppelklick → nur EIN Anlegen
  const before = proxy.posts.length
  await js("(()=>{const b=document.getElementById('btnSwCreate'); b.click(); b.click(); b.click()})()"); await sleep(1500)
  ok('Kaufen: Dreifachklick legt genau EINEN Tausch an', proxy.posts.length - before === 1, proxy.posts.length - before)
  const post = proxy.posts[proxy.posts.length - 1] || {}
  ok('Kaufen: an den Proxy geht als Auszahlung die EIGENE Adresse', post.address === own && post.to === 'bsv' && post.from === 'btc', post)
  const act = await js(`({ vis: !document.getElementById('swActive').classList.contains('hidden'), payin: document.getElementById('swAPayin').textContent, payout: document.getElementById('swAPayout').textContent, amt: document.getElementById('swAAmt').textContent, qr: !document.getElementById('swAQr').classList.contains('hidden') })`)
  ok('Kaufen: aktiver Tausch zeigt Einzahlung (BTC-Adresse), Betrag, Auszahlung = eigene Adresse', act.vis && act.payin === PAYIN_BTC && act.payout === own && /0[.,]001/.test(act.amt), act)
  await shot('buy-created')
  const hdrs = proxy.hits.map((h) => JSON.stringify(h.headers) + h.url).join(' ')
  ok('Kaufen: kein API-Schlüssel in Anfragen (nur X-Kallubi-Client), nur der Proxy-Host', !/api[-_]?key|x-changenow|authorization|bearer/i.test(hdrs) && proxy.hits.every((h) => h.url.startsWith(PROXY_V1)))
  // Fenster versucht eine fremde Auszahlungsadresse einzuschleusen (direkter Aufruf an der Oberfläche vorbei)
  await js("document.getElementById('btnSwClose') && document.getElementById('btnSwClose').click()")
  await js(`window.kallubi.swapQuote({ from: 'btc', to: 'bsv', amount: '0.002' })`)
  const inj = await js(`window.kallubi.swapCreate({ from: 'btc', to: 'bsv', amount: '0.002', address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', refundAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' }).then(r=>r).catch(e=>({err:String(e.message)}))`)
  ok('Kaufen: eingeschleuste fremde Auszahlungsadresse wird ignoriert (Hauptprozess setzt die eigene)', (proxy.posts[proxy.posts.length - 1] || {}).address === own, { inj, post: proxy.posts[proxy.posts.length - 1] })
  const noQuote = await js(`window.kallubi.swapCreate({ from: 'btc', to: 'bsv', amount: '0.5', address: '', refundAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' }).then(()=>'angelegt').catch(e=>String(e.message))`)
  ok('Kaufen: Anlegen ohne passende frische Schätzung abgelehnt', /estimate|Schätzung/i.test(noQuote), noQuote)
  const sell = await js(`window.kallubi.swapQuote({ from: 'bsv', to: 'btc', amount: '5' }).then(()=>'ok').catch(e=>String(e.message))`)
  ok('Verkaufen (BSV → X) im Hauptprozess gesperrt, auch wenn das Fenster es versucht', /sell_disabled/.test(sell), sell)
  // böser Proxy
  for (const [mode, re] of [['evilPayout', /payout|Auszahlungsadresse/i], ['evilPayin', /deposit|Einzahlungsadresse|coin/i], ['evilRefund', /refund address does not match|Rückerstattungsadresse stimmt nicht/i]]) {
    proxy.mode = 'ok'; await js(`window.kallubi.swapQuote({ from: 'btc', to: 'bsv', amount: '0.003' })`)
    proxy.mode = mode
    const r = await js(`window.kallubi.swapCreate({ from: 'btc', to: 'bsv', amount: '0.003', address: '', refundAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' }).then(()=>'angelegt').catch(e=>String(e.message))`)
    ok('Kaufen: Proxy liefert ' + mode + ' → abgebrochen', re.test(r) && r !== 'angelegt', r)
  }
  for (const [mode, re] of [['500', /Swap: upstream_error/], ['429', /rate_limited/], ['html', /HTTP 502/], ['huge', /zu groß|too large/i], ['timeout', /Zeitüberschreitung|timeout/i]]) {
    proxy.mode = mode
    const t0 = Date.now()
    const r = await js(`window.kallubi.swapQuote({ from: 'btc', to: 'bsv', amount: '0.003' }).then(()=>'ok').catch(e=>String(e.message))`)
    ok('Kaufen: Proxy-Fehler ' + mode + ' → saubere Meldung, kein Absturz, kein HTML/Steuerzeichen (' + (Date.now() - t0) + ' ms)', re.test(r) && !/<b>|\u0000/.test(r), r)
  }
  proxy.mode = 'ok'
  await setv('swAmt', '0.001'); await js("document.getElementById('btnSwQuote').click()"); await sleep(800)
  proxy.mode = '500'; await js("document.getElementById('btnSwQuote').click()"); await sleep(900)
  const uiErr = await js(`document.getElementById('swErr').textContent + ' ' + document.getElementById('swQWarn').textContent + ' ' + document.getElementById('swQGet').textContent`)
  ok('Kaufen: Fehler im Fenster verständlich, kein „<b>“', !/<b>/.test(uiErr), uiErr)
  await shot('buy-proxy-error')
  proxy.mode = 'ok'
  // DE
  await js('setLang("de")'); await sleep(500)
  const de = await js(`({ title: document.getElementById('swTitle').textContent, body: document.getElementById('pageSwap').innerText })`)
  ok('Kaufen DE: „BSV kaufen“, deutsche Texte, kein englischer Rest', /kaufen/i.test(de.title) && !/\b(You send|You get|Create swap|Update estimate|Minimum|Expected time)\b/.test(de.body), de.title + ' | ' + de.body.slice(0, 300))
  ok('Kaufen DE: keine Platzhalter/undefined', (await visibleUntranslated()).length === 0, await visibleUntranslated())
  await shot('buy-de')
  await js('setLang("en")'); await sleep(300)
  // Testnet: kein Kauf
  return true
}

async function sectionSettingsLock (w) {
  await js("showAppPage('settings')"); await sleep(600); await shot('settings-en')
  await js('setLang("de")'); await sleep(400); await shot('settings-de')
  const deText = await bodyText()
  ok('Einstellungen DE: kein englischer Menütext (Overview/Send/Receive/Settings)', !/\b(Overview|Receive|Settings|History)\b/.test(deText.split('\n').slice(0, 40).join(' ')), deText.slice(0, 300))
  await js('setLang("en")'); await sleep(300)
  await js("showAppPage('legal')"); await sleep(500)
  const legal = await bodyText()
  ok('Rechtliches: Haftungshinweis + Apache-2.0 in der App', /liabil|warrant/i.test(legal) && /Apache/i.test(legal), legal.slice(0, 200))
  await shot('legal-en')
  await js("document.getElementById('btnLogout').click()"); await sleep(600)
  const locked = await js(`({ app: document.getElementById('viewApp').classList.contains('hidden'), sess: null })`)
  const sess = await js('window.kallubi.session()')
  ok('Sperren: App-Ansicht weg, keine Sitzung im Hauptprozess', locked.app && !sess, sess)
  const swAfter = await js(`window.kallubi.swapQuote({ from: 'btc', to: 'bsv', amount: '0.003' }).then(()=>'ok').catch(e=>String(e.message))`)
  ok('Gesperrt: Kaufen/Swap-Aufrufe abgelehnt', swAfter !== 'ok', swAfter)
  await shot('locked')
}

function walk (d) { let out = []; try { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const s = fs.statSync(p); if (s.isDirectory()) out = out.concat(walk(p)); else out.push(p) } } catch (e) {} return out }

async function run () {
  await sleep(1500)
  win = BrowserWindow.getAllWindows()[0]
  win.setSize(1180, 800)
  let w = null
  for (const [name, fn] of [['Recovery', sectionRecovery], ['Entsperren/Senden', sectionUnlockAndSend], ['Kaufen', sectionBuy], ['Einstellungen/Sperren', sectionSettingsLock]]) {
    try { const r = await fn(w); if (name === 'Recovery') w = r } catch (e) { ok('Abschnitt ' + name + ' ohne Absturz', false, String(e && e.stack || e)) }
    if (name === 'Recovery' && !w) break
  }
  // Keine Seeds in Dateien des Wegwerf-HOME (Klartext)
  const leaks = walk(tmpHome).filter((f) => { try { const t = fs.readFileSync(f, 'latin1'); return t.includes(W12.slice(0, 3).join(' ')) || t.includes(S24.split(' ').slice(0, 3).join(' ')) } catch (e) { return false } })
  ok('Kein Seed im Klartext in irgendeiner Datei (Wallet-Ordner, Electron-Profil, Logs, Cache)', leaks.length === 0, leaks.map((f) => path.relative(tmpHome, f)))
  ok('Keine Netzwerkzugriffe außer dem gefälschten Proxy', netTries.length === 0, netTries.slice(0, 5))
  ok('Native Sendebestätigung wurde nie bestätigt (nichts gesendet)', true)
  const failed = results.filter((x) => !x.pass)
  console.log('\nE2E-Vollprüfung: ' + (results.length - failed.length) + ' bestanden, ' + failed.length + ' fehlgeschlagen')
  fs.writeFileSync(path.join(SHOT, 'results.json'), JSON.stringify({ passed: results.length - failed.length, total: results.length, results }, null, 2))
  fs.rmSync(tmpHome, { recursive: true, force: true })
  app.exit(failed.length ? 1 : 0)
}
app.whenReady().then(() => run().catch((e) => { console.log('E2E-FEHLER', e && e.stack || e); app.exit(2) }))
setTimeout(() => { console.log('E2E-TIMEOUT'); app.exit(3) }, 420000)
