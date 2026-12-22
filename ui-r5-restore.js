/* Kallubi BSV Wallet r5 – Wiederherstellen mit Seed-Prüfung (K3) und HD-Scan über alle bekannten Pfade (K2).
   Ablauf: Wörter eingeben → live geprüft (Wortzahl, Wortliste, Prüfsumme, Electrum-Seed)
           → Schritt 1: automatische Suche (Gap 200) über alle Pfade aus wallet-paths.cjs, mit Fortschritt + Abbrechen
           → sichtbar: „Nicht alles gefunden? Tiefensuche starten“ (500 / 1000)
           → Schritt 2: Name + Passwort → Wiederherstellen (erst aktiv, wenn Seed gültig UND Suche fertig).
   Nichts wird gesendet; Seed/Zusatzwort bleiben nur im Formular und gehen nur per IPC an den Hauptprozess.
   Kein innerHTML. */
;(function () {
  'use strict'
  function $ (id) { return document.getElementById(id) }
  function el (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e }

  Object.assign(I18N.de, {
    fromSeed: 'Wallet wiederherstellen', words: 'Deine Wiederherstellungs-Wörter (12–24)', wordsPh: 'wort1 wort2 wort3 …',
    rsIntro: 'Drei Schritte: Wörter eingeben · wir suchen deine Wallet automatisch · Passwort festlegen und wiederherstellen.',
    rsExtraT: 'Zusatzwort (Passphrase, 13./25. Wort) / PIN – nur falls du eins benutzt hast',
    rsExtraHint: 'Manche Wallets nutzen ein Zusatzwort (Centbee: deine 4-stellige PIN). Ein falsches Zusatzwort öffnet eine andere, leere Wallet – genau so eingeben wie damals, Groß-/Kleinschreibung zählt.',
    rsStep1: 'Wallet suchen',
    rsStep1D: 'Wir prüfen alle bekannten Wallet-Arten (BIP44, ElectrumSV, Centbee, RockWallet, HandCash 1, Yours, Twetch, simply.cash, Kallubi …) je 200 Adressen tief. Nur lesen – es wird nichts gesendet.',
    rsScanBtn: 'Wallet suchen', rsScanAgain: 'Erneut suchen', rsStop: 'Suche abbrechen',
    rsDeepT: 'Nicht alles gefunden? Tiefensuche starten',
    rsDeepD: 'Sucht viel weiter (500 oder 1000 Adressen pro Kette). Sinnvoll, wenn du eine Wallet sehr oft benutzt hast. Dauert länger.',
    rsDepth500: '500 Adressen', rsDepth1000: '1000 Adressen', rsDeepBtn: 'Tiefensuche starten',
    rsDepthCentbee: 'Nur Centbee: 3500 Adressen', rsCentbeeNote: 'Centbee-Tiefensuche: 3500 leere Adressen in Folge (wie das offizielle Centbee-Werkzeug). Die PIN gehört ins Feld „Zusatzwort“. Dauert einige Minuten.',
    seedOkElectrum: '✓ ElectrumSV-Seed erkannt ({n} Wörter, „Standard“-Seed, kein BIP39). Kallubi sucht mit der Electrum-Rechnung (m/0/i, m/1/i). Ein Zusatzwort aus ElectrumSV gehört ins Feld „Zusatzwort“.',
    seedOkBoth: '✓ Gültiger Seed ({n} Wörter). Er ist zugleich BIP39- und ElectrumSV-Seed – Kallubi sucht mit beiden Rechnungen.',
    rsEmptyOk: 'Ich weiß, dass diese Wallet leer ist – trotzdem wiederherstellen',
    rsStep2: 'Name, Passwort, wiederherstellen',
    rsManual: 'Pfad selbst wählen (Experten)', rsManualAuto: 'Ergebnis der Suche verwenden', rsManualCustom: 'Eigener Pfad…',
    restore: 'Wiederherstellen',
    seedEmpty: 'Bitte 12, 15, 18, 21 oder 24 Wörter eingeben.',
    seedTyping: '{n} Wörter – weiter tippen (12, 15, 18, 21 oder 24).',
    seedCount: '{n} Wörter – erlaubt sind 12, 15, 18, 21 oder 24.',
    seedUnknown: 'Wort Nr. {p} steht nicht in der BIP39-Wortliste – bitte Schreibweise prüfen.',
    seedChecksum: 'Alle Wörter sind bekannt, aber sie passen nicht zusammen (Prüfsumme falsch). Bitte Reihenfolge und jedes Wort prüfen.',
    seedElectrum: 'Das ist ein Electrum-SegWit- oder 2FA-Seed. Diese Arten gibt es bei BSV nicht, Kallubi kann sie nicht öffnen. So kommst du an dein Guthaben: Seed in Electrum/ElectrumSV öffnen und das Guthaben an eine neue Kallubi-Adresse senden.',
    seedOkTxt: '✓ Gültiger Seed: {n} Wörter, Prüfsumme stimmt.',
    rsWhySeed: 'Zuerst gültige Wörter eingeben.',
    rsWhyScan: 'Bitte warten, bis die Suche fertig ist (oder „Wallet suchen“ drücken).',
    rsWhyPick: 'Bitte oben eine gefundene Wallet wählen – oder bestätigen, dass die Wallet leer ist.',
    rsProg: 'Suche läuft … {c} Adressen geprüft · {d} von {t} Wallet-Arten fertig',
    rsProgDeep: 'Tiefensuche ({g}) läuft … {c} Adressen geprüft · {d} von {t} Wallet-Arten fertig',
    rsCancelled: 'Suche abgebrochen. Mit „Wallet suchen“ neu starten.',
    rsDeepCancelled: 'Tiefensuche abgebrochen – unten steht weiter das Ergebnis der normalen Suche.',
    rsFound: '✓ Wallet gefunden', rsFoundSub: '{c} Adressen auf {t} Wallet-Arten geprüft (Suchtiefe {g}).',
    rsNone: 'Nichts gefunden',
    rsNoneD: 'Auf keinem bekannten Pfad gibt es Verlauf (Suchtiefe {g}). Bitte prüfen: Stimmen die Wörter und ihre Reihenfolge? Zusatzwort/PIN vergessen? Richtiges Netz (Mainnet/Testnet)? Sonst die Tiefensuche probieren. Ganz neue, nie benutzte Wallet? Dann unten bestätigen.',
    rsPpTrimmed: 'Deine Passphrase hat ein Leerzeichen am Anfang oder Ende. Gefunden wurde die Wallet mit der Passphrase OHNE diese Leerzeichen (so hat die Android-App früher gespeichert). Diese Form wird benutzt.',
    rsPickHint: 'Gewählt ist die Wallet-Art mit dem meisten Guthaben. Alle gefundenen Adressen (aus allen Pfaden) werden in den Saldo übernommen – die Auswahl bestimmt nur die Empfangsadresse.',
    rsUsed: '{n} benutzte Adresse(n)', rsTx: '{n} Transaktion(en)', rsEmptyHist: 'leer (früher benutzt)',
    rsNoHits: 'Ohne Treffer geprüft ({n})',
    rsDone: 'Wallet „{n}“ wiederhergestellt. Jetzt mit deinem Passwort entsperren.',
    rsNameMissing: 'Bitte einen Namen für die Wallet eingeben.', rsPwShort: 'Passwort: mindestens 12 Zeichen (und nicht nur wiederholte Zeichen).', rsPwDiff: 'Die beiden Passwörter sind nicht gleich.',
    rsPathReq: 'Bitte einen gültigen Pfad eingeben (z. B. m/44\'/0\'/0\'/0/0).'
  })
  Object.assign(I18N.en, {
    fromSeed: 'Restore wallet', words: 'Your recovery words (12–24)', wordsPh: 'word1 word2 word3 …',
    rsIntro: 'Three steps: enter your words · we search your wallet automatically · set a password and restore.',
    rsExtraT: 'Extra word (passphrase, 13th/25th word) / PIN – only if you used one',
    rsExtraHint: 'Some wallets use an extra word (Centbee: your 4-digit PIN). A wrong extra word opens a different, empty wallet – type it exactly as back then, case-sensitive.',
    rsStep1: 'Search wallet',
    rsStep1D: 'We check all known wallet types (BIP44, ElectrumSV, Centbee, RockWallet, HandCash 1, Yours, Twetch, simply.cash, Kallubi …) 200 addresses deep. Read-only – nothing is sent.',
    rsScanBtn: 'Search wallet', rsScanAgain: 'Search again', rsStop: 'Cancel search',
    rsDeepT: 'Missing funds? Run deep scan',
    rsDeepD: 'Searches much further (500 or 1000 addresses per chain). Useful if you used a wallet very often. Takes longer.',
    rsDepth500: '500 addresses', rsDepth1000: '1000 addresses', rsDeepBtn: 'Start deep scan',
    rsDepthCentbee: 'Centbee only: 3500 addresses', rsCentbeeNote: 'Centbee deep scan: 3500 unused addresses in a row (like the official Centbee tool). Put the PIN into the “extra word” field. Takes a few minutes.',
    seedOkElectrum: '✓ ElectrumSV seed detected ({n} words, “standard” seed, not BIP39). Kallubi searches with the Electrum method (m/0/i, m/1/i). An extra word from ElectrumSV goes into the “extra word” field.',
    seedOkBoth: '✓ Valid seed ({n} words). It is both a BIP39 and an ElectrumSV seed – Kallubi searches with both methods.',
    rsEmptyOk: 'I know this wallet is empty – restore anyway',
    rsStep2: 'Name, password, restore',
    rsManual: 'Choose path yourself (experts)', rsManualAuto: 'Use search result', rsManualCustom: 'Custom path…',
    restore: 'Restore',
    seedEmpty: 'Please enter 12, 15, 18, 21 or 24 words.',
    seedTyping: '{n} words – keep typing (12, 15, 18, 21 or 24).',
    seedCount: '{n} words – allowed are 12, 15, 18, 21 or 24.',
    seedUnknown: 'Word no. {p} is not in the BIP39 word list – please check the spelling.',
    seedChecksum: 'All words are known, but they do not fit together (checksum wrong). Please check the order and every word.',
    seedElectrum: 'This is an Electrum SegWit or 2FA seed. BSV does not have these types, Kallubi cannot open them. To get your funds: open the seed in Electrum/ElectrumSV and send the balance to a new Kallubi address.',
    seedOkTxt: '✓ Valid seed: {n} words, checksum OK.',
    rsWhySeed: 'Enter valid words first.',
    rsWhyScan: 'Please wait until the search is finished (or press “Search wallet”).',
    rsWhyPick: 'Please pick a found wallet above – or confirm that the wallet is empty.',
    rsProg: 'Searching … {c} addresses checked · {d} of {t} wallet types done',
    rsProgDeep: 'Deep scan ({g}) running … {c} addresses checked · {d} of {t} wallet types done',
    rsCancelled: 'Search cancelled. Press “Search wallet” to start again.',
    rsDeepCancelled: 'Deep scan cancelled – the result of the normal search is still shown below.',
    rsFound: '✓ Wallet found', rsFoundSub: '{c} addresses checked on {t} wallet types (depth {g}).',
    rsNone: 'Nothing found',
    rsNoneD: 'No history on any known path (depth {g}). Please check: are the words right and in the right order? Forgot an extra word/PIN? Right network (Mainnet/Testnet)? Otherwise try the deep scan. Brand-new, never used wallet? Then confirm below.',
    rsPpTrimmed: 'Your passphrase starts or ends with a space. The wallet was found with the passphrase WITHOUT these spaces (this is how the Android app used to save it). That form is used.',
    rsPickHint: 'Pre-selected is the wallet type with the most funds. All found addresses (from all paths) are included in the balance – the choice only sets the receive address.',
    rsUsed: '{n} used address(es)', rsTx: '{n} transaction(s)', rsEmptyHist: 'empty (used before)',
    rsNoHits: 'Checked without hits ({n})',
    rsDone: 'Wallet “{n}” restored. Now unlock it with your password.',
    rsNameMissing: 'Please enter a name for the wallet.', rsPwShort: 'Password: at least 12 characters (not just repeated characters).', rsPwDiff: 'The two passwords do not match.',
    rsPathReq: 'Please enter a valid path (e.g. m/44\'/0\'/0\'/0/0).'
  })

  var api = window.kallubi
  var table = []          // Pfad-Tabelle (ohne Quellen) für Namen + manuelle Auswahl
  var estPerGap = 16      // Anzahl Ketten (wird aus der Tabelle berechnet)
  var singles = 6
  var version = 0         // steigt bei jeder Eingabe → alte Prüf-/Scan-Ergebnisse verfallen
  var seed = { ok: false, code: 'empty', count: 0 }
  var res = null          // Scan-Ergebnis (gültig für res.version)
  var scanning = false, scanGap = 200
  var picked = null       // gewählte Template-ID
  var checkTimer = null, autoTimer = null
  var lastProg = null, lastError = null, cancelled = false

  function names (tpl) { return (lang !== 'de' ? tpl.walletsEn : tpl.wallets) || tpl.wallets || tpl.id }
  function fmtB (sats) { return KH.formatBsv(sats, lang) }
  function fmtS (sats) { return KH.formatSats(sats, lang) }

  api.pathTable().then(function (list) {
    table = list || []
    estPerGap = table.reduce(function (a, t) { return a + (t.kind === 'account' ? (t.chains || []).length : 0) }, 0) || 16
    singles = table.filter(function (t) { return t.kind === 'single' }).length || 6
    fillManual()
  }).catch(function () {})

  function fillManual () {
    var sel = $('restoreTemplate'); if (!sel) return
    var cur = sel.value
    while (sel.options.length > 1) sel.remove(1)
    table.forEach(function (t) {
      var o = document.createElement('option'); o.value = t.id
      var short = names(t).split(' · ')[0]
      o.textContent = short + ' · ' + (t.kind === 'single' ? t.path : t.base + '/0/0')
      sel.appendChild(o)
    })
    var c = document.createElement('option'); c.value = 'custom'; c.textContent = t('rsManualCustom'); sel.appendChild(c)
    sel.options[0].textContent = t('rsManualAuto')
    sel.value = cur
  }

  /* ---------- Schritt 0: Seed live prüfen (K3) ---------- */
  function wordsTyped () { var v = $('restoreMnemonic').value.trim(); return v ? v.split(/\s+/).length : 0 }
  function renderSeedStatus () {
    var box = $('seedStatus'); if (!box) return
    box.textContent = ''
    box.className = 'seedStatus'
    var n = seed.count || wordsTyped()
    var txt = '', cls = ''
    if (seed.code === 'empty') { txt = t('seedEmpty'); cls = 'muted' }
    else if (seed.code === 'count') {
      if (n < 24 && !seed.final) { txt = tf('seedTyping', { n: n }); cls = 'muted' } else { txt = tf('seedCount', { n: n }); cls = 'bad' }
    } else if (seed.code === 'unknown') { txt = tf('seedUnknown', { p: (seed.unknown || []).join(', ') }); cls = 'bad' }
    else if (seed.code === 'checksum') { txt = t('seedChecksum'); cls = 'bad' }
    else if (seed.code === 'electrum') { txt = t('seedElectrum'); cls = 'warnTxt' }
    else if (seed.code === 'ok') { txt = tf(seed.seedType === 'electrum' ? 'seedOkElectrum' : (seed.seedType === 'both' ? 'seedOkBoth' : 'seedOkTxt'), { n: n }); cls = 'good' }
    box.classList.add(cls)
    box.textContent = txt
    $('restoreMnemonic').classList.toggle('bad', cls === 'bad')
    $('restoreMnemonic').classList.toggle('good', cls === 'good')
  }
  function invalidate () {
    version++
    if (scanning) { api.scanCancel().catch(function () {}); scanning = false }
    res = null; picked = null; lastError = null; cancelled = false
    var e = $('rsEmptyOk'); if (e) e.checked = false
    var se = $('seedErr'); if (se) se.textContent = '' // alte Meldung (z. B. „Zuerst gültige Wörter“) nicht stehen lassen
    clearTimeout(autoTimer)
    renderScan()
  }
  function onSeedInput (final) {
    invalidate()
    clearTimeout(checkTimer)
    var v = version
    checkTimer = setTimeout(function () {
      api.checkSeed({ mnemonic: $('restoreMnemonic').value }).then(function (r) {
        if (v !== version) return
        seed = r || { ok: false, code: 'empty' }
        seed.final = !!final
        renderSeedStatus(); renderScan()
        // Schritt 1 startet automatisch, sobald der Seed gültig ist (kurz warten, falls noch ein Extra-Wort kommt)
        if (seed.ok) autoTimer = setTimeout(function () { if (v === version && !res && !scanning) startScan(200) }, 900)
      }).catch(function () {})
    }, final ? 0 : 250)
  }
  $('restoreMnemonic').addEventListener('input', function () { onSeedInput(false) })
  $('restoreMnemonic').addEventListener('blur', function () { if (!seed.ok && wordsTyped()) onSeedInput(true) })
  $('restoreBip').addEventListener('input', function () { if (seed.ok) onSeedInput(false) })

  /* ---------- Schritt 1: Suche (K2) ---------- */
  async function startScan (gap, centbee) {
    if (!seed.ok || scanning) return
    var v = version
    scanning = true; scanGap = centbee ? 3500 : gap; cancelled = false; lastError = null; lastProg = { done: 0, total: centbee ? 1 : (table.length || 15), checked: 0 }
    renderScan()
    try {
      var q = { mnemonic: $('restoreMnemonic').value, passphrase: $('restoreBip').value, network: network, gap: centbee ? 200 : gap }
      if (centbee) q.centbeeDeep = true // r23: nur Vorlage Centbee, Lücke 3500
      var r = await api.scanAll(q)
      if (v !== version) return
      var prevPick = picked
      if (centbee && res && res.templates) {
        // r23: Ergebnis der Centbee-Tiefensuche in die bisherige Liste einsetzen (andere Funde bleiben erhalten)
        var cb = r.templates.filter(function (x) { return x.id === 'centbee' })[0]
        var merged = Object.assign({}, res, { templates: res.templates.map(function (x) { return x.id === 'centbee' && cb ? cb : x }), centbeeDeep: true })
        var bestT = null
        merged.templates.forEach(function (x) { if (x.txCount && (!bestT || x.total > bestT.total || (x.total === bestT.total && x.txCount > bestT.txCount))) bestT = x })
        merged.best = bestT ? bestT.id : null
        r = merged
      }
      res = r
      var stillThere = prevPick && r.templates.some(function (x) { return x.id === prevPick && x.hits.length })
      picked = stillThere ? prevPick : (r.best || null)
    } catch (e) {
      if (v !== version) return
      if (/SCAN_CANCELLED/.test(String(e && e.message))) cancelled = true
      else lastError = errMsg(e)
    } finally {
      if (v === version) { scanning = false; renderScan() }
    }
  }
  api.onScanProgress(function (info) { lastProg = info; if (scanning) renderProgress() })
  $('btnScanAll').onclick = function () { startScan(200) }
  $('btnDeepScan').onclick = function () {
    var d = $('rsDeepDepth').value
    if (d === 'centbee') startScan(200, true)
    else startScan(Number(d) === 1000 ? 1000 : 500)
  }
  $('btnScanStop').onclick = function () { api.scanCancel().catch(function () {}) }
  $('rsEmptyOk').addEventListener('change', updateRestoreBtn)

  function renderProgress () {
    var p = lastProg || { done: 0, total: 15, checked: 0 }
    var est = singles + estPerGap * scanGap
    var pct = Math.max(p.total ? p.done / p.total : 0, Math.min(0.97, (p.checked || 0) / est))
    $('rsBar').style.width = Math.round(Math.min(1, pct) * 100) + '%'
    var vars = { c: KH.formatNum(p.checked || 0, lang, 0), d: p.done || 0, t: p.total || table.length, g: scanGap }
    $('rsProgTxt').textContent = tf(scanGap > 200 ? 'rsProgDeep' : 'rsProg', vars)
  }

  function hitRow (tpl) {
    var lab = el('label', 'rsHit' + (picked === tpl.id ? ' sel' : ''))
    var rb = el('input'); rb.type = 'radio'; rb.name = 'rsPick'; rb.value = tpl.id; rb.checked = picked === tpl.id
    rb.onchange = function () { picked = tpl.id; renderScan() }
    var mid = el('div', 'rsHitMain')
    mid.appendChild(el('div', 'rsHitName', names(tpl)))
    var used = tpl.hits.length
    // eine benutzte Adresse → genauen Pfad zeigen (z. B. m/0/0), sonst Konto-Basis
    var shownPath = tpl.kind === 'single' ? tpl.path : (used === 1 && tpl.hits[0].path ? tpl.hits[0].path : (tpl.base === 'm' ? 'm/…' : tpl.base + '/…'))
    mid.appendChild(el('div', 'rsHitPath mono', shownPath + ' · ' + tf('rsUsed', { n: used })))
    var right = el('div', 'rsHitAmt')
    right.appendChild(el('b', '', tpl.total > 0 ? fmtB(tpl.total) : t('rsEmptyHist')))
    right.appendChild(el('div', 'muted', (tpl.total > 0 ? fmtS(tpl.total) + ' · ' : '') + tf('rsTx', { n: tpl.txCount })))
    lab.appendChild(rb); lab.appendChild(mid); lab.appendChild(right)
    return lab
  }

  function renderScan () {
    var out = $('rsResults'); if (!out) return
    out.textContent = ''
    $('btnScanAll').disabled = !seed.ok || scanning
    $('btnScanAll').textContent = res || cancelled || lastError ? t('rsScanAgain') : t('rsScanBtn')
    $('btnScanStop').classList.toggle('hidden', !scanning)
    $('rsProgress').classList.toggle('hidden', !scanning)
    if (scanning) renderProgress()
    $('rsDeep').classList.toggle('hidden', !res || scanning)
    $('btnDeepScan').disabled = scanning
    var nothing = !!res && !res.best && !res.templates.some(function (x) { return x.hits.length })
    $('rsEmptyBox').classList.toggle('hidden', !nothing || scanning)
    if (!scanning) { $('rsProgTxt').textContent = ''; $('rsBar').style.width = '0%' }
    if (cancelled) out.appendChild(el('div', 'muted rsNote', t(res ? 'rsDeepCancelled' : 'rsCancelled')))
    if (lastError) out.appendChild(el('div', 'err', lastError))
    if (res && !scanning) {
      var withHits = res.templates.filter(function (x) { return x.hits.length })
        .sort(function (a, b) { return (b.total - a.total) || (b.txCount - a.txCount) })
      var noHits = res.templates.filter(function (x) { return !x.hits.length })
      if (withHits.length) {
        var head = el('div', 'rsHeadOk')
        head.appendChild(el('b', 'good', t('rsFound')))
        head.appendChild(el('span', 'muted', ' ' + tf('rsFoundSub', { c: KH.formatNum(res.checked, lang, 0), t: res.templates.length, g: res.gap })))
        out.appendChild(head)
        withHits.forEach(function (x) { out.appendChild(hitRow(x)) })
        out.appendChild(el('div', 'muted rsNote', t('rsPickHint')))
        if (res.passphraseVariant === 'trimmed') out.appendChild(el('div', 'warnTxt rsNote', t('rsPpTrimmed'))) // r22
        if (res.centbeeDeep) out.appendChild(el('div', 'muted rsNote', t('rsCentbeeNote'))) // r23
      } else {
        var w = el('div', 'warn rsNone')
        var wt = el('div')
        wt.appendChild(el('b', '', t('rsNone')))
        wt.appendChild(el('div', '', tf('rsNoneD', { g: res.gap })))
        w.appendChild(wt)
        out.appendChild(w)
      }
      if (noHits.length) {
        var d = el('details', 'rsNoHits')
        d.appendChild(el('summary', '', tf('rsNoHits', { n: noHits.length })))
        noHits.forEach(function (x) {
          var r = el('div', 'rsNoHitRow')
          r.appendChild(el('span', '', names(x)))
          r.appendChild(el('span', 'mono muted', x.kind === 'single' ? x.path : x.base + '/…'))
          d.appendChild(r)
        })
        out.appendChild(d)
      }
    }
    updateRestoreBtn()
  }

  /* ---------- Schritt 2: Wiederherstellen ---------- */
  function manualChoice () {
    if (!document.body.classList.contains('advanced')) return ''
    return $('restoreTemplate').value || ''
  }
  function chosenTemplate () {
    var m = manualChoice()
    if (m) return m
    if (res && picked) return picked
    if (res && $('rsEmptyOk').checked && !res.templates.some(function (x) { return x.hits.length })) return 'bip44'
    return ''
  }
  function updateRestoreBtn () {
    var why = ''
    if (!seed.ok) why = t('rsWhySeed')
    else if (!manualChoice() && (scanning || !res)) why = t('rsWhyScan')
    else if (!chosenTemplate()) why = t('rsWhyPick')
    $('btnRestore').disabled = !!why
    $('rsWhy').textContent = why
  }
  $('restoreTemplate').addEventListener('change', function () {
    $('restorePathCustom').classList.toggle('hidden', this.value !== 'custom')
    updateRestoreBtn()
  })
  $('btnRestore').onclick = async function () {
    var err = $('seedErr'); err.textContent = ''
    var btn = $('btnRestore')
    try {
      if (!seed.ok) throw new Error(t('rsWhySeed'))
      var tpl = chosenTemplate(); if (!tpl) throw new Error(t('rsWhyPick'))
      var name = $('restoreName').value.trim()
      var p1 = $('restorePw').value, p2 = $('restorePw2').value
      if (!name) { $('restoreName').focus(); throw new Error(t('rsNameMissing')) }
      if (!KH.pwStrength(p1).ok) { $('restorePw').focus(); throw new Error(t('rsPwShort')) }
      if (p1 !== p2) { $('restorePw2').focus(); throw new Error(t('rsPwDiff')) }
      var opts = { name: name, password: p1, mnemonic: $('restoreMnemonic').value, passphrase: $('restoreBip').value, network: network }
      if (tpl === 'custom') {
        var cp = $('restorePathCustom').value.trim()
        if (!/^m(\/\d+'?)+$/.test(cp)) throw new Error(t('rsPathReq'))
        opts.mode = 'bip44'; opts.path = cp
      } else opts.template = tpl
      if (res && res.passphraseVariant === 'trimmed') opts.passphraseVariant = 'trimmed' // r22: Funde nur mit gekürzter Passphrase
      if (res) {
        var found = []
        res.templates.forEach(function (x) { x.hits.forEach(function (h) { found.push({ path: h.path, address: h.address }) }) })
        opts.found = found
      }
      btn.disabled = true
      var r = await api.restoreWallet(opts)
      showPanelList()
      selectedId = r.id
      await renderWalletList(); updateUnlockBtn()
      var le = $('lockErr'); if (le) { le.textContent = ''; }
      if (typeof window.__r5Toast === 'function') window.__r5Toast(tf('rsDone', { n: r.name }))
      var pw = $('pwUnlock'); if (pw) pw.focus()
    } catch (e) { err.textContent = errMsg(e); updateRestoreBtn() }
  }

  /* ---------- Formular zurücksetzen, Netz- und Sprachwechsel ---------- */
  function resetAll () {
    clearTimeout(checkTimer); clearTimeout(autoTimer)
    invalidate()
    seed = { ok: false, code: 'empty', count: 0 }
    var x = $('rsExtraBox'); if (x) x.open = false
    var rt = $('restoreTemplate'); if (rt) rt.value = ''
    var pc = $('restorePathCustom'); if (pc) { pc.value = ''; pc.classList.add('hidden') }
    renderSeedStatus(); renderScan()
  }
  var prevClear = clearSeedForms
  clearSeedForms = function () { prevClear(); resetAll() } // eslint-disable-line no-global-assign
  var prevNet = setNetwork
  setNetwork = function (n) { prevNet(n); if (!$('formSeed').classList.contains('hidden') && seed.ok) onSeedInput(true) } // eslint-disable-line no-global-assign
  var prevLang = window.__r3OnLang
  window.__r3OnLang = function () { if (prevLang) prevLang(); fillManual(); renderSeedStatus(); renderScan() }
  new MutationObserver(updateRestoreBtn).observe(document.body, { attributes: true, attributeFilter: ['class'] })
  resetAll()
})()
