/* Kallubi BSV Wallet r5 – kleine, reine Hilfsfunktionen für das Fenster (auch in Node testbar).
   Kein Netzwerk, kein DOM. Im Fenster: window.KH, in Node: require('./ui-helpers.js').
   - Adressprüfung mit echter Base58Check-Prüfsumme (#39, #40) – gleiche Regeln wie wallet-core isValidAddress
   - strenges Betrag-Lesen ohne stille Rundung (#9), Umrechnen beim Einheitenwechsel (#5)
   - Zahlenformate passend zur Sprache (#26, #27)
   - bitcoin:/bitcoinsv:-Links aus QR-Codes (#15) */
;(function (root) {
  'use strict'

  /* ---------- SHA-256 (klein, synchron; nur für die Adress-Prüfsumme) ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]
  function sha256 (bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
    var l = bytes.length
    var n = ((l + 9 + 63) >> 6) << 6
    var m = new Uint8Array(n)
    m.set(bytes); m[l] = 0x80
    var bits = l * 8
    m[n - 4] = (bits >>> 24) & 255; m[n - 3] = (bits >>> 16) & 255; m[n - 2] = (bits >>> 8) & 255; m[n - 1] = bits & 255
    var w = new Array(64)
    for (var o = 0; o < n; o += 64) {
      for (var i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3]
      for (i = 16; i < 64; i++) {
        var a = w[i - 15], b = w[i - 2]
        var s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)
        var s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
      }
      var A = H[0], B = H[1], C = H[2], D = H[3], E = H[4], F = H[5], G = H[6], Hh = H[7]
      for (i = 0; i < 64; i++) {
        var S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7))
        var ch = (E & F) ^ (~E & G)
        var t1 = (Hh + S1 + ch + K[i] + w[i]) | 0
        var S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10))
        var mj = (A & B) ^ (A & C) ^ (B & C)
        var t2 = (S0 + mj) | 0
        Hh = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0
      }
      H[0] = (H[0] + A) | 0; H[1] = (H[1] + B) | 0; H[2] = (H[2] + C) | 0; H[3] = (H[3] + D) | 0
      H[4] = (H[4] + E) | 0; H[5] = (H[5] + F) | 0; H[6] = (H[6] + G) | 0; H[7] = (H[7] + Hh) | 0
    }
    var out = new Uint8Array(32)
    for (i = 0; i < 8; i++) { out[i * 4] = H[i] >>> 24; out[i * 4 + 1] = (H[i] >>> 16) & 255; out[i * 4 + 2] = (H[i] >>> 8) & 255; out[i * 4 + 3] = H[i] & 255 }
    return out
  }

  /* ---------- Base58Check ---------- */
  var ALPHA = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  function b58decode (s) {
    var bytes = []
    for (var i = 0; i < s.length; i++) {
      var carry = ALPHA.indexOf(s[i])
      if (carry < 0) return null
      for (var j = 0; j < bytes.length; j++) { carry += bytes[j] * 58; bytes[j] = carry & 255; carry >>= 8 }
      while (carry > 0) { bytes.push(carry & 255); carry >>= 8 }
    }
    for (i = 0; i < s.length && s[i] === '1'; i++) bytes.push(0)
    return new Uint8Array(bytes.reverse())
  }
  /** P2PKH-Adresse mit Prüfsumme + Netz (main 0x00 → 1…, test 0x6f → m/n…). P2SH („3…“) gilt NICHT. */
  function isValidAddress (addr, network) {
    var a = String(addr == null ? '' : addr).trim()
    if (a.length < 26 || a.length > 35) return false
    var body = b58decode(a)
    if (!body || body.length !== 25) return false
    var ver = network === 'main' ? 0x00 : 0x6f
    if (body[0] !== ver) return false
    var chk = sha256(sha256(body.slice(0, 21)))
    return chk[0] === body[21] && chk[1] === body[22] && chk[2] === body[23] && chk[3] === body[24]
  }

  /**
   * RC2 (N2, 1.12.2026): Adresse einer ANDEREN Coin erkennen – nur für eine verständliche Meldung („keine BSV-Adresse“),
   * nie zum Senden. Gleiche Regeln wie Android src/services/addressKind.ts (Paritätstest).
   * Ergebnis: null | 'P2SH' | 'BTC' | 'BCH' | 'ETH' | 'LTC' | 'DOGE' | 'TRX'
   */
  function b58ver (a) {
    if (a.length < 26 || a.length > 35) return null
    var body = b58decode(a)
    if (!body || body.length !== 25) return null
    var chk = sha256(sha256(body.slice(0, 21)))
    if (chk[0] !== body[21] || chk[1] !== body[22] || chk[2] !== body[23] || chk[3] !== body[24]) return null
    return body[0]
  }
  function foreignCoin (addr) {
    var a = String(addr == null ? '' : addr).trim()
    if (!a || a.length > 120) return null
    if (/^(bitcoincash|bchtest|bchreg):[02-9ac-hj-np-z]{20,}$/i.test(a)) return 'BCH'
    if (/^(bc1|tb1|bcrt1)[02-9ac-hj-np-z]{8,87}$/i.test(a)) return 'BTC'
    if (/^(ltc1|tltc1)[02-9ac-hj-np-z]{8,87}$/i.test(a)) return 'LTC'
    if (/^[qp][02-9ac-hj-np-z]{41}$/.test(a)) return 'BCH'
    if (/^0x[0-9a-fA-F]{40}$/.test(a)) return 'ETH'
    var v = /^[1-9A-HJ-NP-Za-km-z]+$/.test(a) ? b58ver(a) : null
    if (v === 0x05 || v === 0xc4) return 'P2SH'
    if (v === 0x30 || v === 0x32) return 'LTC'
    if (v === 0x1e) return 'DOGE'
    if (v === 0x41) return 'TRX'
    return null
  }
  var COIN_LABEL = { BTC: 'Bitcoin (BTC)', BCH: 'Bitcoin Cash (BCH)', ETH: 'Ethereum (ETH/USDT)', LTC: 'Litecoin (LTC)', DOGE: 'Dogecoin (DOGE)', TRX: 'Tron (TRX/USDT)' }
  /**
   * RC2 (N2/N3): Was ist mit dieser Empfänger-Adresse? null = gültig für dieses Netz.
   * 'missing' | 'otherNet' | 'p2sh' | 'foreign' (+ label) | 'bad'. Gleich wie Android addressProblem().
   */
  function addressProblem (addr, network) {
    var a = String(addr == null ? '' : addr).trim()
    if (!a) return { code: 'missing' }
    if (isValidAddress(a, network)) return null
    if (isValidAddress(a, network === 'main' ? 'test' : 'main')) return { code: 'otherNet' }
    var c = foreignCoin(a)
    if (c === 'P2SH') return { code: 'p2sh' }
    if (c) return { code: 'foreign', coin: c, label: COIN_LABEL[c] }
    return { code: 'bad' }
  }
  /** Fehlertext-Kennung für den Hauptprozess / die Logik (wird in i18n-errors.js übersetzt). */
  function addressErrorCode (addr, network) {
    var p = addressProblem(addr, network)
    if (!p) return null
    if (p.code === 'missing') return 'ADDR_MISSING'
    if (p.code === 'p2sh') return 'ADDR_P2SH'
    if (p.code === 'foreign') return 'ADDR_FOREIGN: ' + p.label
    return null
  }

  /* ---------- Beträge ---------- */
  /** Erlaubte Einheiten beim Senden. Standard ist BSV; eine gespeicherte Nutzerwahl bleibt. */
  var AMOUNT_UNITS = ['sats', 'bsv', 'usd', 'eur']
  var DEFAULT_SEND_UNIT = 'bsv'
  var SEND_UNIT_KEY = 'kallubi_send_unit_v1'
  function isAmountUnit (u) { return AMOUNT_UNITS.indexOf(u) !== -1 }
  /** Rohwert aus dem Speicher: nur sats/bsv/usd/eur, sonst der Standard BSV. */
  function parseSavedSendUnit (raw) {
    var u = String(raw == null ? '' : raw).trim().toLowerCase()
    return isAmountUnit(u) ? u : DEFAULT_SEND_UNIT
  }
  /** Kleinster Betrag, den die Wallet sendet (BSV-Staubgrenze, = wallet-config.cjs DUST_LIMIT_SATS; Test prüft die Gleichheit). */
  var MIN_SEND_SATS = 55
  /** Höchstalter eines Kurses für Eingaben in USD/EUR (ms). Älter → Eingabe in Fiat abgelehnt, bis der Kurs neu geladen ist. */
  var MAX_FIAT_RATE_AGE_MS = 15 * 60 * 1000
  var FIAT_UNITS = { usd: 'USD', eur: 'EUR' }
  /** RC2 (M2): plausibler Kurs für 1 BSV in USD/EUR – unter 0,50 oder über 1 000 000 gilt als kaputt/gefälscht (gleich wie Android). */
  var MIN_FIAT_RATE = 0.5
  var MAX_FIAT_RATE = 1e6
  /** Ist dieser Kurs als Grundlage für eine Fiat-Eingabe brauchbar? (endlich, plausibel) */
  function usableRate (p) { return typeof p === 'number' && isFinite(p) && p >= MIN_FIAT_RATE && p <= MAX_FIAT_RATE }
  /**
   * Betrag streng lesen (keine stille Rundung).
   * unit: 'sats' (nur ganze Zahl), 'bsv' (max. 8 Nachkommastellen), 'usd' / 'eur' (max. 2; Umrechnung mit dem Kurs DIESER Währung)
   * Fiat → sats: Cent als ganze Zahl, sats = kaufmännisch gerundet(Cent × 1 000 000 / Kurs) – immer ganze sats.
   * Komma oder Punkt als Dezimaltrenner. Tausenderpunkte werden NICHT erraten → Fehler.
   * Gleiche Regeln und gleiche Ergebnisse wie Android src/services/amountInput.ts (Paritätstest).
   * Ergebnis: { ok, sats, err }  err: 'empty' | 'format' | 'satsInt' | 'decimals' | 'zero' | 'price' | 'tooBig'
   */
  /**
   * i18n-105: Betrag in allen Sprachen lesen. Liefert { whole, frac } (nur Ziffern, frac '' = keine Nachkommastellen)
   * oder { err: 'format' | 'ambiguous' }.
   * - Komma UND Punkt als Dezimaltrenner.
   * - Leerzeichen (auch geschützt \u00a0, schmal \u202f, dünn \u2009) sind nur Tausendertrenner; Gruppen müssen stimmen (1–3 Ziffern, dann 3er-Gruppen).
   * - Kommen Punkt und Komma beide vor, ist der letzte der Dezimaltrenner, der andere ein Tausendertrenner (1.234,5 / 1,234.5).
   * - Ein einzelner Trenner mit genau 3 Ziffern danach und 1–3 Ziffern davor (nicht 0) ist mehrdeutig (1.000 = 1 oder 1000?) → 'ambiguous'.
   * - Ein Trennerzeichen mehrfach ohne das andere (1.000.000) gilt als Tausendertrenner, wenn die Gruppen stimmen.
   * - Ziffern nur 0–9.
   */
  function splitAmountText (str) {
    var raw = String(str == null ? '' : str).trim()
    if (!raw) return { err: 'empty' }
    if (!/^[0-9.,\s\u00a0\u202f\u2009]+$/.test(raw)) return { err: 'format' }
    var hasSpace = /[\s\u00a0\u202f\u2009]/.test(raw)
    var groupsOk = function (intPart, seps) {
      // intPart: Ziffern + Tausendertrenner (Leerzeichen und/oder seps)
      var cls = '[\\s\\u00a0\\u202f\\u2009' + seps.replace('.', '\\.') + ']'
      if (!new RegExp(cls).test(intPart)) return /^\d+$/.test(intPart)
      var parts = intPart.split(new RegExp(cls))
      var used = intPart.match(new RegExp(cls, 'g')) || []
      var kinds = {}
      used.forEach(function (c) { kinds[/[\s\u00a0\u202f\u2009]/.test(c) ? ' ' : c] = 1 })
      if (Object.keys(kinds).length > 1) return false
      if (!/^[1-9]\d{0,2}$/.test(parts[0])) return false
      for (var i = 1; i < parts.length; i++) if (!/^\d{3}$/.test(parts[i])) return false
      return true
    }
    var strip = function (s) { return s.replace(/[\s\u00a0\u202f\u2009.,]/g, '') }
    var dots = (raw.match(/\./g) || []).length, commas = (raw.match(/,/g) || []).length
    var decPos = -1, groupSeps = ''
    if (dots && commas) {
      decPos = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','))
      var decCh = raw[decPos]
      var other = decCh === '.' ? ',' : '.'
      if ((decCh === '.' ? dots : commas) !== 1) return { err: 'format' }
      groupSeps = other
    } else if (dots + commas === 1) {
      var p = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','))
      var left = raw.slice(0, p), right = raw.slice(p + 1)
      if (!hasSpace && /^\d{3}$/.test(right) && /^[1-9]\d{0,2}$/.test(left)) return { err: 'ambiguous' }
      decPos = p
    } else if (dots + commas > 1) {
      groupSeps = dots ? '.' : ','
      if (!groupsOk(raw, groupSeps)) return { err: 'format' }
      return { whole: strip(raw), frac: '' }
    }
    var intPart = decPos < 0 ? raw : raw.slice(0, decPos)
    var frac = decPos < 0 ? '' : raw.slice(decPos + 1)
    if (!/^\d*$/.test(frac)) return { err: 'format' }
    if (intPart === '' && decPos >= 0) intPart = '0'
    if (hasSpace || groupSeps) { if (!groupsOk(intPart, groupSeps)) return { err: 'format' } }
    else if (!/^\d+$/.test(intPart)) return { err: 'format' }
    return { whole: strip(intPart), frac: frac }
  }
  /** i18n-105: Eingabe (alle Sprachen) → maschinenlesbar mit Punkt, ohne Tausendertrenner; mehrdeutig/ungültig → null */
  function amountMachine (str) {
    var sp = splitAmountText(str)
    if (sp.err || !/^\d+$/.test(sp.whole) || !/^\d*$/.test(sp.frac)) return null
    var w = sp.whole.replace(/^0+(?=\d)/, '')
    return sp.frac ? w + '.' + sp.frac : w
  }
  function parseAmount (str, unit, price) {
    var sp = splitAmountText(str)
    if (sp.err) return { ok: false, err: sp.err }
    if (unit === 'sats') {
      if (sp.frac !== '') return { ok: false, err: 'satsInt' }
      if (sp.whole.length > 16) return { ok: false, err: 'tooBig' }
      var n = Number(sp.whole)
      if (!Number.isSafeInteger(n) || n > 21e14) return { ok: false, err: 'tooBig' }
      if (n <= 0) return { ok: false, err: 'zero' }
      return { ok: true, sats: n }
    }
    var m = [null, sp.whole, sp.frac]
    var frac = sp.frac
    if (unit === 'bsv') {
      if (frac.length > 8) return { ok: false, err: 'decimals' }
      if (m[1].length > 8) return { ok: false, err: 'tooBig' }
      var sats = Number(m[1]) * 1e8 + Number((frac + '00000000').slice(0, 8))
      if (!Number.isSafeInteger(sats) || sats > 21e14) return { ok: false, err: 'tooBig' }
      if (sats <= 0) return { ok: false, err: 'zero' }
      return { ok: true, sats: sats }
    }
    if (FIAT_UNITS.hasOwnProperty(unit)) {
      if (frac.length > 2) return { ok: false, err: 'decimals' }
      if (!usableRate(price)) return { ok: false, err: 'price' }
      if (m[1].length > 12) return { ok: false, err: 'tooBig' }
      var cents = Number(m[1]) * 100 + Number((frac + '00').slice(0, 2))
      if (!Number.isSafeInteger(cents)) return { ok: false, err: 'tooBig' }
      if (cents <= 0) return { ok: false, err: 'zero' }
      var v = Math.round(cents * 1e6 / price)
      if (!Number.isSafeInteger(v) || v > 21e14) return { ok: false, err: 'tooBig' }
      if (v <= 0) return { ok: false, err: 'zero' }
      return { ok: true, sats: v }
    }
    return { ok: false, err: 'format' }
  }
  /**
   * Betrag zum SENDEN (Senden-Feld und weitere Empfänger): parseAmount + BSV-Untergrenze 55 sats ('dust')
   * + Kurs-Alter bei USD/EUR ('priceOld'). priceAt = Zeitpunkt des Kurses (ms), now = jetzt (Test-Hook).
   */
  function parseSendAmount (str, unit, price, priceAt, now) {
    var r = parseAmount(str, unit, price)
    if (FIAT_UNITS.hasOwnProperty(unit) && usableRate(price) && r.ok) {
      var at = Number(priceAt)
      var t = now == null ? Date.now() : Number(now)
      // zu alt, unbekannt oder aus der Zukunft → nicht mit diesem Kurs umrechnen
      if (!(at > 0) || t - at > MAX_FIAT_RATE_AGE_MS || at - t > 60000) return { ok: false, err: 'priceOld' }
    }
    if (r.ok && r.sats < MIN_SEND_SATS) return { ok: false, err: 'dust', sats: r.sats }
    return r
  }
  /* i18n-105: Zahlen-/Datumsformat je gewählter Sprache (Intl). Ziffern immer 0–9 (numberingSystem latn). */
  var NUM_LOCALE = { de: 'de-DE', en: 'en-US', 'zh-Hans': 'zh-CN', es: 'es-ES', 'pt-BR': 'pt-BR', ru: 'ru-RU', fr: 'fr-FR', ja: 'ja-JP', ko: 'ko-KR', tr: 'tr-TR', id: 'id-ID', vi: 'vi-VN' }
  var DATE_LOCALE = { de: 'de-DE', en: 'en-GB', 'zh-Hans': 'zh-CN', es: 'es-ES', 'pt-BR': 'pt-BR', ru: 'ru-RU', fr: 'fr-FR', ja: 'ja-JP', ko: 'ko-KR', tr: 'tr-TR', id: 'id-ID', vi: 'vi-VN' }
  function langKey (lang) { var l = String(lang == null ? '' : lang); if (l.toUpperCase() === 'DE') return 'de'; if (l.toUpperCase() === 'EN') return 'en'; return l }
  function numLocale (lang) { return NUM_LOCALE[langKey(lang)] || 'en-US' }
  function dateLocale (lang) { return DATE_LOCALE[langKey(lang)] || 'en-GB' }
  function decSep (lang) {
    var k = langKey(lang)
    if (k === 'de') return ','
    if (k === 'en' || !NUM_LOCALE[k]) return '.'
    try { var p = new Intl.NumberFormat(NUM_LOCALE[k], { numberingSystem: 'latn' }).formatToParts(1.5); for (var i = 0; i < p.length; i++) if (p[i].type === 'decimal') return p[i].value } catch (e) {}
    return '.'
  }
  /** sats als Eingabetext in einer Einheit (für Einheitenwechsel: gleicher Wert, nur andere Einheit) */
  function amountInputText (sats, unit, price, lang) {
    if (!(sats > 0)) return ''
    if (unit === 'sats') return String(sats)
    if (unit === 'bsv') {
      var whole = Math.floor(sats / 1e8)
      var frac = String(sats % 1e8).padStart(8, '0').replace(/0+$/, '')
      return String(whole) + (frac ? decSep(lang) + frac : '')
    }
    if (FIAT_UNITS.hasOwnProperty(unit)) {
      if (!usableRate(price)) return ''
      return (sats / 1e8 * price).toFixed(2).replace('.', decSep(lang))
    }
    return ''
  }
  function loc (lang) { return numLocale(lang) }
  /* Nur Anzeige: fehlende/ungültige Werte nie als „NaN“/„∞“ zeigen, Bruchteile von sats abschneiden */
  function dispSats (n) {
    if (n == null || n === '') return null
    var v = Math.trunc(Number(n))
    return isFinite(v) ? v : null
  }
  function formatSats (n, lang) { var v = dispSats(n); return v == null ? '—' : v.toLocaleString(loc(lang), { numberingSystem: 'latn' }) + '\u00a0sats' }
  /** BSV immer mit 8 Nachkommastellen im Format der Sprache (DE: 0,75000000 – EN: 0.75000000) */
  function formatBsv (n, lang) {
    var v = dispSats(n)
    if (v == null) return '—'
    var neg = v < 0
    var a = Math.abs(v)
    var whole = Math.floor(a / 1e8)
    var frac = String(a % 1e8).padStart(8, '0')
    return (neg ? '−' : '') + whole.toLocaleString(loc(lang), { numberingSystem: 'latn' }) + decSep(lang) + frac + '\u00a0BSV'
  }
  function formatNum (n, lang, maxFrac) { return Number(n).toLocaleString(loc(lang), { numberingSystem: 'latn', maximumFractionDigits: maxFrac == null ? 1 : maxFrac }) }

  /* ---------- r6 (Runde 2): Fremden Anzeigetext entschärfen (wie Android cleanText) ---------- */
  var UNSAFE = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]/g
  /** Steuer-, Bidi- (Richtungs-), Nullbreiten- und Soft-Hyphen-Zeichen raus, Leerraum zusammenfassen, kürzen. */
  function cleanText (s, max) {
    return String(s == null ? '' : s).replace(UNSAFE, ' ').replace(/\s+/g, ' ').trim().slice(0, max == null ? 80 : max)
  }

  /* ---------- Zahlungs-Links (QR) – STRENG, ohne Rückfall (wie Android bip21.ts / parseScanData) ---------- */
  var PAY_SCHEMES = ['bitcoin', 'bitcoin-sv', 'bitcoinsv', 'bsv']
  var MAX_QR_CHARS = 1000
  function payErr (code) { var e = new Error(code); e.code = code; return e }
  /** amount-Parameter (BIP21): Punkt als Trenner, 1–9 Vorkomma- und max. 8 Nachkommastellen, > 0 */
  function amountParamToSats (v) {
    if (!/^\d{1,9}(\.\d{1,8})?$/.test(v)) throw payErr('QR_BAD_AMOUNT')
    var parts = v.split('.')
    var sats = Number(parts[0]) * 1e8 + Number(((parts[1] || '') + '00000000').slice(0, 8))
    if (!Number.isSafeInteger(sats) || sats <= 0 || sats > 21e14) throw payErr('QR_BAD_AMOUNT')
    return sats
  }
  /**
   * Der GANZE Inhalt muss eine Adresse oder eine gültige Zahlungsanfrage sein (Prüfsumme + Netz), sonst Fehler 'QR_INVALID' / 'QR_BAD_AMOUNT' / 'QR_REQ_PARAM'.
   * Abgelehnt: > 1000 Zeichen, unbekanntes Schema, doppelte Parameter, unbekannte Pflicht-Parameter (req-…), kaputter/zu feiner Betrag.
   * Es gibt KEINEN Rückfall „irgendeine Adresse im Text“. isValid(addr) prüft Prüfsumme + Netz.
   * Ergebnis: { address, sats|null, label, message }
   */
  function parsePaymentUri (text, isValid) {
    var s = String(text == null ? '' : text).trim()
    if (s.length > MAX_QR_CHARS) throw payErr('QR_INVALID')
    var m = /^([a-z][a-z0-9+.-]*):(.*)$/i.exec(s)
    var rest = s
    if (m) {
      if (PAY_SCHEMES.indexOf(m[1].toLowerCase()) < 0) throw payErr('QR_INVALID')
      rest = m[2].replace(/^\/\//, '')
    }
    var qi = rest.indexOf('?')
    var address = (qi === -1 ? rest : rest.slice(0, qi)).trim()
    if (!/^[1-9A-HJ-NP-Za-km-z]{25,40}$/.test(address)) throw payErr('QR_INVALID')
    if (typeof isValid === 'function' && !isValid(address)) throw payErr('QR_INVALID')
    var out = { address: address, sats: null, label: '', message: '' }
    if (qi === -1) return out
    var seen = Object.create(null) // r20: kein Prototyp – sonst wird ein doppeltes "__proto__" nicht erkannt (Android nutzt Set)
    rest.slice(qi + 1).split('&').forEach(function (part) {
      if (!part) return
      var eq = part.indexOf('=')
      var k = (eq === -1 ? part : part.slice(0, eq)).toLowerCase()
      var v = eq === -1 ? '' : part.slice(eq + 1)
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')) } catch (e) { throw payErr('QR_INVALID') }
      if (Object.prototype.hasOwnProperty.call(seen, k)) throw payErr('QR_INVALID') // doppelt = mehrdeutig
      seen[k] = true
      if (k.indexOf('req-') === 0) throw payErr('QR_REQ_PARAM')
      if (k === 'amount') out.sats = amountParamToSats(v)
      else if (k === 'label') out.label = cleanText(v, 80)
      else if (k === 'message') out.message = cleanText(v, 80)
    })
    return out
  }

  /* ---------- r6: Passwort-Stärke (nur Anzeige + Mindestlänge 12; Hauptprozess prüft die Länge zusätzlich) ---------- */
  var MIN_PW = 12
  function pwStrength (pw) {
    pw = String(pw == null ? '' : pw)
    var chars = Array.from(pw)
    var len = chars.length
    if (!len) return { score: 0, ok: false, len: 0, tooShort: true }
    var classes = (/[a-z]/.test(pw) ? 1 : 0) + (/[A-Z]/.test(pw) ? 1 : 0) + (/\d/.test(pw) ? 1 : 0) + (/[^A-Za-z0-9]/.test(pw) ? 1 : 0)
    var unique = new Set(chars).size
    var score = 0
    if (len >= MIN_PW) score = 1
    if (len >= 14 && classes >= 2) score = 2
    if ((len >= 16 && classes >= 3) || len >= 24) score = 3
    if (len >= 20 && classes >= 3 && unique >= 12) score = 4
    if (/(password|passwort|12345|qwert|abcde|kallubi|letmein|wallet|bitcoin|iloveyou)/i.test(pw)) score = Math.min(score, 1)
    if (unique <= 4) score = 0 // z. B. „aaaaaaaaaaaa“
    return { score: len < MIN_PW ? 0 : score, ok: len >= MIN_PW && score >= 1, len: len, tooShort: len < MIN_PW }
  }
  /** Adresse in 4er-Gruppen (gegen Adress-Vertauschung: Anfang und Ende werden hervorgehoben) */
  function addrGroups (a) {
    var s = String(a == null ? '' : a)
    var out = []
    for (var i = 0; i < s.length; i += 4) out.push(s.slice(i, i + 4))
    return out
  }

  /* Node-Status für Seitenleiste/Statuszeile: fehlende Höhe nie als „#undefined“ zeigen */
  function isNat (n) {
    return typeof n === 'number' && isFinite(n) && n >= 0 && Math.floor(n) === n
  }
  function nodeStatusView (st) {
    if (!st || st.available !== true) return { kind: 'offline' }
    if (st.synced === true) {
      if (!isNat(st.blocks)) return { kind: 'checking' }
      return { kind: 'synced', blocks: st.blocks }
    }
    var p = null
    if (typeof st.progress === 'number' && isFinite(st.progress)) {
      p = Math.max(0, Math.min(100, Math.floor(st.progress * 100)))
    }
    return { kind: 'syncing', percent: p }
  }
  /** labels: { offline, synced, checking, nodeLbl, nodeSyncing: fn(percentOrEllipsis), formatBlocks?: fn(n) } */
  function nodeStatusLines (st, labels) {
    var v = nodeStatusView(st)
    var text, level, ok = false, side, bar, short
    var lbl = labels.nodeLbl
    if (v.kind === 'offline') {
      text = labels.offline; level = 'bad'
      short = lbl + ' · ' + text
    } else if (v.kind === 'checking') {
      text = labels.checking; level = 'warn'
      short = lbl + ' · ' + text
    } else if (v.kind === 'synced') {
      var blocksTxt = labels.formatBlocks ? labels.formatBlocks(v.blocks) : String(v.blocks)
      text = '#' + blocksTxt + ' ' + labels.synced; level = 'ok'; ok = true
      short = lbl + ' · ' + blocksTxt
    } else if (v.percent == null) {
      // Fortschritt ohne konkrete Zahl: nicht „(… %)“, sondern „wird geprüft…“ wie bei fehlender Blockhöhe
      text = labels.checking; level = 'warn'
      short = lbl + ' · ' + text
    } else {
      var p = String(v.percent)
      text = labels.nodeSyncing(p); level = 'warn'
      short = lbl + ' · ' + p + ' %'
    }
    side = short; bar = short
    return { kind: v.kind, text: text, level: level, ok: ok, side: side, bar: bar, short: short }
  }

  /* UI-Fix 2.12.: Tresor – eigenes Datum „TT.MM.JJJJ“ oder „JJJJ-MM-TT“ + Uhrzeit „HH:MM“ (leer = 12:00, gleich wie Android parseDateTimeInput) → Unix-Sekunden oder null */
  function parseDateTime (dateText, timeText) {
    var t = String(dateText == null ? '' : dateText).trim()
    var iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t), de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t)
    if (!iso && !de) return null
    var y = Number(iso ? iso[1] : de[3]), mo = Number(iso ? iso[2] : de[2]), d = Number(iso ? iso[3] : de[1])
    var h = 12, mi = 0
    var tt = String(timeText == null ? '' : timeText).trim()
    if (tt) {
      var m = /^(\d{1,2})[:.](\d{2})$/.exec(tt)
      if (!m) return null
      h = Number(m[1]); mi = Number(m[2])
      if (h > 23 || mi > 59) return null
    }
    var dt = new Date(y, mo - 1, d, h, mi, 0, 0)
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null
    return Math.floor(dt.getTime() / 1000)
  }

  /* R3 (Punkt 10, gleich wie Android amountInput.ts limitAmountInput): Betrag schon beim Tippen begrenzen.
     BSV höchstens 8, USD/EUR höchstens 2 Nachkommastellen, sats nur ganze Zahlen; Leerzeichen fallen weg; führende Nullen weg;
     zweiter Trenner beim Tippen ignoriert, eingefügt mehrdeutig → bleibt stehen, Prüfung meldet den Fehler. */
  function maxDecimals (unit) { return unit === 'sats' ? 0 : unit === 'bsv' ? 8 : 2 }
  // typed: true = getippt, false = eingefügt, undefined = aus der Längenänderung schätzen (Android: onChangeText kennt keinen Eingabetyp)
  function limitAmountInput (raw, max, prev, dot, typed) {
    prev = String(prev == null ? '' : prev)
    var s = String(raw == null ? '' : raw).replace(/[\s\u00a0\u202f]/g, '').replace(/[^\d.,]/g, '').slice(0, 40)
    var seps = (s.match(/[.,]/g) || []).length
    if (typed !== true && typed !== false) typed = s.length - prev.length <= 1
    if (seps > 1) return typed ? prev : s.slice(0, 22)
    var i = s.search(/[.,]/)
    var whole = i < 0 ? s : s.slice(0, i)
    whole = whole.replace(/^0+(?=\d)/, '').slice(0, 16)
    if (i < 0) return whole
    if (max <= 0) return typed ? (prev || whole) : s.slice(0, 22)
    if (whole === '') whole = '0'
    return whole + (dot ? '.' : s[i]) + s.slice(i + 1).slice(0, max)
  }
  /* Prüfer A5: Fiat-Anzeige gleich wie Android fiat.ts formatFiat. DE „1.234,56 €“, EN „$1,234.56“;
     unter 1 Cent 4 Nachkommastellen (z. B. „0,0034 €“ / „$0.0034“), unter 0,0001 „< 0,0001 €“. */
  function formatFiat (amount, currency, lang) {
    amount = Number(amount)
    if (!isFinite(amount)) return '—'
    var k = langKey(lang)
    var de = k !== 'en' && decSep(k) === ','
    var abs = Math.abs(amount)
    var dec = abs > 0 && abs < 0.01 ? 4 : 2
    var parts = abs.toFixed(dec).split('.')
    var grp
    try { grp = Number(parts[0]).toLocaleString(numLocale(k), { numberingSystem: 'latn', maximumFractionDigits: 0 }) } catch (e) { grp = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, de ? '.' : ',') }
    if (!/^\d+$/.test(parts[0])) grp = parts[0]
    var body = grp + decSep(k) + parts[1]
    var sign = amount < 0 ? '\u2212' : ''
    var tiny = abs > 0 && abs < 0.0001
    var less = tiny ? '< ' : ''
    var shown = tiny ? '0' + decSep(k) + '0001' : body
    return currency === 'EUR' ? sign + less + shown + ' €' : sign + less + '$' + shown
  }
  /* Launch-Fix 9.12.2026 (Kallubi-OK): Hinweis bei auffaellig hoher Gebuehr – GLEICHE Schwellen wie Android feeHelper.feeWarning:
       blocked  : Gebuehr ueber der harten Obergrenze (MAX_FEE_SATS = 10000, steht in wallet-config.cjs; dort bricht das Senden ohnehin ab)
       veryHigh : > 1 % des Betrags UND > 1000 sats
       high     : > 5 % des Betrags UND > 200 sats (bei kleinen Betraegen ist eine hohe Quote wegen der Mindestgebuehr normal)
     Nur ein Hinweis (kein Zusatz-Klick), genau wie Android. Aendert keine Gebuehr und keinen Sendeweg. */
  var FEE_WARN_MAX_FEE_SATS = 10000
  function feeWarning (feeSats, amountSats) {
    feeSats = Number(feeSats); amountSats = Number(amountSats)
    if (!isFinite(feeSats) || feeSats > FEE_WARN_MAX_FEE_SATS) return 'blocked'
    if (amountSats > 0) {
      var pct = (feeSats / amountSats) * 100
      if (pct > 1 && feeSats > 1000) return 'veryHigh'
      if (pct > 5 && feeSats > 200) return 'high'
    }
    return 'none'
  }
  /* Texte 1:1 aus Android (src/i18n/r4.ts fhWarnHigh / fhWarnVeryHigh / fhBlocked) */
  var FEE_WARN_TEXT = {
    de: { high: 'Die Gebühr ist im Verhältnis zum Betrag auffällig hoch. Prüfe sie, bevor du sendest.', veryHigh: 'Achtung: Die Gebühr ist sehr hoch im Verhältnis zum Betrag. Prüfe genau, ob das stimmt.', blocked: 'Gebühr über der Sicherheitsgrenze ({max} sats) – Senden wird blockiert.' },
    en: { high: 'The fee is unusually high compared with the amount. Check it before you send.', veryHigh: 'Warning: the fee is very high compared with the amount. Check carefully that this is right.', blocked: 'Fee is above the safety limit ({max} sats) – sending will be blocked.' }
  }
  function feeWarningText (kind, lang) {
    var xl = String(lang)
    if (typeof KL !== 'undefined' && KL && KL.isExtra(xl)) {
      var xt = KL.get(xl, 'feeWarn.' + kind)
      if (typeof xt === 'string') return xt.replace('{max}', String(FEE_WARN_MAX_FEE_SATS))
    }
    var t = FEE_WARN_TEXT[String(lang).toLowerCase() === 'de' ? 'de' : 'en'][kind]
    return t ? t.replace('{max}', String(FEE_WARN_MAX_FEE_SATS)) : ''
  }
  /* 1.0.5: Link zur Transaktion im Browser. Mainnet: Kallubi Explorer (wie Android), Testnet: oeffentlicher Test-Explorer. Nur 64 Hex-Zeichen werden uebernommen. */
  function txUrl (network, txid) {
    var id = /^[0-9a-fA-F]{64}$/.test(String(txid == null ? '' : txid)) ? String(txid).toLowerCase() : ''
    if (network === 'main') return id ? 'https://kallubi-bsv-explorer.de/?tx=' + id : 'https://kallubi-bsv-explorer.de/'
    return id ? 'https://test.whatsonchain.com/tx/' + id : 'https://test.whatsonchain.com/'
  }
  var api = { numLocale: numLocale, dateLocale: dateLocale, splitAmountText: splitAmountText, amountMachine: amountMachine, txUrl: txUrl, feeWarning: feeWarning, feeWarningText: feeWarningText, FEE_WARN_MAX_FEE_SATS: FEE_WARN_MAX_FEE_SATS, formatFiat: formatFiat, maxDecimals: maxDecimals, limitAmountInput: limitAmountInput, parseDateTime: parseDateTime, foreignCoin: foreignCoin, COIN_LABEL: COIN_LABEL, addressProblem: addressProblem, addressErrorCode: addressErrorCode, MIN_FIAT_RATE: MIN_FIAT_RATE, MAX_FIAT_RATE: MAX_FIAT_RATE, usableRate: usableRate, MIN_PW: MIN_PW, pwStrength: pwStrength, addrGroups: addrGroups, sha256: sha256, isValidAddress: isValidAddress, parseAmount: parseAmount, parseSendAmount: parseSendAmount, MIN_SEND_SATS: MIN_SEND_SATS, MAX_FIAT_RATE_AGE_MS: MAX_FIAT_RATE_AGE_MS, amountInputText: amountInputText, AMOUNT_UNITS: AMOUNT_UNITS, DEFAULT_SEND_UNIT: DEFAULT_SEND_UNIT, SEND_UNIT_KEY: SEND_UNIT_KEY, isAmountUnit: isAmountUnit, parseSavedSendUnit: parseSavedSendUnit, formatSats: formatSats, formatBsv: formatBsv, formatNum: formatNum, parsePaymentUri: parsePaymentUri, cleanText: cleanText, MAX_QR_CHARS: MAX_QR_CHARS, nodeStatusView: nodeStatusView, nodeStatusLines: nodeStatusLines }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.KH = api
})(typeof window !== 'undefined' ? window : this)
