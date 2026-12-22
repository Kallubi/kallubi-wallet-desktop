/* Kallubi BSV Wallet R3 (3.12.2026, OK Punkt 4): Spar-Tresor wie Android – gleiche Felder, Schritte und Texte.
   Name · Betrag (BSV) · Sparziel (BSV, optional) · Gesperrt bis (1 Woche … 1 Jahr) oder eigenes Datum + Uhrzeit ·
   Countdown + Fortschritt · Aufstocken · Vorzeitig freigeben (24 h Abkühlzeit) · Jetzt freigeben · Verlauf.
   Main prüft alles selbst (Saldo aus dem Hauptprozess, Grenzen, Abkühlzeit). Kein innerHTML, kein eigenes Netzwerk. */
;(function () {
  'use strict'
  function $ (id) { return document.getElementById(id) }
  function el (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e }
  var DE = {
    vtTitle: 'Spar-Tresor', vtNew: 'Neuer Tresor', vtName: 'Name (z. B. Urlaub)', vtAmount: 'Betrag zum Sperren (BSV)', vtGoal: 'Sparziel (BSV, optional)',
    vtUntil: 'Gesperrt bis', vtPreset1w: '1 Woche', vtPreset1m: '1 Monat', vtPreset3m: '3 Monate', vtPreset6m: '6 Monate', vtPreset1y: '1 Jahr',
    vtDate: 'Eigenes Datum (TT.MM.JJJJ)', vtTime: 'Uhrzeit (HH:MM, optional)', vtCreate: 'Tresor anlegen', vtEmpty: 'Noch kein Tresor.',
    vtLocked: 'Gesperrt', vtCooling: 'Abkühlzeit läuft', vtReady: 'Bereit zur Freigabe', vtLeft: 'noch {d} T {h} Std {m} Min', vtGoalProg: '{p} % vom Ziel',
    vtTopUp: 'Aufstocken', vtTopUpAmt: 'Betrag (BSV)', vtEarly: 'Vorzeitig freigeben',
    vtEarlyInfo: 'Eine vorzeitige Freigabe wird erst nach {h} Stunden Abkühlzeit wirksam. So bleibt Zeit, den Impuls zu überdenken.',
    vtEarlyCancel: 'Doch behalten', vtEarlyLeft: 'Freigabe in {h} Std {m} Min', vtRelease: 'Jetzt freigeben',
    vtSub: 'Lege Geld beiseite und sperre es vor Spontankäufen. Mit Ziel, Countdown und Abkühlzeit.',
    vtHonestT: 'Wichtig: Die Sperre gilt nur in dieser App', vtHonest: 'Der Tresor ist KEINE Sperre auf der Blockchain. Wer deine Seed-Wörter in einer anderen Wallet eingibt, die App neu installiert oder die Uhrzeit des Geräts vorstellt, kann das Geld sofort ausgeben. Die Freigabe-Zeit richtet sich nach der Uhr dieses Geräts. Er schützt dich vor dir selbst, nicht vor Dritten mit Zugriff auf die Seed-Wörter.',
    vtAvail: 'Gesperrt: {l} BSV · frei verfügbar: {f} BSV', vtErrAmt: 'Bitte einen gültigen Betrag eingeben.', vtErrDate: 'Bitte ein Datum in der Zukunft wählen.'
  }
  var EN = {
    vtTitle: 'Savings vault', vtNew: 'New vault', vtName: 'Name (e.g. Holiday)', vtAmount: 'Amount to lock (BSV)', vtGoal: 'Savings goal (BSV, optional)',
    vtUntil: 'Locked until', vtPreset1w: '1 week', vtPreset1m: '1 month', vtPreset3m: '3 months', vtPreset6m: '6 months', vtPreset1y: '1 year',
    vtDate: 'Own date (DD.MM.YYYY)', vtTime: 'Time (HH:MM, optional)', vtCreate: 'Create vault', vtEmpty: 'No vault yet.',
    vtLocked: 'Locked', vtCooling: 'Cooling-off running', vtReady: 'Ready to release', vtLeft: '{d} d {h} h {m} min left', vtGoalProg: '{p}% of goal',
    vtTopUp: 'Top up', vtTopUpAmt: 'Amount (BSV)', vtEarly: 'Release early',
    vtEarlyInfo: 'An early release only takes effect after a {h}-hour cooling-off period. That leaves time to rethink the impulse.',
    vtEarlyCancel: 'Keep it locked', vtEarlyLeft: 'Release in {h} h {m} min', vtRelease: 'Release now',
    vtSub: 'Set money aside and lock it against impulse spending. With goal, countdown and cooling-off.',
    vtHonestT: 'Important: the lock only works inside this app', vtHonest: 'The vault is NOT a lock on the blockchain. Anyone who enters your seed words in another wallet, reinstalls the app or sets the device clock forward can spend the money right away. The release time follows this device’s clock. It protects you from yourself, not from third parties who have your seed words.',
    vtAvail: 'Locked: {l} BSV · freely available: {f} BSV', vtErrAmt: 'Please enter a valid amount.', vtErrDate: 'Please pick a date in the future.'
  }
  Object.assign(I18N.de, DE); Object.assign(I18N.en, EN)
  window.__r8VaultTexts = { DE: DE, EN: EN }
  var PRESETS = ['1w', '1m', '3m', '6m', '1y']
  var COOL_H = 24
  var preset = '1m'

  /* ---------- Formular (ersetzt Stunden/sats durch die Android-Felder) ---------- */
  function field (id, key, ph, mode, max) {
    var w = el('div'); var l = el('label'); l.textContent = t(key); l.htmlFor = id
    var i = el('input'); i.type = 'text'; i.id = id; i.autocomplete = 'off'; i.spellcheck = false
    if (ph) i.placeholder = ph; if (mode) i.inputMode = mode; if (max) i.maxLength = max
    w.appendChild(l); w.appendChild(i); return w
  }
  var wired = false
  function buildForm () {
    if (wired || !$('tlName')) return
    wired = true
    PRESETS.forEach(function (p) {
      var c = $('tlPreset-' + p); if (!c) return
      c.onclick = function () { preset = p; $('tlDate').value = ''; $('tlTime').value = ''; markPreset() }
    })
    ;['tlDate', 'tlTime'].forEach(function (id) { $(id).addEventListener('input', markPreset) })
    ;['tlAmount', 'tlGoal'].forEach(function (id) {
      var i = $(id); var prev = ''
      i.addEventListener('input', function () { var v = KH.limitAmountInput(i.value, 8, prev, true); if (v !== i.value) i.value = v; prev = i.value })
    })
    $('btnTlLock').onclick = create
    markPreset()
  }
  function markPreset () {
    var own = ($('tlDate') && $('tlDate').value.trim()) || ($('tlTime') && $('tlTime').value.trim())
    PRESETS.forEach(function (p) { var c = $('tlPreset-' + p); if (c) { c.classList.toggle('active', !own && preset === p); c.setAttribute('aria-pressed', String(!own && preset === p)) } })
  }
  function bsvToSats (s) {
    var v = (typeof KH !== 'undefined' && KH && KH.amountMachine) ? KH.amountMachine(s) : String(s == null ? '' : s).trim().replace(',', '.')
    if (v == null) return null
    if (!/^\d{1,9}(\.\d{1,8})?$/.test(v)) return null
    var p = v.split('.'); var n = Number(p[0]) * 1e8 + Number(((p[1] || '') + '00000000').slice(0, 8))
    return Number.isSafeInteger(n) && n > 0 && n <= 2100000000000000 ? n : null // Befund C: höchstens 21 Mio. BSV
  }
  window.__r8BsvToSats = bsvToSats

  async function create () {
    var err = $('tlErr'); err.textContent = ''
    var b = $('btnTlLock'); if (b.disabled) return
    try {
      var sats = bsvToSats($('tlAmount').value)
      if (sats == null) throw new Error(t('vtErrAmt'))
      var gTxt = $('tlGoal').value.trim(); var goal = gTxt ? bsvToSats(gTxt) : null
      if (gTxt && goal == null) throw new Error(t('vtErrAmt'))
      var dTxt = $('tlDate').value.trim(), tTxt = $('tlTime').value.trim()
      var opts = { lockSats: sats, name: $('tlName').value.slice(0, 40) }
      if (goal) opts.goalSats = goal
      if (dTxt || tTxt) {
        var u = dTxt ? KH.parseDateTime(dTxt, tTxt) : null
        if (u == null || u * 1000 < Date.now() + 60000) throw new Error('TL_DURATION') // gleiche Meldung wie Android VAULT_DATE
        opts.untilUnix = u
      } else opts.preset = preset
      b.disabled = true; b.classList.add('busy')
      await api.createLock(opts)
      ;['tlName', 'tlAmount', 'tlGoal', 'tlDate', 'tlTime'].forEach(function (id) { $(id).value = '' })
      markPreset()
      await renderLocks(); refreshBalance().catch(function () {})
    } catch (e) { err.textContent = errMsg(e) } finally { b.disabled = false; b.classList.remove('busy') }
  }

  /* ---------- Liste wie Android ---------- */
  function state (l, now) {
    if (now >= Number(l.lockUnix) * 1000) return 'ready'
    var at = Number(l.earlyRequestedAt)
    if (at > 0 && now >= at + COOL_H * 3600000) return 'ready'
    return at > 0 ? 'cooling' : 'locked'
  }
  window.__r8VaultState = state
  function fmtB (n) { return fmtBsv(n).replace(/\s*BSV$/, '') }
  var timer = null, rows = []
  function tick () {
    var now = Date.now()
    rows.forEach(function (r) {
      var l = r.l, st = state(l, now), ms = Number(l.lockUnix) * 1000 - now
      var mins = Math.ceil(Math.max(0, ms) / 60000)
      var loc = KH.dateLocale(lang)
      r.left.textContent = (ms <= 0 ? t('vtReady') : tf('vtLeft', { d: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60 })) + ' · ' + new Date(Number(l.lockUnix) * 1000).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' })
      r.badge.textContent = st === 'ready' ? t('vtReady') : st === 'cooling' ? t('vtCooling') : t('vtLocked')
      r.badge.classList.toggle('good', st === 'ready')
      var total = Number(l.lockUnix) * 1000 - Number(l.createdAt || now)
      r.bar.style.width = (total > 0 ? Math.round(Math.min(1, Math.max(0, (now - Number(l.createdAt || now)) / total)) * 100) : 100) + '%'
      if (r.st !== st) { r.st = st; r.redraw() }
      if (r.cool) { var cd = Math.max(0, Number(l.earlyRequestedAt) + COOL_H * 3600000 - now); r.cool.textContent = tf('vtEarlyLeft', { h: Math.floor(cd / 3600000), m: Math.ceil((cd % 3600000) / 60000) }) }
    })
  }
  async function act (fn) { var err = $('tlErr'); err.textContent = ''; try { await fn(); await renderLocks(); refreshBalance().catch(function () {}) } catch (e) { err.textContent = errMsg(e) } }
  function small (txt, id, on) { var b = el('button', 'btn small', txt); b.type = 'button'; if (id) b.id = id; b.onclick = async function () { if (b.disabled) return; b.disabled = true; try { await on() } finally { b.disabled = false } }; return b }

  renderLocks = async function () { // eslint-disable-line no-global-assign
    buildForm()
    var box = $('tlList'); var list
    try { list = await api.locks() } catch (e) { box.textContent = errMsg(e); return }
    if (timer) { clearInterval(timer); timer = null }
    rows = []
    var active = list.filter(function (l) { return l.status !== 'released' })
    var hist = list.filter(function (l) { return l.status === 'released' })
    var lockedSum = active.reduce(function (s, l) { return s + Number(l.lockSats || 0) }, 0)
    var av = $('tlAvail')
    if (av) {
      var free = (lastGoodBalance && session && lastGoodBalance.id === session.id) ? Math.max(0, lastGoodBalance.sats - lockedSum) : null
      av.textContent = tf('vtAvail', { l: fmtB(lockedSum), f: free == null ? '—' : fmtB(free) })
    }
    box.textContent = ''
    if (!active.length) { if (window.__r7Empty) box.appendChild(window.__r7Empty('vault')); else box.textContent = t('vtEmpty') }
    active.forEach(function (l) {
      var card = el('div', 'hist-item vault-item'); card.id = 'vault-' + l.id
      var main = el('div', 'hmain')
      var head = el('div', 'row u8'); head.appendChild(el('b', '', l.name || t('vtTitle'))); var badge = el('span', 'small gold', ''); head.appendChild(badge); main.appendChild(head)
      main.appendChild(el('div', 'gold', fmtBsv(l.lockSats)))
      var barBox = el('div', 'vault-bar'); var bar = el('div', 'vault-bar-fill'); barBox.appendChild(bar); main.appendChild(barBox)
      var left = el('div', 'muted small'); main.appendChild(left)
      if (l.goalSats) main.appendChild(el('div', 'muted small', tf('vtGoalProg', { p: Math.round(Math.min(1, l.lockSats / l.goalSats) * 100) }) + ' · ' + fmtBsv(l.goalSats)))
      var acts = el('div', 'row'); main.appendChild(acts)
      var top = el('div'); main.appendChild(top)
      var r = { l: l, left: left, badge: badge, bar: bar, st: null, cool: null }
      r.redraw = function () {
        acts.textContent = ''; r.cool = null
        var st = state(l, Date.now())
        if (st === 'cooling') { r.cool = el('div', 'small gold', ''); acts.appendChild(r.cool) }
        if (st === 'ready') acts.appendChild(small(t('vtRelease'), 'vault-release-' + l.id, function () { return act(function () { return api.unlockLock({ lockEntry: { id: l.id } }) }) }))
        else {
          acts.appendChild(small(t('vtTopUp'), 'vault-topup-' + l.id, async function () {
            if (top.firstChild) { top.textContent = ''; return }
            var f = field('vault-topamt-' + l.id, 'vtTopUpAmt', '0.001', 'decimal', 22); var inp = f.querySelector('input'); var prev = ''
            inp.addEventListener('input', function () { var v = KH.limitAmountInput(inp.value, 8, prev, true); if (v !== inp.value) inp.value = v; prev = inp.value })
            top.appendChild(f)
            top.appendChild(small(t('vtTopUp'), 'vault-topgo-' + l.id, function () {
              var s = bsvToSats(inp.value); if (s == null) { $('tlErr').textContent = t('vtErrAmt'); return Promise.resolve() }
              return act(function () { return api.lockTopUp({ id: l.id, addSats: s }) })
            }))
          }))
          if (st === 'locked') acts.appendChild(small(t('vtEarly'), 'vault-early-' + l.id, function () { return act(function () { return api.lockEarly({ id: l.id }) }) }))
          else acts.appendChild(small(t('vtEarlyCancel'), 'vault-earlycancel-' + l.id, function () { return act(function () { return api.lockEarlyCancel({ id: l.id }) }) }))
        }
        if (st === 'locked') acts.appendChild(el('div', 'muted small', tf('vtEarlyInfo', { h: COOL_H })))
      }
      card.appendChild(main); box.appendChild(card)
      rows.push(r)
    })
    if (hist.length) {
      var h = el('div', 'muted small vault-hist')
      hist.slice(-10).reverse().forEach(function (l) { h.appendChild(el('div', '', '✓ ' + (l.name || t('vtTitle')) + ' · ' + fmtBsv(l.lockSats) + (l.releasedAt ? ' · ' + new Date(l.releasedAt).toLocaleDateString(KH.dateLocale(lang)) : ''))) })
      box.appendChild(h)
    }
    tick()
    timer = setInterval(function () { if ($('pageTimelock').classList.contains('hidden')) { clearInterval(timer); timer = null; return } tick() }, 5000)
  }
  /* ---------- R3 Punkt 10: Beträge beim Tippen begrenzen (Senden, weitere Empfänger, Offline) ---------- */
  var prevVal = new WeakMap()
  function unitFor (inp) {
    if (inp.id === 'sendAmt') return typeof sendUnit === 'string' ? sendUnit : 'bsv'
    if (inp.classList.contains('r-amt')) { var row = inp.closest('.recv-row'); var u = row && row.querySelector('.r-unit'); return u ? u.value : 'bsv' }
    if (inp.id === 'offAmt') return 'bsv'
    return null
  }
  document.addEventListener('input', function (ev) {
    var inp = ev.target
    if (!inp || inp.tagName !== 'INPUT') return
    var u = unitFor(inp); if (!u) return
    var it = ev.inputType ? !/^insertFrom(Paste|Drop)/.test(ev.inputType) : undefined // Desktop kennt den Eingabetyp (Einfügen vs. Tippen)
    var v = KH.limitAmountInput(inp.value, KH.maxDecimals(u), prevVal.has(inp) ? prevVal.get(inp) : '', false, it)
    if (v !== inp.value) inp.value = v
    prevVal.set(inp, inp.value)
  }, true)
  /* ---------- R3 Punkt 9: Spinner sofort, wenn ein Knopf nach dem Klick in Arbeit geht (Handler setzt disabled) ---------- */
  var lastClick = { b: null, at: 0 }
  document.addEventListener('pointerdown', function (ev) { var b = ev.target && ev.target.closest && ev.target.closest('.btn'); if (b) { lastClick.b = b; lastClick.at = Date.now() } }, true)
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      var b = m.target
      if (!b.classList || !b.classList.contains('btn')) return
      if (b.disabled && b === lastClick.b && Date.now() - lastClick.at < 1500) b.classList.add('busy')
      else if (!b.disabled && b.classList.contains('busy') && !b.hasAttribute('data-busy-own')) b.classList.remove('busy')
    })
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['disabled'] })
  buildForm()
  var prevLang = window.__r3OnLang
  window.__r3OnLang = function () { if (prevLang) prevLang(); if (!$('pageTimelock').classList.contains('hidden')) renderLocks() }
})()
