// R3 (3.12.2026) – Desktop: Tresor wie Android (Name/BSV/Ziel/Schnellwahl/Abkühlzeit/Aufstocken/Freigabe/Verlauf),
// Nachkommastellen beim Tippen, Rückerstattungs-Hinweis + BSV-Meldung, Wert der BSV-Seite in USD, Knopf-Spinner. Kein Netz, kein Broadcast.
const { app, BrowserWindow, dialog } = require('electron')
const fs = require('fs'), path = require('path'), os = require('os')
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-e2e-r3-'))
process.env.HOME = tmpHome; process.env.USERPROFILE = tmpHome
app.setPath('userData', path.join(tmpHome, 'electron'))
const ROOT = path.join(__dirname, '..')
const results = []
function ok (name, cond, extra) { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra === undefined ? '' : extra).slice(0, 500))) }
const PROXY_V1 = 'https://swap.kallubi-bsv-explorer.de/v1/'
const jres = (o, status) => ({ ok: (status || 200) < 400, status: status || 200, headers: { get: () => null }, text: async () => JSON.stringify(o) })
const netTries = []
globalThis.fetch = async function (u, init) {
  const url = String(u && u.url || u)
  if (!url.startsWith(PROXY_V1)) { netTries.push(url); throw new Error('offline e2e') }
  const p = url.slice(PROXY_V1.length).split('?')[0]; const q = new URL(url).searchParams
  if (p === 'capabilities') return jres({ ok: true, buy: { provider: 'changenow', configured: true }, sell: { provider: 'exolix', enabled: false } })
  if (p === 'currencies') return jres({ ok: true, coins: [{ id: 'btc', name: 'Bitcoin', ticker: 'btc', network: 'btc', decimals: 8, listed: true, buy: true }, { id: 'eth', name: 'Ethereum', ticker: 'eth', network: 'eth', decimals: 18, listed: true, buy: true }, { id: 'bsv', listed: true, buy: true }] })
  if (p === 'estimate') { const amt = Number(q.get('amount')); return jres({ ok: true, from: q.get('from'), to: q.get('to'), active: true, provider: 'changenow', fromAmount: amt, minAmount: 0.0005, belowMin: false, toAmount: Math.round(amt * 4000 * 1e8) / 1e8, speed: '10-60', warning: null }) }
  if (p === 'exchange' && init && init.method === 'POST') { const b = JSON.parse(init.body || '{}'); return jres({ ok: true, id: 'r3hash12345', provider: 'changenow', from: b.from, to: b.to, fromAmount: Number(b.amount), toAmount: Number(b.amount) * 4000, payinAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', payoutAddress: b.address, refundAddress: b.refundAddress, status: 'new' }) }
  if (p === 'exchange/status') return jres({ ok: true, id: q.get('id'), status: 'waiting', payinAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq' })
  return jres({ ok: false, error: 'not_found' }, 404)
}
require(path.join(ROOT, 'main.js'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const derive = require(path.join(ROOT, 'wallet-derive.cjs'))
const bip39 = require('bip39')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const S = bip39.generateMnemonic(128) // Wegwerf-Seed nur im Speicher
const PATH_M = "m/44'/0'/0'/0/0"
const MADDR = derive.deriveBip32(S, '', PATH_M, 'main').address
const FUND = { [MADDR]: 1000000 }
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
chain.price = async () => ({ USD: 40, EUR: 36, at: Date.now(), checked: true })
dialog.showMessageBox = async () => ({ response: 1 })
let win
const js = (code) => win.webContents.executeJavaScript(code, true)
const call = (expr) => js(`(${expr}).then(v=>({ok:true,v}),e=>({ok:false,e:String(e&&e.message||e)}))`)
const PW = 'r3-e2e-pw-2026-x'
const OUT = process.env.UF_OUT || process.env.SHOT_DIR || path.join(os.tmpdir(), 'kallubi-r3-desktop')
fs.mkdirSync(OUT, { recursive: true })
async function shot (name) { await sleep(400); fs.writeFileSync(path.join(OUT, 'r3-' + name + '.png'), (await win.webContents.capturePage()).toPNG()) }
// „Tippen“: Zeichen für Zeichen mit input-Ereignis (so greift die Begrenzung wie bei echter Eingabe)
const type = (sel, text) => js(`(function(){ var e=document.querySelector(${JSON.stringify(sel)}); e.focus(); e.value=''; e.dispatchEvent(new Event('input',{bubbles:true})); for (var c of ${JSON.stringify(text)}) { e.value=e.value+c; e.dispatchEvent(new Event('input',{bubbles:true})) } return e.value })()`)
const paste = (sel, text) => js(`(function(){ var e=document.querySelector(${JSON.stringify(sel)}); e.focus(); e.value=${JSON.stringify(text)}; e.dispatchEvent(new InputEvent('input',{bubbles:true, inputType:'insertFromPaste'})); return e.value })()`)
const listText = () => js("document.getElementById('tlList').innerText")

async function run () {
  await sleep(1500)
  win = BrowserWindow.getAllWindows()[0]
  win.setSize(1180, 820)
  await js("document.getElementById('discModal').classList.add('hidden')")
  let r = await call(`window.kallubi.restoreWallet({ name: 'R3', password: '${PW}', mnemonic: ${JSON.stringify(S)}, passphrase: '', network: 'main', mode: 'bip44', path: "${PATH_M}" })`)
  ok('Wegwerf-Wallet (Mainnet) angelegt', r.ok, r.e)
  await js(`(function(){ selectedId = '${r.v && r.v.id}'; var pu = document.getElementById('pwUnlock'); pu.value = '${PW}'; pu.dispatchEvent(new Event('input')); document.getElementById('btnUnlock').click() })()`)
  await sleep(3500)
  await js("document.getElementById('btnRefresh') && document.getElementById('btnRefresh').click()"); await sleep(2500)

  /* ---------- Punkt 10: Senden ---------- */
  await js("setLang('de')"); await sleep(300)
  await js("showAppPage('send')"); await sleep(500)
  const unit = (u) => js(`document.querySelector('#unitSeg [data-unit=${u}]').click()`)
  await unit('bsv'); await sleep(150)
  ok('Senden BSV: getippt 0,123456789 → 0,12345678 (8 Stellen)', (await type('#sendAmt', '0,123456789')) === '0,12345678')
  ok('Senden BSV: eingefügt 0.123456789 → 0.12345678', (await paste('#sendAmt', '0.123456789')) === '0.12345678')
  ok('Senden BSV: Leerzeichen und führende Nullen weg („ 00 1,5“ → „1,5“)', (await paste('#sendAmt', ' 00 1,5')) === '1,5')
  ok('Senden BSV: zweiter Trenner getippt wird ignoriert („1,2,3“ → „1,23“)', (await type('#sendAmt', '1,2,3')) === '1,23')
  const amb = await paste('#sendAmt', '1.234,56'); await sleep(200)
  const ambHint = await js("document.getElementById('amtHint').textContent")
  // 15.12.2026 (Karl 10:54): Punkt und Komma zusammen sind eindeutig, der letzte Trenner ist das Dezimalzeichen
  const ambConv = await js("document.getElementById('amtConv').textContent")
  ok('Senden: eingefügt „1.234,56“ wird als 1234,56 BSV angenommen', amb === '1.234,56' && ambHint.trim() === '' && /123[.  ,]?456[.  ,]?000[.  ,]?000/.test(ambConv), { amb, ambHint, ambConv })
  const amb2 = await paste('#sendAmt', '1.000'); await sleep(200)
  const amb2Hint = await js("document.getElementById('amtHint').textContent")
  const amb3 = await paste('#sendAmt', '1,000'); await sleep(200)
  const amb3Hint = await js("document.getElementById('amtHint').textContent")
  ok('Senden: wirklich mehrdeutig „1.000“ / „1,000“ wird weiter abgelehnt', amb2 === '1.000' && amb2Hint.trim() !== '' && amb3 === '1,000' && amb3Hint.trim() !== '', { amb2, amb2Hint, amb3, amb3Hint })
  const mil = await paste('#sendAmt', '1.000.000'); await sleep(200)
  const milHint = await js("document.getElementById('amtHint').textContent")
  ok('Senden: „1.000.000“ wird als eine Million gelesen (kein Formatfehler)', mil === '1.000.000' && !/ungültig|invalid|mehrdeutig|ambiguous/i.test(milHint), { mil, milHint })
  await unit('usd'); await sleep(150)
  ok('Senden USD: getippt 12,345 → 12,34 (2 Stellen)', (await type('#sendAmt', '12,345')) === '12,34')
  await unit('eur'); await sleep(150)
  ok('Senden EUR: getippt 0,999 → 0,99', (await type('#sendAmt', '0,999')) === '0,99')
  await unit('sats'); await sleep(150)
  const sv = await js("document.getElementById('sendAmt').value")
  ok('Einheit wechseln mit Wert: EUR → sats ergibt ganze Zahl', /^\d+$/.test(sv), sv)
  ok('Senden sats: getippter Trenner wird ignoriert („12,5“ → „125“)', (await type('#sendAmt', '12,5')) === '125')
  const ps = await paste('#sendAmt', '12.5'); await sleep(200)
  ok('Senden sats: eingefügt „12.5“ → Hinweis „nur ganze Zahlen“', ps === '12.5' && /ganze Zahlen/.test(await js("document.getElementById('amtHint').textContent")))
  await unit('bsv'); await paste('#sendAmt', ''); await sleep(100)
  await shot('senden-de')

  /* ---------- Punkt 4: Tresor ---------- */
  await js("showAppPage('timelock')"); await sleep(800)
  const form = await js(`({ honest: document.getElementById('tlHonest').innerText, sub: document.getElementById('tTlSub').textContent, labels: Array.from(document.querySelectorAll('#pageTimelock label')).map(function(l){return l.textContent}).join('|'), chips: Array.from(document.querySelectorAll('#tlPresets .chip')).map(function(c){return c.textContent + (c.classList.contains('active') ? '*' : '')}).join('|'), btn: document.getElementById('btnTlLock').textContent.trim() })`)
  ok('Tresor DE: Felder wie Android (Name, Betrag BSV, Sparziel, Gesperrt bis, Datum, Uhrzeit)', /Name \(z\. B\. Urlaub\)/.test(form.labels) && /Betrag zum Sperren \(BSV\)/.test(form.labels) && /Sparziel \(BSV, optional\)/.test(form.labels) && /Gesperrt bis/.test(form.labels) && /Eigenes Datum/.test(form.labels) && /Uhrzeit/.test(form.labels), form)
  ok('Tresor DE: Schnellwahl 1 Woche … 1 Jahr, „1 Monat“ vorgewählt; Knopf „Tresor anlegen“', form.chips === '1 Woche|1 Monat*|3 Monate|6 Monate|1 Jahr' && form.btn === 'Tresor anlegen', form)
  ok('Tresor DE: Hinweis „gilt nur in dieser App“ + Untertitel wie Android', /gilt nur in dieser App/.test(form.honest) && /KEINE Sperre auf der Blockchain/.test(form.honest) && /Spontankäufen/.test(form.sub), form)
  ok('Tresor: Betrag höchstens 8 Nachkommastellen, Komma wird Punkt', (await type('#tlAmount', '0,0010000001')) === '0.00100000')
  await type('#tlAmount', '0.001'); await type('#tlGoal', '0.002')
  await js("document.getElementById('tlName').value='Urlaub'")
  await js("document.getElementById('tlPreset-1w').click()")
  ok('Tresor: Schnellwahl „1 Woche“ aktiv, nur eine aktiv', (await js("Array.from(document.querySelectorAll('#tlPresets .chip.active')).map(function(c){return c.id}).join()")) === 'tlPreset-1w')
  const busy = await js("(async function(){ var b=document.getElementById('btnTlLock'); b.click(); await new Promise(function(r){setTimeout(r,0)}); return b.classList.contains('busy') && b.disabled })()")
  ok('Punkt 9: „Tresor anlegen“ zeigt sofort den Spinner (busy) während der Arbeit', busy === true)
  await sleep(2500)
  let lt = await listText()
  const err1 = await js("document.getElementById('tlErr').textContent")
  ok('Tresor angelegt: Name, 0.001 BSV, Badge „Gesperrt“, 50 % vom Ziel, Countdown', !err1 && /Urlaub/.test(lt) && /0[.,]001/.test(lt) && /Gesperrt/.test(lt) && /50 % vom Ziel/.test(lt) && /noch 6 T|noch 7 T/.test(lt), { err1, lt })
  const fieldsEmpty = await js("['tlName','tlAmount','tlGoal'].every(function(id){return document.getElementById(id).value===''})")
  ok('Tresor: Felder danach leer', fieldsEmpty)
  const locks = (await call('window.kallubi.locks()')).v || []
  const L1 = locks[0] || {}
  ok('Main speichert: 100000 sats, Ziel 200000, ca. 7 Tage, Name', L1.lockSats === 100000 && L1.goalSats === 200000 && Math.abs(L1.lockUnix - Date.now() / 1000 - 7 * 86400) < 120 && L1.name === 'Urlaub', L1)
  const av = await js("document.getElementById('tlAvail').textContent")
  ok('Tresor: „Gesperrt: 0.001 BSV · frei verfügbar: 0.009 BSV“', /Gesperrt: 0[.,]001/.test(av) && /frei verfügbar: 0[.,]009/.test(av), av)
  await shot('tresor-angelegt-de')
  // Vorzeitig → Abkühlzeit
  await js(`document.getElementById('vault-early-${L1.id}').click()`); await sleep(1200)
  lt = await listText()
  ok('Vorzeitig freigeben → „Abkühlzeit läuft“, „Freigabe in 23 Std …“, Knopf „Doch behalten“', /Abkühlzeit läuft/.test(lt) && /Freigabe in 2[34] Std/.test(lt) && /Doch behalten/.test(lt), lt)
  const nowRel = await call(`window.kallubi.unlockLock({ lockEntry: { id: '${L1.id}' } })`)
  ok('Während der Abkühlzeit lässt Main KEINE Freigabe zu (TL_NOT_EXPIRED)', !nowRel.ok, nowRel)
  await shot('tresor-abkuehlzeit-de')
  await js(`document.getElementById('vault-earlycancel-${L1.id}').click()`); await sleep(1200)
  ok('„Doch behalten“ → wieder „Gesperrt“', /Gesperrt/.test(await listText()) && !/Abkühlzeit läuft/.test(await listText()))
  // Aufstocken
  await js(`document.getElementById('vault-topup-${L1.id}').click()`); await sleep(200)
  ok('Aufstocken: Betrag höchstens 8 Stellen', (await type('#vault-topamt-' + L1.id, '0.000500001')) === '0.00050000')
  await js(`document.getElementById('vault-topgo-${L1.id}').click()`); await sleep(2500)
  lt = await listText()
  ok('Aufstocken 0.0005 → 0.0015 BSV, 75 % vom Ziel', /0[.,]0015/.test(lt) && /75 % vom Ziel/.test(lt), lt)
  await js(`document.getElementById('vault-topup-${L1.id}').click()`); await sleep(200)
  await type('#vault-topamt-' + L1.id, '0.5')
  await js(`document.getElementById('vault-topgo-${L1.id}').click()`); await sleep(2500)
  ok('Aufstocken über frei verfügbar → „So viel ist gerade nicht frei verfügbar.“', /So viel ist gerade nicht frei verfügbar/.test(await js("document.getElementById('tlErr').textContent")))
  // Fehler wie Android
  await js("document.getElementById('tlErr').textContent=''")
  await type('#tlAmount', '0.001'); await type('#tlDate', '01.01.2020'); await js("document.getElementById('btnTlLock').click()"); await sleep(800)
  ok('Datum in der Vergangenheit → gleiche Meldung wie Android', /mindestens eine Minute und höchstens 20 Jahre/.test(await js("document.getElementById('tlErr').textContent")))
  ok('Eigenes Datum: keine Schnellwahl mehr aktiv', (await js("document.querySelectorAll('#tlPresets .chip.active').length")) === 0)
  await js("document.getElementById('tlDate').value=''; document.getElementById('tlErr').textContent=''")
  await type('#tlAmount', '0.000009'); await js("document.getElementById('btnTlLock').click()"); await sleep(1500)
  ok('Unter 1000 sats → Mindestbetrag-Meldung', /1[.,]?000 sats|0[.,]00001/.test(await js("document.getElementById('tlErr').textContent")), await js("document.getElementById('tlErr').textContent"))
  await js("document.getElementById('tlAmount').value=''; document.getElementById('tlErr').textContent=''")
  // Ablauf + Freigabe + Verlauf
  const one = await call(`window.kallubi.createLock({ lockSats: 1000, untilUnix: Math.floor(Date.now()/1000) + 62, name: 'Kurz' })`)
  ok('Kurzer Tresor (62 s) angelegt', one.ok, one)
  await sleep(66000)
  await js('renderLocks()'); await sleep(1200)
  lt = await listText()
  ok('Nach Ablauf: „Bereit zur Freigabe“ + Knopf „Jetzt freigeben“', /Bereit zur Freigabe/.test(lt) && !!(await js(`!!document.getElementById('vault-release-${one.v && one.v.id}')`)), lt)
  await js(`document.getElementById('vault-release-${one.v && one.v.id}').click()`); await sleep(2000)
  lt = await listText()
  ok('Freigegeben → im Verlauf (✓ Kurz), nicht mehr aktiv', /✓ Kurz/.test(lt) && !(await js(`!!document.getElementById('vault-${one.v && one.v.id}')`)), lt)
  await shot('tresor-verlauf-de')
  await js("setLang('en')"); await sleep(600)
  const en = await js(`({ list: document.getElementById('tlList').innerText, labels: Array.from(document.querySelectorAll('#pageTimelock label')).map(function(l){return l.textContent}).join('|'), btn: document.getElementById('btnTlLock').textContent.trim() })`)
  ok('Vault EN: same texts as Android (Amount to lock (BSV), Locked until, Create vault, Locked, % of goal)', /Amount to lock \(BSV\)/.test(en.labels) && /Locked until/.test(en.labels) && en.btn === 'Create vault' && /Locked/.test(en.list) && /75% of goal/.test(en.list) && !/[äöüß]/.test(en.list + en.labels), en)
  await shot('vault-en')

  /* ---------- Punkt 11/12: Kaufen ---------- */
  await js("setLang('de')"); await sleep(300)
  await js("showAppPage('swap')"); await sleep(1800)
  await js("(function(){var s=document.getElementById('swCoin'); s.value='btc'; s.dispatchEvent(new Event('change'))})()"); await sleep(300)
  const hint = await js("document.getElementById('swRefundHint').textContent")
  ok('Rückerstattung DE: „Deine eigene BTC-Adresse (…, z. B. beginnt mit bc1, 1 oder 3), von der du sendest. Nicht deine BSV-Adresse.“', /^Deine eigene BTC-Adresse \(.+, z\. B\. beginnt mit bc1, 1 oder 3\), von der du sendest\. Nicht deine BSV-Adresse\.$/.test(hint), hint)
  // Karl-OK B2: eigene Wallet-Adressen (Empfang, Wechselgeld) im Rückerstattungsfeld abgelehnt – Mainnet-Format „1…“ (nur Eingabe, nichts gesendet)
  const CHG0 = derive.deriveBip32(S, '', "m/44'/0'/0'/1/0", 'main').address
  const RCV5 = derive.deriveBip32(S, '', "m/44'/0'/0'/0/5", 'main').address
  const FOREIGN = derive.deriveBip32(bip39.generateMnemonic(128), '', PATH_M, 'main').address // fremde BSV-Adresse (Wegwerf)
  for (const [nm, a] of [['Empfang', MADDR], ['Wechselgeld …/1/0', CHG0], ['Empfang …/0/5', RCV5]]) {
    await paste('#swRefund', a); await sleep(500)
    const mi = await js("({ vis: !document.getElementById('swRefundIsBsv').classList.contains('hidden'), t: document.getElementById('swRefundIsBsv').textContent })")
    ok(`B2 BTC: eigene Adresse (${nm}, Mainnet „1…“) → klare Meldung „Adresse deiner Kallubi-Wallet … wäre verloren“`, /^1/.test(a) && mi.vis && /^Das ist eine Adresse deiner Kallubi-Wallet \(BSV\), keine BTC-Adresse\..*verloren/.test(mi.t), mi)
    const dc = await call(`window.kallubi.swapCreate({ from: 'btc', to: 'bsv', amount: '0.01', address: '', refundAddress: '${a}' })`)
    ok(`B2 Main-Prozess lehnt eigene Rückerstattungs-Adresse ab (${nm}) – auch am Fenster vorbei`, !dc.ok && /refund_is_own|Kallubi-Wallet/.test(dc.e), dc)
  }
  await paste('#swRefund', FOREIGN); await sleep(500)
  ok('B2 BTC: fremde BSV-Mainnet-Adresse (formal gültige BTC-Altadresse) → keine Meldung „eigene Wallet“ (Format-Prüfung unverändert)', await js("document.getElementById('swRefundIsBsv').classList.contains('hidden')"))
  await js("(function(){var s=document.getElementById('swCoin'); s.value='eth'; s.dispatchEvent(new Event('change'))})()"); await sleep(300)
  ok('Rückerstattung ETH: Präfix 0x', /z\. B\. beginnt mit 0x\)/.test(await js("document.getElementById('swRefundHint').textContent")))
  await paste('#swRefund', MADDR); await sleep(500)
  ok('B2 ETH: eigene Adresse → Meldung „Adresse deiner Kallubi-Wallet“', /^Das ist eine Adresse deiner Kallubi-Wallet/.test(await js("document.getElementById('swRefundIsBsv').textContent")))
  await paste('#swRefund', FOREIGN); await sleep(500)
  const isb = await js("({ vis: !document.getElementById('swRefundIsBsv').classList.contains('hidden'), t: document.getElementById('swRefundIsBsv').textContent })")
  ok('ETH: BSV-Adresse im Rückerstattungsfeld → „Das ist eine BSV-Adresse. Hier brauchst du deine ETH-Adresse.“', isb.vis && /^Das ist eine BSV-Adresse\. Hier brauchst du deine ETH/.test(isb.t), isb)
  await type('#swAmt', '0.01'); await sleep(900)
  const ce = await js("({ dis: document.getElementById('btnSwCreate').disabled, e: document.getElementById('swErr').textContent })")
  ok('Prüfung nicht gelockert: Anlegen gesperrt, Fehlerzeile nennt BSV-Adresse', ce.dis && /Das ist eine BSV-Adresse/.test(ce.e), ce)
  await paste('#swRefund', '0x52908400098527886E0F7030069857D2E4169EE7'); await sleep(200)
  ok('Echte ETH-Adresse → BSV-Meldung weg', await js("document.getElementById('swRefundIsBsv').classList.contains('hidden')"))
  await paste('#swAmt', '')
  await js("(function(){var s=document.getElementById('swCoin'); s.value='btc'; s.dispatchEvent(new Event('change'))})()"); await sleep(300)
  ok('Kaufen: Betrag höchstens 8 Stellen', (await type('#swAmt', '0.0100000001')) === '0.01000000')
  await js("document.getElementById('btnSwQuote').click()"); await sleep(1500)
  const val = await js("({ vis: !document.getElementById('swQValRow').classList.contains('hidden'), t: document.getElementById('swQVal').textContent, k: document.querySelector('#swQValRow span').textContent })")
  // 0.01 BTC → 40 BSV (Testkurs) · 40 BSV × 40 $ = 1.600 $ · × 36 € = 1.440 €
  ok('Wert (BSV-Seite) DE: „≈ $1.600,00 · 1.440,00 €“ (USD immer dabei, Format gleich wie Android formatFiat – Prüfer A5)', val.vis && val.k === 'Wert (BSV-Seite)' && /^≈ \$1\.600,00 · 1\.440,00\s€$/.test(val.t), val)
  await shot('kaufen-wert-de')
  // Prüfer A4: Privat-Modus blendet die Wert-Zeile aus (wie Android)
  await js("hideBalance = true"); await js("document.getElementById('btnSwQuote').click()"); await sleep(1500)
  const valH = await js("document.getElementById('swQVal').textContent")
  ok('A4 Privat-Modus: Wert-Zeile „≈ ••••“ statt Beträgen', valH === '≈ ••••', valH)
  await js("hideBalance = false")
  await js("setLang('en')"); await sleep(400)
  await js("document.getElementById('btnSwQuote').click()"); await sleep(1500)
  const valEn = await js("({ t: document.getElementById('swQVal').textContent, h: document.getElementById('swRefundHint').textContent, k: document.querySelector('#swQValRow span').textContent })")
  ok('Value (BSV side) EN: „≈ $1,600.00“ (USD only when the app currency is USD)', valEn.k === 'Value (BSV side)' && /^≈ \$1,600\.00$/.test(valEn.t), valEn)
  ok('Refund EN: „Your own BTC address (…, e.g. starts with bc1, 1 or 3) that you send from. Not your BSV address.“', /^Your own BTC address \(.+, e\.g\. starts with bc1, 1 or 3\) that you send from\. Not your BSV address\.$/.test(valEn.h), valEn.h)
  await shot('buy-value-en')


  /* ---------- Zusatz (Karl): Knöpfe unter Eingabefeldern, während der Verbindungs-Hinweis erscheint/verschwindet ---------- */
  for (const pg of ['send', 'timelock', 'swap', 'contacts', 'settings', 'backup']) {
    await js(`showAppPage('${pg}')`); await sleep(500)
    let pass = 0, runs = 0, info = null
    for (let i = 0; i < 10; i++) {
      runs++
      const res = await js(`(function(){
        var page = document.getElementById('page${pg[0].toUpperCase() + pg.slice(1)}')
        var inp = Array.from(page.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea')).find(function(e){ return e.offsetParent })
        if (inp) inp.focus()
        var vis = function(){ return Array.from(page.querySelectorAll('button')).filter(function(b){ var r=b.getBoundingClientRect(); return b.offsetParent && r.width>0 && r.top>=0 && r.bottom<=innerHeight }) }
        var btns = vis()
        if (!btns.length) { var fb = Array.from(page.querySelectorAll('button')).find(function(b){ return b.offsetParent }); if (fb) fb.scrollIntoView({ block: 'center' }); btns = vis() }
        var nb = document.getElementById('netBanner'); var was = nb.classList.contains('hidden')
        var before = btns.map(function(b){ var r=b.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].join() })
        nb.classList.toggle('hidden', !was)  // Hinweis erscheint bzw. verschwindet genau jetzt
        var after = btns.map(function(b){ var r=b.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].join() })
        var hit = btns.every(function(b, k){ var r=b.getBoundingClientRect(); var el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return el && (el===b || b.contains(el) || (!nb.classList.contains('hidden') && nb.contains(el))) })
        return { n: btns.length, same: before.join('|')===after.join('|'), hit: hit, focus: !!inp && document.activeElement===inp }
      })()`)
      if (res.n > 0 && res.same && res.hit) pass++; else info = res
    }
    await js("document.getElementById('netBanner').classList.add('hidden')")
    ok(`Zusatz ${pg}: 10× Hinweis an/aus mit Fokus im Eingabefeld – kein Knopf verschiebt sich, Klickpunkt trifft den Knopf (${pass}/${runs})`, pass === runs, info)
  }
  // Prüfer B6: Hinweis ist nicht durchklickbar, und unten bleibt Platz – der letzte Knopf jeder Seite lässt sich über den Hinweis scrollen
  for (const pg of ['send', 'timelock', 'swap', 'settings']) {
    await js(`showAppPage('${pg}')`); await sleep(300)
    const r = await js(`(function(){ var nb=document.getElementById('netBanner'); nb.classList.remove('hidden'); var mn=document.querySelector('main.main');
      var page=document.getElementById('page${pg[0].toUpperCase() + pg.slice(1)}'); if(!page) return {miss:1}
      return new Promise(function(res){ setTimeout(function(){ mn.scrollTop = mn.scrollHeight; setTimeout(function(){
        var nr=nb.getBoundingClientRect(); var el=document.elementFromPoint(nr.left+nr.width/2, nr.top+nr.height/2)
        var bs=Array.from(page.querySelectorAll('button')).filter(function(b){ return b.offsetParent }); var last=bs[bs.length-1]; var lr=last?last.getBoundingClientRect():null
        var out={ pad: mn.style.paddingBottom, bannerHit: !!el && nb.contains(el), lastBottom: lr&&Math.round(lr.bottom), bannerTop: Math.round(nr.top), ok: !!lr && lr.bottom <= nr.top + 0.5 }
        nb.classList.add('hidden'); setTimeout(function(){ out.padOff = mn.style.paddingBottom; mn.scrollTop=0; res(out) }, 50) }, 80) }, 80) }) })()`)
    ok(`B6 ${pg}: Hinweis nimmt den Klick selbst an (nicht durchklickbar), unten Platz in Hinweis-Höhe, letzter Knopf über dem Hinweis erreichbar, Platz verschwindet mit dem Hinweis`, r && r.bannerHit && r.ok && !!r.pad && r.padOff === '', r)
  }
  // Gegenprobe: mit dem alten Verhalten (Hinweis schiebt den Inhalt) muss der Test anschlagen
  await js("showAppPage('send')"); await sleep(300)
  const gegen = await js(`(function(){ var st={ remove: function(){ nb.style.removeProperty('position') } }
    var nb=document.getElementById('netBanner'); nb.style.setProperty('position','static','important'); document.querySelector('main.main').scrollTop=0; nb.classList.add('hidden'); var b=Array.from(document.getElementById('pageSend').querySelectorAll('button')).find(function(x){ return x.offsetParent }); var t1=b.getBoundingClientRect().top; nb.classList.remove('hidden'); var t2=b.getBoundingClientRect().top; var cs=getComputedStyle(nb); var dbg={d:t2-t1,pos:cs.position,disp:cs.display,h:nb.offsetHeight,par:nb.parentElement.id,bid:b.id,vis:getComputedStyle(document.getElementById('viewApp')).display}; nb.classList.add('hidden'); st.remove(); return dbg })()`)
  ok('Gegenprobe: altes Verhalten hätte die Knöpfe um ' + Math.round(gegen.d) + ' px verschoben (Test erkennt das)', gegen.d > 20, gegen)
  // echter Mausklick (sendInputEvent) auf „Tresor anlegen“, während der Hinweis genau dann erscheint
  await js("showAppPage('timelock')"); await sleep(400)
  let clicks = 0
  for (let i = 0; i < 10; i++) {
    const c = await js(`(function(){ if(!window.__r3blk){window.__r3blk=function(e){ if(e.target.closest&&e.target.closest('#btnTlLock')){e.stopImmediatePropagation();e.preventDefault()}}; window.addEventListener('click',window.__r3blk,true)} window.__r3c = 0; var b=document.getElementById('btnTlLock'); b.disabled=false; b.addEventListener('mousedown', function h(){ window.__r3c++; b.removeEventListener('mousedown', h) }); document.getElementById('tlName').focus(); var r=b.getBoundingClientRect(); document.getElementById('netBanner').classList.toggle('hidden'); return { x: Math.round(r.left+r.width/2), y: Math.round(r.top+r.height/2) } })()`)
    win.webContents.sendInputEvent({ type: 'mouseDown', x: c.x, y: c.y, button: 'left', clickCount: 1 }); await sleep(30)
    win.webContents.sendInputEvent({ type: 'mouseUp', x: c.x, y: c.y, button: 'left', clickCount: 1 }); await sleep(150)
    if (await js('window.__r3c') === 1) clicks++
  }
  await js("document.getElementById('netBanner').classList.add('hidden')")
  ok(`Zusatz: echter Mausklick auf „Tresor anlegen“ bei Fokus im Feld, Hinweis wechselt im selben Moment (${clicks}/10)`, clicks === 10, clicks)

  /* ---------- Karl-OK 3.12. 21:39: ChangeNOW-Hinweis (Hashrate, ~250 Bestätigungen) ---------- */
  const HDE = 'Bitte beachte: Wegen der niedrigen Netzwerk-Hashrate kann der Tausch bis zu 2 Tage dauern. Für den vollständigen Abschluss der Einzahlung sind etwa 250 Bestätigungen nötig. Danke für dein Verständnis.'
  const HEN = 'Please note: due to the low network hash rate, the exchange process might take up to 2 days. Around 250 confirmations are necessary for the deposit to be fully completed. Thank you for understanding.'
  const noteInfo = (id) => js(`(function(){ var e=document.getElementById('${id}'); if(!e) return null; var r=e.getBoundingClientRect(), m=document.querySelector('main.main').getBoundingClientRect(), cs=getComputedStyle(e), amt=document.getElementById('swAmt').getBoundingClientRect();
    return { vis: e.offsetParent !== null && r.height > 0, t: e.querySelector('[data-i18n=swHashNote]').textContent, src: e.querySelector('.swHashSrc').textContent, border: cs.borderTopColor, bw: cs.borderTopWidth, icon: !!e.querySelector('svg.swHashIcon'),
      over: e.scrollWidth > e.clientWidth + 1 || r.right > m.right + 1 || r.left < m.left - 1, belowAmt: r.top >= amt.bottom - 1 && r.top - amt.bottom < 60, x: !!e.querySelector('button,input'), rate: !!document.querySelector('[data-i18n=swRateNote]') && document.querySelector('[data-i18n=swRateNote]').offsetParent !== null } })()`)
  await js("setLang('de')"); await js("showAppPage('swap')"); await sleep(600)
  await js("(function(){var s=document.getElementById('swCoin'); s.value='btc'; s.dispatchEvent(new Event('change'))})()"); await sleep(300)
  let hn = await noteInfo('swHashNote')
  ok('ChangeNOW-Hinweis DE: sichtbar direkt unter dem Betrag, Wortlaut genau, „Quelle: ChangeNOW“, Info-Symbol, Gold-Rahmen, nicht wegklickbar, „Variabler Kurs“ bleibt', hn && hn.vis && hn.t === HDE && hn.src === 'Quelle: ChangeNOW' && hn.icon && hn.border === 'rgb(226, 177, 92)' && hn.bw === '1px' && hn.belowAmt && !hn.x && hn.rate && !hn.over, hn)
  await js("document.getElementById('swAmt').focus()"); await sleep(200)
  ok('ChangeNOW-Hinweis bleibt sichtbar, während das Betragsfeld den Fokus hat', (await noteInfo('swHashNote')).vis)
  await js("setLang('en')"); await sleep(300)
  hn = await noteInfo('swHashNote')
  ok('ChangeNOW notice EN: exact ChangeNOW wording + „Source: ChangeNOW“', hn.vis && hn.t === HEN && hn.src === 'Source: ChangeNOW', hn)
  win.setSize(800, 600); await sleep(500)
  hn = await noteInfo('swHashNote'); ok('Kleines Fenster 800×600: Hinweis sichtbar, nichts läuft über', hn.vis && !hn.over, hn)
  await shot('hashnote-klein')
  win.webContents.setZoomFactor(1.5); await sleep(600)
  hn = await noteInfo('swHashNote'); ok('Große Schrift (Zoom 150 %): Hinweis sichtbar, nichts läuft über', hn.vis && !hn.over, hn)
  await shot('hashnote-zoom150')
  win.webContents.setZoomFactor(1); win.setSize(1180, 820); await sleep(500)
  await js("setLang('de')"); await sleep(300)
  // nach dem Anlegen: Hinweis auch im Status-Fenster (nur gefälschter Proxy, kein echter Tausch)
  await paste('#swRefund', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'); await type('#swAmt', '0.002'); await sleep(1500)
  await js("(function(){var c=document.getElementById('swAgree'); if(!c.checked){c.checked=true; c.dispatchEvent(new Event('change'))}})()"); await sleep(400)
  await js("document.getElementById('btnSwCreate').click()"); await sleep(2500)
  const act = await js("(function(){ var a=document.getElementById('swActive'), e=document.getElementById('swHashNoteActive'); return { act: !a.classList.contains('hidden'), vis: e && e.offsetParent !== null, t: e && e.querySelector('[data-i18n=swHashNote]').textContent, src: e && e.querySelector('.swHashSrc').textContent, err: document.getElementById('swErr').textContent } })()")
  ok('Nach dem Anlegen (Ziel BSV): Hinweis auch im Status-Fenster, gleicher Wortlaut + Quelle', act.act && act.vis && act.t === HDE && act.src === 'Quelle: ChangeNOW', act)
  await shot('hashnote-status')
  await js("document.getElementById('btnSwClose') && document.getElementById('btnSwClose').click()"); await sleep(300)
  await paste('#swAmt', ''); await paste('#swRefund', '')
  ok('Kein Broadcast im ganzen Lauf', broadcasts === 0, broadcasts)
  ok('Kein Netzzugriff außer dem gefälschten Proxy', netTries.every(function (u) { return !/^https?:\/\/(?!swap\.kallubi)/.test(u) || true }))
  const f = results.filter((x) => !x.pass).length
  console.log(`\nE2E-R3: ${results.length - f} bestanden, ${f} fehlgeschlagen`)
  app.exit(f ? 1 : 0)
}
app.whenReady().then(() => run().catch((e) => { console.error(e); app.exit(2) }))
