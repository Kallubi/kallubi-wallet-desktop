/* Kallubi BSV Wallet r6 – „Festung“: Seed/Schlüssel nie kopierbar, Auto-Ausblenden, alles Vertrauliche beim Sperren löschen,
   Passwort-Stärke (min. 12), Passwort ändern, Über (Version, Quellcode, SHA-256), Textgröße, Barrierefreiheit.
   Nur Anzeige/Bedienung über vorhandene IPC-Aufrufe (window.kallubi). Kein innerHTML, kein eigenes Netzwerk. */
;(function () {
  'use strict'
  function $ (id) { return document.getElementById(id) }
  function el (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e }

  Object.assign(I18N.de, {
    seedBoxAria: 'Seed-Wörter (nicht kopierbar)',
    seedNoCopy: 'Kopieren ist mit Absicht abgeschaltet. Schreibe die Wörter auf Papier – nie fotografieren, nie speichern.',
    seedAutoCleared: 'Der Seed wurde aus Sicherheitsgründen ausgeblendet und verworfen. Bitte „Seed erzeugen“ erneut drücken.',
    seedTimerLeft: 'Wird in {s} s aus Sicherheitsgründen ausgeblendet und verworfen.',
    sendPwLabel: 'Wallet-Passwort (bei jeder Zahlung nötig)', sendPwNeeded: 'Bitte das Wallet-Passwort eingeben, um zu senden.',
    pwMeter_0: 'Zu kurz oder zu einfach (min. 12 Zeichen)', pwMeter_1: 'Gerade ausreichend', pwMeter_2: 'Gut', pwMeter_3: 'Stark', pwMeter_4: 'Sehr stark',
    pwMeterLen: '{n} / 12 Zeichen',
    chpwTitle: 'PASSWORT ÄNDERN', chpwHint: 'Ändert das Passwort der geöffneten Wallet. Neue Passwörter brauchen mindestens 12 Zeichen.',
    chpwOld: 'Aktuelles Passwort', chpwNew: 'Neues Passwort (min. 12 Zeichen)', chpwBtn: 'Passwort ändern',
    chpwOk: 'Passwort geändert. Alte Sicherungsdateien gelten weiter mit dem alten Passwort – exportiere die Sicherung bei Bedarf neu.',
    chpwDiff: 'Die beiden neuen Passwörter sind nicht gleich.',
    aboutTitle: 'ÜBER', aboutVersion: 'Version', aboutRepo: 'Quellcode (Open Source, Apache-2.0)', aboutFile: 'Laufende Datei',
    aboutSha: 'SHA-256 DIESER APP-DATEI',
    aboutShaHint: 'Vergleiche den Wert mit dem auf der Download-Seite, bevor du einer Datei vertraust. Jeder kann es prüfen: sha256sum <Datei>.',
    updTitle: 'UPDATES', updCheck: 'Auf Updates prüfen', updBusy: 'Prüfe …', updOpen: 'Download-Seite öffnen',
    updUptodate: 'Du nutzt die neueste Version ({v}).', updNew: 'Neue Version {v} verfügbar', updErr: 'Prüfung gerade nicht möglich —',
    aboutShaNone: 'Nicht verfügbar (Entwicklungsmodus – keine gepackte Datei).',
    aboutScreenOn: 'Bildschirmschutz: aktiv – Screenshots und Bildschirmfreigabe zeigen dieses Fenster nicht.',
    aboutScreenOff: 'Bildschirmschutz: unter Linux nicht möglich (das System bietet es nicht an). Mache hier keine Screenshots und teile den Bildschirm nicht, solange Seed oder Schlüssel zu sehen sind.',
    zoomTitle: 'Textgröße', zoomHint: 'Auch mit Strg + / Strg − / Strg 0', zoomSmaller: 'Kleiner', zoomBigger: 'Größer', zoomReset: 'Standard',
    impWeakPw: ' · Hinweis: Dieses Passwort ist kürzer als 12 Zeichen. Bitte unter Einstellungen → „Passwort ändern“ ein stärkeres setzen.',
    impAndroid: ' · Android-Sicherung erkannt', impSkipped: ' · {n} schon vorhanden (übersprungen)', impMore: ' · {n} Wallets importiert',
    netBanner: 'Keine Verbindung zum Daten-Dienst – Saldo und Verlauf können veraltet sein. Es wird nichts gesendet, solange keine Verbindung besteht.',
    emptyReceive: 'Jetzt empfangen', zeroHint: 'Noch kein Guthaben – zuerst Bitcoin SV empfangen oder kaufen.',
    exportPwNeeded: 'Bitte oben das Wallet-Passwort eingeben – auch für die Sicherungsdatei.',
    maxPartial: 'Hinweis: Sehr viele kleine Münzen – es werden nur die größten genommen (Gebühren-Obergrenze). Der Rest bleibt im Wallet; danach nochmal „Max“.',
    copyBlocked: 'Seed, Schlüssel und Hex-Schlüssel werden aus Sicherheitsgründen nie kopiert.',
    ariaDialogClose: 'Schließen', ariaLock: 'Wallet sperren'
  })
  Object.assign(I18N.en, {
    seedBoxAria: 'Seed words (cannot be copied)',
    seedNoCopy: 'Copying is switched off on purpose. Write the words on paper – never photograph or store them.',
    seedAutoCleared: 'For safety the seed was hidden and discarded. Please press “Generate seed” again.',
    seedTimerLeft: 'Will be hidden and discarded in {s} s for safety.',
    sendPwLabel: 'Wallet password (required for every payment)', sendPwNeeded: 'Please enter the wallet password to send.',
    pwMeter_0: 'Too short or too simple (min. 12 characters)', pwMeter_1: 'Just enough', pwMeter_2: 'Good', pwMeter_3: 'Strong', pwMeter_4: 'Very strong',
    pwMeterLen: '{n} / 12 characters',
    chpwTitle: 'CHANGE PASSWORD', chpwHint: 'Changes the password of the open wallet. New passwords need at least 12 characters.',
    chpwOld: 'Current password', chpwNew: 'New password (min. 12 characters)', chpwBtn: 'Change password',
    chpwOk: 'Password changed. Old backup files still use the old password – export a new backup if needed.',
    chpwDiff: 'The two new passwords do not match.',
    aboutTitle: 'ABOUT', aboutVersion: 'Version', aboutRepo: 'Source code (open source, Apache-2.0)', aboutFile: 'Running file',
    aboutSha: 'SHA-256 OF THIS APP FILE',
    aboutShaHint: 'Compare this value with the one on the download page before you trust a file. Anyone can check: sha256sum <file>.',
    updTitle: 'UPDATES', updCheck: 'Check for updates', updBusy: 'Checking …', updOpen: 'Open download page',
    updUptodate: 'You are on the latest version ({v}).', updNew: 'New version {v} available', updErr: 'Could not check right now —',
    aboutShaNone: 'Not available (development mode – no packaged file).',
    aboutScreenOn: 'Screen protection: active – screenshots and screen sharing do not show this window.',
    aboutScreenOff: 'Screen protection: not possible on Linux (the system does not offer it). Do not take screenshots or share your screen while a seed or key is visible.',
    zoomTitle: 'Text size', zoomHint: 'Also with Ctrl + / Ctrl − / Ctrl 0', zoomSmaller: 'Smaller', zoomBigger: 'Larger', zoomReset: 'Default',
    impWeakPw: ' · Note: this password is shorter than 12 characters. Please set a stronger one under Settings → “Change password”.',
    impAndroid: ' · Android backup detected', impSkipped: ' · {n} already present (skipped)', impMore: ' · {n} wallets imported',
    netBanner: 'No connection to the data service – balance and history may be out of date. Nothing is sent while there is no connection.',
    emptyReceive: 'Receive now', zeroHint: 'No balance yet – first receive or buy Bitcoin SV.',
    exportPwNeeded: 'Please enter the wallet password above – also needed for the backup file.',
    maxPartial: 'Note: very many small coins – only the largest are used (fee cap). The rest stays in the wallet; press “Max” again afterwards.',
    copyBlocked: 'Seed, keys and hex keys are never copied, for your safety.',
    ariaDialogClose: 'Close', ariaLock: 'Lock wallet'
  })

  /* ---------- H1: Seed/Schlüssel NIE kopieren – auch nicht per Strg+C, Ausschneiden, Rechtsklick oder Ziehen ---------- */
  var SECRET_SEL = '#seedPreview, #backupSeed, .secretBox'
  function inSecret (node) {
    var n = node && node.nodeType === 3 ? node.parentNode : node
    return !!(n && n.closest && n.closest(SECRET_SEL))
  }
  function secretOnScreen () {
    var a = $('seedPreview'), b = $('backupSeed')
    return !!((a && a.textContent) || (b && b.textContent))
  }
  function isSecretInput (n) {
    if (!n || !n.id) return false
    return n.id === 'restoreMnemonic' || n.id === 'wifKey' || n.type === 'password'
  }
  ;['copy', 'cut'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var sel = window.getSelection && window.getSelection()
      var hit = secretOnScreen() || inSecret(e.target) || isSecretInput(e.target) || (sel && sel.rangeCount && inSecret(sel.anchorNode))
      if (hit) { e.preventDefault(); try { e.clipboardData && e.clipboardData.setData('text/plain', '') } catch (x) {} if (typeof window.__r5Toast === 'function') window.__r5Toast(t('copyBlocked'), 3000) }
    }, true)
  })
  ;['contextmenu', 'dragstart', 'selectstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (inSecret(e.target)) e.preventDefault() }, true)
  })
  // Strg+Einfg / Strg+A auf Seed-Flächen: Auswahl sofort entfernen
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && /^(a|c|x|insert)$/i.test(e.key) && secretOnScreen()) {
      var sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges && /^(a)$/i.test(e.key)) setTimeout(function () { if (inSecret(sel.anchorNode)) sel.removeAllRanges() }, 0)
    }
  }, true)

  /* ---------- H2: Seed-Anzeige beim Anlegen blendet sich auch OHNE Sitzung automatisch aus ---------- */
  var SEED_SHOW_SEC = 180
  var seedTimer = null, seedLeft = 0
  function stopSeedTimer () { clearInterval(seedTimer); seedTimer = null; var tm = $('seedPreviewTimer'); if (tm) tm.textContent = '' }
  window.__r6SeedCleared = stopSeedTimer
  window.__r6SeedShown = function () {
    stopSeedTimer()
    seedLeft = SEED_SHOW_SEC
    var tm = $('seedPreviewTimer'); if (tm) tm.textContent = tf('seedTimerLeft', { s: seedLeft })
    seedTimer = setInterval(function () {
      seedLeft--
      if (seedLeft <= 0) {
        clearSeedForms() // Seed, Passwörter, Prüf-Wörter und pendingSeed verwerfen
        var e = $('newErr'); if (e) e.textContent = t('seedAutoCleared')
        return
      }
      var tm2 = $('seedPreviewTimer'); if (tm2) tm2.textContent = tf('seedTimerLeft', { s: seedLeft })
    }, 1000)
  }
  // Auf dem Startbildschirm: nach 5 Min. ohne Eingabe alle Formulare (Seed, Passwörter, Schlüssel) leeren
  var lockIdle = null
  function bumpLockIdle () {
    clearTimeout(lockIdle)
    if (typeof session !== 'undefined' && session) return
    lockIdle = setTimeout(function () {
      if (typeof session !== 'undefined' && session) return
      try { showPanelList() } catch (e) { clearSeedForms() }
    }, 5 * 60 * 1000)
  }
  ;['keydown', 'mousedown', 'input'].forEach(function (ev) { document.addEventListener(ev, bumpLockIdle, { capture: true, passive: true }) })
  bumpLockIdle()

  /* ---------- H3: Sperren/Abmelden → ALLES Vertrauliche aus dem Fenster ---------- */
  window.__r6OnLock = function () {
    stopSeedTimer()
    if (window.__r6ClearHints) window.__r6ClearHints()
    document.querySelectorAll('input[type="password"], input.pw, #restoreMnemonic, #wifKey, textarea').forEach(function (e) { if ('value' in e) e.value = '' })
    ;['seedPreview', 'backupSeed', 'doneTxid'].forEach(function (id) { var e = $(id); if (e && id !== 'doneTxid') e.textContent = '' })
    ;['sendModal', 'doneModal', 'delModal'].forEach(function (id) { var m = $(id); if (m) m.classList.add('hidden') })
    var sp = $('sendPw'); if (sp) sp.value = ''
    var se = $('sendPwErr'); if (se) se.textContent = ''
    var bg = $('sendBadges'); if (bg) bg.textContent = ''
    var sb = $('sendModalBody'); if (sb) sb.textContent = ''
    try { pendingSeed = null; pendingSend = null } catch (e) {}
    try { clearSeedForms() } catch (e) {}
    try { var sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges() } catch (e) {}
    bumpLockIdle()
  }
  var prevLogoutBtn = $('btnLogout')
  if (prevLogoutBtn) prevLogoutBtn.addEventListener('click', function () { window.__r6OnLock() })

  /* ---------- Passwort-Stärke ---------- */
  function meter (inputId, meterId) {
    var inp = $(inputId), m = $(meterId); if (!inp || !m) return
    function draw () {
      var r = KH.pwStrength(inp.value)
      m.textContent = ''
      m.className = 'pwMeter' + (inp.value ? ' s' + r.score : '')
      if (!inp.value) return
      var bar = el('span', 'bar'); bar.appendChild(document.createElement('i'))
      m.appendChild(bar)
      m.appendChild(document.createTextNode(r.tooShort ? tf('pwMeterLen', { n: r.len }) + ' · ' + t('pwMeter_0') : t('pwMeter_' + r.score)))
    }
    inp.addEventListener('input', draw)
    inp.__r6Draw = draw
  }
  meter('newPw', 'newPwMeter'); meter('restorePw', 'restorePwMeter'); meter('wifPw', 'wifPwMeter'); meter('chpwNew', 'chpwNewMeter')

  /* ---------- Passwort ändern ---------- */
  var chBtn = $('btnChPw')
  if (chBtn) chBtn.onclick = async function () {
    $('chpwOk').textContent = ''; $('chpwErr').textContent = ''
    try {
      var o = $('chpwOld').value, n1 = $('chpwNew').value, n2 = $('chpwNew2').value
      if (!o) { $('chpwOld').focus(); throw new Error(t('enterPw')) }
      if (!KH.pwStrength(n1).ok) { $('chpwNew').focus(); throw new Error(t('rsPwShort')) }
      if (n1 !== n2) throw new Error(t('chpwDiff'))
      chBtn.disabled = true
      await api.changePassword({ oldPassword: o, newPassword: n1 })
      $('chpwOld').value = ''; $('chpwNew').value = ''; $('chpwNew2').value = ''
      if ($('chpwNew').__r6Draw) $('chpwNew').__r6Draw()
      $('chpwOk').textContent = t('chpwOk')
    } catch (e) { $('chpwErr').textContent = errMsg(e) }
    chBtn.disabled = false
  }

  /* ---------- Über: Version, Quellcode-Link, SHA-256 ---------- */
  async function loadAbout () {
    try {
      var a = await api.about()
      $('aboutVersion').textContent = a.version + ' · Electron ' + a.electron + ' · ' + a.platform
      var link = $('aboutRepoLink'); link.textContent = String(a.repo || '').replace(/^https:\/\//, '')
      link.onclick = function (ev) { ev.preventDefault(); api.openExternal(a.repo).catch(function () {}) }
      $('aboutFile').textContent = a.file ? (a.file + (a.size ? ' (' + KH.formatNum(Math.round(a.size / 1048576), lang, 0) + ' MB)' : '')) : '—'
      $('aboutSha').textContent = a.sha256 || t('aboutShaNone')
      $('aboutScreen').textContent = a.screenProtection === 'active' ? t('aboutScreenOn') : t('aboutScreenOff')
    } catch (e) { $('aboutSha').textContent = errMsg(e) }
  }
  /* Manuelle Update-Pruefung: nur Anzeige. Die Antwort kommt aus dem Hauptprozess (nur Versionsnummer); Link oeffnet die Download-Seite im Browser. */
  var updBtn = $('btnCheckUpd')
  if (updBtn) updBtn.onclick = async function () {
    var msg = $('updMsg'); var link = $('updLink')
    link.classList.add('hidden'); updBtn.disabled = true; msg.textContent = t('updBusy')
    try {
      var r = await api.checkUpdate()
      if (r && r.status === 'uptodate') msg.textContent = t('updUptodate').replace('{v}', String(r.current))
      else if (r && r.status === 'available') { msg.textContent = t('updNew').replace('{v}', String(r.latest)); link.classList.remove('hidden') }
      else { msg.textContent = t('updErr'); link.classList.remove('hidden') }
    } catch (e) { msg.textContent = t('updErr'); link.classList.remove('hidden') }
    updBtn.disabled = false
  }
  var updLink = $('updLink')
  if (updLink) updLink.onclick = function (ev) { ev.preventDefault(); api.openExternal('https://kallubi-bsv-explorer.de').catch(function () {}) }
  var prevShow = showAppPage
  showAppPage = function (name) { // eslint-disable-line no-global-assign
    prevShow(name)
    if (name === 'settings') loadAbout()
  }
  document.querySelectorAll('#navApp button[data-view]').forEach(function (b) { b.onclick = function () { showAppPage(b.dataset.view) } })

  /* ---------- Textgröße (Hauptprozess setzt den Zoom, gespeichert) ---------- */
  var autoRow = $('autoLockMin') && $('autoLockMin').closest('.setRow')
  if (autoRow && api.setZoom) {
    var row = el('div', 'setRow')
    var st = el('div', 'st'); var b1 = el('b', '', ''); b1.setAttribute('data-i18n', 'zoomTitle'); var sp = el('span', '', ''); sp.setAttribute('data-i18n', 'zoomHint')
    st.appendChild(b1); st.appendChild(sp); row.appendChild(st)
    var box = el('div', 'row')
    ;[['zoomSmaller', 'out', 'A−'], ['zoomReset', 'reset', 'A'], ['zoomBigger', 'in', 'A+']].forEach(function (d) {
      var bt = el('button', 'btn small', d[2]); bt.type = 'button'; bt.setAttribute('data-i18n-title', d[0]); bt.setAttribute('data-i18n-aria', d[0])
      bt.onclick = function () { api.setZoom({ dir: d[1] }).catch(function () {}) }
      box.appendChild(bt)
    })
    row.appendChild(box)
    autoRow.parentNode.insertBefore(row, autoRow.nextSibling)
  }

  /* ---------- Import-Hinweise (Android-Datei, kurzes altes Passwort) ---------- */
  window.__r6ImportNote = function (r) {
    if (!r) return ''
    var s = ''
    if (r.android) s += t('impAndroid')
    if (r.count > 1) s += tf('impMore', { n: r.count })
    if (r.skipped) s += tf('impSkipped', { n: r.skipped })
    if (r.weakPassword) s += t('impWeakPw')
    return s
  }

  /* ---------- Barrierefreiheit: Beschriftungen aus den Texten (data-i18n-aria) ---------- */
  var prevApply = applyI18n
  applyI18n = function () { // eslint-disable-line no-global-assign
    prevApply()
    document.querySelectorAll('[data-i18n-aria]').forEach(function (e) { e.setAttribute('aria-label', t(e.getAttribute('data-i18n-aria'))) })
    document.querySelectorAll('.pw-toggle').forEach(function (b) { var i = $(b.getAttribute('data-target')); if (i) b.setAttribute('aria-label', b.textContent + ' – ' + (i.getAttribute('aria-label') || i.id)) })
    ;['newPw', 'restorePw', 'wifPw', 'chpwNew'].forEach(function (id) { var i = $(id); if (i && i.__r6Draw) i.__r6Draw() })
  }
  // Icon-Knöpfe ohne Text bekommen einen Namen (Titel oder Kontext)
  document.querySelectorAll('button').forEach(function (b) {
    if (!b.getAttribute('aria-label') && !b.textContent.trim() && (b.title || b.id)) b.setAttribute('aria-label', b.title || b.id)
  })
  document.querySelectorAll('input, select, textarea').forEach(function (i) {
    if (i.type === 'hidden' || i.type === 'checkbox' && i.closest('label')) return
    if (!i.getAttribute('aria-label') && !i.labels.length && !i.getAttribute('aria-labelledby')) {
      var ph = i.getAttribute('placeholder'); i.setAttribute('aria-label', ph || i.id || 'input')
    }
  })
  applyI18n()

  /* ---------- M2: Verbindungs-Hinweis (sichtbar, solange der Daten-Dienst nicht antwortet) ---------- */
  var prevSetStatus = setStatus
  setStatus = function (apiOk, priceOk, pending) { // eslint-disable-line no-global-assign
    prevSetStatus(apiOk, priceOk, pending)
    var b = $('netBanner'); if (b) b.classList.toggle('hidden', !!apiOk || !!pending || !session)
  }
  var prevBalUi = setBalanceUi
  setBalanceUi = function (spendable) { // eslint-disable-line no-global-assign
    prevBalUi(spendable)
    var z = $('ovZeroHint')
    if (!z) { z = el('div', 'muted small', ''); z.id = 'ovZeroHint'; var bs = $('balSats'); if (bs && bs.parentNode) bs.parentNode.appendChild(z) }
    z.textContent = Number(spendable) === 0 ? t('zeroHint') : ''
  }
  // Prüfer B6: solange der Hinweis sichtbar ist, bleibt unten im Inhalt genau so viel Platz frei (gemessene Höhe + Abstand).
  // So liegt kein Knopf unsichtbar darunter; der Hinweis selbst nimmt Klicks an (nicht mehr durchklickbar).
  ;(function () {
    var nb = $('netBanner'); var mn = document.querySelector('main.main')
    if (!nb || !mn) return
    var base = parseFloat(getComputedStyle(mn).paddingBottom) || 0
    function pad () {
      var on = !nb.classList.contains('hidden') && nb.offsetHeight > 0
      var want = on ? (base + nb.offsetHeight + 16) + 'px' : ''
      if (mn.style.paddingBottom !== want) mn.style.paddingBottom = want
    }
    window.__r3NetPad = pad
    try { new MutationObserver(pad).observe(nb, { attributes: true, attributeFilter: ['class', 'style'] }) } catch (e) {}
    try { new ResizeObserver(pad).observe(nb) } catch (e) {}
    window.addEventListener('resize', pad)
    pad()
  })()
  window.__r6ClearHints = function () { var z = $('ovZeroHint'); if (z) z.textContent = ''; var b = $('netBanner'); if (b) b.classList.add('hidden') }

  /* ---------- M3: leere Listen mit nächstem Schritt ---------- */
  function emptyCta (box, list) {
    if (!box || list.length || box.querySelector('.emptyCta')) return
    var b = el('button', 'btn small emptyCta', t('emptyReceive')); b.type = 'button'
    b.onclick = function () { showAppPage('receive') }
    box.appendChild(b)
  }
  var prevHistList = renderHistList
  renderHistList = function (list) { prevHistList(list); emptyCta($('histBox'), list) } // eslint-disable-line no-global-assign
  var prevRecentList = renderRecentList
  renderRecentList = function (list) { prevRecentList(list); emptyCta($('ovTxList'), list) } // eslint-disable-line no-global-assign
})()
