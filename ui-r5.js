/* Kallubi BSV Wallet r5 – Oberfläche: Kopier-Rückmeldung (K1), Seed-Hygiene (#4), Verlauf mit Beträgen (#7/#25/#41),
   Max-Knopf (#36), Zeitsperre-Liste mit Countdown (#10), QR/Zahlungslink (#15/#49), Bestätigung mit Countdown + Esc (#37),
   unklarer Sendestatus (#14), Einstellungen (#12/#18), Texte (#26–#35).
   Nur Anzeige/Bedienung über vorhandene IPC-Aufrufe (window.kallubi). Kein innerHTML, kein eigenes Netzwerk. */
;(function () {
  'use strict'
  function $ (id) { return document.getElementById(id) }
  function el (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e }

  Object.assign(I18N.de, {
    welcome: 'Willkommen bei Kallubi Wallet',
    startImportHint: 'Wähle eine aus Kallubi Wallet exportierte Sicherungsdatei (.json). Nach Klick auf „Datei wählen & importieren“ öffnet sich ein Dateidialog. Du brauchst das Passwort dieser Wallet.',
    discText: 'Die Kallubi Wallet ist Open-Source-Software. Dies ist eine Beta-Version und wird dir so bereitgestellt, wie sie ist. Es geht um echtes Geld, deshalb lies bitte einmal diese Punkte. Nichts in dieser App ist eine Finanz-, Rechts- oder Steuerberatung.\n\n1. Wie besehen, keine Gewährleistung\nDie App wird „wie besehen“ ohne jede Gewährleistung bereitgestellt. Fehler sind möglich. Die Nutzung erfolgt ausschließlich auf eigenes Risiko. Soweit gesetzlich zulässig, haftet der Autor nicht für Verluste, auch nicht für verlorene, gestohlene oder nicht erreichbare Coins.\n\n2. Du hast die Schlüssel\nKallubi verwahrt nichts für dich (non-custodial). Deine Seed-Wörter und Schlüssel bleiben auf deinem Computer. Kallubi hat nie Zugriff auf deine Schlüssel oder dein Guthaben und kann nichts wiederherstellen, rückgängig machen oder sperren.\n\n3. Dein Seed liegt in deiner Verantwortung\nDu allein bist für deine Seed-Wörter und dein Backup verantwortlich. Verlierst du sie und deinen Computer, sind die Coins endgültig weg. Gib sie niemandem weiter. Kallubi fragt nie danach.\n\n4. Transaktionen sind endgültig\nPrüfe vor jedem Senden Adresse und Betrag. Netzwerkgebühren gehen an die Miner und werden nicht erstattet.\n\n5. Spar-Tresor gilt nur in der App\nDie Sperre des Spar-Tresors gilt nur in dieser App. Sie ist keine Sperre auf der Blockchain. Gibst du deine Seed-Wörter in einer anderen Wallet ein oder installierst die App neu, sind die Coins sofort ausgebbar.\n\n6. Tauschen läuft über Drittanbieter\nKauf und Verkauf von BSV übernehmen Drittanbieter (ChangeNOW für den Kauf, wo angeboten Exolix für den Verkauf), nicht Kallubi. Es gelten deren Bedingungen, Kurse, Gebühren, Limits, Wartezeiten sowie Identitäts- und Geldwäsche-Prüfungen (AML). Sie können eine Transaktion zurückhalten oder ablehnen. Für ihren Dienst sind allein sie verantwortlich. Kallubi leitet nur deine Anfrage weiter und ist nicht Partei des Geschäfts.\n\n7. Kurse sind Schätzungen\nFiat-Werte (EUR/USD) sind nur eine Schätzung aus einer öffentlichen Preisquelle und können falsch oder verspätet sein.\n\n8. Beta-Software\nDiese Version ist eine Beta. Beginne mit kleinen Beträgen und teste Wiederherstellen und Senden, bevor du ihr mehr anvertraust.',
    discScrollHint: 'Bitte nach unten scrollen',
    choiceSeedD: 'Mit deinen 12–24 Wörtern wiederherstellen. Wir suchen deine Wallet automatisch auf allen bekannten Pfaden.',
    timelock: 'Spar-Tresor', tlSub: 'Wichtig: Der Tresor gilt NUR in dieser App – keine Sperre auf der Blockchain. Wer deine Seed-Wörter in einer anderen Wallet eingibt oder die App neu installiert, kann das Geld sofort ausgeben. Er schützt dich vor dir selbst, nicht vor Dritten mit Zugriff auf die Seed-Wörter.',
    delText: 'Die Wallet verschwindet aus der Liste. Die verschlüsselte Datei wird zur Sicherheit in den Ordner „deleted“ verschoben (nur mit Passwort lesbar). Ohne Seed oder diese Datei gibt es keine Wiederherstellung.', delYes: 'Wallet entfernen',
    copied: 'Kopiert ✓', copiedToast: 'In die Zwischenablage kopiert ✓',
    copiedSecret: 'Seed kopiert ✓ – wird in {s} s automatisch aus der Zwischenablage gelöscht. Am sichersten: Seed nur auf Papier abschreiben.',
    copyFailed: 'Kopieren hat nicht geklappt.',
    copySeed: 'Seed kopieren', showSeed: 'Seed anzeigen', hideSeed: 'Seed verbergen',
    seedAutoHide: 'Wird in {s} s automatisch verborgen.',
    exportHint: 'Speichert die verschlüsselte Wallet-Datei, wo du willst (z. B. USB-Stick). Zum Öffnen brauchst du dein Passwort.',
    exportSaved: 'Gespeichert: {f}', exportCancelled: 'Abgebrochen – es wurde KEINE Sicherung gespeichert.',
    importDone: 'Importiert: „{n}“ · {a} – die Wallet steht jetzt in der Liste.', importedName: 'Importierte Wallet', importPwMissing: 'Bitte das Passwort dieser Wallet eingeben.',
    listErr: 'Liste: ', derivWif: 'Einzelner Schlüssel (WIF)', testNoFiat: 'Testnet – kein Kurs',
    lockedLbl: 'Im Spar-Tresor', lockedMore: ' · mehr gesperrt als vorhanden – bitte Spar-Tresor prüfen',
    nodeSyncing: 'Eigener Node synchronisiert noch ({p} %) – Senden läuft über den öffentlichen Dienst', nodeChecking: 'wird geprüft…',
    addrMissing: 'Bitte eine Empfänger-Adresse eingeben.', addrBadLive: 'Diese Adresse ist ungültig (Tippfehler? Prüfsumme stimmt nicht).',
    addrOtherNet: 'Diese Adresse gehört zum anderen Netz (Mainnet/Testnet).',
    addrP2sh: 'Adressen mit „3…“ (P2SH) gibt es bei BSV nicht – bitte eine normale BSV-Adresse (beginnt mit 1) verwenden.',
    addrForeign: 'Das ist keine BSV-Adresse (sieht nach {c} aus) – bitte eine BSV-Adresse eingeben.',
    amtErr_empty: 'Bitte Betrag eingeben.', amtErr_format: 'Betrag ungültig – nur Ziffern und ein Komma.', amtErr_ambiguous: 'Betrag nicht eindeutig – „1.000“ kann 1 oder 1000 bedeuten. Bitte ohne Tausendertrenner schreiben, z. B. 1000 oder 1,5.',
    amtErr_satsInt: 'Bei sats nur ganze Zahlen (keine Kommastellen).', amtErr_decimals: 'Zu viele Nachkommastellen (BSV höchstens 8, USD/EUR höchstens 2).',
    amtErr_dust: 'Mindestens 55 sats (BSV-Untergrenze). Kleinere Beträge sendet die Wallet nicht.', amtErr_priceOld: 'Der Kurs ist veraltet – er wird neu geladen. Bitte kurz warten oder den Betrag in sats oder BSV eingeben.',
    amtErr_zero: 'Der Betrag muss größer als 0 sein.', amtErr_price: 'Kein bestätigter Kurs – Betrag in sats oder BSV eingeben.', amtErr_tooBig: 'Betrag zu groß.',
    amountInvalid: 'Bitte Betrag eingeben.', hoursInvalid: 'Bitte ganze Stunden eingeben (mindestens 1).',
    notEnough: 'Guthaben reicht nicht (inkl. Gebühr)', maxBtn: 'Max', maxTip: 'Alles senden (Guthaben minus genaue Gebühr)',
    maxDone: 'Höchstbetrag eingetragen: alles minus {f} Gebühr.', maxNone: 'Nichts zum Senden verfügbar.', maxMulti: 'Hinweis: „Max“ gilt nur ohne weitere Empfänger.',
    sumNote: 'Gebühr geschätzt aus deinen echten Münzen – die genaue Gebühr steht im Bestätigungsdialog.',
    confirmLeft: 'Gültig noch {t}', confirmExpired: 'Abgelaufen – bitte „Prüfen & bestätigen“ erneut drücken.',
    sendCancelledUi: 'Senden abgebrochen – es wurde nichts gesendet.',
    unclearExplorer: 'Im Explorer prüfen', unclearCopy: 'TXID kopieren',
    histSub: 'Alle Adressen dieser Wallet · neueste zuerst', histMore: 'Mehr laden', histIn: 'Empfangen', histOut: 'Gesendet', histSelf: 'An eigene Adresse',
    histFee: 'Gebühr {f}', histNoAmt: 'Betrag nicht verfügbar', histLoading: 'Betrag wird geladen …', histExplorer: 'Explorer', histMax: 'Mehr als 500 Einträge: bitte im Explorer ansehen.',
    histAll: 'Alle', histFIn: 'Eingang', histFOut: 'Ausgang', histRange: 'Von / Bis', histCsv: 'CSV exportieren', histCsvSaved: 'CSV gespeichert ({n} Einträge)', histNoMatch: 'Keine Transaktionen für diese Auswahl.', histCsvBusy: 'Beträge werden geladen …',
    tlHoursErr: 'Stunden: bitte eine ganze Zahl von 1 bis 87.600 eingeben.', tlDate: 'Eigenes Datum (TT.MM.JJJJ)', tlTime: 'Uhrzeit (HH:MM, optional)', tlDateHint: 'Mit eigenem Datum zählt das Stunden-Feld nicht.', tlDateErr: 'Bitte Datum und Uhrzeit wählen, die mindestens eine Minute und höchstens 10 Jahre in der Zukunft liegen.', tlNoBalance: 'Saldo noch nicht geladen – bitte kurz warten bzw. „Aktualisieren“.',
    tlTooMuch: 'So viel ist nicht verfügbar (höchstens {n}).', tlLeft: 'noch {t}', tlReady: 'jetzt einlösbar', tlUntil: 'bis {d}',
    autoHint: 'Minuten (1–60) · sperrt nach so langer Inaktivität', autoLockSaved: 'Automatisch sperren nach {m} Min. – gespeichert.',
    savedOk: 'Gespeichert', pickWallet: 'Bitte eine Wallet wählen.', enterPw: 'Bitte Passwort eingeben.',
    genFirst: 'Bitte zuerst „Seed erzeugen“.', confirmSeedFirst: 'Bitte bestätigen, dass du den Seed offline notiert hast.',
    wifKeyMissing: 'Bitte den privaten Schlüssel eingeben.',
    bip2: 'Zusatzwort wiederholen', bipMismatch: 'Die beiden Zusatzwörter sind nicht gleich.',
    bipWarn: 'Ohne genau dieses Wort ist dein Geld nicht auffindbar. Ein Tippfehler ergibt eine andere, leere Wallet. Schreib es neben den Seed.',
    qrNone: 'Kein QR-Code im Bild erkannt.', qrImgErr: 'Bild konnte nicht gelesen werden.', qrNoAddr: 'Der Inhalt ist keine gültige BSV-Adresse bzw. Zahlungsanfrage für dieses Netz (nichts übernommen).', qrReq: 'Die Zahlungsanfrage enthält eine nicht unterstützte Pflicht-Angabe (req-…) – nichts übernommen.', qrAmtBad: 'Der Betrag in der Zahlungsanfrage ist ungültig – nichts übernommen.',
    qrAmount: 'Betrag aus dem Zahlungslink übernommen – bitte prüfen.', handcashNote: '(nicht HandCash 2.0)', swMemo: 'Memo / Extra-ID'
  })
  Object.assign(I18N.en, {
    welcome: 'Welcome to Kallubi Wallet',
    startImportHint: 'Choose a backup file (.json) exported from Kallubi Wallet. A file dialog opens after you click “Choose file & import”. You need the password of that wallet.',
    discText: 'Kallubi Wallet is open-source software. It is a beta release and is provided to you as it is. Real money is at stake, so please read these points once. Nothing in this app is financial, legal or tax advice.\n\n1. As is, no warranty\nThe app is provided "as is", without any warranty. Bugs are possible. Use it entirely at your own risk. To the extent the law allows, the author is not liable for losses, including lost, stolen or unreachable coins.\n\n2. You hold the keys\nKallubi is non-custodial. Your seed words and keys stay on your computer. Kallubi never has access to your keys or your funds and cannot recover, reverse or freeze anything.\n\n3. Your seed is your responsibility\nYou alone are responsible for your seed words and your backup. If you lose them and your computer, the coins are gone for good. Never share them with anyone, and Kallubi will never ask for them.\n\n4. Transactions cannot be undone\nCheck the address and amount before every send. Network fees are paid to miners and are not refundable.\n\n5. Savings vault is app-only\nThe savings vault lock works only inside this app. It is not a lock on the blockchain. If you restore your seed words in another wallet or reinstall the app, the coins can be spent right away.\n\n6. Swaps are third-party services\nBuying or selling BSV is done by third-party services (ChangeNOW for buying, and where offered, Exolix for selling), not by Kallubi. Their terms, rates, fees, limits, delays and identity or anti-money-laundering (AML) checks apply, and they may hold or refuse a transaction. They are solely responsible for their service. Kallubi only passes your request on and is not a party to the trade.\n\n7. Prices are estimates\nFiat values (EUR/USD) are only an estimate from a public price source and may be wrong or delayed.\n\n8. Beta software\nThis version is a beta. Start with small amounts and test restore and send before you trust it with more.',
    discScrollHint: 'Please scroll down',
    choiceSeedD: 'Restore with your 12–24 words. We search your wallet automatically on all known paths.',
    timelock: 'Savings vault', tlSub: 'Important: the vault works ONLY inside this app – it is not a lock on the blockchain. Anyone who enters your seed words in another wallet or reinstalls the app can spend the money right away. It protects you from yourself, not from third parties who have your seed words.',
    delText: 'The wallet disappears from the list. For safety, the encrypted file is moved to the “deleted” folder (readable only with the password). Without your seed or that file, it cannot be recovered.', delYes: 'Remove wallet',
    copied: 'Copied ✓', copiedToast: 'Copied to clipboard ✓',
    copiedSecret: 'Seed copied ✓ – it will be removed from the clipboard automatically in {s} s. Safest: only write the seed down on paper.',
    copyFailed: 'Copy failed.',
    copySeed: 'Copy seed', showSeed: 'Show seed', hideSeed: 'Hide seed',
    seedAutoHide: 'Will be hidden automatically in {s} s.',
    exportHint: 'Saves the encrypted wallet file wherever you want (e.g. a USB stick). You need your password to open it.',
    exportSaved: 'Saved: {f}', exportCancelled: 'Cancelled – NO backup was saved.',
    importDone: 'Imported: “{n}” · {a} – the wallet is now in the list.', importedName: 'Imported wallet', importPwMissing: 'Please enter the password of that wallet.',
    listErr: 'List: ', derivWif: 'Single key (WIF)', testNoFiat: 'Testnet – no price',
    lockedLbl: 'In savings vault', lockedMore: ' · more locked than available – please check your savings vault',
    nodeSyncing: 'Own node still syncing ({p} %) – sending uses the public service', nodeChecking: 'checking…',
    addrMissing: 'Please enter a recipient address.', addrBadLive: 'This address is invalid (typo? checksum does not match).',
    addrOtherNet: 'This address belongs to the other network (Mainnet/Testnet).',
    addrP2sh: 'Addresses starting with “3…” (P2SH) are not used on BSV – please use a normal BSV address (starts with 1).',
    addrForeign: 'This is not a BSV address (looks like {c}) – please enter a BSV address.',
    amtErr_empty: 'Please enter an amount.', amtErr_format: 'Invalid amount – digits and one decimal point only.', amtErr_ambiguous: 'Amount not clear – “1.000” can mean 1 or 1000. Please write it without a thousands separator, e.g. 1000 or 1.5.',
    amtErr_satsInt: 'sats must be whole numbers (no decimals).', amtErr_decimals: 'Too many decimals (BSV max. 8, USD/EUR max. 2).',
    amtErr_dust: 'At least 55 sats (BSV minimum). The wallet does not send smaller amounts.', amtErr_priceOld: 'The price is out of date – it is being reloaded. Please wait a moment or enter the amount in sats or BSV.',
    amtErr_zero: 'The amount must be greater than 0.', amtErr_price: 'No confirmed price – enter the amount in sats or BSV.', amtErr_tooBig: 'Amount too large.',
    amountInvalid: 'Please enter an amount.', hoursInvalid: 'Please enter whole hours (at least 1).',
    notEnough: 'Not enough balance (incl. fee)', maxBtn: 'Max', maxTip: 'Send everything (balance minus exact fee)',
    maxDone: 'Maximum filled in: everything minus {f} fee.', maxNone: 'Nothing available to send.', maxMulti: 'Note: “Max” only applies without further recipients.',
    sumNote: 'Fee estimated from your actual coins – the exact fee is shown in the confirmation dialog.',
    confirmLeft: 'Valid for {t}', confirmExpired: 'Expired – please press “Review & confirm” again.',
    sendCancelledUi: 'Send cancelled – nothing was sent.',
    unclearExplorer: 'Check in explorer', unclearCopy: 'Copy TXID',
    histSub: 'All addresses of this wallet · newest first', histMore: 'Load more', histIn: 'Received', histOut: 'Sent', histSelf: 'To own address',
    histFee: 'Fee {f}', histNoAmt: 'Amount not available', histLoading: 'Loading amount …', histExplorer: 'Explorer', histMax: 'More than 500 entries: please use the explorer.',
    histAll: 'All', histFIn: 'In', histFOut: 'Out', histRange: 'From / to', histCsv: 'Export CSV', histCsvSaved: 'CSV saved ({n} entries)', histNoMatch: 'No transactions for this selection.', histCsvBusy: 'Loading amounts …',
    tlHoursErr: 'Hours: please enter a whole number from 1 to 87,600.', tlDate: 'Own date (DD.MM.YYYY)', tlTime: 'Time (HH:MM, optional)', tlDateHint: 'With an own date, the hours field is ignored.', tlDateErr: 'Please pick a date and time between one minute and 10 years in the future.', tlNoBalance: 'Balance not loaded yet – please wait or press “Refresh”.',
    tlTooMuch: 'That much is not available (max. {n}).', tlLeft: '{t} left', tlReady: 'unlockable now', tlUntil: 'until {d}',
    autoHint: 'minutes (1–60) · locks after this much inactivity', autoLockSaved: 'Auto-lock after {m} min – saved.',
    savedOk: 'Saved', pickWallet: 'Please select a wallet.', enterPw: 'Please enter the password.',
    genFirst: 'Please “Generate seed” first.', confirmSeedFirst: 'Please confirm that you wrote the seed down offline.',
    wifKeyMissing: 'Please enter the private key.',
    bip2: 'Repeat extra word', bipMismatch: 'The two extra words do not match.',
    bipWarn: 'Without exactly this word your money cannot be found. A typo creates a different, empty wallet. Write it down next to the seed.',
    qrNone: 'No QR code found in the image.', qrImgErr: 'Image could not be read.', qrNoAddr: 'The content is not a valid BSV address or payment request for this network (nothing taken over).', qrReq: 'The payment request contains an unsupported required parameter (req-…) – nothing taken over.', qrAmtBad: 'The amount in the payment request is invalid – nothing taken over.',
    qrAmount: 'Amount taken from the payment link – please check.', handcashNote: '(not HandCash 2.0)', swMemo: 'Memo / Extra ID'
  })

  /* ---------- Kurze Meldung unten (Toast) ---------- */
  var toastTimer = null
  function toast (msg, ms) {
    var tEl = $('r5Toast'); if (!tEl) return
    tEl.textContent = String(msg || '')
    tEl.classList.remove('hidden')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { tEl.classList.add('hidden') }, ms || 2600)
  }
  window.__r5Toast = toast

  /* ---------- K1: „Kopiert ✓“ am Knopf + Meldung ---------- */
  function labelOf (btn) {
    if (!btn) return null
    return btn.querySelector('span[data-i18n]') || btn.querySelector('span') || btn
  }
  window.__r5Copied = function (btn, r) {
    var secs = r && r.clearsInSec
    var lbl = labelOf(btn)
    if (lbl && !btn.classList.contains('copied')) {
      var key = lbl.getAttribute && lbl.getAttribute('data-i18n')
      var old = lbl.textContent
      btn.classList.add('copied')
      lbl.textContent = t('copied')
      setTimeout(function () { btn.classList.remove('copied'); lbl.textContent = key ? t(key) : old }, 1800)
    }
    if (secs > 0) toast(tf('copiedSecret', { s: secs }), 7000)
    else toast(t('copiedToast'), 1800)
  }
  window.__r5CopyFailed = function (btn, e) { toast(t('copyFailed') + ' ' + errMsg(e), 3000) }

  /* ---------- #4: Seed in der Sicherung – verbergen, nach 60 s automatisch, beim Sperren/Seitenwechsel ---------- */
  var seedHideTimer = null, seedHideLeft = 0
  function hideBackupSeed () {
    clearInterval(seedHideTimer); seedHideTimer = null
    var b = $('backupSeed'); if (b) b.textContent = ''
    var tm = $('backupSeedTimer'); if (tm) tm.textContent = ''
    var h = $('btnHideSeed'); if (h) h.classList.add('hidden')
    var c = $('btnCopyBackupSeed'); if (c) c.disabled = true
    var sh = $('btnShowSeed'); if (sh) sh.classList.remove('hidden')
  }
  function renderSeedTimer () { var tm = $('backupSeedTimer'); if (tm) tm.textContent = tf('seedAutoHide', { s: seedHideLeft }) }
  window.__r5ShowBackupSeed = function (m) {
    hideBackupSeed()
    $('backupSeed').textContent = m
    $('btnHideSeed').classList.remove('hidden')
    $('btnShowSeed').classList.add('hidden')
    $('btnCopyBackupSeed').disabled = false
    seedHideLeft = 60; renderSeedTimer()
    seedHideTimer = setInterval(function () {
      seedHideLeft--
      if (seedHideLeft <= 0) hideBackupSeed(); else renderSeedTimer()
    }, 1000)
  }
  $('btnHideSeed').onclick = hideBackupSeed

  /* ---------- Sperren / Entsperren: alles Vertrauliche aus dem Fenster ---------- */
  var histCache = new Map(), histLimit = 20
  function clearSensitive () {
    hideBackupSeed()
    ;['backupPw', 'importPw', 'pwUnlock', 'sendAddr', 'sendAmt'].forEach(function (id) { var e = $(id); if (e) e.value = '' })
    ;['backupErr', 'exportOk', 'exportErr', 'importOk', 'importErr', 'tlErr', 'sendErr', 'sendOk', 'amtHint', 'addrHint'].forEach(function (id) { var e = $(id); if (e) e.textContent = '' })
    var rl = $('recvList'); if (rl) rl.textContent = ''
    ;['sendModal', 'doneModal', 'delModal'].forEach(function (id) { var m = $(id); if (m) m.classList.add('hidden') })
    if (typeof pendingSend !== 'undefined') pendingSend = null
    stopConfirmTimer()
    histCache = new Map(); histLimit = 20
    if (window.__r5HistFilterReset) window.__r5HistFilterReset()
    lastPrep = null
  }
  window.__r5OnLock = function () { clearSensitive(); stopLockTimer() }
  window.__r5OnUnlock = function () { clearSensitive(); if (typeof updateSendSummary === 'function') updateSendSummary() }
  var prevShowPage = showAppPage
  showAppPage = function (name) { // eslint-disable-line no-global-assign
    if (name !== 'backup') hideBackupSeed()
    if (name !== 'timelock') stopLockTimer()
    prevShowPage(name)
  }
  document.querySelectorAll('#navApp button[data-view]').forEach(function (b) { b.onclick = function () { showAppPage(b.dataset.view) } })
  $('ovSend').onclick = function () { showAppPage('send') }
  $('ovRecv').onclick = function () { showAppPage('receive') }
  $('ovAllTx').onclick = function () { showAppPage('history') }

  /* ---------- #12: Aktivität (Maus, Tastatur, Scrollen) hält die Sitzung offen; Einstellungen laden ---------- */
  ;['mousedown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (session) resetAutoLock() }, { passive: true, capture: true })
  })
  api.getSettings().then(function (st) {
    if (!st) return
    var a = $('autoLockMin'); if (a) a.value = String(st.autoLockMin)
    window.__autoLockMin = st.autoLockMin; if (typeof window.__r2OnLang === 'function') window.__r2OnLang()
    hideBalance = !!st.hideBalance
    applyI18n()
  }).catch(function () {})

  /* ---------- #22, #10: „Zeitgesperrt“ unter dem Saldo, nur wenn > 0 ---------- */
  window.__r5LockedUi = function () {
    var row = $('ovLockedRow'); if (!row) return
    var locked = Number(lastLockedSats) || 0
    row.classList.toggle('hidden', !(locked > 0))
    $('ovLocked').textContent = hideBalance ? '••••' : fmtSats(locked)
    var total = lastGoodBalance && session && lastGoodBalance.id === session.id ? lastGoodBalance.sats : null
    $('ovLockedNote').textContent = (total != null && locked > total) ? t('lockedMore') : ''
  }

  /* ---------- #37: Bestätigungsdialog mit Restzeit; Esc = Abbrechen ---------- */
  var confirmTimer = null, confirmEnd = 0
  function stopConfirmTimer () { clearInterval(confirmTimer); confirmTimer = null; var c = $('sendCountdown'); if (c) c.textContent = '' }
  function mmss (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
  ;(function () {
    var hint = $('sendChangeHint')
    if (hint && !$('sendCountdown')) { var c = el('div', 'countdown', ''); c.id = 'sendCountdown'; hint.parentNode.insertBefore(c, hint.nextSibling) }
  })()
  window.__r5ConfirmOpened = function (sec) {
    stopConfirmTimer()
    confirmEnd = Date.now() + (Number(sec) || 120) * 1000
    var yes = $('sendYes'); yes.disabled = false
    function tick () {
      var left = (confirmEnd - Date.now()) / 1000
      var c = $('sendCountdown')
      if (left <= 0) { c.textContent = t('confirmExpired'); c.classList.add('bad'); yes.disabled = true; clearInterval(confirmTimer); return }
      c.classList.toggle('bad', left < 20)
      c.textContent = tf('confirmLeft', { t: mmss(left) })
    }
    tick(); confirmTimer = setInterval(tick, 1000)
  }
  window.__r5ConfirmClosed = stopConfirmTimer
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return
    if (!$('sendModal').classList.contains('hidden')) { ev.preventDefault(); $('sendNo').click(); return }
    if (!$('delModal').classList.contains('hidden')) { ev.preventDefault(); $('delNo').click(); return }
    if (!$('doneModal').classList.contains('hidden')) { ev.preventDefault(); $('btnDoneClose').click(); return }
    var cp = $('contactPick'); if (cp && !cp.classList.contains('hidden')) cp.classList.add('hidden')
  })

  /* ---------- #14: Senden – Abbruch / Status unklar ---------- */
  function explorerTx (txid) { return KH.txUrl(network === 'main' ? 'main' : 'test', txid) }
  window.__r5SendError = function (e) {
    var box = $('sendErr'); box.textContent = ''
    var msg = String((e && e.message) || e)
    if (/SEND_CANCELLED/.test(msg)) { box.appendChild(el('span', 'muted', t('sendCancelledUi'))); return }
    var m = /BROADCAST_UNCLEAR ([0-9a-f]{64})/i.exec(msg)
    box.appendChild(el('div', '', errMsg(e)))
    if (m) {
      var txid = m[1].toLowerCase()
      box.appendChild(el('div', 'mono small selectable', txid))
      var row = el('div', 'row')
      var a = el('button', 'btn small', t('unclearExplorer')); a.type = 'button'; a.onclick = function () { api.openExternal(explorerTx(txid)).catch(function () {}) }
      var c = el('button', 'btn small', t('unclearCopy')); c.type = 'button'; c.onclick = function () { copyText(txid, c, 'txid') }
      row.appendChild(a); row.appendChild(c); box.appendChild(row)
      refreshBalance().catch(function () {})
    }
  }

  /* ---------- #36: Max ---------- */
  $('btnMax').onclick = async function () {
    var btn = this
    $('amtHint').textContent = ''
    if (!session || btn.disabled) return
    var before = $('sendAmt').value, sid = session.id
    btn.disabled = true; btn.classList.add('busy')
    try {
      var r = await api.maxSend({ feeRate: feeChoice === 'custom' ? currentFeeRate() : feeChoice })
      // inzwischen selbst getippt oder Wallet gewechselt → nichts überschreiben
      if (!session || session.id !== sid || $('sendAmt').value !== before) return
      if (!r || !(r.sats > 0)) { $('amtHint').textContent = t('maxNone'); return }
      if (isFiatUnit(sendUnit)) { // USD/EUR wäre gerundet → in BSV eintragen, damit es genau „alles“ ist
        sendUnit = 'bsv'
        document.querySelectorAll('#unitSeg [data-unit]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-unit') === 'bsv') })
      }
      $('sendAmt').value = KH.amountInputText(r.sats, sendUnit, fiatPriceFor(sendUnit), lang)
      updateSendSummary()
      toast(tf('maxDone', { f: fmtSats(r.fee) }) + (r.partial ? ' ' + t('maxPartial') : '') + (isAdvanced() && document.querySelectorAll('#recvList .recv-row').length ? ' ' + t('maxMulti') : ''), 4000)
    } catch (e) { $('amtHint').textContent = errMsg(e) } finally { btn.disabled = false; btn.classList.remove('busy') }
  }

  /* ---------- #15: Zahlungslink (bitcoin:/bsv:/pay:…?amount=) beim Einfügen oder aus dem QR-Bild ---------- */
  function applyPayment (text) {
    // r6 (Runde 2): streng – der ganze Inhalt muss Adresse/Zahlungsanfrage sein (Prüfsumme + Netz); bei Fehler wird NICHTS eingetragen
    var p
    try { p = KH.parsePaymentUri(text, function (a) { return KH.isValidAddress(a, network) }) } catch (e) {
      $('sendErr').textContent = e && e.code === 'QR_REQ_PARAM' ? t('qrReq') : (e && e.code === 'QR_BAD_AMOUNT' ? t('qrAmtBad') : t('qrNoAddr'))
      return false
    }
    $('sendErr').textContent = ''
    $('sendAddr').value = p.address
    if (p.sats > 0) {
      if (isFiatUnit(sendUnit)) { // K-12: der verlangte Betrag ist genau – nie über einen gerundeten Fiat-Wert eintragen
        sendUnit = 'bsv'
        document.querySelectorAll('#unitSeg [data-unit]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-unit') === 'bsv') })
      }
      $('sendAmt').value = KH.amountInputText(p.sats, sendUnit, fiatPriceFor(sendUnit), lang)
      toast(t('qrAmount'), 3500)
    }
    $('sendAddr').dispatchEvent(new Event('input'))
    updateSendSummary()
    return true
  }
  $('sendAddr').addEventListener('input', function () {
    var v = this.value.trim()
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.indexOf('?') >= 0) applyPayment(v)
  })
  /* #49: Bild vor dem Senden an Main auf max. 1024 px verkleinern */
  $('qrFile').onchange = function (ev) {
    var input = ev.target
    var file = input.files && input.files[0]
    $('qrFileName').textContent = (file && file.name) || t('noFile')
    if (!file) return
    var err = $('sendErr'); err.textContent = ''
    var img = new Image(); var url = URL.createObjectURL(file)
    img.onload = async function () {
      try {
        var sc = Math.min(1, 1024 / Math.max(img.width, img.height))
        var w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc))
        var canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
        var ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0, w, h)
        var data = ctx.getImageData(0, 0, w, h)
        var code = await api.decodeQr({ width: w, height: h, data: Array.from(data.data) })
        if (!code || !code.data) { err.textContent = t('qrNone'); return }
        if (!applyPayment(code.data)) err.textContent = t('qrNoAddr')
      } catch (e) { err.textContent = errMsg(e) } finally { URL.revokeObjectURL(url); input.value = '' }
    }
    img.onerror = function () { URL.revokeObjectURL(url); err.textContent = t('qrImgErr'); input.value = '' }
    img.src = url
  }

  /* ---------- #7, #25, #41: Verlauf über alle Adressen, mit Betrag und Richtung, „Mehr laden“ ---------- */
  var detailQueue = [], detailBusy = false
  function queueDetail (txid, cb) {
    if (histCache.has(txid)) { cb(histCache.get(txid)); return }
    detailQueue.push({ txid: txid, cb: cb })
    pumpDetails()
  }
  function pumpDetails () {
    if (detailBusy || !detailQueue.length) return
    var job = detailQueue.shift()
    if (histCache.has(job.txid)) { job.cb(histCache.get(job.txid)); return pumpDetails() }
    detailBusy = true
    var sid = session && session.id
    api.txDetail({ txid: job.txid }).then(function (d) {
      if (!session || session.id !== sid) return
      histCache.set(job.txid, d); job.cb(d)
    }).catch(function () {
      if (!session || session.id !== sid) return
      job.cb(null)
    }).then(function () { setTimeout(function () { detailBusy = false; pumpDetails() }, 250) })
  }
  function amountView (box, d) {
    box.textContent = ''
    if (d === undefined) { box.appendChild(el('span', 'muted small', t('histLoading'))); return }
    if (!d) { box.appendChild(el('span', 'muted small', t('histNoAmt'))); return }
    var cls = d.direction === 'in' ? 'amtIn' : (d.direction === 'self' ? 'amtSelf' : 'amtOut')
    var shown = d.direction === 'self' ? -(d.fee || 0) : d.net
    var sign = shown > 0 ? '+' : (shown < 0 ? '−' : '')
    box.appendChild(el('b', cls, hideBalance ? '••••' : sign + fmtBsv(Math.abs(shown))))
    var sub = hideBalance ? '' : fmtSats(Math.abs(shown))
    if (d.direction !== 'in' && d.fee != null && !hideBalance) sub += ' · ' + tf('histFee', { f: fmtSats(d.fee) })
    box.appendChild(el('div', 'muted small', sub))
  }
  function titleOf (d) { return !d ? t('txWord') : (d.direction === 'in' ? t('histIn') : (d.direction === 'self' ? t('histSelf') : t('histOut'))) }
  function txRow (h, compact) {
    var row = el('div', compact ? 'tx' : 'hist-item r5hist')
    row.appendChild(txIcon(!h.height))
    var mid = el('div', compact ? '' : 'hmain')
    var title = el('div', compact ? 't' : 'htitle', titleOf(histCache.get(h.txid)))
    mid.appendChild(title)
    var whenEl = el('div', compact ? 'd' : 'muted small', txWhen(withTime(h)))
    mid.appendChild(whenEl)
    if (!compact) {
      var a = el('a', 'mono small txlink', (h.txid || '').slice(0, 16) + '…' + (h.txid || '').slice(-8)); a.href = '#'
      a.title = h.txid
      a.onclick = function (ev) { ev.preventDefault(); api.openExternal(explorerTx(h.txid)).catch(function () {}) }
      mid.appendChild(a)
    }
    var amt = el('div', compact ? 'r' : 'hamt')
    amountView(amt, histCache.has(h.txid) ? histCache.get(h.txid) : undefined)
    row.appendChild(mid); row.appendChild(amt)
    if (compact) { row.title = h.txid; row.onclick = function () { api.openExternal(explorerTx(h.txid)).catch(function () {}) } }
    else {
      var c = el('button', 'btn small', t('copy')); c.type = 'button'
      c.onclick = function () { copyText(h.txid, c, 'txid') }
      row.appendChild(c)
    }
    if (!histCache.has(h.txid)) queueDetail(h.txid, function (d) { if (!histCache.has(h.txid)) histCache.set(h.txid, d); title.textContent = titleOf(d); amountView(amt, d); whenEl.textContent = txWhen(withTime(h)) })
    return row
  }
  loadHistory = async function () { // eslint-disable-line no-global-assign
    var box = $('histBox')
    if (!lastHistList) setMsg(box, 'muted', '…')
    try {
      var list = await api.history({ limit: histLimit })
      lastHistAt = Date.now()
      renderHistList(list)
    } catch (e) {
      var msg = errMsg(e)
      // Nachtrag 9: zuletzt geladene Liste bleibt stehen (mit „Stand: hh:mm“)
      if (lastHistList && !/\b404\b/.test(msg)) { renderHistList(lastHistList); staleNote(box, lastHistAt, msg); return }
      lastHistList = null
      if (/\b404\b/.test(msg)) { setMsg(box, 'muted', t('noTx')); return }
      setMsg(box, 'err', /429/.test(msg) ? t('rateLimit') : msg)
    }
  }
  /* ---------- 1.0.5: Filter (Alle/Eingang/Ausgang, Von/Bis) + CSV-Export wie in der Android-Wallet ---------- */
  var histFilter = { dir: 'all', from: '', to: '' }
  function withTime (h) {
    var d = histCache.get(h.txid)
    return (!h.time && d && d.time) ? Object.assign({}, h, { time: d.time }) : h
  }
  function filterActive () { return histFilter.dir !== 'all' || !!histFilter.from || !!histFilter.to }
  function detailP (txid) {
    return new Promise(function (resolve) {
      if (histCache.has(txid)) { resolve(histCache.get(txid)); return }
      queueDetail(txid, function (d) { resolve(d || null) })
    })
  }
  function passes (h) {
    var d = histCache.get(h.txid)
    var dir = d ? d.direction : 'unknown'
    if (histFilter.dir === 'in' && dir !== 'in') return false
    if (histFilter.dir === 'out' && dir !== 'out') return false
    var time = (d && d.time) || h.time
    if (!time) return !histFilter.from && !histFilter.to
    var ms = time * 1000
    var fromTs = histFilter.from ? Date.parse(histFilter.from + 'T00:00:00') : 0
    var toTs = histFilter.to ? Date.parse(histFilter.to + 'T23:59:59') : 0
    if (fromTs && ms < fromTs) return false
    if (toTs && ms > toTs) return false
    return true
  }
  function shownOf (list) { return filterActive() ? list.filter(passes) : list }
  function allLoaded (list) { return list.every(function (h) { return histCache.has(h.txid) }) }
  var histFill = 0
  function fillDetails (list) {
    var my = ++histFill
    return Promise.all(list.map(function (h) { return detailP(h.txid) })).then(function () { return my === histFill })
  }
  function csvBsv (v) { return (v != null && Number.isSafeInteger(Number(v)) && Number(v) >= 0) ? (Number(v) / 1e8).toFixed(8) : '' }
  function csvRow (h) {
    var d = histCache.get(h.txid)
    var time = (d && d.time) || h.time
    return {
      date: time ? new Date(time * 1000).toISOString() : '',
      direction: d ? d.direction : 'unknown',
      amount_bsv: d ? csvBsv(d.value) : '',
      fee_bsv: d ? csvBsv(d.feeAny) : '',
      change_bsv: d ? csvBsv(d.change) : '',
      txid: h.txid,
      height: Number(h.height) || 0
    }
  }
  function buildHistTools () {
    if ($('histTools')) return
    var box = $('histBox'); if (!box || !box.parentNode) return
    var card = el('div', 'card histTools'); card.id = 'histTools'
    var seg = el('div', 'seg histSeg'); seg.id = 'histSeg'
    ;[['all', 'histAll'], ['in', 'histFIn'], ['out', 'histFOut']].forEach(function (f) {
      var b = el('button', f[0] === histFilter.dir ? 'active' : '', t(f[1])); b.type = 'button'
      b.setAttribute('data-hf', f[0]); b.setAttribute('data-k', f[1])
      b.onclick = function () {
        histFilter.dir = f[0]
        seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b) })
        if (lastHistList) renderHistList(lastHistList)
      }
      seg.appendChild(b)
    })
    card.appendChild(seg)
    var lab = el('div', 'muted small histRangeL', t('histRange')); lab.id = 'histRangeL'
    card.appendChild(lab)
    var dates = el('div', 'histDates')
    ;['from', 'to'].forEach(function (k) {
      var inp = el('input', 'histDate'); inp.type = 'date'; inp.id = k === 'from' ? 'histFrom' : 'histTo'
      inp.setAttribute('autocomplete', 'off'); inp.setAttribute('spellcheck', 'false')
      inp.addEventListener('change', function () {
        var v = inp.value
        histFilter[k] = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''
        if (lastHistList) renderHistList(lastHistList)
      })
      dates.appendChild(inp)
    })
    card.appendChild(dates)
    var csv = el('button', 'btn small histCsvBtn', t('histCsv')); csv.type = 'button'; csv.id = 'btnHistCsv'
    var note = el('div', 'muted small'); note.id = 'histCsvNote'
    csv.onclick = async function () {
      var list = lastHistList || []
      note.textContent = ''
      csv.disabled = true
      try {
        if (!allLoaded(list)) { note.textContent = t('histCsvBusy'); await fillDetails(list) }
        var rows = shownOf(list).map(csvRow)
        var r = await api.exportHistoryCsv({ rows: rows })
        note.textContent = (r && r.saved) ? tf('histCsvSaved', { n: rows.length }) : ''
      } catch (e) { note.textContent = errMsg(e) } finally { csv.disabled = false }
    }
    card.appendChild(csv); card.appendChild(note)
    box.parentNode.insertBefore(card, box)
  }
  window.__r5HistTexts = function () {
    var tools = $('histTools'); if (!tools) return
    tools.querySelectorAll('[data-k]').forEach(function (b) { b.textContent = t(b.getAttribute('data-k')) })
    var l = $('histRangeL'); if (l) l.textContent = t('histRange')
    var c = $('btnHistCsv'); if (c) c.textContent = t('histCsv')
  }
  window.__r5HistFilterReset = function () {
    histFilter = { dir: 'all', from: '', to: '' }
    var tools = $('histTools'); if (!tools) return
    tools.querySelectorAll('[data-hf]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-hf') === 'all') })
    var f = $('histFrom'); if (f) f.value = ''
    var g = $('histTo'); if (g) g.value = ''
    var n = $('histCsvNote'); if (n) n.textContent = ''
  }
  renderHistList = function (list) { // eslint-disable-line no-global-assign
    var box = $('histBox'); if (!box) return
    buildHistTools()
    lastHistList = list
    if (!list.length) { setMsg(box, 'muted', t('noTx')); return }
    box.textContent = ''
    if (filterActive() && !allLoaded(list)) {
      setMsg(box, 'muted', t('histCsvBusy'))
      fillDetails(list).then(function (latest) { if (latest && lastHistList === list) renderHistList(list) })
      return
    }
    var shown = shownOf(list)
    if (!shown.length) box.appendChild(el('div', 'muted', t('histNoMatch')))
    shown.forEach(function (h) { box.appendChild(txRow(h, false)) })
    if (list.length >= histLimit) {
      if (histLimit < 500) {
        var more = el('button', 'btn histMore', t('histMore')); more.type = 'button'
        more.onclick = function () { histLimit = Math.min(500, histLimit + 30); loadHistory() }
        box.appendChild(more)
      } else box.appendChild(el('div', 'muted small', t('histMax')))
    }
  }
  renderRecentList = function (list) { // eslint-disable-line no-global-assign
    var box = $('ovTxList'); if (!box) return
    lastRecentList = list
    if (!list.length) { setMsg(box, 'muted', t('noTx')); return }
    box.textContent = ''
    list.slice(0, 5).forEach(function (h) { box.appendChild(txRow(h, true)) })
  }
  $('btnHistRefresh').onclick = function () { loadHistory() }

  /* ---------- #10: Zeitsperren formatiert, Countdown läuft live ---------- */
  var lockTimer = null, lockRows = []
  function stopLockTimer () { clearInterval(lockTimer); lockTimer = null }
  function dur (s) {
    var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
    var de = lang === 'de'
    if (window.KL && KL.isExtra(lang)) return (d ? d + lx('dur.day', ' T. ', ' d ') : '') + h + lx('dur.hour', ' Std. ', ' h ') + m + lx('dur.min', ' Min. ', ' min ') + x + ' s'
    return (d ? d + (de ? ' T. ' : ' d ') : '') + h + (de ? ' Std. ' : ' h ') + m + (de ? ' Min. ' : ' min ') + x + ' s'
  }
  function tickLocks () {
    var now = Math.floor(Date.now() / 1000)
    lockRows.forEach(function (r) {
      var left = Math.max(0, Number(r.l.lockUnix) - now)
      r.left.textContent = left > 0 ? tf('tlLeft', { t: dur(left) }) : t('tlReady')
      r.left.classList.toggle('good', left <= 0)
      r.btn.disabled = left > 0
    })
  }
  renderLocks = async function () { // eslint-disable-line no-global-assign
    var box = $('tlList')
    var list
    try { list = await api.locks() } catch (e) { box.textContent = errMsg(e); return }
    stopLockTimer(); lockRows = []
    if (!list.length) { box.textContent = ''; if (window.__r7Empty) box.appendChild(window.__r7Empty('vault')); else box.textContent = t('noLocks'); return }
    box.textContent = ''
    var loc = KH.dateLocale(lang)
    list.forEach(function (l) {
      var div = el('div', 'hist-item')
      var info = el('div', 'hmain')
      info.appendChild(el('b', '', fmtSats(l.lockSats) + ' · ' + fmtBsv(l.lockSats)))
      var left = el('div', 'small')
      info.appendChild(left)
      info.appendChild(el('div', 'muted small', tf('tlUntil', { d: new Date(Number(l.lockUnix) * 1000).toLocaleString(loc) })))
      var btn = el('button', 'btn small', t('unlockLockBtn')); btn.type = 'button'
      btn.onclick = async function () {
        try { await api.unlockLock({ lockEntry: l }); await renderLocks(); refreshBalance().catch(function () {}) } catch (e) { $('tlErr').textContent = errMsg(e) }
      }
      div.appendChild(info); div.appendChild(btn); box.appendChild(div)
      lockRows.push({ l: l, left: left, btn: btn })
    })
    tickLocks()
    lockTimer = setInterval(function () {
      if ($('pageTimelock').classList.contains('hidden')) { stopLockTimer(); return }
      tickLocks()
    }, 1000)
  }
  $('btnTlRefresh').onclick = function () {
    var err = $('tlErr'); if (err) err.textContent = ''
    Promise.resolve(refreshBalance()).catch(function (e) { if (err) err.textContent = errMsg(e) }).then(function () { return renderLocks() })
  }

  /* ---------- Sprache: Texte, die nicht über data-i18n laufen ---------- */
  function langExtras () {
    var o = document.querySelector('#newPathPreset option[data-preset="handcash"]')
    if (o) o.textContent = "HandCash 1.x · m/0' " + t('handcashNote')
    if (window.__r5HistTexts) window.__r5HistTexts()
    if (lastHistList && session) renderHistList(lastHistList)
    if (!$('pageTimelock').classList.contains('hidden') && lockRows.length) renderLocks()
    if (seedHideTimer) renderSeedTimer()
    if (window.__r5LockedUi) window.__r5LockedUi()
    var sn = $('sumNote'); if (sn) sn.textContent = t('sumNote')
  }
  var prevLang = window.__r3OnLang
  window.__r3OnLang = function () { if (prevLang) prevLang(); langExtras() }
  applyI18n()
})()

/* 8.12. OK 11:34: Scroll-Hinweis im Erststart-Haftungshinweis (#discModal). Nur Anzeige. */
;(function () {
  'use strict'
  var modal = document.getElementById('discScroll')
  var hint = document.getElementById('discScrollHint')
  var bg = document.getElementById('discModal')
  if (!modal || !hint || !bg) return
  function update () {
    if (bg.classList.contains('hidden')) return
    var more = modal.scrollHeight - modal.clientHeight - modal.scrollTop > 12
    hint.classList.toggle('hidden', !more)
  }
  modal.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  new MutationObserver(function () { setTimeout(update, 0) }).observe(bg, { attributes: true, attributeFilter: ['class'] })
  var txt = document.getElementById('discText')
  if (txt) new MutationObserver(function () { setTimeout(update, 0) }).observe(txt, { childList: true, characterData: true, subtree: true })
  setTimeout(update, 300)
})()
