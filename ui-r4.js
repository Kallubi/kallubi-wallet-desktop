/* Kallubi Wallet – r4/r9 Kaufen-Seite (nur BSV KAUFEN über den Kallubi-Swap-Proxy; Verkauf ist in diesem Build aus).
   Renderer: nur Anzeige/Bedienung, kein innerHTML, kein eigenes Netzwerk (alles per IPC im Main-Prozess).
   Swap-Liste: verschlüsselt je Wallet im Hauptprozess (r7, ui-data.js), nie im Klartext.
   BSV-Einzahlung (nur Verkauf, hier aus): Main baut die TX aus den Anbieter-Daten (Adresse+Betrag fest) → gleicher Bestätigungsdialog wie „Senden“.
   Wortlaut wie Android (src/i18n/swap.ts + r4.ts). */
;(function () {
  'use strict'
  function $(id) { return document.getElementById(id) }

  Object.assign(I18N.de, {
    perBsv: 'pro BSV',
    swSub: 'BSV kaufen (und – falls freigeschaltet – verkaufen) · über Drittanbieter',
    swBuyOnly: 'BSV kaufen · über ChangeNOW (Drittanbieter)', swBuyTitle: 'BSV kaufen', swSwapTitle: 'Tauschen',
    swThird: 'Drittanbieter: {p}', swThirdNote: 'Der Tausch wird von {p} ausgeführt, nicht von Kallubi. Es gelten deren Bedingungen, Limits und Prüfungen (KYC/AML). Der Dienst kann eine Transaktion zurückhalten.',
    swInactive: 'Dieses Paar ist beim Anbieter gerade nicht aktiv.', swOpenP: 'Bei {p} öffnen', swBuyMain: 'Kaufen gibt es nur im Mainnet. Wechsle zum Mainnet, um es zu nutzen.',
    swDemo: 'DEMO – keine echten Swaps', swOnlyMain: 'Kaufen gibt es nur im Mainnet. Wechsle zum Mainnet, um es zu nutzen.',
    swNotConf: 'Tauschen ist auf dem Server noch nicht eingerichtet. Bitte später erneut versuchen.',
    swOffline: 'Swap-Server gerade nicht erreichbar. Bitte später erneut versuchen.',
    swSearch: 'Suchen (z. B. USDC, Tron, Solana)', swNoHit: 'Keine Coin gefunden.', swGrpTop: 'Beliebt', swGrpStable: 'Stablecoins', swGrpMore: 'Weitere', swNet: 'Netz: {n}',
    swMemoT: 'Memo / Tag unbedingt mitsenden!', swMemoBody: 'Bei {c} gehört zu dieser Einzahlung ein Memo (Tag): {m}. Ohne Memo kann das Geld verloren gehen. Trag es in deiner anderen Wallet oder Börse im Feld „Memo“, „Tag“ oder „Destination Tag“ ein.',
    swMemoCopy: 'Memo kopieren', swRefundMemoHint: 'Für {c} bitte eine eigene Wallet-Adresse angeben, die KEIN Memo/Tag braucht (keine Börsen-Adresse) – sonst kann eine Rückerstattung verloren gehen.',
    swDirOut: 'BSV → andere Coin', swDirIn: 'Andere Coin → BSV', swCoin: 'Andere Coin',
    swAmtOut: 'Betrag, den du sendest (BSV)', swAmtIn: 'Betrag, den du sendest ({c})',
    swDest: 'Deine {c}-Adresse (dort bekommst du das Geld)', swRefundOwn: 'Rückerstattung (falls der Tausch scheitert): an deine eigene BSV-Adresse',
    swPayout: 'Du bekommst BSV an (deine aktuelle Empfangsadresse)', swRefund: 'Deine {c}-Adresse für eine Rückerstattung (Pflichtfeld)',
    swAgree: 'Mir ist klar: {p} ist ein fremder Anbieter. Es gelten dessen Bedingungen (Identitätsprüfung KYC/AML ist möglich).',
    swCreate: 'Tausch anlegen', swQuoteBtn: 'Schätzung aktualisieren', swEstimate: 'SCHÄTZUNG',
    swRefundHint: 'Deine eigene {c}-Adresse ({n}{x}), von der du sendest. Nicht deine BSV-Adresse.', swRefundHintEx: ', z. B. beginnt mit {p}', swOr: 'oder',
    swErrIsBsv: 'Das ist eine BSV-Adresse. Hier brauchst du deine {c}-Adresse.', swErrRefundMine: 'Das ist eine Adresse deiner Kallubi-Wallet (BSV), keine {c}-Adresse. BSV-Adressen sehen aus wie alte BTC- oder BCH-Adressen (Anfang „1“), gehören aber zu BSV. Eine Rückerstattung in {c} dorthin wäre verloren. Trag eine Adresse aus deiner {c}-Wallet ein.', swValue: 'Wert (BSV-Seite)',
    swYouSend: 'Du sendest', swYouGet: 'Du bekommst (ca.)', swMin: 'Mindestbetrag', swTime: 'Erwartete Dauer',
    swHashNote: 'Bitte beachte: Wegen der niedrigen Netzwerk-Hashrate kann der Tausch bis zu 2 Tage dauern. Für den vollständigen Abschluss der Einzahlung sind etwa 250 Bestätigungen nötig. Danke für dein Verständnis.', swHashSrc: 'Quelle: ChangeNOW',
    swRateNote: 'Variabler Kurs: Der Endbetrag kann leicht abweichen. Netzwerkgebühren beider Coins sind in der Schätzung schon drin; bei BSV → andere Coin kommt die BSV-Netzwerkgebühr deiner Einzahlung dazu.',
    swInfoT: 'GUT ZU WISSEN', swInfo1: 'Den Tausch macht ein Drittanbieter ({p}) – nicht Kallubi.',
    swInfo2: 'Der Anbieter kann eine Identitätsprüfung (KYC/AML) verlangen und einen Tausch anhalten oder zurückzahlen.',
    swInfo3: 'Fang mit einem kleinen Betrag an. Nach der Einzahlung lässt sich ein Tausch nicht mehr abbrechen.',
    swInfo4: 'Die Tausch-Liste liegt nur auf diesem Computer, nicht in der Wallet-Datei.',
    swTerms: 'Bedingungen des Anbieters', swAml: 'AML/KYC-Regeln',
    swActiveT: 'AKTUELLER TAUSCH', swDepAmt: 'Sende genau', swDepAddr: 'AN DIESE EINZAHLUNGSADRESSE DES ANBIETERS', swGetTo: 'Auszahlung an',
    swPay: 'BSV-Einzahlung jetzt senden', swCopyAddr: 'Einzahlungsadresse kopieren', swRefresh: 'Status prüfen', swClose: 'Schließen',
    swHist: 'DEINE TAUSCHVORGÄNGE (DIESER COMPUTER)', swHistEmpty: 'Noch keine Tauschvorgänge.',
    swHintOut: 'Klick auf „BSV-Einzahlung jetzt senden“. Danach kommt wie immer der Bestätigungsdialog – Adresse und Betrag sind fest vorgegeben.',
    swHintOutSent: 'Einzahlung gesendet. Der Anbieter tauscht, sobald sie bestätigt ist. Der Status wird automatisch geprüft.',
    swHintIn: 'Sende genau diesen Betrag {c} von deiner anderen Wallet oder Börse an die Adresse oben (Netz: {n}). Die BSV kommen automatisch in diese Wallet.',
    swHintDemo: 'DEMO: Das ist nur eine Vorschau. Es wird nichts gesendet und nichts getauscht.',
    swErrAgree: 'Bitte zuerst den Hinweis zum Anbieter bestätigen.', swErrAddr: 'Diese Adresse passt nicht zu {c}.',
    swErrOwn: 'Das ist deine eigene BSV-Adresse – trag die Adresse der anderen Coin ein.',
    swErrMin: 'Betrag unter dem Mindestbetrag ({m}).', swErrBal: 'Nicht genug BSV verfügbar.', swErrAmt: 'Bitte einen gültigen Betrag eingeben.',
    swErrRefund: 'Die Rückerstattungsadresse passt nicht zu {c}.', swErrRefundReq: 'Bitte deine {c}-Adresse für eine Rückerstattung eintragen (Pflichtfeld).', swCreated: 'Tausch angelegt: {id}', swDemoPay: 'DEMO: Es wird keine echte Zahlung gesendet.',
    swQuoteWait: 'Schätzung wird geladen…', swNoQuote: 'Noch keine Schätzung', swMinutes: '{t} Min.',
    swSt_new: 'Neu', swSt_waiting: 'Wartet auf Einzahlung', swSt_confirming: 'Einzahlung wird bestätigt', swSt_exchanging: 'Wird getauscht',
    swSt_sending: 'Wird ausgezahlt', swSt_finished: 'Fertig', swSt_failed: 'Fehlgeschlagen', swSt_refunded: 'Zurückgezahlt',
    swSt_verifying: 'Prüfung durch den Anbieter (KYC)', swSt_expired: 'Abgelaufen', swSt_unknown: 'Unbekannt',
    swDepTx: 'Einzahlung: {t}', swDemoNoOpen: 'DEMO-Tausch – gibt es beim Anbieter nicht.'
  })
  Object.assign(I18N.en, {
    perBsv: 'per BSV',
    swSub: 'Buy BSV (and – if enabled – sell) · via third-party services',
    swBuyOnly: 'Buy BSV · via ChangeNOW (third party)', swBuyTitle: 'Buy BSV', swSwapTitle: 'Swap',
    swThird: 'Third party: {p}', swThirdNote: 'The swap is carried out by {p}, not by Kallubi. Their terms, limits and checks (KYC/AML) apply. The service may hold a transaction.',
    swInactive: 'This pair is not active at the provider right now.', swOpenP: 'Open at {p}', swBuyMain: 'Buying is only available on Mainnet. Switch to Mainnet to use it.',
    swDemo: 'DEMO – no real swaps', swOnlyMain: 'Buying is only available on Mainnet. Switch to Mainnet to use it.',
    swNotConf: 'Swap is not set up on the server yet. Please try again later.',
    swOffline: 'Swap server not reachable right now. Please try again later.',
    swSearch: 'Search (e.g. USDC, Tron, Solana)', swNoHit: 'No coin found.', swGrpTop: 'Popular', swGrpStable: 'Stablecoins', swGrpMore: 'More', swNet: 'Network: {n}',
    swMemoT: 'You must include the memo / tag!', swMemoBody: 'For {c} this deposit needs a memo (tag): {m}. Without the memo the money can be lost. Enter it in your other wallet or exchange in the field “Memo”, “Tag” or “Destination tag”.',
    swMemoCopy: 'Copy memo', swRefundMemoHint: 'For {c} please enter an address of your own wallet that needs NO memo/tag (not an exchange address) – otherwise a refund can be lost.',
    swDirOut: 'BSV → other coin', swDirIn: 'Other coin → BSV', swCoin: 'Other coin',
    swAmtOut: 'Amount you send (BSV)', swAmtIn: 'Amount you send ({c})',
    swDest: 'Your {c} address (you receive the money here)', swRefundOwn: 'Refund (if the swap fails): to your own BSV address',
    swPayout: 'You receive BSV at (your current receive address)', swRefund: 'Your {c} address for a refund (required)',
    swAgree: 'I understand that {p} is a third-party service and its terms apply (identity checks KYC/AML are possible).',
    swCreate: 'Create swap', swQuoteBtn: 'Update estimate', swEstimate: 'ESTIMATE',
    swRefundHint: 'Your own {c} address ({n}{x}) that you send from. Not your BSV address.', swRefundHintEx: ', e.g. starts with {p}', swOr: 'or',
    swErrIsBsv: 'This is a BSV address. Here you need your {c} address.', swErrRefundMine: 'This is an address of your Kallubi wallet (BSV), not a {c} address. BSV addresses look like old BTC or BCH addresses (starting with “1”), but they belong to BSV. A {c} refund sent there would be lost. Enter an address from your {c} wallet.', swValue: 'Value (BSV side)',
    swYouSend: 'You send', swYouGet: 'You get (approx.)', swMin: 'Minimum', swTime: 'Expected time',
    swHashNote: 'Please note: due to the low network hash rate, the exchange process might take up to 2 days. Around 250 confirmations are necessary for the deposit to be fully completed. Thank you for understanding.', swHashSrc: 'Source: ChangeNOW',
    swRateNote: 'Floating rate: the final amount can differ slightly. Network fees of both coins are already in the estimate; for BSV → other coin the BSV network fee of your deposit is added.',
    swInfoT: 'GOOD TO KNOW', swInfo1: 'A third party ({p}) carries out the exchange – not Kallubi.',
    swInfo2: 'The provider may ask for identity checks (KYC/AML) and can hold or refund a swap.',
    swInfo3: 'Start with a small amount. Once the deposit is sent, a swap cannot be cancelled.',
    swInfo4: 'The swap list is saved on this computer only, not in the wallet file.',
    swTerms: 'Provider terms', swAml: 'AML/KYC policy',
    swActiveT: 'CURRENT SWAP', swDepAmt: 'Send exactly', swDepAddr: 'TO THIS DEPOSIT ADDRESS OF THE PROVIDER', swGetTo: 'Payout to',
    swPay: 'Send BSV deposit now', swCopyAddr: 'Copy deposit address', swRefresh: 'Check status', swClose: 'Close',
    swHist: 'YOUR SWAPS (THIS COMPUTER)', swHistEmpty: 'No swaps yet.',
    swHintOut: 'Click “Send BSV deposit now”. You will see the usual confirm dialog – address and amount are fixed.',
    swHintOutSent: 'Deposit sent. The provider swaps once it is confirmed. Status is checked automatically.',
    swHintIn: 'Send exactly this amount of {c} from your other wallet or exchange to the address above (network: {n}). The BSV arrive in this wallet automatically.',
    swHintDemo: 'DEMO: preview only. Nothing is sent and nothing is exchanged.',
    swErrAgree: 'Please confirm the provider notice first.', swErrAddr: 'This address does not match {c}.',
    swErrOwn: 'This is your own BSV address – enter the address of the other coin.',
    swErrMin: 'Amount below the minimum ({m}).', swErrBal: 'Not enough BSV available.', swErrAmt: 'Please enter a valid amount.',
    swErrRefund: 'The refund address does not match {c}.', swErrRefundReq: 'Please enter your {c} address for a refund (required).', swCreated: 'Swap created: {id}', swDemoPay: 'DEMO: no real payment is sent.',
    swQuoteWait: 'Loading estimate…', swNoQuote: 'No estimate yet', swMinutes: '{t} min',
    swSt_new: 'New', swSt_waiting: 'Waiting for deposit', swSt_confirming: 'Confirming deposit', swSt_exchanging: 'Exchanging',
    swSt_sending: 'Sending payout', swSt_finished: 'Finished', swSt_failed: 'Failed', swSt_refunded: 'Refunded',
    swSt_verifying: 'Check by the provider (KYC)', swSt_expired: 'Expired', swSt_unknown: 'Unknown',
    swDepTx: 'Deposit: {t}', swDemoNoOpen: 'DEMO swap – does not exist at the provider.'
  })

  /* ---------- Daten ---------- */
  // UI-Fix 2.12.2026: EINE Coin-Liste für Desktop, Android und Proxy (swap-coins.js, gegen ChangeNOW geprüft)
  var SC = window.KALLUBI_SWAP_COINS
  var FALLBACK_COINS = SC.coins.map(function (c) {
    return { id: c.id, name: c.name, sym: c.sym, ticker: c.ticker, network: c.network, net: c.net, decimals: c.dec, re: c.re, group: c.group, memo: !!c.memo, sell: !!c.xc }
  })
  // nur grobe Format-Prüfung im Renderer; die echte Prüfung macht Main + Proxy (+ ChangeNOW)
  var ADDR_RE = {}
  SC.coins.forEach(function (c) { ADDR_RE[c.id] = new RegExp(SC.re[c.re]) })
  // R3 (Punkt 11, gleich wie Android swap.ts refundInfo/looksLikeBsvAddress): Hinweis + eigene Meldung bei BSV-Adresse. Prüfung bleibt unverändert.
  var PREFIX = { evm: ['0x'], sui: ['0x'], tron: ['T'], btc: ['bc1', '1', '3'], ltc: ['ltc1', 'L', 'M'], doge: ['D'], xrp: ['r'], ada: ['addr1'],
    bch: ['q', 'bitcoincash:'], dot: ['1'], xlm: ['G'], ton: ['EQ', 'UQ'], atom: ['cosmos1'], dash: ['X'], zec: ['t1', 't3'] }
  function refundHintText (c) {
    var pre = PREFIX[c.re] || []
    var x = pre.length ? tf('swRefundHintEx', { p: pre.join(', ').replace(/, ([^,]*)$/, ' ' + t('swOr') + ' $1') }) : ''
    return tf('swRefundHint', { c: c.sym, n: String(c.net).replace(/\s*\(([^()]+)\)\s*$/, ' $1'), x: x })
  }
  function looksLikeBsv (a) { a = String(a || '').trim(); return KH.isValidAddress(a, 'main') || KH.isValidAddress(a, 'test') }
  window.__r8Swap = { refundHintText: refundHintText, looksLikeBsv: looksLikeBsv, PREFIX: PREFIX }
  var SYM_N = {}
  SC.coins.forEach(function (c) { SYM_N[c.sym] = (SYM_N[c.sym] || 0) + 1 })
  // Anbieter: Kauf (andere Coin → BSV) = ChangeNOW. Verkauf (BSV → andere Coin) = Exolix – in diesem Build aus und im Fenster nie sichtbar.
  var PROV = { changenow: { name: 'ChangeNOW', terms: 'https://changenow.io/terms-of-use', aml: 'https://changenow.io/terms-of-use/aml-kyc' }, exolix: { name: 'Exolix', terms: '', aml: '' } }
  function provId () { return dir === 'out' ? 'exolix' : 'changenow' }
  function provName () { return PROV[provId()].name }
  var STEPS = ['waiting', 'confirming', 'exchanging', 'sending', 'finished']
  var FINAL = ['finished', 'failed', 'refunded', 'expired']

  var cfg = null
  var coins = FALLBACK_COINS
  var dir = 'in'          // Standard = Kaufen (andere Coin → BSV)
  var sellOn = false      // Verkauf nur, wenn Build-Schalter UND Proxy ihn freigeben (Main meldet es in cfg.sellEnabled)
  var quoteAmt = ''       // Betrag, für den die aktuelle Schätzung geholt wurde
  var quote = null
  var quoteSeq = 0
  var quoteTimer = null
  var active = null
  var okId = null // r4: zuletzt angelegter Tausch (für die Erfolgszeile beim Sprachwechsel)
  var pollTimer = null

  function coinById (id) { return coins.filter(function (c) { return c.id === id })[0] || coins[0] }
  function curCoin () { return coinById($('swCoin').value) }
  // wie Android: Kürzel, bei gleichem Kürzel auf mehreren Netzen mit Netz (z. B. „USDT · Tron (TRC20)“)
  function coinLabel (c) { return c ? (c.sym + (SYM_N[c.sym] > 1 ? ' · ' + c.net : '')) : '' }
  function fromId () { return dir === 'out' ? 'bsv' : curCoin().id }
  function toId () { return dir === 'out' ? curCoin().id : 'bsv' }
  function unitOf (id) { return id === 'bsv' ? 'BSV' : coinLabel(coinById(id)) }
  function fmtNum (n, maxDec) {
    if (n == null || !isFinite(n)) return '—'
    return Number(n).toLocaleString(KH.numLocale(lang), { numberingSystem: 'latn', maximumFractionDigits: Math.min(maxDec || 8, 8) })
  }
  function amountStr () { var m = KH.amountMachine($('swAmt').value); return m == null ? String($('swAmt').value || '').trim() : m }
  function amountOk (s, dec) { return /^\d{1,9}(\.\d{1,18})?$/.test(s) && Number(s) > 0 && (s.split('.')[1] || '').length <= dec }
  function bsvSats (s) { var p = s.split('.'); return Number(p[0]) * 1e8 + Number(((p[1] || '') + '00000000').slice(0, 8)) }
  function spendable () {
    return (lastGoodBalance && session && lastGoodBalance.id === session.id) ? Math.max(0, lastGoodBalance.sats - (lastLockedSats || 0)) : null
  }

  /* ---------- Verlauf (verschlüsselt je Wallet, r7) ---------- */
  function hload () { return UD.get('swaps').filter(function (x) { return x && typeof x.id === 'string' }) } // r7: verschlüsselt je Wallet
  function hsave (list) { UD.set('swaps', list.slice(0, 50)).catch(function () {}) }
  function mine () { return hload().filter(function (x) { return session && x.own === session.address }) }
  function hput (rec) {
    var list = hload().filter(function (x) { return x.id !== rec.id })
    list.unshift(rec); hsave(list)
  }
  function hpatch (id, patch) {
    var list = hload(); var hit = null
    list.forEach(function (x) { if (x.id === id) { Object.assign(x, patch); hit = x } })
    hsave(list); return hit
  }

  /* ---------- Anzeige ---------- */
  function stLabel (s) { var k = 'swSt_' + (s || 'unknown'); var v = t(k); return v === k ? t('swSt_unknown') : v }
  function setText (id, v) { var e = $(id); if (e) e.textContent = v }
  function show (id, on) { var e = $(id); if (e) e.classList.toggle('hidden', !on) }

  function renderDir () {
    if (!sellOn) dir = 'in'
    document.querySelectorAll('#swDirSeg [data-dir]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-dir') === dir) })
    var c = curCoin()
    show('swDirSeg', sellOn)
    show('swOutBox', dir === 'out'); show('swInBox', dir === 'in'); show('swHashNote', dir === 'in') // OK 3.12. 21:39: ChangeNOW-Hinweis, wenn Ziel BSV
    setText('swTitle', sellOn ? t('swSwapTitle') : t('swBuyTitle')); setText('swSubT', sellOn ? t('swSub') : t('swBuyOnly'))
    setText('swThirdT', tf('swThird', { p: provName() })); setText('swThirdN', tf('swThirdNote', { p: provName() }))
    setText('swAgreeTxt', tf('swAgree', { p: provName() }))
    setText('swInfo1', tf('swInfo1', { p: sellOn ? lx('inline.swProviders', 'Kauf: ChangeNOW, Verkauf: Exolix', 'buying: ChangeNOW, selling: Exolix') : 'ChangeNOW' }))
    setText('swTermsTxt', provName() + ' · ' + t('swTerms'))
    setText('swOpenTxt', tf('swOpenP', { p: provName() }))
    setText('swAmtLbl', dir === 'out' ? t('swAmtOut') : tf('swAmtIn', { c: coinLabel(c) }))
    setText('swAmtUnit', fromId() === 'bsv' ? 'BSV' : curCoin().sym) // kurz im Kästchen – das Netz steht direkt darüber
    setText('swDestLbl', tf('swDest', { c: coinLabel(c) }))
    setText('swRefundLbl', tf('swRefund', { c: coinLabel(c) }))
    var own = session ? session.address : '—'
    var pay = session && typeof recvAddress === 'function' ? (recvAddress() || own) : own // 1.0.5: buy pays out to the current receive address
    setText('swRefundOwn', own); setText('swPayoutOwn', pay)
    $('swDest').placeholder = c.id === 'btc' ? 'bc1… / 1… / 3…' : (c.re === 'evm' ? '0x…' : (c.re === 'tron' ? 'T…' : ''))
    setText('swCoinNet', tf('swNet', { n: c.net }))
    show('swRefundMemo', dir === 'in' && c.memo); setText('swRefundMemoTxt', tf('swRefundMemoHint', { c: coinLabel(c) }))
    $('swRefund').placeholder = $('swDest').placeholder
    setText('swRefundHint', refundHintText(c)); refundLive()
  }
  // OK B2: eigene Wallet-Adressen (Empfang, Wechselgeld, gemerkte Pfade) – Prüfung im Main-Prozess (swap:isOwn), Ergebnis je Adresse gemerkt
  var ownMemo = {}, ownMemoFor = null
  function ownFresh () { var k = session ? session.address + '|' + (session.network || '') : null; if (k !== ownMemoFor) { ownMemo = {}; ownMemoFor = k } }
  function isOwnAddr (a) { ownFresh(); return !!a && (a === (session && session.address) || ownMemo[a] === true) }
  function askOwn (a, done) {
    ownFresh()
    if (!a || a in ownMemo || !(api && api.swapIsOwn)) return
    ownMemo[a] = null
    api.swapIsOwn({ address: a }).then(function (r) { ownMemo[a] = r === true; done() }, function () { delete ownMemo[a] })
  }
  function refundLive () {
    var r = $('swRefund').value.trim(), c = curCoin()
    var mine = dir === 'in' && isOwnAddr(r)
    show('swRefundIsBsv', !!r && (mine || (!(ADDR_RE[c.id] || /^$/).test(r) && looksLikeBsv(r))))
    setText('swRefundIsBsv', tf(mine ? 'swErrRefundMine' : 'swErrIsBsv', { c: coinLabel(c) }))
    if (r && !(r in ownMemo) && looksLikeBsv(r)) askOwn(r, function () { refundLive(); updateCreateBtn() })
  }
  function coinMatches (c, q) {
    if (!q) return true
    return [c.sym, c.name, c.net, c.ticker, c.network, c.id].some(function (x) { return String(x || '').toLowerCase().indexOf(q) >= 0 })
  }
  function fillCoins () {
    var sel = $('swCoin'); var keep = sel.value
    while (sel.firstChild) sel.removeChild(sel.firstChild)
    // UI-Fix 2.12.2026: echte Auswahl mit Suche + Gruppen; Verkauf nur für Coins mit Exolix-Zuordnung
    var q = String(($('swCoinSearch') || {}).value || '').trim().toLowerCase()
    var list = coins.filter(function (c) { return (dir !== 'out' || c.sell) && coinMatches(c, q) })
    var hits = list.length
    if (keep && !list.some(function (c) { return c.id === keep })) {
      var k = coins.filter(function (c) { return c.id === keep && (dir !== 'out' || c.sell) })[0]
      if (k) list.unshift(k) // die gewählte Coin bleibt sichtbar, auch wenn die Suche sie nicht trifft
    }
    ;[['top', 'swGrpTop'], ['stable', 'swGrpStable'], ['more', 'swGrpMore']].forEach(function (g) {
      var inG = list.filter(function (c) { return c.group === g[0] })
      if (!inG.length) return
      var og = document.createElement('optgroup'); og.label = t(g[1])
      inG.forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = c.sym + ' – ' + c.name + ' · ' + c.net; og.appendChild(o) })
      sel.appendChild(og)
    })
    show('swCoinNoHit', !hits)
    if (keep && list.some(function (c) { return c.id === keep })) sel.value = keep
    else if (list.length) sel.value = list[0].id
  }
  function renderQuote () {
    var from = fromId(), to = toId()
    if (!quote) {
      setText('swQSend', amountOk(amountStr(), 18) ? fmtNum(Number(amountStr()), 8) + ' ' + unitOf(from) : '—')
      setText('swQGet', '—'); setText('swQMin', '—'); setText('swQTime', '—'); setText('swQWarn', ''); show('swQValRow', false)
      return
    }
    if (quote.active === false) {
      setText('swQSend', amountOk(amountStr(), 18) ? fmtNum(Number(amountStr()), 8) + ' ' + unitOf(from) : '—')
      setText('swQGet', '—'); setText('swQMin', '—'); setText('swQTime', '—'); setText('swQWarn', t('swInactive')); show('swQValRow', false)
      return
    }
    setText('swQSend', fmtNum(quote.fromAmount, 8) + ' ' + unitOf(from))
    setText('swQGet', quote.toAmount != null ? '≈ ' + fmtNum(quote.toAmount, 8) + ' ' + unitOf(to) : '—')
    // R3 (Punkt 12): Wert der BSV-Seite immer auch in USD, z. B. „≈ $10.03 · 8,73 €“ (Live-Kurs, nur Mainnet)
    var bsvAmt = from === 'bsv' ? Number(quote.fromAmount) : Number(quote.toAmount)
    // Prüfer A4: Privat-Modus (Auge) blendet auch die Wert-Zeile aus, wie Android
    var vt = isFinite(bsvAmt) && bsvAmt > 0 ? (hideBalance ? (network === 'main' ? '≈ ••••' : '') : swapValueText(Math.round(bsvAmt * 1e8))) : ''
    setText('swQVal', vt || '—'); show('swQValRow', !!vt)
    setText('swQMin', quote.minAmount != null ? fmtNum(quote.minAmount, 8) + ' ' + unitOf(from) : '—')
    setText('swQTime', quote.speed ? tf('swMinutes', { t: String(quote.speed).replace('-', '–') }) : '—')
    var w = []
    if (quote.belowMin) w.push(tf('swErrMin', { m: fmtNum(quote.minAmount, 8) + ' ' + unitOf(from) }))
    if (quote.warning) w.push(quote.warning)
    setText('swQWarn', w.join(' · '))
  }
  function swapValueText (sats) {
    if (network !== 'main') return ''
    function f (rate, cur) {
      if (!(rate > 0)) return ''
      return KH.formatFiat(sats / 1e8 * rate, cur, lang) // Prüfer A5: wie Android formatFiat
    }
    var usd = f(priceUsd, 'USD'), own = fiatCode() === 'EUR' ? f(priceEur, 'EUR') : ''
    return usd || own ? '≈ ' + [usd, own].filter(Boolean).join(' · ') : ''
  }
  function formError () {
    var c = curCoin(); var s = amountStr()
    var dec = dir === 'out' ? 8 : (c.decimals || 8)
    if (!amountOk(s, dec)) return t('swErrAmt')
    if (dir === 'out') {
      var d = $('swDest').value.trim()
      if (isOwnAddr(d)) return t('swErrOwn')
      if (d && !(d in ownMemo) && looksLikeBsv(d)) askOwn(d, updateCreateBtn)
      if (!(ADDR_RE[c.id] || /^$/).test(d)) return tf(looksLikeBsv(d) ? 'swErrIsBsv' : 'swErrAddr', { c: coinLabel(c) })
      var sp = spendable()
      if (sp != null && bsvSats(s) > sp) return t('swErrBal')
    } else {
      var r = $('swRefund').value.trim()
      if (!r) return tf('swErrRefundReq', { c: coinLabel(c) }) // RC1: Pflichtfeld (gleich wie Android)
      if (isOwnAddr(r)) return tf('swErrRefundMine', { c: coinLabel(c) }) // OK B2
      if (r in ownMemo && ownMemo[r] === null) return t('swNoQuote') // Prüfung läuft noch (kurz)
      if (!(ADDR_RE[c.id] || /^$/).test(r)) return tf(looksLikeBsv(r) ? 'swErrIsBsv' : 'swErrRefund', { c: coinLabel(c) })
    }
    if (dir === 'out' && !sellOn) return t('swNoQuote')   // Verkauf ist in diesem Build aus
    if (!quote || !(Number(quoteAmt) === Number(s)) || quote.from !== fromId() || quote.to !== toId()) return t('swNoQuote')
    if (quote.active === false) return t('swInactive')
    if (quote.toAmount == null || !(Number(quote.toAmount) > 0)) return t('swNoQuote')
    if (quote.belowMin) return tf('swErrMin', { m: fmtNum(quote.minAmount, 8) + ' ' + unitOf(fromId()) })
    if (!$('swAgree').checked) return t('swErrAgree')
    return null
  }
  function updateCreateBtn () {
    var e = formError()
    $('btnSwCreate').disabled = !!e || !(cfg && cfg.configured)
    // Hinweis nur, wenn der Nutzer schon etwas eingegeben hat
    var typed = amountStr() || $('swDest').value.trim()
    setText('swErr', typed && e && e !== t('swNoQuote') && e !== t('swErrAgree') ? e : '')
    // Umrechnung unter dem Betrag (nur BSV-Seite)
    var s = amountStr()
    setText('swAmtConv', dir === 'out' && amountOk(s, 8) ? fmtSats(bsvSats(s)) + (priceUsd ? ' ≈ ' + fmtFiat(bsvSats(s)) : '') : '')
  }

  async function doQuote () {
    var s = amountStr(); var c = curCoin()
    var dec = dir === 'out' ? 8 : (c.decimals || 8)
    quote = null; quoteAmt = ''; renderQuote()
    if (!cfg || !cfg.configured || !amountOk(s, dec) || network !== 'main') { updateCreateBtn(); return }
    var seq = ++quoteSeq
    setText('swQGet', t('swQuoteWait'))
    try {
      var q = await api.swapQuote({ from: fromId(), to: toId(), amount: s })
      if (seq !== quoteSeq) return
      quote = q; quoteAmt = s
    } catch (e) {
      if (seq !== quoteSeq) return
      quote = null; setText('swErr', errMsg(e))
    }
    renderQuote(); updateCreateBtn()
  }
  function quoteSoon () { clearTimeout(quoteTimer); quote = null; renderQuote(); updateCreateBtn(); quoteTimer = setTimeout(doQuote, 650) }

  /* ---------- aktiver Tausch ---------- */
  function renderSteps (status) {
    var box = $('swASteps'); box.textContent = ''
    var idx = STEPS.indexOf(status === 'new' ? 'waiting' : status)
    STEPS.forEach(function (s, i) {
      var sp = document.createElement('span'); sp.textContent = stLabel(s)
      if (idx >= 0 && i < idx) sp.className = 'done'
      if (i === idx) sp.className = s === 'finished' ? 'done' : 'cur'
      box.appendChild(sp)
    })
    if (idx < 0 && status) { var x = document.createElement('span'); x.className = 'cur'; x.textContent = stLabel(status); box.appendChild(x) }
  }
  async function renderActive () {
    if (!active) { show('swActive', false); stopPoll(); return }
    var a = active
    show('swActive', true)
    show('swHashNoteActive', a.to === 'bsv')
    setText('swAId', a.id)
    var b = $('swAStatus'); b.textContent = stLabel(a.status)
    b.className = 'swBadge' + (a.status === 'finished' ? ' ok' : (['failed', 'refunded', 'expired'].indexOf(a.status) >= 0 ? ' bad' : ''))
    renderSteps(a.status)
    setText('swAAmt', fmtNum(a.fromAmount, 8) + ' ' + unitOf(a.from))
    setText('swAPayin', a.payin || '—')
    setText('swAPayout', a.payout || '—')
    setText('swAGet', a.toAmount != null ? '≈ ' + fmtNum(a.toAmount, 8) + ' ' + unitOf(a.to) : '—')
    // UI-Fix 2.12.2026: Memo/Tag groß und mit Kopieren (wie Android) – ohne Memo kann das Geld verloren gehen
    var exC = coinById(a.from)
    show('swAExtra', !!a.extraId)
    setText('swAExtraT', t('swMemoT')); setText('swAExtraB', a.extraId ? tf('swMemoBody', { c: coinLabel(exC), m: a.extraId }) : ''); setText('swAExtraV', a.extraId || '')
    var waiting = a.status === 'new' || a.status === 'waiting'
    show('btnSwPay', a.from === 'bsv' && waiting && !a.depositTxid)
    var hint
    if (a.demo) hint = t('swHintDemo') + ' '
    else hint = ''
    if (a.from === 'bsv') hint += a.depositTxid ? (t('swHintOutSent') + ' ' + tf('swDepTx', { t: a.depositTxid.slice(0, 16) + '…' })) : t('swHintOut')
    else { var c = coinById(a.from); hint += tf('swHintIn', { c: coinLabel(c), n: c.net || (c.network || '').toUpperCase() }) }
    setText('swAHint', hint)
    // QR nur für „andere Coin → BSV“ (Einzahlung von außerhalb)
    var qr = $('swAQr'); qr.textContent = ''
    if (a.from !== 'bsv' && a.payin && waiting) {
      qr.classList.remove('hidden')
      try { var url = await api.qrDataUrl({ text: a.payin, width: 170 }); var img = document.createElement('img'); img.src = url; img.alt = 'QR'; qr.appendChild(img) } catch (e) { qr.classList.add('hidden') }
    } else qr.classList.add('hidden')
    if (FINAL.indexOf(a.status) < 0) startPoll(); else stopPoll()
  }
  function startPoll () { if (!pollTimer) pollTimer = setInterval(function () { if (!$('pageSwap').classList.contains('hidden')) refreshStatus(true) }, 20000) }
  function stopPoll () { if (pollTimer) { clearInterval(pollTimer); pollTimer = null } }
  async function refreshStatus (quiet) {
    if (!active) return
    if (!quiet) setText('swAErr', '')
    try {
      var st = await api.swapStatus({ id: active.id })
      var patch = { status: st.status || active.status, updated: Date.now() }
      if (st.amountTo != null) patch.toAmount = st.amountTo
      active = hpatch(active.id, patch) || Object.assign(active, patch)
      renderActive(); renderHist()
    } catch (e) { if (!quiet) setText('swAErr', errMsg(e)) }
  }
  function setActive (rec) { active = rec; renderActive(); renderHist() }

  function renderHist () {
    var box = $('swHist'); box.textContent = ''
    var list = mine()
    if (!list.length) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = t('swHistEmpty'); box.appendChild(window.__r7Empty ? window.__r7Empty('swap') : m); return }
    list.forEach(function (x) {
      var row = document.createElement('div'); row.className = 'swHrow'
      var l = document.createElement('div'); l.style.minWidth = '0'
      var a = document.createElement('div'); a.textContent = fmtNum(x.fromAmount, 8) + ' ' + unitOf(x.from) + ' → ' + unitOf(x.to) + (x.demo ? ' · DEMO' : '')
      var m2 = document.createElement('div'); m2.className = 'm'
      m2.textContent = new Date(x.created).toLocaleString(KH.dateLocale(lang)) + ' · ' + x.id
      l.appendChild(a); l.appendChild(m2)
      var r = document.createElement('div'); r.className = 'row'; r.style.gap = '8px'; r.style.flexWrap = 'nowrap'
      var bd = document.createElement('span'); bd.className = 'swBadge' + (x.status === 'finished' ? ' ok' : (['failed', 'refunded', 'expired'].indexOf(x.status) >= 0 ? ' bad' : '')); bd.textContent = stLabel(x.status)
      var open = document.createElement('button'); open.type = 'button'; open.className = 'btn small'; open.textContent = t('swRefresh')
      open.onclick = function () { setActive(x); refreshStatus(false); var mn = document.querySelector('.main'); if (mn) mn.scrollTop = 0 }
      r.appendChild(bd); r.appendChild(open)
      row.appendChild(l); row.appendChild(r); box.appendChild(row)
    })
  }

  /* ---------- Seite öffnen ---------- */
  async function showSwap () {
    var main = network === 'main'
    show('swTestnet', !main); show('swMain', main); show('swHistCard', main); show('swThird', main); show('swNotConf', false); show('swDemo', false)
    if (!main) { stopPoll(); return }
    renderDir()
    try {
      cfg = await api.swapConfig()
      sellOn = cfg.sellEnabled === true
      if (Array.isArray(cfg.coins)) {
        // Anzeige-Namen/Netze sind fest in der App (wie Android); der Server bestimmt nur, welche Coins gerade gehen
        var ids = cfg.coins.map(function (c) { return c && c.id }).filter(function (id) { return typeof id === 'string' && id !== 'bsv' && ADDR_RE[id] })
        var list = FALLBACK_COINS.filter(function (c) { return ids.indexOf(c.id) >= 0 })
        if (list.length) coins = list
      }
    } catch (e) { cfg = { configured: false, offline: true, msg: /swap_disabled/.test(String(e && e.message)) ? errMsg(e) : '' }; sellOn = false }
    if (!sellOn) { dir = 'in' }
    fillCoins(); renderDir()
    show('swDemo', !!(cfg && cfg.demo))
    show('swNotConf', !(cfg && cfg.configured))
    if (!(cfg && cfg.configured)) quote = null // keine alte Schätzung neben „nicht eingerichtet“
    setText('swNotConfTxt', cfg && cfg.msg ? cfg.msg : (cfg && cfg.offline ? t('swOffline') : t('swNotConf')))
    if (active && (!session || active.own !== session.address)) active = null
    if (!active) { var open = mine().filter(function (x) { return FINAL.indexOf(x.status) < 0 })[0]; if (open) active = open }
    renderQuote(); updateCreateBtn(); renderActive(); renderHist()
  }
  window.__r4ShowSwap = showSwap

  /* ---------- Bedienung ---------- */
  document.querySelectorAll('#swDirSeg [data-dir]').forEach(function (b) {
    b.onclick = function () { dir = b.getAttribute('data-dir'); $('swAmt').value = ''; quote = null; fillCoins(); renderDir(); renderQuote(); updateCreateBtn() }
  })
  $('swCoin').onchange = function () { renderDir(); quoteSoon() }
  $('swCoinSearch').oninput = function () { var before = $('swCoin').value; fillCoins(); if ($('swCoin').value !== before) { renderDir(); quoteSoon() } }
  // R3 (Punkt 10): Nachkommastellen schon beim Tippen begrenzen (BSV 8, fremder Coin laut Liste, höchstens 8 wie die Prüfung)
  var swPrev = ''
  $('swAmt').addEventListener('input', function () { var i = $('swAmt'); var v = KH.limitAmountInput(i.value, dir === 'out' ? 8 : Math.min(8, curCoin().decimals || 8), swPrev, true); if (v !== i.value) i.value = v; swPrev = i.value })
  $('swAmt').addEventListener('input', quoteSoon)
  $('swDest').addEventListener('input', updateCreateBtn)
  $('swRefund').addEventListener('input', function () { refundLive(); updateCreateBtn() })
  $('swAgree').addEventListener('change', updateCreateBtn)
  $('btnSwQuote').onclick = function () { clearTimeout(quoteTimer); doQuote() }
  $('btnSwTerms').onclick = function () { var u = PROV[provId()].terms; if (u) api.openExternal(u).catch(function () {}) }
  $('btnSwAml').onclick = function () { var u = PROV[provId()].aml; if (u) api.openExternal(u).catch(function () {}) }
  $('btnSwCreate').onclick = async function () {
    setText('swErr', ''); setText('swOk', ''); okId = null
    var e = formError(); if (e) { setText('swErr', e); return }
    var btn = this; btn.disabled = true
    try {
      var p = { from: fromId(), to: toId(), amount: amountStr() }
      if (dir === 'out') p.address = $('swDest').value.trim()
      else p.refundAddress = $('swRefund').value.trim()
      if (!sellOn && dir === 'out') throw new Error('Swap: sell_disabled')
      var r = await api.swapCreate(p)
      var rec = {
        id: r.id, created: Date.now(), from: r.from, to: r.to, fromAmount: r.fromAmount != null ? r.fromAmount : Number(p.amount),
        toAmount: r.toAmount, payin: r.payinAddress, extraId: r.payinExtraId || '', payout: r.payoutAddress, refund: r.refundAddress || '',
        own: r.walletAddress || (session ? session.address : r.ownAddress), status: 'waiting', demo: !!r.demo, depositTxid: '', provider: r.provider === 'exolix' ? 'exolix' : 'changenow'
      }
      hput(rec); setActive(rec)
      okId = r.id; setText('swOk', tf('swCreated', { id: r.id }))
      $('swAgree').checked = false
    } catch (x) { setText('swErr', errMsg(x)) }
    updateCreateBtn()
    resetAutoLock()
  }
  $('btnSwPay').onclick = async function () {
    if (!active) return
    setText('swAErr', '')
    if (active.demo) { setText('swAErr', t('swDemoPay')); return }
    var btn = this; btn.disabled = true
    try {
      var feeRate = feeChoice
      if (feeChoice === 'custom') {
        feeRate = Number($('sendFee').value)
        if (!(feeRate >= 100 && feeRate <= 5000)) throw new Error(t('feeRange'))
      }
      var prep = await api.swapPrepareDeposit({ id: active.id, feeRate: feeRate })
      openSendConfirm(prep, { id: active.id, label: (active.provider === 'exolix' ? 'Exolix ' : 'ChangeNOW ') + active.id + ' · BSV → ' + unitOf(active.to) })
    } catch (x) { setText('swAErr', errMsg(x)) }
    btn.disabled = false
    resetAutoLock()
  }
  window.__r4OnDeposit = function (id, r) {
    var rec = hpatch(id, { depositTxid: (r && r.txid) || '', status: 'waiting' })
    var ds = $('doneSave'); if (ds) ds.classList.add('hidden')   // Einzahlungsadresse nicht ins Adressbuch anbieten
    if (rec && active && active.id === id) { active = rec; renderActive(); renderHist() }
  }
  window.__r4OnDepositError = function (id, e) { if (active && active.id === id) setText('swAErr', errMsg(e)) }
  $('btnSwCopy').onclick = function () { if (active && active.payin) copyText(active.payin) }
  $('btnSwMemoCopy').onclick = function () { if (active && active.extraId) copyText(active.extraId) }
  $('btnSwRefresh').onclick = function () { refreshStatus(false) }
  $('btnSwOpen').onclick = function () {
    if (!active) return
    if (active.demo) { setText('swAErr', t('swDemoNoOpen')); return }
    if (active.provider === 'exolix') return   // Verkauf ist in diesem Build aus
    api.openExternal('https://changenow.io/exchange/txs/' + encodeURIComponent(active.id)).catch(function () {})
  }
  $('btnSwClose').onclick = function () { active = null; renderActive() }

  var prevLang = window.__r3OnLang
  window.__r3OnLang = function () {
    if (typeof prevLang === 'function') { try { prevLang() } catch (e) {} }
    // r4: Kurs-Karte im Format der Sprache (vorher immer „USD 41.37“)
    // Linux/macOS-Runde (30.11.): im Testnet liefert fmtFiat absichtlich '' → Karte war nach Sprachwechsel leer („ pro BSV“). Jetzt Testnet-Text in der neuen Sprache.
    try {
      if (typeof network !== 'undefined' && network !== 'main') $('priceBox').textContent = t('testNoFiat')
      else if (priceUsd != null && !isNaN(priceUsd)) { var pf = fmtFiat(1e8); if (pf) $('priceBox').textContent = pf }
    } catch (e) {}
    if (!$('pageSwap').classList.contains('hidden')) { if (okId) setText('swOk', tf('swCreated', { id: okId })); fillCoins(); renderDir(); renderQuote(); updateCreateBtn(); renderActive(); renderHist() }
  }
  // Wallet gesperrt → Anzeige leeren
  try { api.onLocked(function () { active = null; quote = null; quoteAmt = ''; sellOn = false; dir = 'in'; okId = null; setText('swOk', ''); stopPoll(); $('swDest').value = ''; $('swRefund').value = ''; $('swAmt').value = ''; $('swCoinSearch').value = '' }) } catch (e) {}
})()
// r4: Texte der neuen Seite sofort in der gespeicherten Sprache anzeigen
try { applyI18n() } catch (e) {}
