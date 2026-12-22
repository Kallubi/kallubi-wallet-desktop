/* Kallubi Wallet – r3 Oberfläche: Adressbuch, Kontakt-Auswahl beim Senden, Erfolgsanzeige,
   Texte für Seed-Kontrolle. Nur Anzeige/Bedienung: kein innerHTML, kein Netzwerk, kein neuer IPC.
   Adressbuch: verschlüsselt je Wallet im Hauptprozess (r7, ui-data.js), nie im Klartext. */
;(function () {
  'use strict'
  function $(id) { return document.getElementById(id) }

  /* ---------- Texte DE/EN ---------- */
  Object.assign(I18N.de, {
    contacts: 'Adressbuch', pickContact: 'Kontakte',
    contactsSub: 'Nur auf diesem Computer gespeichert · Mainnet und Testnet getrennt',
    ctNew: 'NEUER KONTAKT', ctEdit: 'KONTAKT BEARBEITEN', ctName: 'Name', ctNamePh: 'z. B. Laden um die Ecke',
    ctAddr: 'Adresse', ctNote: 'Notiz (optional)', ctSave: 'Kontakt speichern', ctCancel: 'Bearbeiten abbrechen',
    ctList: 'KONTAKTE', ctEmpty: 'Noch keine Kontakte für dieses Netz.', ctUse: 'Senden', ctEditBtn: 'Bearbeiten',
    ctDel: 'Löschen', ctDelSure: 'Wirklich löschen?', ctSaved: 'Kontakt gespeichert.', ctUpdated: 'Kontakt aktualisiert.',
    ctDeleted: 'Kontakt gelöscht.', ctErrName: 'Bitte einen Namen eingeben (max. 40 Zeichen).',
    ctErrAddr: 'Ungültige Adresse für dieses Netz.', ctPickEmpty: 'Adressbuch ist leer – Kontakte legst du unter „Adressbuch“ an.',
    ctHit: 'Kontakt: {n}', ctNet: 'Netz: {n}',
    seedWarnT: 'Schreib diese Wörter jetzt auf Papier.',
    seedWarnD: 'Wer diese Wörter hat, hat dein Geld. Nie fotografieren, weitergeben oder online speichern. Gehen sie verloren, ist das Guthaben weg. Im nächsten Schritt wirst du nach einigen Wörtern gefragt.',
    seedNext: 'Weiter zur Wort-Kontrolle', quizTitle: 'WORT-KONTROLLE',
    quizHint: 'Gib die gefragten Wörter von deinem Zettel ein. Die Wörter sind jetzt ausgeblendet.',
    quizWord: 'Wort Nr. {n}', quizOk: 'Prüfen & Wallet speichern', quizBack: 'Zurück zu den Wörtern',
    quizWrong: 'Mindestens ein Wort stimmt nicht. Prüfe deinen Zettel oder geh zurück zu den Wörtern.',
    doneTitle: 'Zahlung gesendet', doneTo: 'An', doneVia: 'Gesendet über', doneExplorer: 'Im Kallubi Explorer ansehen',
    doneSaveT: 'DIESE ADRESSE SPEICHERN', doneHint: 'Bis die Transaktion in einem Block bestätigt ist, kann es ein paar Minuten dauern.',
    doneClose: 'Fertig', doneCopied: 'Kopiert', doneRecips: '{n} Empfänger'
  })
  Object.assign(I18N.en, {
    contacts: 'Address book', pickContact: 'Contacts',
    contactsSub: 'Saved on this computer only · Mainnet and Testnet kept separate',
    ctNew: 'NEW CONTACT', ctEdit: 'EDIT CONTACT', ctName: 'Name', ctNamePh: 'e.g. Corner shop',
    ctAddr: 'Address', ctNote: 'Note (optional)', ctSave: 'Save contact', ctCancel: 'Cancel edit',
    ctList: 'CONTACTS', ctEmpty: 'No contacts for this network yet.', ctUse: 'Send', ctEditBtn: 'Edit',
    ctDel: 'Delete', ctDelSure: 'Really delete?', ctSaved: 'Contact saved.', ctUpdated: 'Contact updated.',
    ctDeleted: 'Contact deleted.', ctErrName: 'Please enter a name (max. 40 characters).',
    ctErrAddr: 'Invalid address for this network.', ctPickEmpty: 'Address book is empty – add contacts under “Address book”.',
    ctHit: 'Contact: {n}', ctNet: 'Network: {n}',
    seedWarnT: 'Write these words down on paper – now.',
    seedWarnD: 'Whoever has these words has your money. Never photograph, share or store them online. If you lose them, the funds are gone. Next you will be asked for some of the words.',
    seedNext: 'Continue to word check', quizTitle: 'WORD CHECK',
    quizHint: 'Enter the requested words from your paper note. The words are hidden now.',
    quizWord: 'Word #{n}', quizOk: 'Check & save wallet', quizBack: 'Back to the words',
    quizWrong: 'At least one word is wrong. Check your note or go back to the words.',
    doneTitle: 'Payment sent', doneTo: 'To', doneVia: 'Sent via', doneExplorer: 'View in Kallubi Explorer',
    doneSaveT: 'SAVE THIS ADDRESS', doneHint: 'It can take a few minutes until the transaction is confirmed in a block.',
    doneClose: 'Done', doneCopied: 'Copied', doneRecips: '{n} recipients'
  })

  /* ---------- Adressbuch-Speicher (verschlüsselt je Wallet, r7) ---------- */
  function load () {
    var a = UD.get('contacts') // r7: verschlüsselt im Hauptprozess, hier nur der Zwischenspeicher dieser Wallet
    return a.filter(function (c) { return c && typeof c.name === 'string' && typeof c.address === 'string' && validateAddress(c.address, network) })
  }
  function store (list) { UD.set('contacts', list).catch(function () {}) }
  function findByAddr (addr) { return load().filter(function (c) { return c.address === addr })[0] || null }
  // Speichert/aktualisiert; gleiche Adresse = gleicher Eintrag. Wirft Fehler mit Text für die Anzeige.
  function upsert (name, address, note, oldAddr) {
    name = String(name || '').trim(); address = String(address || '').trim(); note = String(note || '').trim()
    if (!name || name.length > 40) throw new Error(t('ctErrName'))
    if (!validateAddress(address, network)) throw new Error(t('ctErrAddr'))
    if (note.length > 80) note = note.slice(0, 80)
    if (!UD.ready()) throw new Error(t('udUnavailable'))
    var list = load()
    if (oldAddr && oldAddr !== address) list = list.filter(function (c) { return c.address !== oldAddr })
    var ex = list.filter(function (c) { return c.address === address })[0]
    if (ex) { ex.name = name; ex.note = note; ex.updated = Date.now() } else list.push({ name: name, address: address, note: note, created: Date.now() })
    list.sort(function (a, b) { return a.name.localeCompare(b.name) })
    store(list)
    return !!ex || !!oldAddr
  }
  function removeAddr (address) { store(load().filter(function (c) { return c.address !== address })) }
  function shortAddr (a) { return a.length > 22 ? a.slice(0, 10) + '…' + a.slice(-8) : a }
  function btn (label, cls, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small' + (cls ? ' ' + cls : ''); b.textContent = label
    b.onclick = fn; return b
  }

  /* ---------- Seite „Adressbuch“ ---------- */
  var editing = null, delArm = null
  function setForm (c) {
    editing = c ? c.address : null
    $('ctName').value = c ? c.name : ''; $('ctAddr').value = c ? c.address : ''; $('ctNote').value = c ? (c.note || '') : ''
    $('ctFormTitle').textContent = t(c ? 'ctEdit' : 'ctNew')
    $('btnCtCancel').classList.toggle('hidden', !c)
  }
  function renderContacts () {
    var box = $('ctList'); if (!box) return
    $('contactsSub').textContent = t('contactsSub') + ' · ' + tf('ctNet', { n: network === 'test' ? 'Testnet' : 'Mainnet' })
    $('ctFormTitle').textContent = t(editing ? 'ctEdit' : 'ctNew')
    box.textContent = ''
    var list = load()
    if (!list.length) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = t('ctEmpty'); box.appendChild(window.__r7Empty ? window.__r7Empty('book') : m); return }
    list.forEach(function (c) {
      var row = document.createElement('div'); row.className = 'ctRow'
      var info = document.createElement('div'); info.className = 'ctInfo'
      var n = document.createElement('b'); n.textContent = c.name
      var a = document.createElement('div'); a.className = 'mono ctAddr'; a.textContent = c.address
      info.appendChild(n); info.appendChild(a)
      if (c.note) { var no = document.createElement('div'); no.className = 'muted ctNote'; no.textContent = c.note; info.appendChild(no) }
      var acts = document.createElement('div'); acts.className = 'ctActs'
      acts.appendChild(btn(t('ctUse'), 'primary', function () { useAddress(c.address) }))
      acts.appendChild(btn(t('ctEditBtn'), '', function () { setForm(c); $('ctErr').textContent = ''; $('ctOk').textContent = ''; $('ctName').focus() }))
      var armed = delArm === c.address
      acts.appendChild(btn(armed ? t('ctDelSure') : t('ctDel'), armed ? 'danger' : '', function () {
        if (delArm !== c.address) { delArm = c.address; renderContacts(); return }
        delArm = null; removeAddr(c.address); if (editing === c.address) setForm(null)
        $('ctOk').textContent = t('ctDeleted'); renderContacts()
      }))
      row.appendChild(info); row.appendChild(acts); box.appendChild(row)
    })
  }
  window.__r3RenderContacts = function () { delArm = null; renderContacts() }
  $('btnCtSave').onclick = function () {
    $('ctErr').textContent = ''; $('ctOk').textContent = ''
    try {
      var upd = upsert($('ctName').value, $('ctAddr').value, $('ctNote').value, editing)
      $('ctOk').textContent = t(upd ? 'ctUpdated' : 'ctSaved'); setForm(null); renderContacts()
    } catch (e) { $('ctErr').textContent = e.message }
  }
  $('btnCtCancel').onclick = function () { setForm(null); $('ctErr').textContent = '' }

  /* ---------- Senden Schritt 1: Kontakt wählen ---------- */
  function useAddress (addr) {
    showAppPage('send')
    var a = $('sendAddr'); a.value = addr; a.dispatchEvent(new Event('input'))
    $('contactPick').classList.add('hidden')
  }
  function renderPick () {
    var box = $('contactPick'); box.textContent = ''
    var list = load()
    if (!list.length) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = t('ctPickEmpty'); box.appendChild(m); return }
    list.forEach(function (c) {
      var it = document.createElement('button'); it.type = 'button'; it.className = 'pickItem'
      var n = document.createElement('b'); n.textContent = c.name
      var a = document.createElement('span'); a.className = 'mono'; a.textContent = shortAddr(c.address)
      it.appendChild(n); it.appendChild(a); it.title = c.address + (c.note ? ' – ' + c.note : '')
      it.onclick = function () { useAddress(c.address) }
      box.appendChild(it)
    })
  }
  $('btnPickContact').onclick = function () {
    var box = $('contactPick'); var open = box.classList.contains('hidden')
    if (open) renderPick()
    box.classList.toggle('hidden', !open)
  }
  function updateHit () {
    var hit = $('contactHit'); var v = $('sendAddr').value.trim()
    var c = v ? findByAddr(v) : null
    hit.textContent = c ? tf('ctHit', { n: c.name }) : ''
    hit.classList.toggle('hidden', !c)
  }
  $('sendAddr').addEventListener('input', updateHit)

  /* ---------- Erfolgsanzeige nach dem Senden ---------- */
  var done = null
  function explorerUrl (txid) {
    return 'https://kallubi-bsv-explorer.de/?tx=' + txid + (network === 'test' ? '&net=test' : '') + (lang !== 'de' ? '&lang=en' : '')
  }
  function renderDone () {
    if (!done) return
    var s = done.summary
    $('doneAmt').textContent = s ? withFiat(s.amount) : '—'
    $('doneFee').textContent = s ? withFiat(s.fee) : '—'
    var r = done.recipients || []
    if (r.length === 1) { var c = findByAddr(r[0].address); $('doneTo').textContent = (c ? c.name + '\n' : '') + r[0].address } // r6: volle Adresse auf der Quittung
    else $('doneTo').textContent = tf('doneRecips', { n: r.length }) + '\n' + r.map(function (x) { return x.address }).join('\n')
    $('doneVia').textContent = done.via || '—'
    $('doneTxid').textContent = done.txid
    var canSave = r.length === 1 && !findByAddr(r[0].address)
    $('doneSave').classList.toggle('hidden', !canSave && !$('doneSaveOk').textContent)
  }
  window.__r3ShowDone = function (res, recipients, summary) {
    if (!res || !/^[0-9a-f]{64}$/i.test(String(res.txid || ''))) return
    done = { txid: String(res.txid).toLowerCase(), via: res.via || '', recipients: recipients || [], summary: summary }
    $('doneSaveName').value = ''; $('doneSaveOk').textContent = ''; $('doneSaveErr').textContent = ''
    renderDone()
    $('doneModal').classList.remove('hidden')
  }
  $('btnDoneCopy').onclick = function () {
    if (!done) return
    copyText(done.txid, null, 'txid')
    var lbl = $('btnDoneCopy').querySelector('span'); lbl.textContent = t('doneCopied')
    setTimeout(function () { lbl.textContent = t('copy') }, 1500)
  }
  $('btnDoneExplorer').onclick = function () { if (done) api.openExternal(explorerUrl(done.txid)) }
  $('btnDoneSave').onclick = function () {
    $('doneSaveErr').textContent = ''; $('doneSaveOk').textContent = ''
    try {
      upsert($('doneSaveName').value, done.recipients[0].address, '', null)
      $('doneSaveOk').textContent = t('ctSaved'); renderDone(); updateHit()
    } catch (e) { $('doneSaveErr').textContent = e.message }
  }
  $('btnDoneClose').onclick = function () {
    $('doneModal').classList.add('hidden')
    done = null
    var a = $('sendAddr'), m = $('sendAmt')
    if (a) a.value = ''; if (m) m.value = ''
    $('contactPick').classList.add('hidden')
    var ok = $('sendOk'); if (ok) { ok.textContent = ''; ok.className = 'ok' }
    if (typeof updateSendSummary === 'function') updateSendSummary()
    updateHit()
  }

  window.__r3OnLang = function () {
    if (!$('pageContacts').classList.contains('hidden')) renderContacts()
    if (!$('contactPick').classList.contains('hidden')) renderPick()
    updateHit(); renderDone()
  }
  applyI18n()
})()
