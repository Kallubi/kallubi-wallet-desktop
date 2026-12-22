/* Kallubi BSV Wallet – „Offline senden“ (Beta, nur Testnet): Watch-only + Kallubi Signer (alter Offline-Handy).
   Dieses Fenster zeigt nur an: rohe QR-Texte gehen an den Hauptprozess, der ALLES prüft (Protokoll, Signatur, Beträge, Empfänger).
   Kein HTML-Einsetzen, kein Netzwerk, keine Zwischenablage, keine Links, kein Geheimnis. */
;(function () {
  'use strict'
  var api = window.kallubi
  var S = window.OFFLINE_STRINGS
  function $ (id) { return document.getElementById(id) }
  function el (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e }

  /* Nur Desktop: Kamera/Bild. [DE, EN] */
  var X = {
    camStart: ['Kamera starten', 'Start camera'],
    camStop: ['Kamera stoppen', 'Stop camera'],
    camDenied: ['Kamera nicht verfügbar oder nicht erlaubt. Alternativ Bild(er) des QR-Codes auswählen.', 'Camera not available or not allowed. Alternatively choose image(s) of the QR code.'],
    camLive: ['Kamera läuft …', 'Camera is running…'],
    pickImage: ['Bild(er) wählen', 'Choose image(s)'],
    imgNone: ['Kein QR-Code im Bild gefunden.', 'No QR code found in the image.'],
    imgBad: ['Das Bild konnte nicht gelesen werden.', 'The image could not be read.'],
    scanDone: ['Alle Teile gelesen.', 'All parts read.'],
    sendAll: ['Alle Teile sammeln', 'Collecting all parts'],
    hdrSub: ['Beta · nur Testnet', 'Beta · testnet only'],
    hdrSubMain: ['Beta · Mainnet · echtes Geld', 'Beta · mainnet · real money'],
    mOffline: ['Offline senden', 'Offline sending'],
    mOfflineD: ['Mit altem Handy signieren (Beta, Testnet)', 'Sign with an old phone (beta, testnet)'],
    mOfflineDMain: ['Mit PC-Signer signieren (Beta, Mainnet)', 'Sign with the PC signer (beta, mainnet)'],
    entryD: ['Beta · Testnet · alter Offline-Handy als Signer', 'Beta · testnet · old offline phone as signer'],
    entryDMain: ['Beta · Mainnet · PC-Signer „Kallubi Sign“', 'Beta · mainnet · PC signer “Kallubi Sign”'],
    stepPrepare: ['1 · Anfrage', '1 · Request'],
    stepSign: ['2 · Signer', '2 · Signer'],
    stepSend: ['3 · Antwort', '3 · Answer'],
    paused: ['Pause', 'Paused'],
    clickPause: ['Klicken zum Anhalten', 'Click to pause'],
    unitSats: ['sats', 'sats'],
    receiveAt: ['Empfangsadresse', 'Receive address'],
    withBalance: ['Adressen mit Guthaben', 'Addresses with balance'],
    toLabelShort: ['An', 'To'],
    amountLabelShort: ['Betrag', 'Amount']
  }
  function lg () { return (typeof lang !== 'undefined' && lang === 'de') ? 0 : 1 }
  /* i18n-105: extra languages – key from OFFLINE_STRINGS (offline.) or desktop-only X (offlineX.), fallback English */
  function xloc (k, pair) {
    if (typeof lang === 'undefined' || !pair || typeof KL === 'undefined' || !KL || !KL.isExtra(lang)) return null
    var key = (S[k] === pair || (k in S)) ? 'offline.' + k : 'offlineX.' + k
    var v = KL.get(lang, key)
    return typeof v === 'string' ? v : null
  }
  /* Zustand: Freigabe (nur der Hauptprozess kennt sie wirklich) und Betragsgrenzen je Netz; bis zur ersten Antwort ist Mainnet gesperrt. */
  var mainnetOn = false, maxSend = { test: '100000000', main: '2100000000000000' }
  /* 1.0.5: Offline-Signer in this release hidden (build switch OFFLINE_SIGNER_UI in wallet-config.cjs); the main process reports it as st.ui */
  var uiOn = false
  function activeNet () { return typeof session !== 'undefined' && session ? session.network : (typeof network !== 'undefined' ? network : 'main') }
  function netAllowed () { if (uiOn !== true) return false; var n = activeNet(); return n === 'test' || (n === 'main' && mainnetOn === true) }
  function ot (k, vars) {
    if (activeNet() === 'main' && (S[k + 'Main'] || X[k + 'Main'])) k = k + 'Main'
    var pair = S[k] || X[k]
    var xl = xloc(k, pair)
    var s = xl != null ? xl : (pair ? pair[lg()] : k)
    return String(s).replace(/\{(\w+)\}/g, function (_, n) { return vars && n in vars ? String(vars[n]) : '{' + n + '}' })
  }
  window.__offlineStrings = { S: S, X: X }

  /* ---------- Beträge: exakt, ohne Fließkomma ---------- */
  function parseBsv (text) {
    var t = (typeof KH !== 'undefined' && KH && KH.amountMachine) ? KH.amountMachine(text) : String(text == null ? '' : text).trim().replace(',', '.')
    if (t == null) return null
    var m = /^(\d{1,8})(?:\.(\d{0,8}))?$/.exec(t) || /^\.(\d{1,8})$/.exec(t)
    if (!m) return null
    var whole = t.charAt(0) === '.' ? '0' : m[1]
    var frac = t.charAt(0) === '.' ? m[1] : (m[2] || '')
    var sats = BigInt(whole) * 100000000n + BigInt((frac + '00000000').slice(0, 8) || '0')
    return sats > 0n ? sats : null
  }
  /* i18n-105: Anzeige im Format der gewählten Sprache (volle Satoshi-Genauigkeit); ohne Sprache wie bisher */
  function curLang () { return typeof lang !== 'undefined' ? lang : 'en' }
  function fmtBsv (sats) { var v = BigInt(sats); if (typeof KH !== 'undefined' && KH && KH.formatBsv) return KH.formatBsv(Number(v), curLang()).replace(/\u00a0BSV$/, ''); return (v / 100000000n).toString() + '.' + (v % 100000000n).toString().padStart(8, '0') }
  function fmtSats (sats) { if (typeof KH !== 'undefined' && KH && KH.formatSats) return KH.formatSats(Number(BigInt(sats)), curLang()).replace(/\u00a0sats$/, ''); return BigInt(sats).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
  function groups4 (a) { return String(a).match(/.{1,4}/g) || [] }
  window.__offlineAmount = { parseBsv: parseBsv, fmtBsv: fmtBsv, fmtSats: fmtSats }

  function errText (e) {
    var code = e && typeof e === 'object' && e.error ? e.error : (typeof e === 'string' ? e : '')
    var key = 'e_' + code
    if (code && S[key]) return ot(key)
    if (code === 'NET') return ot('e_NET')
    var msg = String((e && e.message) || (e && e.error) || e || '').replace(/[^\x20-\x7e]/g, ' ').slice(0, 120)
    return ot('e_OTHER', { m: msg })
  }

  /* ---------- Zustand ---------- */
  var root = null, body = null
  var view = 'home', origin = 'lock', isOpen = false
  var disclaimerOk = false, state = null, loadErr = ''
  var current = { signerId: null, pair: null, prep: null, done: null, funds: null, notice: '' }
  var scanner = null, animTimer = null, expTimer = null, renderSeq = 0

  function stopAnim () { if (animTimer) { clearInterval(animTimer); animTimer = null } }
  function stopScanner () { if (scanner) { scanner.stop(); scanner = null } }
  function cleanup () { stopAnim(); stopScanner() }

  /* ---------- Scanner: Kamera (nur Video) oder Bilddateien; liefert rohe Texte an den Hauptprozess ---------- */
  var TRANSIENT = { BAD_QR: 1, BAD_CHECKSUM: 1, WRONG_SESSION: 1, WRONG_TYPE: 1 }
  function makeScanner (purpose, box, onResult) {
    var stream = null, timer = null, busy = false, stopped = false, finished = false
    var video = el('video', 'offVideo hidden'); video.muted = true; video.setAttribute('playsinline', '')
    var status = el('div', 'muted offStatus', ot('scanWaiting'))
    status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite')
    var prog = el('div', 'offProg hidden'); var bar = el('div', 'offProgBar'); prog.appendChild(bar)
    var err = el('div', 'err offErr', '')
    var row = el('div', 'offRow')
    var bCam = el('button', 'btn small primary', ot('camStart')); bCam.type = 'button'
    var bImg = el('button', 'btn small', ot('pickImage')); bImg.type = 'button'
    var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.multiple = true; file.className = 'hidden'
    row.appendChild(bCam); row.appendChild(bImg); row.appendChild(file)
    box.appendChild(video); box.appendChild(row); box.appendChild(prog); box.appendChild(status); box.appendChild(err)
    var canvas = document.createElement('canvas')

    function setProgress (p) {
      if (!p || !p.total) return
      prog.classList.remove('hidden')
      bar.style.width = Math.round(100 * p.received / p.total) + '%'
      status.textContent = ot('scanPart', { a: p.received, b: p.total })
    }
    async function feed (text) {
      if (finished || stopped) return
      var res
      try { res = await api.offlineScan(purpose, text) } catch (e) { res = { error: 'OTHER', message: e && e.message } }
      if (finished || stopped) return
      if (res && res.error) {
        if (TRANSIENT[res.error]) { err.textContent = errText(res); return }
        finished = true; stop(); onResult(res); return
      }
      err.textContent = ''
      if (res && res.progress) setProgress(res.progress)
      if (res && res.complete) { finished = true; stop(); onResult(res) }
    }
    async function tick () {
      if (busy || stopped || !stream || video.readyState < 2 || !video.videoWidth) return
      busy = true
      try {
        var sc = Math.min(1, 480 / video.videoWidth)
        var w = Math.max(1, Math.round(video.videoWidth * sc)), h = Math.max(1, Math.round(video.videoHeight * sc))
        canvas.width = w; canvas.height = h
        var ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(video, 0, 0, w, h)
        var data = ctx.getImageData(0, 0, w, h)
        var code = await api.decodeQr({ width: w, height: h, data: Array.from(data.data) })
        if (code && code.data) await feed(code.data)
      } catch (e) { /* nächster Versuch */ } finally { busy = false }
    }
    async function startCam () {
      err.textContent = ''
      try {
        await api.offlineCamera(true)
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 } }, audio: false })
        if (stopped) { stream.getTracks().forEach(function (t) { t.stop() }); return }
        video.srcObject = stream; video.classList.remove('hidden')
        await video.play()
        bCam.textContent = ot('camStop'); status.textContent = ot('camLive')
        timer = setInterval(tick, 350)
      } catch (e) {
        stopCam(); err.textContent = ot('camDenied')
      }
    }
    function stopCam () {
      if (timer) { clearInterval(timer); timer = null }
      if (stream) { stream.getTracks().forEach(function (t) { t.stop() }); stream = null }
      try { video.srcObject = null } catch (e) { /* egal */ }
      video.classList.add('hidden')
      bCam.textContent = ot('camStart')
      api.offlineCamera(false).catch(function () {})
    }
    function stop () { stopped = true; stopCam() }
    bCam.onclick = function () { if (stream) { stopCam(); status.textContent = ot('scanWaiting') } else startCam() }
    bImg.onclick = function () { file.click() }
    file.onchange = async function () {
      var files = Array.prototype.slice.call(file.files || [], 0, 40)
      file.value = ''
      for (var i = 0; i < files.length && !finished && !stopped; i++) {
        try {
          var text = await decodeImage(files[i])
          if (!text) { err.textContent = ot('imgNone'); continue }
          await feed(text)
        } catch (e) { err.textContent = ot('imgBad') }
      }
    }
    return { stop: stop, status: status, err: err, startCam: startCam }
  }
  function decodeImage (f) {
    return new Promise(function (resolve, reject) {
      var img = new Image(); var url = URL.createObjectURL(f)
      img.onload = async function () {
        try {
          var sc = Math.min(1, 1024 / Math.max(img.width, img.height))
          var w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc))
          var c = document.createElement('canvas'); c.width = w; c.height = h
          var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h)
          var d = ctx.getImageData(0, 0, w, h)
          var code = await api.decodeQr({ width: w, height: h, data: Array.from(d.data) })
          resolve(code && code.data ? code.data : null)
        } catch (e) { reject(e) } finally { URL.revokeObjectURL(url) }
      }
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')) }
      img.src = url
    })
  }

  /* ---------- kleine Bausteine ---------- */
  function btn (text, cls, fn, id) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; if (id) b.id = id; b.onclick = fn; return b }
  function section (label) { return el('div', 'label u4', label) }
  function words (fp) { var d = el('div', 'offWords', fp); d.setAttribute('aria-label', fp); return d }
  function addrBlock (a) {
    var d = el('div', 'offAddr mono')
    groups4(a).forEach(function (g, i, arr) { d.appendChild(el('span', i === 0 || i === arr.length - 1 ? 'offAddrEdge' : '', g + ' ')) })
    return d
  }
  function kv (k, v, cls) { var r = el('div', 'offKv'); r.appendChild(el('span', 'muted', k)); r.appendChild(el('b', cls || '', v)); return r }
  function go (v) { cleanup(); view = v; current.notice = ''; render() }

  async function reload () {
    try {
      var nr = await api.offlineNet(netAllowed() ? activeNet() : 'none').catch(function () { return { error: 'NET_MISMATCH' } })
      var st = await api.offlineStatus()
      uiOn = st.ui === true
      mainnetOn = st.mainnetEnabled === true
      if (st.maxSend && /^\d{1,16}$/.test(String(st.maxSend.test)) && /^\d{1,16}$/.test(String(st.maxSend.main))) maxSend = st.maxSend
      if (netAllowed() && (!nr || nr.error)) { await api.offlineNet(activeNet()).catch(function () {}) }
      disclaimerOk = st.disclaimer === true
      state = st.state && st.state.ok ? st.state : null
      loadErr = st.state && st.state.error ? st.state.error : ''
    } catch (e) { state = null; loadErr = 'OTHER' }
  }

  /* ---------- Ansichten ---------- */
  function vGate () {
    var c = el('div', 'card offCard')
    c.appendChild(el('h2', 'offH', ot('disclaimerTitle')))
    c.appendChild(el('p', 'offBodyText', ot('disclaimerBody')))
    var lab = el('label', 'offCheck'); var cb = el('input'); cb.type = 'checkbox'; cb.id = 'offAccept'
    lab.appendChild(cb); lab.appendChild(el('span', '', ot('disclaimerAccept')))
    c.appendChild(lab)
    var ok = btn(ot('title'), 'primary', async function () {
      if (!cb.checked) return
      var r = await api.offlineAcceptDisclaimer().catch(function () { return { error: 'OTHER' } })
      if (r && r.error) { c.querySelector('.offErr').textContent = errText(r); return }
      disclaimerOk = true; go('home')
    }, 'offAcceptBtn')
    ok.disabled = true; cb.onchange = function () { ok.disabled = !cb.checked }
    c.appendChild(ok); c.appendChild(el('div', 'err offErr', ''))
    body.appendChild(c)
  }

  function vHome () {
    var intro = el('div', 'card offCard')
    intro.appendChild(el('p', 'offBodyText', ot('intro')))
    intro.appendChild(el('p', 'muted offDisc', ot('disclaimerShort')))
    body.appendChild(intro)
    if (loadErr) {
      var bad = el('div', 'card offCard offBad')
      bad.appendChild(el('div', 'err', errText({ error: loadErr })))
      if (loadErr === 'STORE_CORRUPT') {
        bad.appendChild(el('p', 'muted', ot('resetHint')))
        var armed = false
        var rb = btn(ot('resetData'), 'danger', async function () {
          if (!armed) { armed = true; rb.textContent = ot('yesRemove'); return }
          await api.offlineReset().catch(function () {}); await reload(); render()
        }, 'offReset')
        bad.appendChild(rb)
      }
      body.appendChild(bad); return
    }
    var signers = (state && state.signers) || []
    body.appendChild(section(ot('signers')))
    if (!signers.length) body.appendChild(el('p', 'muted', ot('noSigners')))
    signers.forEach(function (s) {
      var c = el('div', 'card offCard offSigner'); c.setAttribute('data-signer', s.id)
      var head = el('div', 'offSignerHead')
      head.appendChild(el('b', 'offSignerName', s.name))
      head.appendChild(el('span', 'offWordsSmall', s.fingerprint))
      c.appendChild(head); c.appendChild(el('div', 'muted', s.label))
      var row = el('div', 'offRow')
      row.appendChild(btn(ot('balance').charAt(0) + ot('balance').slice(1).toLowerCase(), 'small', function () { current.signerId = s.id; current.funds = null; go('funds') }))
      row.appendChild(btn(ot('sendOffline'), 'small primary', function () { current.signerId = s.id; go('send') }, 'offSend-' + s.id))
      var armed = false
      var rm = btn(ot('unpair'), 'small danger', async function () {
        if (!armed) { armed = true; rm.textContent = ot('yesRemove'); c.appendChild(el('div', 'muted offHint', ot('unpairConfirm'))); return }
        var r = await api.offlineRemove(s.id).catch(function () { return { error: 'OTHER' } })
        if (r && r.error) { current.notice = errText(r) }
        await reload(); render()
      })
      row.appendChild(rm); c.appendChild(row); body.appendChild(c)
    })
    if (signers.length < 5) {
      var add = btn('+ ' + ot('addSigner'), signers.length ? '' : 'primary', function () { current.pair = null; go('pair') }, 'offAddSigner')
      add.classList.add('offAdd'); body.appendChild(add)
    }
    var pend = (state && state.pending) || []
    if (pend.length) {
      body.appendChild(section(ot('open')))
      pend.forEach(function (p) {
        var c = el('div', 'card offCard offPending'); c.setAttribute('data-request', p.requestIdHex)
        c.appendChild(kv(ot('toLabelShort'), p.to, 'mono offTo'))
        c.appendChild(kv(ot('amountLabelShort'), fmtBsv(p.amount) + ' BSV', ''))
        c.appendChild(kv(ot('fee'), fmtSats(p.fee) + ' sats', ''))
        c.appendChild(words(p.fingerprint))
        var left = Math.max(0, Math.round((p.expiresAt - Date.now()) / 3600000))
        c.appendChild(el('div', p.status === 'broadcasting' ? 'err' : 'muted', p.status === 'broadcasting' ? ot('sentWaiting') : (p.expired ? ot('expired') : ot('openHint') + ' · ' + ot('expires', { h: left }))))
        var row = el('div', 'offRow')
        row.appendChild(btn(ot('scanAnswer'), 'small primary', function () { go('answer') }, 'offScanAnswer'))
        var armed = false
        var dbtn = btn(p.status === 'broadcasting' ? ot('discardSent') : ot('discard'), 'small danger', async function () {
          if (p.status === 'broadcasting' && !armed) { armed = true; dbtn.textContent = ot('yesRemove'); return }
          var r = await api.offlineCancel(p.requestIdHex, p.status === 'broadcasting').catch(function () { return { error: 'OTHER' } })
          if (r && r.error) current.notice = errText(r)
          await reload(); render()
        })
        row.appendChild(dbtn); c.appendChild(row); body.appendChild(c)
      })
    }
    if (current.notice) body.appendChild(el('div', 'err', current.notice))
  }

  function vPair () {
    var c = el('div', 'card offCard')
    c.appendChild(el('h2', 'offH', ot('pairTitle')))
    if (!current.pair) {
      c.appendChild(el('p', 'offBodyText', ot('pairBody')))
      c.appendChild(el('p', 'muted', ot('scanHint')))
      var box = el('div', 'offScan'); c.appendChild(box)
      body.appendChild(c)
      scanner = makeScanner('pair', box, function (res) {
        if (res.error) { current.notice = errText(res); scanner = null; render(); return }
        current.pair = res; scanner = null; render()
      })
      if (current.notice) { scanner.err.textContent = current.notice; current.notice = '' }
      body.appendChild(btn(ot('cancel'), '', function () { api.offlineScanReset('pair'); go('home') }))
      return
    }
    var p = current.pair.preview
    c.appendChild(el('div', 'label', ot('setFp')))
    c.appendChild(words(p.fingerprint))
    c.appendChild(el('p', 'muted', ot('setFpHint')))
    c.appendChild(el('p', 'muted offDisc', ot('fpNote')))
    c.appendChild(el('div', 'label offGap', ot('firstAddr')))
    c.appendChild(addrBlock(p.firstAddress))
    c.appendChild(el('div', 'muted', p.label))
    c.appendChild(el('label', 'offLab', ot('nameLabel')))
    var nm = el('input'); nm.type = 'text'; nm.maxLength = 40; nm.placeholder = ot('namePh'); nm.id = 'offName'; nm.autocomplete = 'off'
    c.appendChild(nm)
    var errBox = el('div', 'err offErr', '')
    var row = el('div', 'offRow')
    row.appendChild(btn(ot('confirmPair'), 'primary', async function () {
      var r = await api.offlinePair(current.pair.token, nm.value).catch(function () { return { error: 'OTHER' } })
      if (r && r.error) { errBox.textContent = errText(r); return }
      current.pair = null; current.notice = ''; await reload(); go('home')
    }, 'offConfirmPair'))
    row.appendChild(btn(ot('cancel'), '', function () { api.offlineScanReset('pair'); current.pair = null; go('home') }))
    c.appendChild(row); c.appendChild(errBox)
    body.appendChild(c)
  }

  function vFunds () {
    var c = el('div', 'card offCard')
    c.appendChild(el('div', 'label', ot('balance')))
    var big = el('div', 'offBig', ot('loading')); c.appendChild(big)
    var list = el('div', 'offList'); c.appendChild(list)
    var seq = ++renderSeq
    function paint () {
      list.textContent = ''
      var f = current.funds
      if (!f) return
      big.textContent = fmtBsv(f.total) + ' BSV'
      list.appendChild(el('div', 'muted', fmtSats(f.total) + ' ' + ot('unitSats')))
      var first = signerOf(current.signerId)
      if (first) {
        list.appendChild(el('div', 'label offGap', ot('receiveTitle')))
        // 1.0.5: rotating receive address inside the pairing set – shown only once the chain has answered
        var rc = current.recv && current.recv.id === current.signerId ? current.recv : null
        if (rc) {
          var ab = addrBlock(rc.address); ab.id = 'offRecvAddr'; ab.setAttribute('data-address', rc.address); list.appendChild(ab)
          list.appendChild(el('div', 'muted u12', ot(rc.exhausted ? 'receiveExhausted' : 'receiveRotate')))
        } else list.appendChild(el('div', 'muted', current.recvErr ? ot('balanceUnknown') : ot('loading')))
        list.appendChild(el('div', 'muted', ot('receiveHint')))
      }
      var rows = f.receive.concat(f.change).filter(function (r) { return BigInt(r.sats) > 0n })
      if (rows.length) {
        list.appendChild(el('div', 'label offGap', ot('withBalance')))
        rows.forEach(function (r) { var kvr = kv(r.address, fmtBsv(r.sats) + ' BSV', ''); kvr.classList.add('offAddrRow'); list.appendChild(kvr) })
      }
    }
    async function load () {
      big.textContent = ot('loading'); list.textContent = ''
      var r = await api.offlineFunds(current.signerId).catch(function () { return { error: 'OTHER' } })
      if (seq !== renderSeq) return
      if (r && r.error) { big.textContent = ot('balanceUnknown'); list.appendChild(el('div', 'err', errText(r))); return }
      current.funds = r; paint()
    }
    var recvBusy = false
    async function recvCheck () {
      if (recvBusy || seq !== renderSeq || !isOpen || !api.offlineReceive) return
      recvBusy = true
      var sid = current.signerId
      try {
        var r = await api.offlineReceive(sid).catch(function () { return { error: 'OTHER' } })
        if (seq !== renderSeq || sid !== current.signerId) return
        if (!r || r.error) { current.recvErr = true; if (!current.recv || current.recv.id !== sid) paint(); return }
        current.recvErr = false
        var old = current.recv && current.recv.id === sid ? current.recv.address : null
        current.recv = { id: sid, address: r.address, index: r.index, count: r.count, exhausted: !!r.exhausted }
        if (old !== r.address) paint()
        if (r.advanced) load() // a payment arrived at the shown address → reload the full balance
      } finally { recvBusy = false }
    }
    var recvTimer = setInterval(function () { if (seq !== renderSeq || !isOpen) { clearInterval(recvTimer); return } recvCheck() }, RECV_CHECK_MS)
    var row = el('div', 'offRow')
    row.appendChild(btn(ot('refresh'), 'small', function () { load(); recvCheck() }, 'offRefresh'))
    row.appendChild(btn(ot('sendOffline'), 'small primary', function () { go('send') }))
    c.appendChild(row); body.appendChild(c)
    if (current.funds) paint(); else load()
    recvCheck()
  }
  var RECV_CHECK_MS = 10000 // 1.0.5: same as the main Receive screen
  function limitText () { return fmtBsv(maxSend[activeNet() === 'main' ? 'main' : 'test']).replace(/\.?0+$/, '') }
  function signerOf (id) { return ((state && state.signers) || []).filter(function (s) { return s.id === id })[0] || null }

  function vSend () {
    var s = signerOf(current.signerId)
    if (!s) { go('home'); return }
    var c = el('div', 'card offCard')
    c.appendChild(el('h2', 'offH', ot('sendOffline') + ' · ' + s.name))
    c.appendChild(el('label', 'offLab', ot('to')))
    var to = el('input'); to.type = 'text'; to.id = 'offTo'; to.autocomplete = 'off'; to.spellcheck = false; to.maxLength = 120; c.appendChild(to)
    c.appendChild(el('label', 'offLab', ot('amount')))
    var amt = el('input'); amt.type = 'text'; amt.id = 'offAmt'; amt.inputMode = 'decimal'; amt.autocomplete = 'off'; amt.maxLength = 20; c.appendChild(amt)
    c.appendChild(el('label', 'offLab', ot('feeT')))
    var feeMode = 'auto'
    var feeSeg = el('div', 'offRow')
    var bAuto = btn(ot('feeAuto'), 'small', function () { setFee('auto') }, 'offFeeAuto')
    var bCustom = btn(ot('feeCustom'), 'small', function () { setFee('custom') }, 'offFeeCustom')
    feeSeg.appendChild(bAuto); feeSeg.appendChild(bCustom); c.appendChild(feeSeg)
    var rateLab = el('label', 'offLab', ot('feeRate'))
    var rate = el('input'); rate.type = 'text'; rate.id = 'offFeeRate'; rate.inputMode = 'numeric'; rate.autocomplete = 'off'; rate.maxLength = 5; rate.placeholder = '110'
    rate.oninput = function () { rate.value = rate.value.replace(/[^0-9]/g, '').slice(0, 5) }
    c.appendChild(rateLab); c.appendChild(rate)
    var feeHint = el('div', 'muted offFeeHint', ''); feeHint.id = 'offFeeHint'; c.appendChild(feeHint)
    function setFee (m) {
      feeMode = m
      bAuto.classList.toggle('active', m === 'auto'); bCustom.classList.toggle('active', m === 'custom')
      bAuto.classList.toggle('primary', m === 'auto'); bCustom.classList.toggle('primary', m === 'custom')
      rateLab.classList.toggle('hidden', m !== 'custom'); rate.classList.toggle('hidden', m !== 'custom')
      feeHint.textContent = ot(m === 'custom' ? 'feeCustomHint' : 'feeAutoHint')
    }
    setFee('auto')
    var errBox = el('div', 'err offErr', '')
    var go1 = btn(ot('prepare'), 'primary', async function () {
      errBox.textContent = ''
      var sats = parseBsv(amt.value)
      if (sats === null) { errBox.textContent = ot('badAmount'); return }
      if (sats < 55n) { errBox.textContent = ot('e_DUST_AMOUNT'); return } // K-9: gleiche Untergrenze wie normales Senden (55 sats)
      if (sats > BigInt(maxSend[activeNet() === 'main' ? 'main' : 'test'])) { errBox.textContent = ot('betaLimit', { max: limitText() }); return }
      if (!to.value.trim()) { errBox.textContent = ot('badAddress'); return }
      var feeKb
      if (feeMode === 'custom') {
        feeKb = Number(rate.value)
        if (!/^\d{1,5}$/.test(rate.value) || feeKb < 100 || feeKb > 1000) { errBox.textContent = ot('feeBad'); return }
      }
      go1.disabled = true
      var r = await api.offlinePrepare(current.signerId, to.value.trim(), sats.toString(), feeKb).catch(function () { return { error: 'OTHER' } })
      go1.disabled = false
      if (r && r.error) { errBox.textContent = errText(r); return }
      current.prep = r; await reload(); go('show')
    }, 'offPrepare')
    var row = el('div', 'offRow'); row.appendChild(go1); row.appendChild(btn(ot('cancel'), '', function () { go('home') }))
    c.appendChild(row); c.appendChild(errBox); body.appendChild(c)
  }

  function vShow () {
    var p = current.prep
    if (!p) { go('home'); return }
    var c = el('div', 'card offCard')
    c.appendChild(el('h2', 'offH', ot('showTitle')))
    c.appendChild(el('p', 'offBodyText', ot('showBody')))
    var grid = el('div', 'offGrid')
    var qrBox = el('div', 'offQr'); var img = el('img', 'offQrImg'); img.alt = 'QR'; img.id = 'offQrImg'
    var cap = el('div', 'muted offQrCap'); qrBox.appendChild(img); qrBox.appendChild(cap)
    var info = el('div', 'offInfo')
    info.appendChild(el('div', 'label', ot('youSend')))
    info.appendChild(el('div', 'offBig', fmtBsv(p.amount) + ' BSV'))
    info.appendChild(kv(ot('toLabelShort'), p.to, 'mono offTo'))
    info.appendChild(kv(ot('fee'), fmtSats(p.fee) + ' ' + ot('unitSats'), ''))
    info.appendChild(kv(ot('change'), fmtSats(p.change) + ' ' + ot('unitSats'), ''))
    info.appendChild(el('div', 'label offGap', ot('payFp')))
    info.appendChild(words(p.fingerprint))
    info.appendChild(el('p', 'muted offDisc', ot('fpNote')))
    grid.appendChild(qrBox); grid.appendChild(info); c.appendChild(grid)
    var i = 0, paused = false
    function frame () { img.src = p.frameImages[i % p.frameImages.length]; cap.textContent = p.frameImages.length > 1 ? ot('qrPart', { a: (i % p.frameImages.length) + 1, b: p.frameImages.length }) + (paused ? ' · ' + ot('paused') : ' · ' + ot('clickPause')) : '' }
    frame()
    if (p.frameImages.length > 1) {
      animTimer = setInterval(function () { if (!paused) { i++; frame() } }, 600)
      img.onclick = function () { paused = !paused; frame() }
    }
    var row = el('div', 'offRow')
    var saveMsg = el('div', 'muted offSaveMsg', '')
    saveMsg.setAttribute('role', 'status')
    row.appendChild(btn(ot('saveRequest'), '', async function () {
      saveMsg.textContent = ''
      var r
      try { r = await api.offlineSaveRequest(p.requestIdHex) } catch (e) { r = { error: 'SAVE_FAILED' } }
      if (!r || r.cancelled) return
      saveMsg.textContent = r.ok ? ot('saveRequestDone', { name: r.name }) : (r.error === 'SAVE_FAILED' ? ot('saveRequestFail') : errText(r))
    }, 'offSaveRequest'))
    row.appendChild(btn(ot('scanAnswer'), 'primary', function () { go('answer') }, 'offToAnswer'))
    row.appendChild(btn(ot('cancel'), '', function () { go('home') }))
    c.appendChild(row); c.appendChild(saveMsg); body.appendChild(c)
  }

  function vAnswer () {
    var c = el('div', 'card offCard')
    c.appendChild(el('h2', 'offH', ot('answerTitle')))
    c.appendChild(el('p', 'offBodyText', ot('answerBody')))
    c.appendChild(el('p', 'muted', ot('scanHint')))
    var box = el('div', 'offScan'); c.appendChild(box)
    body.appendChild(c)
    scanner = makeScanner('answer', box, function (res) {
      scanner = null
      if (res.error) { current.done = { error: res }; render(); return }
      current.done = { ok: res.done }; render()
    })
    if (current.notice) { scanner.err.textContent = current.notice; current.notice = '' }
    body.appendChild(btn(ot('back'), '', function () { api.offlineScanReset('answer'); reload().then(function () { go('home') }) }))
  }
  function vDone () {
    var d = current.done
    var c = el('div', 'card offCard ' + (d.ok ? 'offOk' : 'offBad'))
    if (d.ok) {
      c.appendChild(el('h2', 'offH', ot('doneTitle')))
      c.appendChild(el('p', 'offBodyText', ot('doneBody')))
      c.appendChild(kv(ot('amountLabelShort'), fmtBsv(d.ok.amount) + ' BSV', ''))
      c.appendChild(kv(ot('toLabelShort'), d.ok.to, 'mono offTo'))
      c.appendChild(kv(ot('fee'), fmtSats(d.ok.fee) + ' ' + ot('unitSats'), ''))
      c.appendChild(el('div', 'label offGap', ot('txid')))
      c.appendChild(el('div', 'mono offTxid', d.ok.txid))
    } else {
      c.appendChild(el('h2', 'offH', ot('scanAnswer')))
      c.appendChild(el('div', 'err offErr', errText(d.error)))
    }
    var row = el('div', 'offRow')
    row.appendChild(btn(ot('back'), 'primary', function () { current.done = null; api.offlineScanReset('answer'); reload().then(function () { go('home') }) }, 'offDoneBack'))
    if (!d.ok) row.appendChild(btn(ot('scanAnswer'), '', function () { current.done = null; go('answer') }))
    c.appendChild(row); body.appendChild(c)
  }

  /* ---------- Rahmen ---------- */
  var TITLES = { home: 'title', pair: 'pairTitle', funds: 'balance', send: 'sendOffline', show: 'showTitle', answer: 'answerTitle', gate: 'title' }
  function render () {
    if (!root || !isOpen) return
    cleanup()
    body.textContent = ''
    var testnet = netAllowed()
    $('offTitle').textContent = ot('title')
    $('offBack').setAttribute('aria-label', ot('back'))
    $('offBadge').textContent = ot('badge')
    if (!testnet) { var m = el('div', 'card offCard'); m.appendChild(el('p', 'err', ot('mainnetOff'))); body.appendChild(m); return }
    var v = !disclaimerOk ? 'gate' : view
    var crumb = el('div', 'muted offCrumb', ot(TITLES[v] || 'title')); body.appendChild(crumb)
    if (v === 'gate') vGate()
    else if (v === 'home') vHome()
    else if (v === 'pair') vPair()
    else if (v === 'funds') vFunds()
    else if (v === 'send') vSend()
    else if (v === 'show') vShow()
    else if (v === 'answer') { if (current.done) vDone(); else vAnswer() }
    else vHome()
  }

  var hidden = []
  function open (from) {
    if (!root || uiOn !== true) return
    origin = from === 'app' ? 'app' : 'lock'
    hidden = ['viewLock', 'viewApp', 'navApp'].filter(function (id) { return $(id) && !$(id).classList.contains('hidden') })
    hidden.forEach(function (id) { $(id).classList.add('hidden') })
    var hb = $('hdrBack'); if (hb) hb.classList.add('offHide')
    isOpen = true; root.classList.remove('hidden'); document.body.classList.add('offlineOpen')
    current.done = null; current.pair = null; current.prep = null; current.notice = ''
    view = 'home'
    reload().then(function () { render() })
  }
  function close (restore) {
    cleanup()
    api.offlineScanReset('pair').catch(function () {}); api.offlineScanReset('answer').catch(function () {}); api.offlineCamera(false).catch(function () {})
    isOpen = false
    if (root) root.classList.add('hidden')
    document.body.classList.remove('offlineOpen')
    var hb = $('hdrBack'); if (hb) hb.classList.remove('offHide')
    if (restore) hidden.forEach(function (id) { var e = $(id); if (e) e.classList.remove('hidden') })
    hidden = []
    current.prep = null; current.pair = null; current.done = null; current.funds = null; current.recv = null
  }
  function back () {
    if (!isOpen) return
    if (disclaimerOk && view !== 'home') { api.offlineScanReset('pair'); api.offlineScanReset('answer'); current.pair = null; current.done = null; reload().then(function () { go('home') }); return }
    close(true)
  }

  function build () {
    var main = document.querySelector('main.main'); if (!main) return
    root = el('section', 'hidden'); root.id = 'viewOffline'
    var hd = el('div', 'offHeader')
    var bb = el('button', 'hdrBack'); bb.type = 'button'; bb.id = 'offBack'
    var ic = $('icProto').cloneNode(true); ic.removeAttribute('id'); ic.setAttribute('class', 'ic'); ic.setAttribute('aria-hidden', 'true'); ic.querySelector('use').setAttribute('href', '#i-back')
    bb.appendChild(ic); bb.onclick = back
    var tt = el('div', 'offTitleWrap'); var h = el('h1', 'offTitle', ''); h.id = 'offTitle'; tt.appendChild(h)
    var badge = el('span', 'pill test offBadge', ''); badge.id = 'offBadge'
    hd.appendChild(bb); hd.appendChild(tt); hd.appendChild(badge)
    body = el('div', 'offBody'); body.id = 'offBody'
    root.appendChild(hd); root.appendChild(body)
    main.appendChild(root)
    // Esc = zurück (vor allen anderen Esc-Behandlern)
    document.addEventListener('keydown', function (ev) {
      if (!isOpen || ev.key !== 'Escape') return
      var ae = document.activeElement
      if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.type !== 'checkbox' && String(ae.value || '').length) return
      ev.stopPropagation(); ev.preventDefault(); back()
    }, true)
  }

  /* ---------- Einstiege ---------- */
  function testnetNow () { return netAllowed() }
  window.__offlineAvailable = function () { return netAllowed() }
  window.__offlineOpen = open
  window.__offlineOnLock = function () { if (isOpen) close(false) }
  window.__offlineState = function () { return { open: isOpen, view: view, disclaimer: disclaimerOk } }

  function buildEntry () {
    var anchor = $('choiceHead'); if (!anchor || !anchor.parentNode) return
    var b = el('button', 'choice offEntry hidden'); b.type = 'button'; b.id = 'btnOpenOffline'
    var ci = el('span', 'ci'); var ic = $('icProto').cloneNode(true); ic.removeAttribute('id'); ic.setAttribute('class', 'ic'); ic.setAttribute('aria-hidden', 'true'); ic.querySelector('use').setAttribute('href', '#i-qr'); ci.appendChild(ic)
    b.appendChild(ci); b.appendChild(el('span', 'ct offEntryT', '')); b.appendChild(el('span', 'cd offEntryD', ''))
    b.onclick = function () { open('lock') }
    var wrap = el('div', 'offChoices'); wrap.appendChild(b)
    anchor.parentNode.insertBefore(wrap, anchor)
  }
  function refreshEntry () {
    var b = $('btnOpenOffline'); if (!b) return
    b.parentNode.classList.toggle('hidden', !testnetNow())
    b.classList.toggle('hidden', !testnetNow())
    b.querySelector('.offEntryT').textContent = ot('title')
    b.querySelector('.offEntryD').textContent = ot('entryD')
  }

  build(); buildEntry(); refreshEntry()
  var prevSetNetwork = setNetwork
  setNetwork = function (n) { prevSetNetwork(n); refreshEntry() } // eslint-disable-line no-global-assign
  var prevApply = applyI18n
  applyI18n = function () { prevApply(); refreshEntry(); if (isOpen) render() } // eslint-disable-line no-global-assign
  applyI18n()
  try { api.offlineStatus().then(function (st) { uiOn = !!st && st.ui === true; mainnetOn = st && st.mainnetEnabled === true; refreshEntry() }).catch(function () {}) } catch (e) { /* kein Hauptprozess (Test) */ }
})()

/* i18n-105: fill I18N for the 10 additional languages from locales/langs.js (missing keys fall back to English in t()).
   Runs after every Object.assign(I18N…) of the ui-r* files, then re-applies the saved language. */
;(function () {
  if (typeof KL === 'undefined' || !KL || typeof I18N === 'undefined') return
  KL.EXTRA.forEach(function (L) {
    var d = {}
    Object.keys(I18N.en).forEach(function (k) { var v = KL.get(L, k); if (typeof v === 'string') d[k] = v })
    I18N[L] = d
  })
})()
;(function () {
  // i18n-105: saved additional language – applied at startup in renderer.js before these dictionaries existed; re-apply now
  try { if (typeof KL !== 'undefined' && KL && typeof lang !== 'undefined' && KL.isExtra(lang) && typeof setLang === 'function') setLang(lang) } catch (e) {}
})()
