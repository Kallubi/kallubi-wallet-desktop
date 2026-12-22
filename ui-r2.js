/* Kallubi Wallet – r2 Oberfläche: Schalter „Erweitert“, Start-Import, Statusleiste.
   Nur Anzeige/Bedienung. Nutzt ausschließlich vorhandene Funktionen aus renderer.js
   und vorhandene IPC-Aufrufe (window.kallubi). Kein innerHTML, kein Netzwerk. */
;(function () {
  'use strict'
  var ADV_KEY = 'kallubi_advanced_v1'
  function $(id) { return document.getElementById(id) }

  /* ---------- Erweitert an/aus ---------- */
  function resetExpertFields () {
    // Sinnvolle Standards, wenn Expertenoptionen ausgeblendet werden (nichts Verstecktes bleibt aktiv)
    var rt = $('restoreTemplate'); if (rt && rt.value) { rt.value = ''; rt.dispatchEvent(new Event('change')) }
    var nm = $('newMode'); if (nm && nm.value !== 'bip44') { nm.value = 'bip44'; nm.dispatchEvent(new Event('change')) }
    var np = $('newPathPreset'); if (np) { np.selectedIndex = 0; np.dispatchEvent(new Event('change')) }
    // r5: Extra-Wort beim Wiederherstellen ist jetzt auch ohne „Erweitert“ sichtbar → bleibt stehen
    ;['newBip', 'newBip2', 'restorePathCustom', 'newPathCustom'].forEach(function (id) { var el = $(id); if (el) el.value = '' })
    // UI-Fix 2.12.2026 (Maintainer): „Eigene Gebühr“ gibt es jetzt für alle – sie bleibt beim Ausblenden der Expertenoptionen stehen
  }
  function setAdvanced (on, save) {
    on = !!on
    document.body.classList.toggle('advanced', on)
    ;['advToggle', 'advToggleLock'].forEach(function (id) { var c = $(id); if (c) c.checked = on })
    if (!on) resetExpertFields()
    if (save) { try { localStorage.setItem(ADV_KEY, on ? '1' : '0') } catch (e) {} }
    if (typeof updateSendSummary === 'function') updateSendSummary()
    if (on && typeof refreshNodeUi === 'function') refreshNodeUi()
    updateStatusBar()
  }
  ;['advToggle', 'advToggleLock'].forEach(function (id) {
    var c = $(id); if (c) c.addEventListener('change', function () { setAdvanced(c.checked, true) })
  })

  /* ---------- Statusleiste ---------- */
  function updateStatusBar () {
    // r6: die Sperrzeit kommt aus dem Hauptprozess (window.__autoLockMin, 1–60) – „aus“ gibt es nicht
    var m = Number(window.__autoLockMin) || 5
    var el = $('sbLock')
    if (el) el.textContent = (typeof tf === 'function') ? tf('autoLockSb', { m: m }) : ''
    if (typeof updateFeeHint === 'function') updateFeeHint()
  }
  window.__r2OnLang = updateStatusBar
  setInterval(function () {
    if (document.body.classList.contains('advanced') && typeof session !== 'undefined' && session && typeof refreshNodeUi === 'function') refreshNodeUi()
  }, 120000)

  /* ---------- Start: verschlüsselte Sicherung importieren (vorhandenes wallets:importEncrypted) ---------- */
  var startImp = $('btnStartImport')
  if (startImp) startImp.onclick = function () { showPanelForm('import') }
  var doImp = $('btnStartImportDo')
  if (doImp) doImp.onclick = async function () {
    $('startImportErr').textContent = ''; $('startImportOk').textContent = ''
    try {
      var name = $('startImportName').value.trim() || lx('inline.importedWalletName', 'Importierte Wallet', 'Imported wallet')
      var pw = $('startImportPw').value
      if (!pw) throw new Error(lx('inline.importPwMissing', 'Bitte das Passwort dieser Wallet eingeben', 'Please enter the password of that wallet'))
      doImp.disabled = true
      // r5 (#1, #3): null = Dateidialog abgebrochen; sonst { id, name, address, network }
      var res = await window.kallubi.importEncrypted({ name: name, password: pw, network: network })
      if (!res) { doImp.disabled = false; return }
      $('startImportPw').value = ''
      $('startImportOk').textContent = lx('inline.importedPrefix', 'Importiert: „', 'Imported: “') + res.name + lx('inline.importedSuffix', '“ · ', '” · ') + res.address + (window.__r6ImportNote ? window.__r6ImportNote(res) : '')
      renderWalletList()
      setTimeout(function () { showPanelList(); $('startImportOk').textContent = '' }, res.weakPassword ? 9000 : 2500)
    } catch (e) { $('startImportErr').textContent = errMsg(e) }
    doImp.disabled = false
  }

  /* ---------- Senden: alte Fehlermeldung beim Ändern der Eingaben löschen ---------- */
  ;['sendAddr', 'sendAmt', 'sendFee'].forEach(function (id) {
    var el = document.getElementById(id)
    if (el) el.addEventListener('input', function () { var e = document.getElementById('sendErr'); if (e) e.textContent = '' })
  })

  /* ---------- Start ---------- */
  var saved = false
  try { saved = localStorage.getItem(ADV_KEY) === '1' } catch (e) {}
  setAdvanced(saved, false)
})()
