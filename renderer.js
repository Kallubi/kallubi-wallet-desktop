// r5 (#18): toter Code window.refreshHdAfterSend entfernt (wurde nirgends aufgerufen)

const api = window.kallubi
if (!api) {
  document.body.textContent = 'Wallet bridge missing. Update main.js + preload.js.'
  throw new Error('no kallubi preload')
}

// r5 (K1, #38, #44): Kopieren mit sichtbarer Rückmeldung „Kopiert ✓“ (Knopf + kurze Meldung).
// secret = true (Seed) → Main löscht die Zwischenablage nach 45 s wieder, der Nutzer bekommt das gesagt.
// r6: kein „secret“-Weg mehr – Seed/WIF/Schlüssel werden nie kopiert (Hauptprozess lehnt sie ab). kind 'txid' = öffentliche Transaktions-ID.
function copyText(x, btn, kind){
  if (!x) return Promise.resolve(null)
  if (!btn && document.activeElement && document.activeElement.tagName === 'BUTTON') btn = document.activeElement
  const p = api.copy(String(x), kind)
  return p.then(function(r){
    if (typeof window.__r5Copied === 'function') window.__r5Copied(btn, r || {})
    return r
  }).catch(function(e){
    if (typeof window.__r5CopyFailed === 'function') window.__r5CopyFailed(btn, e)
    return null
  })
}

/* Sicher Text in ein Element schreiben (kein innerHTML mit fremden Daten). */
function setMsg(box, cls, text){
  if (!box) return
  box.textContent = ''
  const d = document.createElement(cls === 'chip-muted' ? 'span' : 'div')
  d.className = cls === 'chip-muted' ? 'muted' : cls
  d.textContent = String(text == null ? '' : text)
  box.appendChild(d)
}
function statusLine(id, label, ok, text){
  const el = document.getElementById(id)
  if (!el) return
  el.textContent = label + ': '
  const sp = document.createElement('span'); sp.className = ok ? 'ok' : 'bad'; sp.textContent = text
  el.appendChild(sp)
}
;(function(){
  const logo = document.querySelector('.brand img')
  if (logo) logo.addEventListener('error', function(){ logo.style.display = 'none' })
})()

const QRCode = {
  toDataURL: function (text, opts) { return api.qrDataUrl({ text: text, width: opts && opts.width }) }
}

let lang = 'en'
let network = 'main'
let selectedId = null
let session = null
let pendingSeed = null
let hideBalance = false
let priceUsd = null, priceEur = null, priceAt = 0
let priceChecked = false // RC2 (M2): true nur, wenn zwei Kursquellen übereinstimmen – erst dann Eingabe in USD/EUR
let autoTimer = null
let pendingSend = null
api.onLocked(function(){ UD.clear(); if (typeof window.__r5OnLock === 'function') window.__r5OnLock(); if (typeof window.__r6OnLock === 'function') window.__r6OnLock(); if (typeof window.__offlineOnLock === 'function') window.__offlineOnLock(); try { clearSeedForms() } catch (e) {} ; lastGoodBalance=null; clearBalanceState(); beginBalanceSession(); var hb=document.getElementById('hdListBox'); if(hb) hb.textContent=''; fundedN = 0; session = null; document.getElementById('viewApp').classList.add('hidden'); document.getElementById('navApp').classList.add('hidden'); document.getElementById('viewLock').classList.remove('hidden'); document.body.classList.add('locked'); lastRecentList = lastHistList = null; renderWalletList() })

const RECENT_KEY = 'kallubi_recent_addrs'
const DISC_KEY = 'kallubi_disclaimer_ok_v1'

const I18N = {
  de: {
    // Navigation
    overview:'Übersicht', send:'Senden', receive:'Empfangen', history:'Verlauf', timelock:'Spar-Tresor', backup:'Sicherung',
    settings:'Einstellungen', logout:'Wallet sperren',
    footNote:'Kallubi · ohne Gewähr · Nutzung auf eigene Gefahr',
    advanced:'Erweitert', advTip:'Expertenoptionen ein-/ausblenden',
    // Start
    welcome:'Willkommen bei Kallubi Wallet', sub:'Lokal verschlüsselte Wallets · Mainnet & Testnet',
    wallets:'DEINE WALLETS', pw:'Passwort', unlock:'Entsperren', del:'Löschen',
    choiceHead:'WALLET HINZUFÜGEN',
    choiceNewT:'Ich bin neu', choiceNewD:'Neue Wallet erstellen. Du bekommst 12 Wörter – schreib sie auf Papier.', choiceNewX:'Wallet erstellen →',
    choiceSeedT:'Ich habe schon eine Wallet', choiceSeedD:'Mit deinen 12 oder 24 Wörtern wiederherstellen. Der Wallet-Typ wird automatisch erkannt.', choiceSeedX:'Wiederherstellen →',
    choiceWifT:'Ich habe einen privaten Schlüssel', choiceWifD:'Einen einzelnen privaten Schlüssel (WIF) importieren. Ein Schlüssel = eine Adresse.', choiceWifX:'Schlüssel importieren →',
    startImport:'Verschlüsselte Sicherungsdatei importieren', back:'Zurück',
    newTitle:'Neue Wallet erstellen', name:'Name', namePh:'z. B. Alltag', pwNew:'Passwort (min. 12 Zeichen)', pw2:'Passwort wiederholen',
    bip:'Zusatzwort (Passphrase, 13./25. Wort) – optional', paste:'Einfügen', deriv:'Ableitung', path:'Pfad', pathCustom:'Eigener Pfad…',
    seedLen:'Seed-Länge', words12:'12 Wörter', words24:'24 Wörter', gen:'Seed erzeugen', copySeed:'Seed kopieren',
    seedOk:'Ich habe den Seed offline gesichert', save:'Wallet speichern',
    fromSeed:'Wallet wiederherstellen', words:'12 oder 24 Wörter', wordsPh:'wort1 wort2 …',
    autoDetectHint:'Der Wallet-Typ (BIP44 / Kallubi) wird automatisch erkannt. Zusatzwort oder spezieller Pfad? Oben rechts „Erweitert“ einschalten.',
    scanDepth:'Suchtiefe (Gap-Limit)', depthStd:'Standard (20)', depth100:'Tiefensuche 100', depth500:'Tiefensuche 500', depth1000:'Tiefensuche 1000',
    scanBtn:'Pfade automatisch scannen', restore:'Wiederherstellen',
    wifTitle:'Privaten Schlüssel importieren', wifSub:'Ein Schlüssel = eine Adresse. Kein Seed, keine Pfadsuche.',
    wifKeySimple:'Privater Schlüssel (WIF)', wifKeyAdv:'WIF oder 64-stelliger Hex-Schlüssel',
    wifHexHint:'Hex: 64 Zeichen (0-9, a-f) = roher 32-Byte-Schlüssel. Es wird der komprimierte öffentliche Schlüssel verwendet.',
    wifBtn:'Schlüssel importieren',
    startImportTitle:'Verschlüsselte Sicherung importieren',
    startImportHint:'Wähle eine aus Kallubi Wallet exportierte Sicherungsdatei (.json). Nach Klick auf „Datei wählen & importieren“ öffnet sich ein Dateidialog. Du brauchst das Passwort dieser Wallet.',
    importName:'Wallet-Name', importNamePh:'Importierte Wallet', importPw:'Passwort dieser Wallet', startImportBtn:'Datei wählen & importieren',
    // Übersicht
    overviewSub:'Guthaben · letzte Aktivität · Adresse', refresh:'Aktualisieren', hide:'Verbergen', show:'Anzeigen',
    warn:'MAINNET – echtes Guthaben. Nur kleine Beträge.', spendable:'VERFÜGBARES GUTHABEN',
    deepScan:'Tiefensuche…', addr100:'100 Adressen', addr500:'500 Adressen', addr1000:'1000 Adressen',
    recentTx:'LETZTE TRANSAKTIONEN', allTx:'Alle anzeigen →', price:'BSV-KURS', lockedLbl:'Zeitgesperrt',
    addrLabel:'DEINE EMPFANGSADRESSE', copy:'Kopieren', exportQr:'QR speichern (PNG)',
    // Empfangen
    recvSub:'Adresse teilen oder den QR-Code scannen lassen.', copyAddr:'Adresse kopieren',
    recvHint:'Nur BSV an diese Adresse senden – kein BTC oder BCH.', recvRotate:'Neue Adresse für jede Zahlung – alte Adressen bleiben gültig.',
    // Senden
    sendHint:'Drei kurze Schritte · am Ende bestätigst du alles', step1:'Wer bekommt das Geld?', addrPh:'BSV-Adresse einfügen',
    qrLabel:'Adresse aus einem QR-Bild lesen', pickQr:'QR-Bild', recent:'Zuletzt:', step2:'Wie viel?',
    moreRecipients:'WEITERE EMPFÄNGER', addRecv:'Empfänger', step3:'Wie schnell?',
    feeAuto:'Auto (günstigste)', feeAutoSub:'Empfohlen · 110 sat/kB', feeLow:'Sparsam', feeNormal:'Normal', feeHigh:'Schnell', feeCustom:'Eigene Gebühr', feeCustomBad:'Eigene Gebühr: ganze Zahl von 100 bis 5000 sat/kB. Unter 100 sat/kB nimmt das Netz die Zahlung nicht an; über 10.000 sats Gebühr blockiert die Wallet.',
    summary:'ZUSAMMENFASSUNG', youSend:'Du sendest', sumTo:'An', sumFee:'Netzgebühr', sumTotal:'Gesamt', sumAfter:'Danach verfügbar',
    sumNote:'Gebühr ist geschätzt – die genaue Gebühr steht im Bestätigungsdialog.', sendNext:'Prüfen & bestätigen',
    feeLabel:'NETZGEBÜHR (sat/kB)', priceMissing:'Kurs fehlt', noFile:'Keine Datei gewählt',
    sendTitle:'Senden bestätigen', sendConfirm:'Bestätigen', sendCancel:'Abbrechen',
    changeHint:'Rest (Wechselgeld) geht zurück an dich: bei Seed-Wallets an eine neue eigene Adresse aus deinem Seed, bei Einzelschlüsseln an die Sendeadresse.', badAddr:'Ungültige Adresse für dieses Netzwerk',
    sendSuccess:'Gesendet', addrRowPh:'Adresse', sumEst:'≈ {n}', sumExact:'{n} · genau',
    feeHintAuto:'Normal = {r} sat/kB: Mining-Mindestsatz der großen Miner (100 sat/kB) + 10 % Sicherheit, nie darunter. Typische Zahlung ≈ {n} sats (min. 50 sats).',
    feeHintRate:'{r} sat/kB · typische Zahlung ≈ {n} sats · Gebühr richtet sich nach Größe · min. 50, max. 10.000 sats',
    feeRange:'Gebührensatz muss zwischen 100 und 5000 sat/kB liegen', noRecipients:'Empfänger fehlen',
    // Verlauf
    histSub:'Letzte 20 Transaktionen dieser Wallet · Klick öffnet den Explorer', txWord:'Transaktion', unconfirmed:'unbestätigt',
    confirmed:'bestätigt', block:'Block', noTx:'Noch keine Transaktionen – unter „Empfangen“ findest du deine Adresse und den QR-Code', rateLimit:'Datendienst-Limit – bitte gleich nochmal „Aktualisieren“', balStampUpd:'Stand: {t} · wird aktualisiert…', balStampFail:'Stand: {t} · Aktualisierung gerade nicht möglich – neuer Versuch automatisch', balStampFailRl:'Stand: {t} · Datendienst ausgelastet – neuer Versuch automatisch', balUnknownRetry:'neuer Versuch automatisch',
    // Timelock
    tlSub:'Nur in der App · nicht on-chain', tlNew:'NEUE SPERRE', tlAmount:'Betrag (sats)', tlHours:'Stunden', lock:'Sperren',
    active:'AKTIVE SPERREN', hoursInvalid:'Stunden müssen > 0 sein', amountInvalid:'Betrag muss > 0 sein',
    until:'bis', unlockable:'einlösbar', noLocks:'Keine aktiven Sperren', unlockLockBtn:'Einlösen',
    // Backup
    backupSub:'Zuerst Seed · dann verschlüsselte Datei', seedSection:'1 · SEED (WIEDERHERSTELLUNGSWÖRTER)', showSeed:'Seed anzeigen',
    exportTitle:'2 · VERSCHLÜSSELTE DATEI', exportHint:'Kopiert die verschlüsselte Wallet-Datei nach Downloads (z. B. für USB-Sicherung).',
    exportBtn:'Datei exportieren', importTitle:'3 · DATEI IMPORTIEREN', importHint:'Exportierte JSON wieder einbinden (Passwort der Wallet nötig).',
    chooseFile:'Datei wählen', importBtn:'Importieren',
    // Einstellungen
    setSub:'Wird nur auf diesem Computer gespeichert', setLang:'Sprache', setLangD:'Sprache der App',
    setAdvD:'Zeigt Expertenoptionen: Ableitungspfade, Zusatzwort, Gap-/Tiefensuche, Datenquelle, eigene Gebühr, Statusleiste.',
    setAutoLock:'Automatisch sperren', autoHint:'Minuten ohne Aktivität · 0 = aus', setSource:'Datenquelle',
    setSourceD:'Woher Guthaben und Verlauf geladen werden', srcAuto:'Auto (eigener Node wenn synchron, sonst öffentlicher Dienst)', srcWoc:'Nur öffentlicher Dienst',
    note:'WALLET-NOTIZ', notePh:'z. B. Trading / Sparen', saveNote:'Notiz speichern', setStatus:'VERBINDUNGSSTATUS',
    // Dialoge
    delTitle:'Wallet löschen?', delText:'Unwiderruflich. Ohne Seed (und Zusatzwort) keine Wiederherstellung.', delYes:'Endgültig löschen', delNo:'Abbrechen',
    showPw:'Zeigen', hidePw:'Verbergen', discTitle:'Haftungsausschluss', discScrollHint:'Bitte nach unten scrollen', discAccept:'Ich verstehe und akzeptiere', discOk:'Weiter',
    discText:'Die Kallubi Wallet ist Open-Source-Software. Dies ist eine Beta-Version und wird dir so bereitgestellt, wie sie ist. Es geht um echtes Geld, deshalb lies bitte einmal diese Punkte. Nichts in dieser App ist eine Finanz-, Rechts- oder Steuerberatung.\n\n1. Wie besehen, keine Gewährleistung\nDie App wird „wie besehen“ ohne jede Gewährleistung bereitgestellt. Fehler sind möglich. Die Nutzung erfolgt ausschließlich auf eigenes Risiko. Soweit gesetzlich zulässig, haftet der Autor nicht für Verluste, auch nicht für verlorene, gestohlene oder nicht erreichbare Coins.\n\n2. Du hast die Schlüssel\nKallubi verwahrt nichts für dich (non-custodial). Deine Seed-Wörter und Schlüssel bleiben auf deinem Computer. Kallubi hat nie Zugriff auf deine Schlüssel oder dein Guthaben und kann nichts wiederherstellen, rückgängig machen oder sperren.\n\n3. Dein Seed liegt in deiner Verantwortung\nDu allein bist für deine Seed-Wörter und dein Backup verantwortlich. Verlierst du sie und deinen Computer, sind die Coins endgültig weg. Gib sie niemandem weiter. Kallubi fragt nie danach.\n\n4. Transaktionen sind endgültig\nPrüfe vor jedem Senden Adresse und Betrag. Netzwerkgebühren gehen an die Miner und werden nicht erstattet.\n\n5. Spar-Tresor gilt nur in der App\nDie Sperre des Spar-Tresors gilt nur in dieser App. Sie ist keine Sperre auf der Blockchain. Gibst du deine Seed-Wörter in einer anderen Wallet ein oder installierst die App neu, sind die Coins sofort ausgebbar.\n\n6. Tauschen läuft über Drittanbieter\nKauf und Verkauf von BSV übernehmen Drittanbieter (ChangeNOW für den Kauf, wo angeboten Exolix für den Verkauf), nicht Kallubi. Es gelten deren Bedingungen, Kurse, Gebühren, Limits, Wartezeiten sowie Identitäts- und Geldwäsche-Prüfungen (AML). Sie können eine Transaktion zurückhalten oder ablehnen. Für ihren Dienst sind allein sie verantwortlich. Kallubi leitet nur deine Anfrage weiter und ist nicht Partei des Geschäfts.\n\n7. Kurse sind Schätzungen\nFiat-Werte (EUR/USD) sind nur eine Schätzung aus einer öffentlichen Preisquelle und können falsch oder verspätet sein.\n\n8. Beta-Software\nDiese Version ist eine Beta. Beginne mit kleinen Beträgen und teste Wiederherstellen und Senden, bevor du ihr mehr anvertraust.',
    emptyWallets:'Noch keine Wallet – wähle unten, wie du starten möchtest.',
    // Seed / Scan
    modeKallubi:'Kallubi (original)', modeBip:'BIP44 (Standard) / HD-Pfad', modeAuto:'Automatisch erkennen (BIP44 / Kallubi)',
    scanRun:'Scan läuft…', scanPick:'Gewählt: ', enterSeed:'Seed eingeben', pathReq:'Pfad nötig',
    scanHint:'★ = Guthaben · Zeile antippen = Pfad wählen', noPaths:'Keine Pfade gefunden', colPath:'Pfad', colAddr:'Adresse', colSats:'Sats',
    scanHd:'HD scannen', scanning:'Scanne {p}…', noUsedAddr:'Keine benutzten Adressen für {p} (Gap {g})',
    pathLbl:'Pfad: ', derivKallubi:'Ableitung: Kallubi',
    // Status
    apiLbl:'API', priceLbl:'Kurs', nodeLbl:'Node', peers:'Peers', srcAutoShort:'Quelle: Auto', srcWocShort:'Quelle: Öffentlich',
    feeSb:'Gebühr: {f}', autoLockSb:'Auto-Sperre: {m} min', off:'aus', synced:'synchron', offline:'offline', error:'Fehler', nodeChecking:'wird geprüft…', funded:'{n} Adressen mit Guthaben',
    funded:' Adressen mit Guthaben'
  },
  en: {
    overview:'Overview', send:'Send', receive:'Receive', history:'History', timelock:'Savings vault', backup:'Backup',
    settings:'Settings', logout:'Lock wallet',
    footNote:'Kallubi · no warranty · use at your own risk',
    advanced:'Advanced', advTip:'Show/hide expert options',
    welcome:'Welcome to Kallubi Wallet', sub:'Local encrypted wallets · Mainnet & Testnet',
    wallets:'YOUR WALLETS', pw:'Password', unlock:'Unlock', del:'Delete',
    choiceHead:'ADD A WALLET',
    choiceNewT:'I\'m new', choiceNewD:'Create a new wallet. You get 12 words – write them down on paper.', choiceNewX:'Create wallet →',
    choiceSeedT:'I already have a wallet', choiceSeedD:'Restore with your 12 or 24 words. The wallet type is detected automatically.', choiceSeedX:'Restore →',
    choiceWifT:'I have a private key', choiceWifD:'Import a single private key (WIF). One key = one address.', choiceWifX:'Import key →',
    startImport:'Import encrypted backup file', back:'Back',
    newTitle:'Create a new wallet', name:'Name', namePh:'e.g. Everyday', pwNew:'Password (min. 12 characters)', pw2:'Repeat password',
    bip:'Extra word (passphrase, 13th/25th word) – optional', paste:'Paste', deriv:'Derivation', path:'Path', pathCustom:'Custom path…',
    seedLen:'Seed length', words12:'12 words', words24:'24 words', gen:'Generate seed', copySeed:'Copy seed',
    seedOk:'I saved the seed offline', save:'Save wallet',
    fromSeed:'Restore wallet', words:'12 or 24 words', wordsPh:'word1 word2 …',
    autoDetectHint:'The wallet type (BIP44 / Kallubi) is detected automatically. Extra word or special path? Turn on “Advanced” at the top right.',
    scanDepth:'Search depth (gap limit)', depthStd:'Standard (20)', depth100:'Deep search 100', depth500:'Deep search 500', depth1000:'Deep search 1000',
    scanBtn:'Auto-scan paths', restore:'Restore',
    wifTitle:'Import private key', wifSub:'One key = one address. No seed, no path scan.',
    wifKeySimple:'Private key (WIF)', wifKeyAdv:'WIF or 64-character hex key',
    wifHexHint:'Hex: 64 characters (0-9, a-f) = raw 32-byte private key. The compressed public key is used.',
    wifBtn:'Import key',
    startImportTitle:'Import encrypted backup',
    startImportHint:'Choose a backup file (.json) exported from Kallubi Wallet. A file dialog opens after you click “Choose file & import”. You need the password of that wallet.',
    importName:'Wallet name', importNamePh:'Imported wallet', importPw:'Password of that wallet', startImportBtn:'Choose file & import',
    overviewSub:'Balance · recent activity · address', refresh:'Refresh', hide:'Hide', show:'Show',
    warn:'MAINNET – real funds. Small amounts only.', spendable:'SPENDABLE BALANCE',
    deepScan:'Deep scan…', addr100:'100 addresses', addr500:'500 addresses', addr1000:'1000 addresses',
    recentTx:'RECENT TRANSACTIONS', allTx:'Show all →', price:'BSV PRICE', lockedLbl:'Time-locked',
    addrLabel:'YOUR RECEIVE ADDRESS', copy:'Copy', exportQr:'Save QR (PNG)',
    recvSub:'Share this address or let someone scan the QR code.', copyAddr:'Copy address',
    recvHint:'Only send BSV to this address – no BTC or BCH.', recvRotate:'New address for each payment – old addresses stay valid.',
    sendHint:'Three short steps · you confirm everything at the end', step1:'Who gets the money?', addrPh:'Paste a BSV address',
    qrLabel:'Read address from a QR image', pickQr:'QR image', recent:'Recent:', step2:'How much?',
    moreRecipients:'MORE RECIPIENTS', addRecv:'Recipient', step3:'How fast?',
    feeAuto:'Auto (cheapest)', feeAutoSub:'Recommended · 110 sat/kB', feeLow:'Economy', feeNormal:'Normal', feeHigh:'Fast', feeCustom:'Custom fee', feeCustomBad:'Custom fee: whole number from 100 to 5000 sat/kB. Below 100 sat/kB the network does not accept the payment; the wallet blocks fees above 10,000 sats.',
    summary:'SUMMARY', youSend:'You send', sumTo:'To', sumFee:'Network fee', sumTotal:'Total', sumAfter:'Available afterwards',
    sumNote:'Fee is an estimate – the exact fee is shown in the confirmation dialog.', sendNext:'Review & confirm',
    feeLabel:'NETWORK FEE (sat/kB)', priceMissing:'Price unavailable', noFile:'No file chosen',
    sendTitle:'Confirm send', sendConfirm:'Confirm', sendCancel:'Cancel',
    changeHint:'Change (remaining sats) comes back to you: seed wallets use a new address of their own from your seed, single-key wallets use the sending address.', badAddr:'Invalid address for this network',
    sendSuccess:'Sent', addrRowPh:'Address', sumEst:'≈ {n}', sumExact:'{n} · exact',
    feeHintAuto:'Normal = {r} sat/kB: mining minimum of the big miners (100 sat/kB) + 10 % safety, never below. Typical payment ≈ {n} sats (min. 50 sats).',
    feeHintRate:'{r} sat/kB · typical payment ≈ {n} sats · size-based · min 50, max 10,000 sats',
    feeRange:'Fee rate must be 100–5000 sat/kB', noRecipients:'No recipients',
    histSub:'Last 20 transactions of this wallet · click opens the explorer', txWord:'Transaction', unconfirmed:'unconfirmed',
    confirmed:'confirmed', block:'block', noTx:'No transactions yet – open “Receive” to find your address and QR code', rateLimit:'Data service rate limit – try Refresh again shortly', balStampUpd:'As of {t} · updating…', balStampFail:'As of {t} · update not possible right now – retrying automatically', balStampFailRl:'As of {t} · data service busy – retrying automatically', balUnknownRetry:'retrying automatically',
    tlSub:'App-level only · not on-chain', tlNew:'NEW LOCK', tlAmount:'Amount (sats)', tlHours:'Hours', lock:'Lock',
    active:'ACTIVE LOCKS', hoursInvalid:'Hours must be > 0', amountInvalid:'Amount must be > 0',
    until:'until', unlockable:'unlockable', noLocks:'No active locks', unlockLockBtn:'Unlock',
    backupSub:'Seed first · then encrypted file', seedSection:'1 · SEED (RECOVERY WORDS)', showSeed:'Show seed',
    exportTitle:'2 · ENCRYPTED FILE', exportHint:'Copies the encrypted wallet file to Downloads (e.g. for a USB backup).',
    exportBtn:'Export encrypted file', importTitle:'3 · IMPORT FILE', importHint:'Re-import an exported JSON (wallet password required).',
    chooseFile:'Choose file', importBtn:'Import',
    setSub:'Saved on this computer only', setLang:'Language', setLangD:'Language of the app',
    setAdvD:'Shows expert options: derivation paths, extra word, gap/deep scan, data source, custom fee, status bar.',
    setAutoLock:'Auto-lock', autoHint:'minutes without activity · 0 = off', setSource:'Data source',
    setSourceD:'Where balance and history are loaded from', srcAuto:'Auto (own node if synced, else public service)', srcWoc:'Public service only',
    note:'WALLET NOTE', notePh:'e.g. Trading / Savings', saveNote:'Save note', setStatus:'CONNECTION STATUS',
    delTitle:'Delete wallet?', delText:'This cannot be undone. Without your seed (and extra word), funds cannot be recovered.', delYes:'Delete permanently', delNo:'Cancel',
    showPw:'Show', hidePw:'Hide', discTitle:'Disclaimer', discScrollHint:'Please scroll down', discAccept:'I understand and accept', discOk:'Continue',
    discText:'Kallubi Wallet is open-source software. It is a beta release and is provided to you as it is. Real money is at stake, so please read these points once. Nothing in this app is financial, legal or tax advice.\n\n1. As is, no warranty\nThe app is provided "as is", without any warranty. Bugs are possible. Use it entirely at your own risk. To the extent the law allows, the author is not liable for losses, including lost, stolen or unreachable coins.\n\n2. You hold the keys\nKallubi is non-custodial. Your seed words and keys stay on your computer. Kallubi never has access to your keys or your funds and cannot recover, reverse or freeze anything.\n\n3. Your seed is your responsibility\nYou alone are responsible for your seed words and your backup. If you lose them and your computer, the coins are gone for good. Never share them with anyone, and Kallubi will never ask for them.\n\n4. Transactions cannot be undone\nCheck the address and amount before every send. Network fees are paid to miners and are not refundable.\n\n5. Savings vault is app-only\nThe savings vault lock works only inside this app. It is not a lock on the blockchain. If you restore your seed words in another wallet or reinstall the app, the coins can be spent right away.\n\n6. Swaps are third-party services\nBuying or selling BSV is done by third-party services (ChangeNOW for buying, and where offered, Exolix for selling), not by Kallubi. Their terms, rates, fees, limits, delays and identity or anti-money-laundering (AML) checks apply, and they may hold or refuse a transaction. They are solely responsible for their service. Kallubi only passes your request on and is not a party to the trade.\n\n7. Prices are estimates\nFiat values (EUR/USD) are only an estimate from a public price source and may be wrong or delayed.\n\n8. Beta software\nThis version is a beta. Start with small amounts and test restore and send before you trust it with more.',
    emptyWallets:'No wallet yet – choose below how you want to start.',
    modeKallubi:'Kallubi (original)', modeBip:'BIP44 (default) / HD path', modeAuto:'Auto-detect (BIP44 / Kallubi)',
    scanRun:'Scanning…', scanPick:'Selected: ', enterSeed:'Enter seed', pathReq:'Path required',
    scanHint:'★ = funds · tap row = select path', noPaths:'No paths found', colPath:'Path', colAddr:'Address', colSats:'Sats',
    scanHd:'Scan HD', scanning:'Scanning {p}…', noUsedAddr:'No used addresses for {p} (gap {g})',
    pathLbl:'Path: ', derivKallubi:'Derivation: Kallubi',
    apiLbl:'API', priceLbl:'Price', nodeLbl:'Node', peers:'Peers', srcAutoShort:'Source: Auto', srcWocShort:'Source: Public',
    feeSb:'Fee: {f}', autoLockSb:'Auto-lock: {m} min', off:'off', synced:'synced', offline:'offline', error:'error', nodeChecking:'checking…',
    funded:'{n} funded addresses'
  }
}
function t(k){ return (I18N[lang]&&I18N[lang][k])||(I18N.en[k])||k }
/* i18n-105: inline DE/EN texts -> chosen language (falls back to English) */
function lx(key, de, en){ return (window.KL && KL.isExtra(lang)) ? KL.pick(lang, key, de, en) : (lang === 'de' ? de : en) }
function tf(k, vars){ var s = t(k); Object.keys(vars||{}).forEach(function(v){ s = s.split('{'+v+'}').join(String(vars[v])) }); return s }


// r2: Node-Status für Einstellungen, Seitenleiste und Statusleiste (nur Anzeige)
var lastNodeStatus = null
async function refreshNodeUi(){
  const src = document.getElementById('nodeSource')
  let text = t('offline'), ok = false, level = 'bad'
  try {
    const st = await api.nodeStatus()
    lastNodeStatus = st
    if (src) src.value = st.source || 'auto'
  } catch (e) { lastNodeStatus = null }
  var lines = KH.nodeStatusLines(lastNodeStatus, {
    offline: t('offline'), synced: t('synced'), checking: t('nodeChecking'), nodeLbl: t('nodeLbl'),
    nodeSyncing: function (p) { return tf('nodeSyncing', { p: p }) },
    formatBlocks: function (n) { return KH.formatNum(n, lang, 0) }
  })
  text = lines.text; ok = lines.ok; level = lines.level
  statusLine('stNode', t('nodeLbl'), ok, text)
  const side = document.getElementById('sideNode'); if (side) side.textContent = lines.short
  const hn = document.getElementById('hdrNodeText'); if (hn) hn.textContent = lines.short
  const hb = document.getElementById('hdrNode'); if (hb) hb.className = 'hdrNode ' + level
  ;['sideNodeDot','sbNodeDot','hdrNodeDot'].forEach(function(id){ const d = document.getElementById(id); if (d) d.className = 'dot ' + level })
  const sb = document.getElementById('sbNode'); if (sb) sb.textContent = lines.short
  const pe = document.getElementById('sbPeers')
  if (pe) pe.textContent = t('peers') + ' ' + (lastNodeStatus && lastNodeStatus.peers != null ? lastNodeStatus.peers : '—')
  const so = document.getElementById('sbSource')
  if (so) so.textContent = (lastNodeStatus && lastNodeStatus.source === 'woc') ? t('srcWocShort') : t('srcAutoShort')
}

var lastApiOk = false, lastPriceOk = false, lastStatusPending = true
// 1.0.5 fix: pending = no request has finished yet (start, unlock) – shows "…", never the connection warning
function setStatus(apiOk, priceOk, pending){
  lastApiOk = apiOk; lastPriceOk = priceOk; lastStatusPending = !!pending && !apiOk
  statusLine('stApi', t('apiLbl'), apiOk, apiOk ? 'ok' : (lastStatusPending ? '…' : t('error')))
  refreshLastVia(); statusLine('stPrice', t('priceLbl'), priceOk, priceOk ? 'ok' : '—')
}

function updateUnlockBtn(){
  const pw = document.getElementById('pwUnlock').value
  document.getElementById('btnUnlock').disabled = !(selectedId && pw)
}

// r5 (#39, #40): echte Prüfung (Base58Check-Prüfsumme + Netz, nur P2PKH) – dieselbe Regel wie im Main-Prozess.
// Gilt überall: Senden (Schritt 1 grün), weitere Empfänger, Adressbuch, Erfolgsanzeige.
function validateAddress(addr, net){
  if (!addr || typeof addr !== 'string') return false
  return KH.isValidAddress(addr.trim(), net === 'test' ? 'test' : 'main')
}

function loadRecent(){
  // r7: aus dem verschlüsselten Speicher (Zwischenspeicher im Fenster), nicht mehr aus localStorage
  return UD.get('recent')
}
function saveRecent(addr){
  if (!addr) return
  let list = loadRecent().filter(function(x){ return x !== addr })
  list.unshift(addr)
  list = list.slice(0, 5)
  UD.set('recent', list).catch(function(){})
  renderRecent()
}
function renderRecent(){
  const box = document.getElementById('recentBox')
  const list = loadRecent()
  if (!list.length){ setMsg(box, 'chip-muted', '—'); return }
  box.textContent = ''
  list.forEach(function(addr){
    const span = document.createElement('span')
    span.className = 'chip'
    span.textContent = addr.slice(0, 8) + '…' + addr.slice(-4)
    span.title = addr
    span.onclick = function(){
      const a = document.getElementById('sendAddr')
      if (a) { a.value = addr; updateSendSummary() }
    }
    box.appendChild(span)
  })
}

function applyI18n() {
  document.documentElement.lang = lang
  document.querySelectorAll('[data-i18n]').forEach(function(el){ el.textContent = t(el.getAttribute('data-i18n')) })
  document.querySelectorAll('[data-i18n-ph]').forEach(function(el){ el.placeholder = t(el.getAttribute('data-i18n-ph')) })
  document.querySelectorAll('[data-i18n-title]').forEach(function(el){ el.title = t(el.getAttribute('data-i18n-title')) })
  document.getElementById('discText').textContent = t('discText')
  document.getElementById('sendChangeHint').textContent = t('changeHint')
  document.getElementById('hideBalLbl').textContent = hideBalance ? t('show') : t('hide')
  const fileInput = document.getElementById('qrFile')
  if (!fileInput.files || !fileInput.files.length) document.getElementById('qrFileName').textContent = t('noFile')
  const imp = document.getElementById('importFile')
  if (!imp.files || !imp.files.length) document.getElementById('importFileName').textContent = t('noFile')
  document.querySelectorAll('.pw-toggle').forEach(function(b){
    const input = document.getElementById(b.getAttribute('data-target'))
    b.textContent = input && input.type === 'password' ? t('showPw') : t('hidePw')
  })
  document.querySelectorAll('#recvList .r-addr').forEach(function(x){ x.placeholder = t('addrRowPh') })
  __mode1Lang()
  setNetPill()
  showAddrPath()
  setStatus(lastApiOk, lastPriceOk, lastStatusPending)
  try { refreshNodeUi() } catch (e) {}
  updateFeeHint()
  updateSendSummary()
  renderWalletList()
  if (session && balState === 'ok' && lastSpendable != null) setBalanceUi(lastSpendable)
  renderBalStamp() // Nachtrag 9
  if (session && lastRecentList) renderRecentList(lastRecentList)
  if (session && lastHistList) renderHistList(lastHistList)
  if (typeof renderQuizLabels === 'function') renderQuizLabels()
  if (typeof window.__r3OnLang === 'function') window.__r3OnLang()
  if (typeof window.__r2OnLang === 'function') window.__r2OnLang()
}

document.querySelectorAll('.pw-toggle').forEach(function(btn){
  btn.onclick = function(){
    const input = document.getElementById(btn.getAttribute('data-target'))
    if (!input) return
    input.type = input.type === 'password' ? 'text' : 'password'
    applyI18n()
  }
})

function setNetPill(){
  const p = document.getElementById('netPill')
  p.textContent = network === 'main' ? '● MAINNET' : '● TESTNET'
  p.classList.toggle('test', network !== 'main')
  const sb = document.getElementById('sbNet'); if (sb) sb.textContent = network === 'main' ? 'MAINNET' : 'TESTNET'
}
function setNetwork(n){
  network = n === 'main' ? 'main' : 'test'
  setNetPill()
  document.getElementById('tMainWarn').style.display = network === 'main' ? '' : 'none'
  document.getElementById('btnNetMain').classList.toggle('active', network === 'main')
  document.getElementById('btnNetTest').classList.toggle('active', network === 'test')
  selectedId = null
  renderWalletList()
  renderRecent()
  updateUnlockBtn()
}

function clearSeedForms(){
  ;['restoreMnemonic','restoreBip','restoreName','restorePw','restorePw2','newName','newPw','newPw2','newBip','newBip2','wifKey','wifPw','wifPw2','startImportPw'].forEach(function(id){
    const el = document.getElementById(id); if (el) el.value = ''
  })
  document.getElementById('seedPreview').textContent = ''
  const bs = document.getElementById('backupSeed'); if (bs) bs.textContent = ''
  ;['backupPw','importPw','pwUnlock','sendPw','chpwOld','chpwNew','chpwNew2'].forEach(function(id){ const el = document.getElementById(id); if (el) el.value = '' })
  if (typeof window.__r6SeedCleared === 'function') window.__r6SeedCleared()
  document.getElementById('seedConfirm').checked = false
  pendingSeed = null
  if (typeof resetSeedQuiz === 'function') resetSeedQuiz()
  document.getElementById('newErr').textContent = ''
  document.getElementById('seedErr').textContent = ''
}
function showPanelList(){
  document.getElementById('formNew').classList.add('hidden')
  document.getElementById('formSeed').classList.add('hidden')
  if (document.getElementById('formWif')) document.getElementById('formWif').classList.add('hidden')
  if (document.getElementById('formImport')) document.getElementById('formImport').classList.add('hidden')
  document.body.classList.remove('form-open')
  document.getElementById('btnBackList').classList.add('hidden')
  clearSeedForms()
}
function showPanelForm(which){
  clearSeedForms()
  document.getElementById('formNew').classList.toggle('hidden', which !== 'new')
  document.getElementById('formSeed').classList.toggle('hidden', which !== 'seed')
  if (document.getElementById('formWif')) document.getElementById('formWif').classList.toggle('hidden', which !== 'wif')
  if (document.getElementById('formImport')) document.getElementById('formImport').classList.toggle('hidden', which !== 'import')
  document.body.classList.add('form-open')
  const main = document.querySelector('.main'); if (main) main.scrollTop = 0
}

async function renderWalletList(){
  const box = document.getElementById('walletList')
  const errEl = document.getElementById('lockErr')
  let list = []
  try {
    list = await api.listWallets(network)
    if (errEl && errEl.textContent && errEl.textContent.indexOf(t('listErr')) === 0) errEl.textContent = ''
  } catch (e) {
    if (errEl) errEl.textContent = t('listErr') + errMsg(e)
    if (box) setMsg(box, 'err', errMsg(e))
    return
  }
  box.textContent = ''
  document.body.classList.toggle('no-wallets', !list.length)
  if (!list.length){
    const empty = document.createElement('div')
    empty.className = 'empty-wallets'
    empty.textContent = t('emptyWallets')
    box.appendChild(empty)
    updateUnlockBtn()
    return
  }
  list.forEach(function(w){
    const div = document.createElement('div')
    div.className = 'wallet-item' + (selectedId === w.id ? ' active' : '')
    ;['name', 'note', 'addr'].forEach(function(c){ const x = document.createElement('div'); x.className = c; div.appendChild(x) })
    div.querySelector('.name').textContent = w.name
    div.querySelector('.note').textContent = w.note || ''
    div.querySelector('.addr').textContent = w.address
    div.onclick = function(){ selectedId = w.id; renderWalletList(); updateUnlockBtn() }
    box.appendChild(div)
  })
  updateUnlockBtn()
}


function refreshLastVia(){
  var el = document.getElementById('lastVia')
  if (!el) return
  if (window.__lastVia) el.textContent = 'via ' + window.__lastVia
}
function pasteInto(id){
  try {
    // Vorher wurde das Feld hier GELEERT. Jetzt nur Fokus setzen – Einfügen mit Strg+V.
    var el = document.getElementById(id)
    if (el) { el.focus(); el.select && el.select() }
  } catch (e) { /* Einfügen nicht möglich – keine Ausgabe */ }
}
document.addEventListener('click', function(ev){
  var id = ev.target && ev.target.id
  if (id && id.indexOf('btnPaste_')===0) pasteInto(id.slice(9))
})
function fmtPrice(n){ return (n==null||isNaN(n)) ? '—' : Number(n).toFixed(2) }

async function loadPrice(){
  // Kurs holt der Main-Prozess (Renderer darf selbst nicht ins Netz – CSP connect-src 'none')
  let rate
  try { rate = await api.price() } catch (e) {
    // RC2 (M2): kein / unsicherer Kurs → alten Kurs NICHT weiter benutzen
    priceUsd = null; priceEur = null; priceAt = 0; priceChecked = false
    throw e
  }
  if (rate && typeof rate === 'object') {
    priceUsd = Number(rate.USD)
    priceEur = Number(rate.EUR) > 0 ? Number(rate.EUR) : null
    priceAt = Number(rate.at) > 0 ? Number(rate.at) : Date.now()
    priceChecked = rate.checked === true
  } else {
    priceUsd = Number(rate)
    priceEur = null
    priceAt = Date.now()
    priceChecked = false
  }
  // r5 (#17): im Testnet keine Fiat-Werte (Test-Coins sind nichts wert)
  document.getElementById('priceBox').textContent = network === 'main' ? (fmtFiat(1e8) || ((fiatCode() === 'EUR' ? 'EUR ' : 'USD ') + fmtPrice(fiatRate()))) : t('testNoFiat')
}

function showAddrPath(){
  try {
    if (typeof session === 'undefined' || !session) return
    var dp = session.derivationPath || session.derivationMode || ''
    if (recvCur && recvCur.id === session.id && recvCur.rotating && recvCur.path) dp = recvCur.path
    var txt = session.derivationMode === 'wif' ? t('derivWif') : (dp && dp !== 'kallubi' ? (t('pathLbl') + dp) : (dp === 'kallubi' || session.derivationMode === 'kallubi' ? t('derivKallubi') : ''))
    ;['addrPath','addrPathReceive'].forEach(function(id){ var el = document.getElementById(id); if (el) el.textContent = txt })
  } catch(e) {}
}
// Fiat-Anzeige: DE → EUR (wenn vorhanden), sonst USD. Kurse: CoinGecko, Rückfall nur USD.
function fiatLoc(){ return lang==='de' ? 'de-DE' : 'en-US' }
function fiatCode(){ return (lang==='de' && priceEur > 0) ? 'EUR' : 'USD' }
function fiatRate(){ return fiatCode() === 'EUR' ? priceEur : priceUsd }
function fmtFiat(sats){
  if (network !== 'main') return '' // r5 (#17)
  const rate = fiatRate()
  const cur = fiatCode()
  if (rate == null || isNaN(rate) || !(rate > 0)) return ''
  // Prüfer A5: gleiche Regel wie Android formatFiat (auch unter 1 Cent)
  return KH.formatFiat(Number(sats) / 1e8 * rate, cur, lang)
}
function withFiat(sats){ const f = fmtFiat(sats); return fmtSats(sats) + (f ? ' (≈\u00a0' + f.replace(/ /g, '\u00a0') + ')' : '') }
var balState = null, lastSpendable = null // r3: für sofortiges Neu-Formatieren beim Sprachwechsel
function setBalanceUi(spendable){
  balState = 'ok'; lastSpendable = spendable
  showAddrPath()
  if (hideBalance){
    document.getElementById('balSats').textContent = '••••••'
    document.getElementById('balFiat').textContent = '••••'
  } else {
    document.getElementById('balSats').textContent = fmtBsv(spendable) // r5 (#26): Zahlenformat der Sprache
    let line = fmtSats(spendable)
    if (fmtFiat(spendable)) line += ' · ≈ ' + fmtFiat(spendable)
    document.getElementById('balFiat').textContent = line
  }
}

/* Saldo: kommt komplett aus dem Main-Prozess (chain:balance).
   - Während des Ladens: "Saldo wird aktualisiert…"
   - Bei Fehler: "Saldo unbekannt" + letzter bekannter Wert mit Uhrzeit – NIE 0. */
var lastGoodBalance = null   // { id, sats, at }
var lastLockedSats = 0
var balanceBusy = null
// N7 (16.12.): Sitzungszähler – steigt bei jedem Sperren/Abmelden und Entsperren. Ein Ladevorgang einer alten
// Sitzung sperrt die neue Sitzung nicht und schreibt nichts mehr (auch wenn dieselbe Wallet erneut entsperrt wird).
var balanceSeq = 0
var balanceBusySeq = -1
function beginBalanceSession(){ balanceSeq++; balanceBusy = null }
// 1.0.5: rotating receive address (HD wallets) – comes from the main process; fixed wallets keep session.address
var recvCur = null // { id, address, rotating }
function recvAddress(){ return (session && recvCur && recvCur.id === session.id && recvCur.address) ? recvCur.address : (session ? session.address : '') }
function setRecvCur(r){
  if (!session || !r || typeof r.address !== 'string' || !r.address) return
  var changed = !recvCur || recvCur.id !== session.id || recvCur.address !== r.address || recvCur.rotating !== !!r.rotating
  recvCur = { id: session.id, address: r.address, rotating: !!r.rotating, path: typeof r.path === 'string' ? r.path : null }
  if (changed) { showReceiveInfo(); showAddrPath() }
}
async function loadRecvCur(){
  if (!session || !api.receiveAddress) return
  var sid = session.id
  try { var r = await api.receiveAddress(); if (session && session.id === sid) setRecvCur(r) } catch (e) { /* fixed address stays */ }
}
// 1.0.5: light receive check – right away when Receive or Overview opens, every 10 s while Receive is open, every 30 s otherwise
// (unlocked, window visible/active). Advance → normal balance reload. Errors only pause the check (60 s); the balance is never touched here.
var recvCheckBusy = false, recvCheckAt = 0, recvCheckPauseUntil = 0
async function recvCheck(){
  if (!session || recvCheckBusy || !api.receiveCheck || document.visibilityState === 'hidden') return
  if (Date.now() < recvCheckPauseUntil) return
  recvCheckBusy = true
  var sid = session.id
  try {
    var r = await api.receiveCheck()
    if (session && session.id === sid && r) {
      setRecvCur(r)
      if (r.advanced) refreshBalance().catch(function(){})
    }
  } catch (e) { recvCheckPauseUntil = Date.now() + 60000 } finally { recvCheckBusy = false; recvCheckAt = Date.now() }
}
function recvPageOpen(){ var p = document.getElementById('pageReceive'); return !!(p && !p.classList.contains('hidden')) }
setInterval(function(){
  try {
    if (!session || document.visibilityState === 'hidden') return
    var onRecv = recvPageOpen()
    if (!onRecv && !document.hasFocus()) return
    if (Date.now() - recvCheckAt >= (onRecv ? 10000 : 30000) - 250) recvCheck()
  } catch (e) { /* display only */ }
}, 2500)
var qrShownFor = null
function showReceiveInfo(){
  if (!session) return
  var a = recvAddress()
  document.getElementById('addrBox').textContent = a
  document.getElementById('recvAddr').textContent = a
  var rh = document.getElementById('recvRotateHint')
  if (rh) { rh.classList.toggle('hidden', !(recvCur && session && recvCur.id === session.id && recvCur.rotating)) }
  document.getElementById('walletNote').value = session.note || ''
  if (qrShownFor === a && document.getElementById('qr').firstChild) return
  ;(async function(){
    try {
      const url = await QRCode.toDataURL(a, { width: 180, margin: 2 })
      if (recvAddress() !== a) return
      document.getElementById('qr').textContent = ''
      const img = document.createElement('img'); img.src = url
      document.getElementById('qr').appendChild(img)
      qrShownFor = a
    } catch(e){}
  })()
}
/* Nachtrag 9: Der zuletzt VOLLSTÄNDIG geladene Stand bleibt sichtbar (mit „Stand: hh:mm“), während neu geladen wird oder wenn der
   Datendienst gerade nicht antwortet – statt auf „Saldo unbekannt“ zu springen. Reine Anzeige: Senden/Max/Tresor prüft der Hauptprozess.
   „Saldo unbekannt“ nur, wenn es in dieser Sitzung noch nie einen vollständigen Stand gab. Fehlgeschlagene Abrufe werden automatisch
   wiederholt (20 s, 40 s, 80 s, dann alle 160 s), solange die Wallet offen ist. */
var balShown = null       // { id, sats, at } letzter vollständiger Stand (Sitzung oder verschlüsselt gemerkt)
var balStampState = null  // { kind: 'upd'|'fail'|'failRl', at }
var balRetryTimer = null, balRetryN = 0
var balPrimedFor = null
function balClock(at){ try { return new Date(at).toLocaleTimeString(KH.dateLocale(lang), { hour:'2-digit', minute:'2-digit' }) } catch (e) { return '' } }
function renderBalStamp(){
  var el = document.getElementById('balStamp'); if (!el) return
  if (!balStampState || !session) { el.textContent = ''; return }
  var k = balStampState.kind === 'upd' ? 'balStampUpd' : (balStampState.kind === 'failRl' ? 'balStampFailRl' : 'balStampFail')
  el.textContent = tf(k, { t: balClock(balStampState.at) })
}
function setBalStamp(kind, at){ balStampState = kind ? { kind: kind, at: at } : null; renderBalStamp() }
function hasShownBal(){ return !!(balShown && session && balShown.id === session.id) }
function clearBalanceState(){
  balShown = null; balPrimedFor = null; balRetryN = 0
  if (typeof recentRetryTimer !== 'undefined' && recentRetryTimer) { clearTimeout(recentRetryTimer); recentRetryTimer = null }
  if (typeof recentRetryN !== 'undefined') recentRetryN = 0
  if (balRetryTimer) { clearTimeout(balRetryTimer); balRetryTimer = null }
  setBalStamp(null)
}
function scheduleBalanceRetry(){
  if (balRetryTimer || !session) return
  var sid = session.id
  var wait = [20000, 40000, 80000, 160000][Math.min(balRetryN, 3)]
  balRetryN++
  balRetryTimer = setTimeout(function(){
    balRetryTimer = null
    if (!session || session.id !== sid) return
    refreshBalance().catch(function(){})
  }, wait)
}
async function primeBalance(){
  // sofort beim Entsperren: letzter vollständiger Stand (Hauptprozess, verschlüsselt gemerkt) – ohne Netz
  if (!session || balPrimedFor === session.id) return
  var sid = session.id
  balPrimedFor = sid
  try {
    var b = await api.lastBalance()
    if (session && session.id === sid && b && typeof b.sats === 'number' && typeof b.at === 'number' && !hasShownBal()) balShown = { id: sid, sats: b.sats, at: b.at }
  } catch (e) { /* nichts gemerkt */ }
}
function balanceLoadingUi(){
  if (hasShownBal()) {
    setBalanceUi(Math.max(0, balShown.sats - (lastLockedSats || 0)))
    setBalStamp('upd', balShown.at)
    return
  }
  balState = 'loading'
  document.getElementById('balFiat').textContent = lx('inline.balUpdating', 'Saldo wird aktualisiert…', 'Updating balance…')
  if (!lastGoodBalance || !session || lastGoodBalance.id !== session.id) document.getElementById('balSats').textContent = '…'
}
function balanceUnknownUi(msg, mainLast){
  // Hauptprozess kennt einen neueren vollständigen Stand dieser Sitzung → den zeigen
  if (mainLast && session && typeof mainLast.sats === 'number' && typeof mainLast.at === 'number' && (!hasShownBal() || mainLast.at > balShown.at)) balShown = { id: session.id, sats: mainLast.sats, at: mainLast.at }
  scheduleBalanceRetry()
  if (hasShownBal()) {
    setBalanceUi(Math.max(0, balShown.sats - (lastLockedSats || 0)))
    setBalStamp(/429|RATE_LIMITED/.test(String(msg)) ? 'failRl' : 'fail', balShown.at)
    return
  }
  setBalStamp(null)
  balState = 'unknown'
  document.getElementById('balSats').textContent = lx('inline.balUnknown', 'Saldo unbekannt', 'Balance unknown')
  var line = /429/.test(String(msg)) ? t('rateLimit') : String(msg || '')
  line += (line ? ' · ' : '') + t('balUnknownRetry')
  document.getElementById('balFiat').textContent = line
}
// 1.0.5: reload "Recent transactions" and (if open) the history page - after a complete balance load and after every send
var txListsAt = 0
function reloadTxLists(force){
  if (!session) return
  const now = Date.now()
  if (!force && now - txListsAt < 5000) return
  txListsAt = now
  try { Promise.resolve(loadRecentTx()).catch(function(){}) } catch (e) {}
  const hp = document.getElementById('pageHistory')
  if (hp && !hp.classList.contains('hidden')) { try { Promise.resolve(loadHistory()).catch(function(){}) } catch (e) {} }
}
async function refreshBalance(opts){
  if (!session) return
  if (balanceBusy && balanceBusySeq === balanceSeq) return balanceBusy
  const gapOpt = (opts && opts.gap) ? { gap: opts.gap } : {}
  const seq = balanceSeq
  const sess = session
  const mine = function(){ return balanceSeq === seq && session === sess }
  const run = (async function(){
    const sid = session.id
    showReceiveInfo()
    balanceLoadingUi()
    let locked = 0
    try { locked = Number(await api.lockedSats()) || 0 } catch (e) { locked = 0 }
    if (!mine()) return
    lastLockedSats = locked
    await primeBalance() // Nachtrag 9: gemerkten Stand sofort zeigen
    if (!mine() || session.id !== sid) return
    balanceLoadingUi()
    if (typeof window.__r5LockedUi === 'function') window.__r5LockedUi() // r5 (#22, #10): „Zeitgesperrt“ unter dem Saldo, nur wenn > 0
    let f
    try {
      f = await api.getBalance(gapOpt)
    } catch (e) {
      if (mine() && session.id === sid) balanceUnknownUi(errMsg(e))
      throw e
    }
    if (!mine() || session.id !== sid) return
    if (!f || !f.complete || typeof f.sats !== 'number') {
      balanceUnknownUi(errMsg((f && f.errors && f.errors[0]) || ''), f && f.lastGood)
      throw new Error((f && f.errors && f.errors[0]) || 'Saldo unbekannt')
    }
    lastGoodBalance = { id: sid, sats: f.sats, at: Date.now() }
    balShown = { id: sid, sats: f.sats, at: lastGoodBalance.at }
    balRetryN = 0
    if (balRetryTimer) { clearTimeout(balRetryTimer); balRetryTimer = null }
    setBalStamp(null)
    setBalanceUi(Math.max(0, f.sats - locked))
    setStatus(true, lastPriceOk) // data arrived (also after an automatic retry) → connection warning goes away
    if (f.receive) setRecvCur(f.receive) // 1.0.5: rotating receive address moves on after a payment
    if (typeof window.__r5LockedUi === 'function') window.__r5LockedUi()
    var box = document.getElementById('hdListBox')
    fundedN = f.rows.length
    if (box) box.textContent = fundedN > 1 ? tf('funded', { n: fundedN }) : ''
    updateSendSummary()
    reloadTxLists(false) // 1.0.5: after a complete balance load, the lists see every address the balance found
  })()
  balanceBusy = run
  balanceBusySeq = seq
  try { return await run } finally { if (balanceBusy === run) balanceBusy = null }
}

// r5 (#12): Die Sperrzeit steht im Main-Prozess (Einstellung 1–60 Min., gespeichert). Der Renderer meldet nur Aktivität
// (gedrosselt). Main sperrt und schickt 'session:locked' → onLocked räumt das Fenster auf.
var lastActivityPing = 0
function resetAutoLock(){
  if (!session) return
  const now = Date.now()
  if (now - lastActivityPing < 15000) return
  lastActivityPing = now
  api.activity().catch(function(){})
}

function logout(){
  try { api.logout() } catch(e) {}
  clearBalanceState() // Nachtrag 9
  beginBalanceSession(); // N7
  session = null
  if (typeof window.__r5OnLock === 'function') window.__r5OnLock() // r5 (#4): Seed, Passwörter, Formulare leeren
  document.getElementById('viewApp').classList.add('hidden')
  document.getElementById('viewLock').classList.remove('hidden')
  document.getElementById('navApp').classList.add('hidden')
  document.body.classList.add('locked'); lastRecentList = lastHistList = null
  document.getElementById('pwUnlock').value = ''
  document.getElementById('lockErr').textContent = ''
  renderWalletList()
  updateUnlockBtn()
}


  /* mode1-i18n-options */
  try {
    // Optionen nach WERT beschriften (Reihenfolge: BIP44 zuerst)
    ;['restoreMode','newMode'].forEach(function(id){
      var sel = document.getElementById(id); if (!sel) return
      Array.from(sel.options).forEach(function(o){
        if (o.value === 'kallubi') o.text = t('modeKallubi') || o.text
        if (o.value === 'bip44') o.text = t('modeBip') || o.text
        if (o.value === 'auto') o.text = lx('inline.autoDetectPath', 'Automatisch erkennen (BIP44 / Kallubi)', 'Auto-detect (BIP44 / Kallubi)')
      })
    })
    var bs = document.getElementById('btnScanSeed')
    if (bs) bs.textContent = t('scanBtn') || bs.textContent
  } catch (e) {}

function __mode1Lang(){
  /* mode1-i18n-options */
  try {
    // Optionen nach WERT beschriften (Reihenfolge: BIP44 zuerst)
    ;['restoreMode','newMode'].forEach(function(id){
      var sel = document.getElementById(id); if (!sel) return
      Array.from(sel.options).forEach(function(o){
        if (o.value === 'kallubi') o.text = t('modeKallubi') || o.text
        if (o.value === 'bip44') o.text = t('modeBip') || o.text
        if (o.value === 'auto') o.text = t('modeAuto')
      })
    })
    var bs = document.getElementById('btnScanSeed')
    if (bs) bs.textContent = t('scanBtn') || bs.textContent
  } catch (e) {}
}
function showAppPage(name){
  ;['overview','receive','send','history','contacts','timelock','backup','settings','swap','more','support','legal'].forEach(function(p){
    document.getElementById('page'+p[0].toUpperCase()+p.slice(1)).classList.toggle('hidden', p!==name)
  })
  document.querySelectorAll('#navApp button[data-view]').forEach(function(b){
    b.classList.toggle('active', b.dataset.view===name)
  })
  if (name==='history') loadHistory()
  if (name==='timelock') renderLocks()
  if (name==='contacts' && typeof window.__r3RenderContacts === 'function') window.__r3RenderContacts()
  if (name==='swap' && typeof window.__r4ShowSwap === 'function') window.__r4ShowSwap()
  if (name==='send'){ renderRecent(); updateFeeHint(); updateSendSummary() }
  if (name==='receive' || name==='overview') { showReceiveInfo(); recvCheck() } // 1.0.5: rotating receive address
  const main = document.querySelector('.main'); if (main) main.scrollTop = 0
  resetAutoLock()
}

// r2: Empfänger 1 = Felder #sendAddr/#sendAmt (Schritt 1/2). #recvList = weitere Empfänger (nur „Erweitert“).
function ensureRecvRows(){ /* keine automatische Leerzeile mehr */ }

function addRecvRow(addr, amount, unit){
  const box = document.getElementById('recvList')
  const row = document.createElement('div')
  row.className = 'recv-row'
  const inA = document.createElement('input'); inA.className = 'r-addr'; inA.placeholder = t('addrRowPh')
  const inN = document.createElement('input'); inN.className = 'r-amt'; inN.type = 'text'; inN.inputMode = 'decimal'; inN.autocomplete = 'off'; inN.placeholder = '0'
  const sel = document.createElement('select'); sel.className = 'r-unit'
  ;[['sats','sats'],['bsv','BSV'],['usd','≈ USD'],['eur','≈ EUR']].forEach(function(o){ const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op) })
  const del = document.createElement('button'); del.type = 'button'; del.className = 'btn small r-del'; del.textContent = '×'
  row.appendChild(inA); row.appendChild(inN); row.appendChild(sel); row.appendChild(del)
  if (addr) row.querySelector('.r-addr').value = addr
  if (amount != null) row.querySelector('.r-amt').value = amount
  row.querySelector('.r-unit').value = unit || KH.DEFAULT_SEND_UNIT
  row.querySelector('.r-del').onclick = function(){ row.remove(); updateSendSummary() }
  row.addEventListener('input', updateSendSummary); row.addEventListener('change', updateSendSummary)
  box.appendChild(row)
}

// r5 (#9, #34): strenge Prüfung statt stiller Rundung. sats = nur ganze Zahlen, BSV ≤ 8, USD ≤ 2 Nachkommastellen,
// Komma oder Punkt. Leeres Feld → 0 (Aufrufer meldet „Bitte Betrag eingeben“), alles andere Ungültige → klare Meldung.
// K-12: Eingabe auch in EUR (wie Android). Kurs der GEWÄHLTEN Währung, nur im Mainnet; Testnet-Coins haben keinen Kurs.
function isFiatUnit(u){ return u === 'usd' || u === 'eur' }
function fiatPriceFor(u){
  if (network !== 'main') return null
  if (!priceChecked) return null // RC2 (M2): Fiat-EINGABE nur mit bestätigtem Kurs (zwei Quellen), gleich wie Android fiatRateFor
  if (u === 'usd') return priceUsd > 0 ? priceUsd : null
  if (u === 'eur') return priceEur > 0 ? priceEur : null
  return null
}
// K-9 + K-12: Senden-Beträge = strenge Eingabe + Untergrenze 55 sats + Kurs-Alter (Fiat)
function sendAmountOf(val, unit){ return KH.parseSendAmount(val, unit, fiatPriceFor(unit), priceAt) }
function unitToSats(val, unit){
  const r = sendAmountOf(val, unit)
  if (r.ok) return r.sats
  if (r.err === 'empty') return 0
  throw new Error(t('amtErr_' + r.err))
}

function loadSendUnit(){
  try { return KH.parseSavedSendUnit(localStorage.getItem(KH.SEND_UNIT_KEY)) } catch (e) { return KH.DEFAULT_SEND_UNIT }
}
function saveSendUnit(u){
  if (!KH.isAmountUnit(u)) return
  try { localStorage.setItem(KH.SEND_UNIT_KEY, u) } catch (e) {}
}
function paintSendUnit(){
  document.querySelectorAll('#unitSeg [data-unit]').forEach(function(x){ x.classList.toggle('active', x.getAttribute('data-unit') === sendUnit) })
}
var sendUnit = loadSendUnit()
paintSendUnit()
function isAdvanced(){ return document.body.classList.contains('advanced') }
// RC2 (N2/N3): verständlicher Hinweis zur Empfänger-Adresse – leer, anderes Netz, P2SH („3…“), andere Coin (BTC/BCH/ETH/…), sonst Tippfehler
function addrProblemText(addr){
  const p = KH.addressProblem(addr, network)
  if (!p) return ''
  if (p.code === 'missing') return t('addrMissing')
  if (p.code === 'otherNet') return t('addrOtherNet')
  if (p.code === 'p2sh') return t('addrP2sh')
  if (p.code === 'foreign') return t('addrForeign').replace('{c}', p.label)
  return t('addrBadLive')
}
function collectRecipients(){
  const list = []
  function push(address, raw, unit){
    address = String(address || '').trim()
    if (!address && !raw) return
    if (!address) throw new Error(t('addrMissing')) // RC2 (N3): vorher „Ungültige Adresse: “ mit leerem Rest
    if (!validateAddress(address, network)) {
      const p = KH.addressProblem(address, network)
      if (p && (p.code === 'p2sh' || p.code === 'foreign')) throw new Error(addrProblemText(address))
      throw new Error(t('badAddr') + ': ' + address)
    }
    const satoshis = unitToSats(raw, unit)
    if (!(satoshis > 0)) throw new Error(t('amtErr_empty'))
    list.push({ address: address, satoshis: satoshis })
  }
  push(document.getElementById('sendAddr').value, document.getElementById('sendAmt').value, sendUnit)
  // weitere Empfänger zählen NUR, wenn sie sichtbar sind („Erweitert“ an)
  if (isAdvanced()) {
    document.querySelectorAll('#recvList .recv-row').forEach(function(row){
      push(row.querySelector('.r-addr').value, row.querySelector('.r-amt').value, row.querySelector('.r-unit').value)
    })
  }
  if (!list.length) throw new Error(t('noRecipients'))
  return list
}

async function exportQrPng(){
  if (!session) return
  const qa = recvAddress()
  const url = await QRCode.toDataURL(qa, { width: 512, margin: 2 })
  const a = document.createElement('a')
  a.href = url
  a.download = 'kallubi-' + qa.slice(0, 8) + '.png'
  a.click()
}

async function loadHistory(){
  const box = document.getElementById('histBox')
  if (!lastHistList) setMsg(box, 'muted', '…')
  try {
    // Verlauf holt der Main-Prozess (bestätigt + unbestätigt; das alte /history ist abgeschaltet)
    const list = await api.history({ limit: 20 })
    lastHistAt = Date.now()
    renderHistList(list)
  } catch(e){
    var msg = errMsg(e)
    if (lastHistList && !/\b404\b/.test(msg)) { renderHistList(lastHistList); staleNote(box, lastHistAt, msg); return } // Nachtrag 9
    lastHistList = null
    // r2: WhatsOnChain antwortet bei Adressen ohne jede Transaktion mit HTTP 404 → als „keine Transaktionen“ anzeigen
    if (/\b404\b/.test(msg)) { setMsg(box, 'muted', t('noTx')); return }
    setMsg(box, 'err', /429/.test(msg) ? t('rateLimit') : msg)
  }
}
// r2: letzte Listen merken, damit ein Sprachwechsel sie ohne neuen Abruf neu beschriften kann
var lastHistList = null, lastRecentList = null
function renderHistList(list){
  const box = document.getElementById('histBox'); if (!box) return
  lastHistList = list
  if (!list.length){ setMsg(box, 'muted', t('noTx')); return }
  {
    box.textContent = ''
    for (let i = 0; i < list.length; i++) {
      const h = list[i]
      const txUrl = KH.txUrl(network, h.txid)
      const div = document.createElement('div'); div.className = 'hist-item'
      div.appendChild(txIcon(!h.height))
      const mainCol = document.createElement('div'); mainCol.className = 'hmain'
      const a = document.createElement('a'); a.href = '#'; a.textContent = (h.txid||'').slice(0,24)+'…'
      a.onclick = function(ev){ ev.preventDefault(); window.kallubi.openExternal(txUrl) }
      const top = document.createElement('div'); top.className = 'muted'; top.textContent = txWhen(h)
      mainCol.appendChild(a); mainCol.appendChild(top)
      const c = document.createElement('button'); c.type = 'button'; c.className = 'btn small'; c.textContent = t('copy')
      c.onclick = function(){ copyText(h.txid, null, 'txid') }
      div.appendChild(mainCol); div.appendChild(c)
      box.appendChild(div)
    }
  }
}

// r2: Hilfen für Transaktionszeilen (nur DOM, kein innerHTML)
function svgIcon(id){
  // Symbole liegen fertig in index.html (#iconBank) und werden nur geklont
  const src = document.querySelector('#iconBank [data-ic="' + id + '"]')
  return src ? src.cloneNode(true) : document.createElement('span')
}
function txIcon(pending){
  const d = document.createElement('div'); d.className = 'txi' + (pending ? ' pend' : '')
  d.appendChild(svgIcon(pending ? 'i-clock' : 'i-tx')); return d
}
function txWhen(h){
  const loc = KH.dateLocale(lang)
  if (!h.height) return t('unconfirmed')
  let s = h.time ? new Date(h.time*1000).toLocaleString(loc) : ''
  return (s ? s + ' · ' : '') + t('block') + ' ' + h.height
}
// Übersicht: die letzten 5 Transaktionen (chain:history liefert nur txid/Höhe/Zeit – keine Beträge)
/* Nachtrag 9: Verlauf wie Saldo – die zuletzt geladene Liste bleibt stehen (mit „Stand: hh:mm“), statt bei einem Fehler
   zu verschwinden oder bei „…“ hängen zu bleiben. Fehlgeschlagene Abrufe werden automatisch wiederholt. */
var lastRecentAt = 0, lastHistAt = 0, recentRetryTimer = null, recentRetryN = 0
function staleNote(box, at, msg){
  if (!box || !at) return
  var n = document.createElement('div'); n.className = 'muted small'; n.setAttribute('data-stale', '1')
  n.textContent = tf(/429|RATE_LIMITED/.test(String(msg)) ? 'balStampFailRl' : 'balStampFail', { t: balClock(at) })
  box.appendChild(n)
}
function scheduleRecentRetry(){
  if (recentRetryTimer || !session) return
  var sid = session.id
  var wait = [20000, 40000, 80000, 160000][Math.min(recentRetryN, 3)]
  recentRetryN++
  recentRetryTimer = setTimeout(function(){ recentRetryTimer = null; if (session && session.id === sid) loadRecentTx() }, wait)
}
async function loadRecentTx(){
  const box = document.getElementById('ovTxList'); if (!box || !session) return
  if (!lastRecentList) setMsg(box, 'muted', '…')
  try {
    const list = await api.history({ limit: 5 })
    lastRecentAt = Date.now(); recentRetryN = 0
    if (session) setStatus(true, lastPriceOk)
    renderRecentList(list)
  } catch(e){
    var msg = errMsg(e)
    if (/\b404\b/.test(msg)) { lastRecentList = null; setMsg(box, 'muted', t('noTx')); return }
    scheduleRecentRetry()
    if (lastRecentList) { renderRecentList(lastRecentList); staleNote(box, lastRecentAt, msg); return }
    setMsg(box, 'muted', (/429/.test(msg) ? t('rateLimit') : msg) + ' · ' + t('balUnknownRetry'))
  }
}
function renderRecentList(list){
  const box = document.getElementById('ovTxList'); if (!box) return
  lastRecentList = list
  if (!list.length){ setMsg(box, 'muted', t('noTx')); return }
  {
    box.textContent = ''
    list.slice(0, 5).forEach(function(h){
      const txUrl = KH.txUrl(network, h.txid)
      const row = document.createElement('div'); row.className = 'tx'
      row.appendChild(txIcon(!h.height))
      const mid = document.createElement('div')
      const tt = document.createElement('div'); tt.className = 't'; tt.textContent = t('txWord')
      const dd = document.createElement('div'); dd.className = 'd'; dd.textContent = txWhen(h)
      mid.appendChild(tt); mid.appendChild(dd)
      const r = document.createElement('div'); r.className = 'r'
      r.textContent = (h.txid||'').slice(0,8) + '…' + (h.txid||'').slice(-6)
      row.appendChild(mid); row.appendChild(r)
      row.title = h.txid
      row.onclick = function(){ api.openExternal(txUrl) }
      box.appendChild(row)
    })
  }
}

async function renderLocks(){
  const list = await api.locks()
  const box = document.getElementById('tlList')
  if (!list.length){ box.textContent = t('noLocks'); return }
  box.textContent = ''
  const now = Math.floor(Date.now()/1000)
  const loc = KH.dateLocale(lang)
  list.forEach(function(l){
    const div = document.createElement('div'); div.className = 'hist-item'
    const left = Math.max(0, Number(l.lockUnix)-now)
    const until = new Date(Number(l.lockUnix)*1000).toLocaleString(loc)
    let leftTxt = left > 0
      ? (Math.floor(left/3600)+'h '+Math.floor((left%3600)/60)+'m '+(left%60)+'s · '+t('until')+' '+until)
      : (t('unlockable')+' · '+until)
    const info = document.createElement('div'); info.textContent = l.lockSats + ' sats · ' + leftTxt
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn small'
    btn.textContent = t('unlockLockBtn'); btn.disabled = left > 0
    btn.onclick = async function(){
      try { await api.unlockLock({ lockEntry: l }); await renderLocks(); refreshBalance() }
      catch(e){ document.getElementById('tlErr').textContent = errMsg(e) }
    }
    div.appendChild(info); div.appendChild(btn); box.appendChild(div)
  })
}

async function doBroadcast(prepareId, recipients, summary, password){
  // sendet GENAU die im Dialog gezeigte, bereits signierte Transaktion – r6: der Hauptprozess prüft vorher das Wallet-Passwort
  const r = await api.confirmSend({ prepareId: prepareId, lang: lang, password: password }) // r5: Sprache für die native Bestätigung
  window.__lastVia = r.via || ''

  recipients.forEach(function(x){ saveRecent(x.address) })
  const txUrl = KH.txUrl(network, r.txid)
  const wrap = document.getElementById('sendOk')
  wrap.className = 'ok flash'
  wrap.textContent = ''
  wrap.appendChild(document.createTextNode(t('sendSuccess') + ' · ' + (r.via || '?') + ' · ' + r.txid.slice(0, 18) + '… '))
  const open = document.createElement('button'); open.type = 'button'; open.className = 'btn small'; open.textContent = 'Explorer'
  open.onclick = function(){ api.openExternal(txUrl) }
  const cp = document.createElement('button'); cp.type = 'button'; cp.className = 'btn small'; cp.textContent = t('copy')
  cp.onclick = function(){ copyText(r.txid, cp, 'txid') }
  wrap.appendChild(open); wrap.appendChild(cp)
  // r3: große Erfolgsanzeige (ui-r3.js); die Zeile oben bleibt als Rückfall
  if (typeof window.__r3ShowDone === 'function') { try { window.__r3ShowDone(r, recipients, summary || null) } catch (e) {} }
  reloadTxLists(true) // 1.0.5: the sent tx shows up right away (local entry until the node lists it)
  refreshBalance().catch(function(){})
  return r
}

if (document.getElementById('nodeSource')) {
  document.getElementById('nodeSource').onchange = async function(){
    try { await api.nodeSetSource({ source: this.value }); await refreshNodeUi() }
    catch(e){ if (document.getElementById('nodeState')) document.getElementById('nodeState').textContent = errMsg(e) }
  }
}
try { refreshNodeUi() } catch(e) {}
const LANG_KEY = 'kallubi_lang_v1'
var fundedN = 0 // 1.0.5: number of funded addresses (re-rendered on language change)
function setLang(l){
  lang = (l === 'de' || (window.KL && KL.isLang(l))) ? l : 'en'
  try { localStorage.setItem(LANG_KEY, lang) } catch (e) {}
  document.querySelectorAll('select.langSel').forEach(function(sl){ if (sl.value !== lang) sl.value = lang })
  applyI18n()
  var hb = document.getElementById('hdListBox'); if (hb && session) hb.textContent = fundedN > 1 ? tf('funded', { n: fundedN }) : ''
}
document.getElementById('btnNetMain').onclick = function(){ setNetwork('main') }
document.getElementById('btnNetTest').onclick = function(){ setNetwork('test') }
document.getElementById('btnBackList').onclick = showPanelList
document.querySelectorAll('.backBtn').forEach(function(b){ b.onclick = showPanelList })
document.getElementById('btnNew').onclick = function(){ showPanelForm('new') }
document.getElementById('btnSeed').onclick = function(){ showPanelForm('seed') }
document.getElementById('btnWif').onclick = function(){ showPanelForm('wif') }
document.getElementById('btnDoWif').onclick = async function(){
  document.getElementById('wifErr').textContent = ''
  try {
    const name = document.getElementById('wifName').value.trim()
    const key = document.getElementById('wifKey').value.trim()
    const p1 = document.getElementById('wifPw').value
    const p2 = document.getElementById('wifPw2').value
    if (!name) { document.getElementById('wifName').focus(); throw new Error(t('rsNameMissing')) }
    if (!key) { document.getElementById('wifKey').focus(); throw new Error(t('wifKeyMissing')) }
    if (!KH.pwStrength(p1).ok) { document.getElementById('wifPw').focus(); throw new Error(t('rsPwShort')) }
    if (p1 !== p2) { document.getElementById('wifPw2').focus(); throw new Error(t('rsPwDiff')) }
    await api.importWif({ name: name, password: p1, rawKey: key, network: network })
    document.getElementById('wifKey').value = ''
    document.getElementById('wifPw').value = ''
    document.getElementById('wifPw2').value = ''
    showPanelList(); renderWalletList()
  } catch (e) { document.getElementById('wifErr').textContent = errMsg(e) }
}

document.getElementById('btnAddRecv').onclick = function(){ addRecvRow() }
document.getElementById('btnPickQr').onclick = function(){ document.getElementById('qrFile').click() }
document.getElementById('btnPickImport').onclick = function(){ document.getElementById('importFile').click() }

document.getElementById('pwUnlock').addEventListener('input', updateUnlockBtn)
document.getElementById('pwUnlock').addEventListener('keydown', function(ev){
  if (ev.key === 'Enter' && !document.getElementById('btnUnlock').disabled) {
    ev.preventDefault()
    document.getElementById('btnUnlock').click()
  }
})

/* r2 Gebühr: Voreinstellungen werden als NAME an den Main-Prozess gegeben ('auto','low','normal','high');
   der Satz kommt dann aus wallet-config.cjs (FEE_RATES). Die Zahlen hier dienen NUR der Anzeige/Schätzung
   und müssen zu wallet-config.cjs passen. „Eigene Gebühr“ (seit 2.12.2026 für alle) schickt die Zahl 100–5000 sat/kB. */
const FEE_PRESET_RATES = { auto: 110, low: 100, high: 500 } // r20: „Normal“ = auto (110, wie Android); alte Wahl „normal“ → auto
var feeChoice = 'auto'
function currentFeeRate(){
  if (feeChoice === 'custom') return Number(document.getElementById('sendFee').value) || 0
  return FEE_PRESET_RATES[feeChoice] || FEE_PRESET_RATES.auto
}
function setFeeChoice(c){
  if (c === 'normal') c = 'auto'
  feeChoice = (c === 'custom' || FEE_PRESET_RATES[c]) ? c : 'auto'
  document.querySelectorAll('[data-fee]').forEach(function(x){ x.classList.toggle('active', x.getAttribute('data-fee') === feeChoice) })
  const inp = document.getElementById('sendFee')
  if (feeChoice !== 'custom') inp.value = String(currentFeeRate())
  inp.classList.toggle('hidden', feeChoice !== 'custom')
  updateFeeHint(); updateSendSummary()
}
document.querySelectorAll('[data-fee]').forEach(function(b){
  b.onclick = function(){ setFeeChoice(b.getAttribute('data-fee')) }
})
function estFeeSats(rate, outputs){
  // Nur Anzeige: 1 Eingang + Ausgänge (+ Wechselgeld). Die echte Gebühr rechnet der Main-Prozess.
  const size = 10 + 148 + 34 * ((outputs || 1) + 1)
  return Math.min(10000, Math.max(50, Math.ceil(size * rate / 1000)))
}
function updateFeeHint(){
  const el = document.getElementById('feeHint'); if (!el) return
  const r = currentFeeRate()
  const est = estFeeSats(r, 1)
  // UI-Fix 2.12.2026: eigene Gebühr sofort prüfen (wie Android) – ungültig = rote Erklärung statt Schätzung
  const bad = feeChoice === 'custom' && !(Number.isInteger(r) && r >= 100 && r <= 5000)
  el.classList.toggle('err', bad)
  el.textContent = bad ? t('feeCustomBad') : (feeChoice === 'auto' ? tf('feeHintAuto', { r: r, n: est }) : tf('feeHintRate', { r: r, n: est }))
  const sbf = document.getElementById('sbFee')
  if (sbf) sbf.textContent = tf('feeSb', { f: (feeChoice === 'auto' ? 'Normal ' : '') + r + ' sat/kB' })
}
document.getElementById('sendFee').addEventListener('input', function(){ updateFeeHint(); updateSendSummary() })

// r2: Zusammenfassung rechts (nur Anzeige, nichts wird gesendet)
// r5 (#8, #11, #19, #20, #34): echte Gebühr-Schätzung vom Main (alle Münzen), Warnung + Sperre bei „zu wenig“,
// Fehlertexte direkt am Betrag, Beträge ohne Umbruch.
var lastPrep = null
var feeEst = null, feeEstKey = '', feeEstTimer = null
function requestFeeEstimate(total, outputs){
  const key = total + '|' + outputs + '|' + (feeChoice === 'custom' ? currentFeeRate() : feeChoice)
  if (key === feeEstKey) return
  feeEstKey = key; feeEst = null
  clearTimeout(feeEstTimer)
  if (!session || !(total > 0)) return
  feeEstTimer = setTimeout(function(){
    api.estimateFee({ amount: total, outputs: outputs, feeRate: feeChoice === 'custom' ? currentFeeRate() : feeChoice }).then(function(r){
      if (key !== feeEstKey) return
      feeEst = r || null
      updateSendSummary(lastPrep || undefined)
    }).catch(function(){})
  }, 400)
}
function updateSendSummary(exactPrep){
  const box = document.getElementById('sumAmt'); if (!box) return
  if (exactPrep === undefined) lastPrep = null
  let recips = [], err = null
  try { recips = collectRecipients() } catch (e) { err = e }
  const total = recips.reduce(function(s, r){ return s + r.satoshis }, 0)
  const addr = document.getElementById('sendAddr').value.trim()
  const amtRaw = document.getElementById('sendAmt').value
  let amtRes = sendAmountOf(amtRaw, sendUnit)
  document.getElementById('sumTo').textContent = recips.length > 1
    ? (recips.length + ' ' + lx('inline.recipients', 'Empfänger', 'recipients'))
    : (addr ? (addr.length > 22 ? addr.slice(0, 10) + '…' + addr.slice(-8) : addr) : '—')
  const afterEl = document.getElementById('sumAfter')
  afterEl.classList.remove('bad')
  let insufficient = false
  if (!(total > 0)) {
    box.textContent = '—'
    ;['sumFee','sumTotal','sumAfter'].forEach(function(id){ document.getElementById(id).textContent = '—' })
  } else {
    requestFeeEstimate(total, recips.length)
    const exact = !!lastPrep
    const fee = lastPrep ? lastPrep.fee : (feeEst && feeEst.fee != null ? feeEst.fee : estFeeSats(currentFeeRate(), recips.length))
    box.textContent = fmtSats(total)
    document.getElementById('sumFee').textContent = exact ? tf('sumExact', { n: withFiat(fee) }) : tf('sumEst', { n: withFiat(fee) })
    document.getElementById('sumTotal').textContent = withFiat(total + fee)
    const bal = (lastGoodBalance && session && lastGoodBalance.id === session.id) ? Math.max(0, lastGoodBalance.sats - (lastLockedSats || 0)) : null
    if (bal != null && (bal - total - fee < 0 || (feeEst && feeEst.insufficient && !exact))) insufficient = true
    if (insufficient) { afterEl.textContent = t('notEnough'); afterEl.classList.add('bad') }
    else afterEl.textContent = bal == null || hideBalance ? '—' : fmtSats(bal - total - fee)
  }
  ;['sumAmt','sumFee','sumTotal'].forEach(function(id){
    const el = document.getElementById(id); el.classList.toggle('long', el.textContent.length > 22)
  })
  const addrOk = validateAddress(addr, network)
  const amtOk = amtRes.ok
  ;['step1','step2','step3'].forEach(function(id, i){
    const el = document.getElementById(id); if (!el) return
    const done = i === 0 ? addrOk : (i === 1 ? amtOk : (addrOk && amtOk && !insufficient))
    el.classList.toggle('done', !!done)
  })
  // Hinweise direkt an den Feldern (r5 #39, #9)
  const ah = document.getElementById('addrHint')
  if (ah) {
    const bad = addr.length > 0 && !addrOk
    ah.textContent = bad ? addrProblemText(addr) : ''
    document.getElementById('sendAddr').classList.toggle('bad', bad)
  }
  const mh = document.getElementById('amtHint')
  if (mh) {
    const badA = String(amtRaw).trim() !== '' && !amtRes.ok
    mh.textContent = badA ? t('amtErr_' + amtRes.err) : ''
    document.getElementById('sendAmt').classList.toggle('bad', badA)
  }
  const sb = document.getElementById('btnSend')
  if (sb) sb.classList.toggle('blocked', insufficient)
  if (sb) sb.title = insufficient ? t('notEnough') : ''
  window.__r5Insufficient = insufficient
  // Umrechnung unter dem Betrag
  const conv = document.getElementById('amtConv')
  if (conv) {
    const s1 = amtRes.ok ? amtRes.sats : 0
    conv.textContent = s1 > 0 ? (fmtSats(s1) + ' = ' + fmtBsv(s1) + (fmtFiat(s1) ? ' ≈ ' + fmtFiat(s1) : '')) : ''
  }
}
document.getElementById('sendAddr').addEventListener('input', function(){ updateSendSummary() })
document.getElementById('sendAmt').addEventListener('input', function(){ updateSendSummary() })
document.querySelectorAll('#unitSeg [data-unit]').forEach(function(b){
  b.onclick = function(){
    // r5 (#5): beim Wechsel den BETRAG umrechnen (Wert bleibt gleich) – nie die Zahl neu deuten
    const to = b.getAttribute('data-unit')
    if (to === sendUnit) return
    const inp = document.getElementById('sendAmt')
    const toPrice = fiatPriceFor(to)
    if (isFiatUnit(to) && !(toPrice > 0)) { document.getElementById('amtHint').textContent = t('amtErr_price'); return }
    if (isFiatUnit(to) && Date.now() - priceAt > 60000) loadPrice().then(function(){ updateSendSummary() }).catch(function(){})
    const cur = KH.parseAmount(inp.value, sendUnit, fiatPriceFor(sendUnit))
    if (cur.ok) inp.value = KH.amountInputText(cur.sats, to, toPrice, lang)
    else inp.value = ''
    sendUnit = to
    saveSendUnit(to)
    paintSendUnit()
    updateSendSummary()
  }
})

document.getElementById('qrFile').onchange = async function(ev){
  const file = ev.target.files && ev.target.files[0]
  document.getElementById('qrFileName').textContent = (file && file.name) || t('noFile')
  if (!file) return
  const img = new Image(); const url = URL.createObjectURL(file)
  img.onload = async function(){
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = await api.decodeQr({ width: imageData.width, height: imageData.height, data: Array.from(imageData.data) })
    URL.revokeObjectURL(url)
    if (!code || !code.data) {
      document.getElementById('sendErr').textContent = lx('inline.noQr', 'Kein QR erkannt', 'No QR found')
      return
    }
    document.getElementById('sendAddr').value = code.data.trim()
    updateSendSummary()
    document.getElementById('sendErr').textContent = ''
  }
  img.onerror = function(){ document.getElementById('sendErr').textContent = 'Image error' }
  img.src = url
}

document.getElementById('importFile').onchange = function(ev){
  const file = ev.target.files && ev.target.files[0]
  document.getElementById('importFileName').textContent = (file && file.name) || t('noFile')
}

document.getElementById('btnGenSeed').onclick = async function(){
  document.getElementById('newErr').textContent = ''
  try {
    const bip = document.getElementById('newBip').value
    // r5 (#51): Extra-Wort zweimal eingeben – ein Tippfehler ergäbe eine andere, leere Wallet
    const bip2El = document.getElementById('newBip2')
    if (bip && bip2El && bip !== bip2El.value) { bip2El.focus(); throw new Error(t('bipMismatch')) }
    let mode = 'bip44', derivPath = "m/44'/0'/0'/0/0" // Standard für neue Wallets
    if (document.getElementById('newMode')) {
      mode = document.getElementById('newMode').value
      if (mode === 'bip44') {
        const pr = document.getElementById('newPathPreset').value
        derivPath = pr === 'custom' ? document.getElementById('newPathCustom').value.trim() : pr
      }
    }
    const words = document.getElementById('newSeedLen') ? Number(document.getElementById('newSeedLen').value) : 12
    const g = await api.generateSeed({ passphrase: bip, network: network, mode: mode, path: derivPath, words: words })
    pendingSeed = { mnemonic:g.mnemonic, bip:bip, mode:mode, path:derivPath }
    resetSeedQuiz()
    document.getElementById('seedConfirm').checked = false
    document.getElementById('seedPreview').textContent = g.mnemonic
    if (typeof window.__r6SeedShown === 'function') window.__r6SeedShown()
  } catch(e){ document.getElementById('newErr').textContent = errMsg(e) }
}
// r6 (H1): KEIN Kopieren des Seeds – weder per Knopf noch per Strg+C (ui-r6.js blockiert copy/cut/Kontextmenü auf Seed-Flächen).

document.getElementById('btnSaveNew').onclick = async function(){
  document.getElementById('newErr').textContent = ''
  try {
    if (!pendingSeed) throw new Error(t('genFirst'))
    if (!document.getElementById('seedConfirm').checked) throw new Error(t('confirmSeedFirst'))
    const name = document.getElementById('newName').value.trim()
    const p1 = document.getElementById('newPw').value
    const p2 = document.getElementById('newPw2').value
    if (!name) { document.getElementById('newName').focus(); throw new Error(t('rsNameMissing')) } // r5 (#35)
    if (!KH.pwStrength(p1).ok) { document.getElementById('newPw').focus(); throw new Error(t('rsPwShort')) }
    if (p1 !== p2) { document.getElementById('newPw2').focus(); throw new Error(t('rsPwDiff')) }
    // r3: erst Wort-Kontrolle (nicht überspringbar), gespeichert wird erst in btnQuizOk
    startSeedQuiz()
  } catch(e){ document.getElementById('newErr').textContent = errMsg(e) }
}

// r3: Seed-Kontrolle – 3 zufällige Wörter nach Position abfragen, bevor die neue Wallet gespeichert wird.
// Reine UI-Prüfung; Seed-Erzeugung, Verschlüsselung und saveNewWallet sind unverändert.
var seedQuizPos = null
function resetSeedQuiz(){
  seedQuizPos = null
  const q = document.getElementById('seedQuiz'), st = document.getElementById('seedShowStep'), rows = document.getElementById('quizRows')
  if (q) q.classList.add('hidden')
  if (st) st.classList.remove('hidden')
  if (rows) rows.textContent = ''
  const g = document.getElementById('btnGenSeed'); if (g) g.classList.remove('hidden')
}
function renderQuizLabels(){
  document.querySelectorAll('#quizRows [data-pos]').forEach(function(l){ l.textContent = tf('quizWord', { n: l.getAttribute('data-pos') }) })
}
function startSeedQuiz(){
  const words = pendingSeed.mnemonic.trim().split(/\s+/)
  const pick = []
  const rnd = new Uint32Array(1)
  while (pick.length < Math.min(3, words.length)) {
    crypto.getRandomValues(rnd)
    const i = rnd[0] % words.length
    if (pick.indexOf(i) < 0) pick.push(i)
  }
  pick.sort(function(a, b){ return a - b })
  seedQuizPos = pick
  const rows = document.getElementById('quizRows'); rows.textContent = ''
  pick.forEach(function(i){
    const wrap = document.createElement('div'); wrap.className = 'quizRow'
    const l = document.createElement('label'); l.setAttribute('data-pos', String(i + 1))
    const inp = document.createElement('input'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('data-idx', String(i))
    inp.addEventListener('input', function(){ inp.classList.remove('bad'); document.getElementById('newErr').textContent = '' })
    wrap.appendChild(l); wrap.appendChild(inp); rows.appendChild(wrap)
  })
  renderQuizLabels()
  document.getElementById('seedShowStep').classList.add('hidden')
  document.getElementById('seedPreview').textContent = '' // r6: während der Kontrolle steht der Seed nicht mehr im Fenster
  if (typeof window.__r6SeedCleared === 'function') window.__r6SeedCleared()
  document.getElementById('seedQuiz').classList.remove('hidden')
  document.getElementById('btnGenSeed').classList.add('hidden') // während der Kontrolle kein neuer Seed
  const first = rows.querySelector('input'); if (first) first.focus()
}
document.getElementById('btnQuizBack').onclick = function(){
  document.getElementById('newErr').textContent = ''
  resetSeedQuiz()
  if (pendingSeed) { document.getElementById('seedPreview').textContent = pendingSeed.mnemonic; if (typeof window.__r6SeedShown === 'function') window.__r6SeedShown() }
}
document.getElementById('btnQuizOk').onclick = async function(){
  document.getElementById('newErr').textContent = ''
  try {
    if (!pendingSeed || !seedQuizPos) throw new Error(t('genFirst'))
    const words = pendingSeed.mnemonic.trim().split(/\s+/)
    let bad = 0
    document.querySelectorAll('#quizRows input').forEach(function(inp){
      const i = Number(inp.getAttribute('data-idx'))
      const ok = inp.value.trim().toLowerCase() === words[i].toLowerCase()
      inp.classList.toggle('bad', !ok); if (!ok) bad++
    })
    if (bad) throw new Error(t('quizWrong'))
    const name = document.getElementById('newName').value.trim()
    const p1 = document.getElementById('newPw').value
    const p2 = document.getElementById('newPw2').value
    if (p1 !== p2) throw new Error(t('rsPwDiff'))
    await api.saveNewWallet({ name: name, password: p1, mnemonic: pendingSeed.mnemonic, passphrase: pendingSeed.bip, network: network, mode: pendingSeed.mode, path: pendingSeed.path })
    resetSeedQuiz()
    showPanelList(); renderWalletList()
  } catch(e){ document.getElementById('newErr').textContent = errMsg(e) }
}

if (document.getElementById('newMode')) {
  document.getElementById('newMode').onchange = function(){
    const bip = this.value === 'bip44'
    document.getElementById('newPathPreset').disabled = !bip
    document.getElementById('newPathCustom').disabled = !bip
  }
  document.getElementById('newPathPreset').onchange = function(){
    document.getElementById('newPathCustom').classList.toggle('hidden', this.value !== 'custom')
  }
}
// r5: Wiederherstellen (Seed-Prüfung + HD-Scan) → ui-r5-restore.js

document.getElementById('btnUnlock').onclick = async function(){
  document.getElementById('lockErr').textContent = ''
  try {
    if (!selectedId) throw new Error(t('pickWallet'))
    session = await api.unlockWallet({ id: selectedId, password: document.getElementById('pwUnlock').value, network: network })
    beginBalanceSession(); // N7: neue Sitzung lädt selbst, auch wenn ein alter Ladevorgang noch läuft
    await UD.onUnlock(session.network, session.address, session.id) // r7: verschlüsselte Nutzerdaten laden (+ einmalige sichere Übernahme alter Klartext-Daten)
    document.getElementById('viewLock').classList.add('hidden')
    document.getElementById('viewApp').classList.remove('hidden')
    document.getElementById('navApp').classList.remove('hidden')
    document.body.classList.remove('locked')
    document.getElementById('chipName').textContent = session.name || '—'
    document.getElementById('chipAddr').textContent = session.address ? session.address.slice(0, 6) + '…' + session.address.slice(-4) : '—'
    if (typeof window.__r5OnUnlock === 'function') window.__r5OnUnlock()
    showAppPage('overview'); showAddrPath()
    loadRecvCur()
    let apiOk = false, priceOk = false
    setStatus(false, false, true)
    // Nachtrag 9: Verlauf startet gleich mit (nicht erst nach dem Saldo) – alle Anfragen laufen durch den gemeinsamen WoC-Takt im Hauptprozess
    setTimeout(function(){ loadRecentTx() }, 300)
    try { await loadPrice(); priceOk = true; apiOk = true } catch(e){ document.getElementById('priceBox').textContent = network === 'main' ? '—' : t('testNoFiat') } // Nachtrag 8: Testnet offline zeigt „Testnet – kein Kurs“ statt „—“
    try { await refreshBalance(); apiOk = true } catch(e){ /* Anzeige: letzter Stand bzw. "Saldo unbekannt" setzt refreshBalance selbst */ }
    setStatus(apiOk, priceOk)
    resetAutoLock()
  } catch(e){ document.getElementById('lockErr').textContent = errMsg(e) }
}

document.getElementById('btnDeleteWallet').onclick = async function(){
  document.getElementById('lockErr').textContent = ''
  try {
    if (!selectedId) throw new Error(t('pickWallet'))
    if (!document.getElementById('pwUnlock').value) throw new Error(t('enterPw'))
    document.getElementById('delModal').classList.remove('hidden')
  } catch(e){ document.getElementById('lockErr').textContent = errMsg(e) }
}
document.getElementById('delNo').onclick = function(){ document.getElementById('delModal').classList.add('hidden') }
document.getElementById('delYes').onclick = async function(){
  document.getElementById('delModal').classList.add('hidden')
  try {
    await api.deleteWallet({ id: selectedId, password: document.getElementById('pwUnlock').value, network: network })
    selectedId = null
    document.getElementById('pwUnlock').value = ''
    renderWalletList()
    updateUnlockBtn()
  } catch(e){ document.getElementById('lockErr').textContent = errMsg(e) }
}

document.getElementById('btnLogout').onclick = logout
document.getElementById('btnRefresh').onclick = async function(){
  let apiOk = false, priceOk = false
  try { await loadPrice(); priceOk = true; apiOk = true } catch(e){}
  try { await refreshBalance(); apiOk = true } catch(e){}
  setStatus(apiOk, priceOk)
  resetAutoLock()
  setTimeout(function(){ loadRecentTx() }, 800)
}
document.getElementById('deepScan').onchange = async function(){
  const gap = Number(this.value) || 0
  this.value = ''
  if (!gap) return
  try { await refreshBalance({ gap: gap }) } catch(e){}
  resetAutoLock()
}
// r5 (#18): nur die Anzeige umschalten (kein Neuladen übers Netz) und den Zustand speichern
document.getElementById('btnHideBal').onclick = function(){
  hideBalance = !hideBalance
  api.setSettings({ hideBalance: hideBalance }).catch(function(){})
  applyI18n()
  if (balState !== 'ok' && lastGoodBalance && session && lastGoodBalance.id === session.id) setBalanceUi(Math.max(0, lastGoodBalance.sats - (lastLockedSats || 0)))
  if (typeof window.__r5LockedUi === 'function') window.__r5LockedUi()
}
document.getElementById('ovSend').onclick = function(){ showAppPage('send') }
document.getElementById('ovRecv').onclick = function(){ showAppPage('receive') }
document.getElementById('ovAllTx').onclick = function(){ showAppPage('history') }
document.getElementById('btnCopyAddr').onclick = function(){ if(session) copyText(recvAddress(), this) }
document.getElementById('btnCopyAddrOverview').onclick = function(){ if(session) copyText(recvAddress(), this) }
document.getElementById('btnExportQr').onclick = exportQrPng
document.getElementById('btnExportQr2').onclick = exportQrPng
document.getElementById('btnHistRefresh').onclick = loadHistory
document.getElementById('btnTlRefresh').onclick = function(){ var e=document.getElementById('tlErr'); if(e) e.textContent=''; Promise.resolve(refreshBalance()).catch(function(err){ if(e) e.textContent=errMsg(err) }).then(function(){ return renderLocks() }) }
// r5 (#12): Wert 1–60 an Main schicken (dort gespeichert und wirksam)
document.getElementById('autoLockMin').onchange = function(){
  const el = this
  let m = Math.round(Number(String(el.value).replace(',', '.')))
  if (!(m >= 1)) m = 1
  if (m > 60) m = 60
  el.value = String(m)
  api.setSettings({ autoLockMin: m }).then(function(st){ el.value = String(st.autoLockMin); window.__autoLockMin = st.autoLockMin; if (typeof window.__r2OnLang === 'function') window.__r2OnLang(); if (typeof window.__r5Toast === 'function') window.__r5Toast(tf('autoLockSaved', { m: st.autoLockMin })) }).catch(function(){})
  if (typeof window.__r2OnLang === 'function') window.__r2OnLang()
}

document.getElementById('btnSaveNote').onclick = async function(){
  document.getElementById('noteOk').textContent = ''
  try {
    const note = document.getElementById('walletNote').value
    await api.updateMeta({ id: session.id, patch: { note: note }, network: network })
    session.note = note
    document.getElementById('noteOk').textContent = t('savedOk')
    renderWalletList()
  } catch(e){ document.getElementById('noteOk').textContent = errMsg(e) }
}

// r5 (#26): überall dasselbe Zahlenformat der gewählten Sprache (DE „0,75000000 BSV“ / „75.000.000 sats“)
function fmtSats(n){ return KH.formatSats(n, lang) }
function fmtBsv(n){ return KH.formatBsv(n, lang) }
function sumLine(body, label, value, cls){
  const d = document.createElement('div'); d.className = 'sum-line' + (cls ? ' ' + cls : '')
  const l = document.createElement('span'); l.textContent = label + ': '
  const v = document.createElement('span'); v.textContent = value
  d.appendChild(l); d.appendChild(v); body.appendChild(d)
  return d
}

document.getElementById('btnSend').onclick = async function(){
  document.getElementById('sendErr').textContent = ''
  document.getElementById('sendOk').textContent = ''
  document.getElementById('sendOk').className = 'ok'
  const sendBtn = document.getElementById('btnSend')
  try {
    const recipients = collectRecipients()
    if (window.__r5Insufficient) throw new Error(t('notEnough')) // r5 (#8)
    let feeRate = feeChoice
    if (feeChoice === 'custom') {
      feeRate = Number(document.getElementById('sendFee').value)
      if (!(feeRate >= 100 && feeRate <= 5000)) throw new Error(t('feeRange'))
    }
    if (sendBtn) sendBtn.disabled = true
    // Main-Prozess baut + signiert die TX, sendet aber noch NICHT
    const prep = await api.prepareSend({ recipients: recipients, feeRate: feeRate })
    lastPrep = prep; updateSendSummary(prep)
    openSendConfirm(prep, null)
  } catch(e){ document.getElementById('sendErr').textContent = errMsg(e) }
  if (sendBtn) sendBtn.disabled = false
  resetAutoLock()
}

// Gemeinsamer Bestätigungsdialog (Senden + r4 Swap-Einzahlung). swap = { id, label } oder null.
function openSendConfirm(prep, swap){
    pendingSend = { prepareId: prep.prepareId, recipients: prep.recipients, summary: { amount: prep.amount, fee: prep.fee, total: prep.total }, swapId: swap ? swap.id : null }
    const de = lang === 'de'
    const cx = function (key, d, e) { return lx(key, d, e) }
    document.getElementById('sendModalTitle').textContent = cx('sendConfirm.title', 'Senden bestätigen', 'Confirm send')
    const body = document.getElementById('sendModalBody'); body.textContent = ''
    // r6: Netz-Abzeichen IMMER sichtbar (MAINNET = echtes Geld, rot/gold; TESTNET = grün) + Warnungen bei „alles senden“ / großem Betrag
    const badges = document.getElementById('sendBadges'); badges.textContent = ''
    const nb = document.createElement('span'); nb.className = 'netBadge ' + (prep.network === 'main' ? 'main' : 'test')
    nb.textContent = prep.network === 'main' ? cx('sendConfirm.netMain', 'MAINNET · echtes Geld', 'MAINNET · real money') : cx('sendConfirm.netTest', 'TESTNET · Testgeld', 'TESTNET · test coins')
    badges.appendChild(nb)
    if (prep.sendAll) { const w = document.createElement('span'); w.className = 'warnBadge'; w.setAttribute('role', 'alert'); w.textContent = cx('sendConfirm.warnAll', '⚠ Du sendest dein GESAMTES Guthaben', '⚠ You are sending your ENTIRE balance'); badges.appendChild(w) }
    else if (prep.large) { const w = document.createElement('span'); w.className = 'warnBadge'; w.setAttribute('role', 'alert'); w.textContent = cx('sendConfirm.warnLarge', '⚠ Großer Betrag – Adresse doppelt prüfen', '⚠ Large amount – double-check the address'); badges.appendChild(w) }
    // Launch-Fix 9.12.2026: Hinweis bei auffaellig hoher Gebuehr (gleiche Schwellen/Texte wie Android); nur Hinweis, Senden-Knopf bleibt
    const fw = KH.feeWarning(prep.fee, prep.amount)
    if (fw !== 'none') { const w = document.createElement('span'); w.className = 'warnBadge feeWarnBadge' + (fw === 'high' ? '' : ' strong'); w.id = 'sendFeeWarn'; w.setAttribute('role', 'alert'); w.textContent = '⚠ ' + KH.feeWarningText(fw, lang); badges.appendChild(w) }
    if (swap) sumLine(body, 'Swap', swap.label, 'nb').style.fontWeight = '700'
    prep.recipients.forEach(function(r, i){
      const line = sumLine(body, cx('sendConfirm.recipientN', 'Empfänger ', 'Recipient ') + (i+1), '')
      // r6: VOLLE Adresse in 4er-Gruppen, Anfang und Ende hervorgehoben (gegen Adress-Vertauschung)
      const v = line.lastChild; v.className = 'sumAddr'; v.textContent = ''
      const groups = KH.addrGroups(r.address)
      groups.forEach(function(g, gi){
        const sp = document.createElement('span'); sp.className = 'grp' + ((gi === 0 || gi === groups.length - 1) ? ' edge' : ''); sp.textContent = g; v.appendChild(sp)
      })
      v.setAttribute('aria-label', r.address)
      sumLine(body, cx('sendConfirm.amount', '  Betrag', '  Amount'), fmtBsv(r.satoshis) + ' (' + fmtSats(r.satoshis) + ')')
    })
    sumLine(body, cx('sendConfirm.totalAmount', 'Betrag gesamt', 'Total amount'), fmtSats(prep.amount))
    // r5 (#27): Satz lokal formatiert, Größe nur im Erweitert-Modus
    sumLine(body, cx('sendConfirm.networkFee', 'Netzwerkgebühr', 'Network fee'), withFiat(prep.fee) + (isAdvanced() ? ' · ' + KH.formatNum(prep.size, lang, 0) + ' Bytes · ' + KH.formatNum(prep.feeRate, lang, 1) + ' sat/kB' : ''), 'nb')
    sumLine(body, cx('sendConfirm.totalDebited', 'SUMME (wird abgebucht)', 'TOTAL (debited)'), fmtSats(prep.total) + ' (' + fmtBsv(prep.total) + (fmtFiat(prep.total) ? ' ≈\u00a0' + fmtFiat(prep.total).replace(/ /g, '\u00a0') : '') + ')', 'nb').style.fontWeight = '700'
    if (prep.change > 0) {
      const cl = sumLine(body, prep.changeFresh ? cx('sendConfirm.changeFresh', 'Wechselgeld zurück (neue eigene Adresse)', 'Change back (new own address)') : cx('sendConfirm.change', 'Wechselgeld zurück', 'Change back'), '', 'muted')
      cl.lastChild.className = 'sumAddr'; cl.lastChild.textContent = fmtSats(prep.change) + ' → ' + prep.changeAddress // volle eigene Adresse
    }
    if (isAdvanced()) sumLine(body, cx('sendConfirm.inputs', 'Eingänge', 'Inputs'), String(prep.inputs) + ' UTXO', 'muted')
    document.getElementById('sendChangeHint').textContent = (lang === 'de' || !(window.KL && KL.isExtra(lang)))
      ? (de
      ? 'Bitte Adresse(n) und Summe genau prüfen. Gültig ' + prep.expiresInSec + ' Sekunden. Nach „Bestätigen“ kann die Zahlung nicht zurückgeholt werden.'
      : 'Check address(es) and total carefully. Valid for ' + prep.expiresInSec + ' seconds. Payments cannot be reversed.')
      : cx('sendConfirm.hint', '', 'Check address(es) and total carefully. Valid for {sec} seconds. Payments cannot be reversed.').split('{sec}').join(String(prep.expiresInSec))
    document.getElementById('sendYes').textContent = cx('sendConfirm.yes', 'Bestätigen & senden', 'Confirm & send')
    document.getElementById('sendNo').textContent = cx('sendConfirm.cancel', 'Abbrechen', 'Cancel')
    document.getElementById('sendPw').value = ''; document.getElementById('sendPwErr').textContent = ''
    window.__r6SendFocusBack = document.activeElement
    document.getElementById('sendModal').classList.remove('hidden')
    document.getElementById('sendPw').focus()
    if (typeof window.__r5ConfirmOpened === 'function') window.__r5ConfirmOpened(prep.expiresInSec) // r5 (#37): Countdown + Esc
}

function closeSendModal(){
  document.getElementById('sendModal').classList.add('hidden')
  document.getElementById('sendPw').value = ''
  document.getElementById('sendPwErr').textContent = ''
  if (typeof window.__r5ConfirmClosed === 'function') window.__r5ConfirmClosed()
  const f = window.__r6SendFocusBack; window.__r6SendFocusBack = null
  try { if (f && f.focus && document.body.contains(f)) f.focus() } catch (e) {}
}

document.getElementById('sendNo').onclick = function(){
  closeSendModal()
  pendingSend = null
  api.cancelSend().catch(function(){})
}
// r6: Enter im Passwortfeld löst NICHT das Senden aus – Senden nur per Klick auf „Bestätigen & senden“
document.getElementById('sendPw').addEventListener('keydown', function(ev){ if (ev.key === 'Enter') ev.preventDefault() })
document.getElementById('sendYes').onclick = async function(){
  if (!pendingSend) return
  const pwEl = document.getElementById('sendPw')
  const pw = pwEl.value
  if (!pw) { document.getElementById('sendPwErr').textContent = t('sendPwNeeded'); pwEl.focus(); return }
  document.getElementById('sendPwErr').textContent = ''
  const job = pendingSend
  const yes = document.getElementById('sendYes')
  const sendBtn = document.getElementById('btnSend')
  if (yes) yes.disabled = true
  if (sendBtn) sendBtn.disabled = true
  let keepOpen = false
  try {
    const r = await doBroadcast(job.prepareId, job.recipients, job.summary, pw)
    pendingSend = null
    if (job.swapId && typeof window.__r4OnDeposit === 'function') { try { window.__r4OnDeposit(job.swapId, r) } catch (e) {} }
  } catch(e){
    const msg = String((e && e.message) || e)
    if (/Wrong password|PASSWORD_MISSING/.test(msg) && !/Too many/.test(msg)) {
      // falsches Passwort: Fenster bleibt offen, die vorbereitete Zahlung bleibt gültig (Restzeit läuft weiter)
      keepOpen = true
      document.getElementById('sendPwErr').textContent = errMsg(e)
      pwEl.value = ''; pwEl.focus()
    } else {
      pendingSend = null
      // r5 (#14): Status unklar → txid + Explorer zeigen, „nicht nochmal senden“; Abbruch im System-Dialog → nichts gesendet
      if (typeof window.__r5SendError === 'function') window.__r5SendError(e)
      else document.getElementById('sendErr').textContent = errMsg(e)
      if (job.swapId && typeof window.__r4OnDepositError === 'function') { try { window.__r4OnDepositError(job.swapId, e) } catch (x) {} }
    }
  }
  if (!keepOpen) closeSendModal()
  if (yes) yes.disabled = false
  if (sendBtn) sendBtn.disabled = false
  resetAutoLock()
}

// R3: wird von ui-r8.js überschrieben (Tresor wie Android)
document.getElementById('btnTlLock').onclick = async function(){
  document.getElementById('tlErr').textContent = ''
  try {
    // r5 (#10): nur ganze sats und ganze Stunden, höchstens bis zum verfügbaren Guthaben (Main prüft zusätzlich)
    const sr = KH.parseAmount(document.getElementById('tlSats').value, 'sats', null)
    // UI-Fix 2.12.: eigenes Datum + Uhrzeit (gleich wie Android); sonst ganze Stunden wie bisher
    const dTxt = document.getElementById('tlDate').value.trim(), tTxt = document.getElementById('tlTime').value.trim()
    let untilUnix = null, hours = null
    if (dTxt || tTxt) {
      untilUnix = dTxt ? KH.parseDateTime(dTxt, tTxt) : null
      if (untilUnix == null || untilUnix * 1000 < Date.now() + 60000 || untilUnix * 1000 > Date.now() + 87600 * 3600000) throw new Error(t('tlDateErr'))
    } else {
      const hr = KH.parseAmount(document.getElementById('tlHours').value, 'sats', null)
      if (!hr.ok || hr.sats > 87600) throw new Error(t('tlHoursErr'))
      hours = hr.sats
    }
    if (!sr.ok) throw new Error(t('amtErr_' + sr.err))
    const sats = sr.sats
    const avail = (lastGoodBalance && session && lastGoodBalance.id === session.id) ? lastGoodBalance.sats - (lastLockedSats || 0) : null
    // Nachtrag 9: ohne frischen Stand im Fenster entscheidet allein der Hauptprozess (eigener Saldo, nie aus dem Fenster)
    if (avail != null && sats > avail) throw new Error(tf('tlTooMuch', { n: fmtSats(Math.max(0, avail)) }))
    await api.createLock(untilUnix != null ? { lockSats: sats, untilUnix: untilUnix } : { lockSats: sats, hours: hours })
    document.getElementById('tlSats').value = ''
    document.getElementById('tlDate').value = ''; document.getElementById('tlTime').value = ''
    renderLocks(); refreshBalance().catch(function(){})
  } catch(e){ document.getElementById('tlErr').textContent = errMsg(e) }
}

document.getElementById('btnShowSeed').onclick = async function(){
  document.getElementById('backupErr').textContent = ''
  try {
    const m = await api.revealMnemonic({ id: session.id, password: document.getElementById('backupPw').value, network: network })
    document.getElementById('backupPw').value = '' // r5 (#4): Passwort nicht stehen lassen
    if (typeof window.__r5ShowBackupSeed === 'function') window.__r5ShowBackupSeed(m)
    else document.getElementById('backupSeed').textContent = m
  } catch(e){ document.getElementById('backupErr').textContent = errMsg(e) }
}

document.getElementById('btnExportFile').onclick = async function(){
  document.getElementById('exportOk').textContent = ''
  document.getElementById('exportErr').textContent = ''
  try {
    // r5 (#3): nur bei echtem Speichern „gespeichert“ + Pfad; abgebrochen → klar sagen, dass KEINE Sicherung entstand
    const expPw = document.getElementById('backupPw').value
    if (!expPw) { document.getElementById('backupPw').focus(); throw new Error(t('exportPwNeeded')) }
    const r = await api.exportEncrypted({ password: expPw })
    document.getElementById('backupPw').value = ''
    if (r && r.saved) document.getElementById('exportOk').textContent = tf('exportSaved', { f: r.file })
    else document.getElementById('exportErr').textContent = t('exportCancelled')
  } catch(e){ document.getElementById('exportErr').textContent = errMsg(e) }
}

document.getElementById('btnDoImport').onclick = async function(){
  document.getElementById('importErr').textContent = ''
  document.getElementById('importOk').textContent = ''
  try {
    const name = document.getElementById('importName').value.trim() || t('importedName')
    const pw = document.getElementById('importPw').value
    if (!pw) { document.getElementById('importPw').focus(); throw new Error(t('importPwMissing')) }
    // r5 (#1): null = Dialog abgebrochen; sonst { id, name, address, network } – erst nach dem Eintrag in der Liste
    const r = await api.importEncrypted({ name: name, password: pw, network: network })
    if (!r) return
    document.getElementById('importPw').value = ''
    document.getElementById('importOk').textContent = tf('importDone', { n: r.name, a: r.address }) + (window.__r6ImportNote ? window.__r6ImportNote(r) : '')
    renderWalletList()
  } catch(e){ document.getElementById('importErr').textContent = errMsg(e) }
}


document.getElementById('discOk').onclick = function(){
  document.getElementById('discErr').textContent = ''
  localStorage.setItem(DISC_KEY, '1')
  document.getElementById('discModal').classList.add('hidden')
}

document.querySelectorAll('#navApp button[data-view]').forEach(function(b){
  b.onclick = function(){ showAppPage(b.dataset.view) }
})

try { var savedLang = localStorage.getItem(LANG_KEY); lang = (savedLang === 'de' || (window.KL && KL.isLang(savedLang))) ? savedLang : 'en' } catch (e) {}
/* i18n-105: language pickers (12 languages, each in its own language) */
;(function(){
  if (!window.KL) return
  document.querySelectorAll('select.langSel').forEach(function(sl){
    sl.textContent = ''
    KL.LANGS.forEach(function(code){ var o = document.createElement('option'); o.value = code; o.textContent = KL.NAMES[code]; o.lang = code; sl.appendChild(o) })
    sl.value = lang
    sl.onchange = function(){ setLang(sl.value) }
  })
})()
setLang(lang)
setNetwork('main')
showPanelList()
renderWalletList()
updateUnlockBtn()
setStatus(false, false, true)
if (!localStorage.getItem(DISC_KEY)) document.getElementById('discModal').classList.remove('hidden')

// K-12: solange in USD/EUR eingegeben wird, den Kurs frisch halten (höchstens 1× pro Minute; ohne Kurs → klare Meldung statt alter Zahl)
setInterval(function(){
  try {
    if (typeof session === 'undefined' || !session || network !== 'main') return
    var fiatRows = Array.prototype.some.call(document.querySelectorAll('#recvList .r-unit'), function(x){ return isFiatUnit(x.value) })
    if (!isFiatUnit(sendUnit) && !fiatRows) return
    if (Date.now() - priceAt < 60000) return
    loadPrice().then(function(){ updateSendSummary() }).catch(function(){})
  } catch (e) { /* nur Anzeige */ }
}, 15000)
