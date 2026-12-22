'use strict'
/**
 * r6 (Festung): kleine, ohne Electron testbare Schutz-Bausteine für den Hauptprozess.
 *  - createLockout: Sperre nach Fehlversuchen (Entsperren, Senden, Seed zeigen, Löschen)
 *  - isSecretLike: erkennt Seed-Wörter / WIF / 64-stelligen Hex-Schlüssel (darf NIE in die Zwischenablage)
 *  - verifySendPassword: Passwort-Prüfung vor JEDEM Senden/Signieren (wie Android „ReAuth“)
 */
const bip39 = require('bip39')
const crypto = require('crypto')
const { PrivateKey } = require('@bsv/sdk')

/**
 * r6 (Runde 2, wie Android unlockThrottle): Bremse für falsche Passwort-Eingaben – dauerhaft (überlebt Neustart), fail-closed.
 *  - 4 freie Fehlversuche, danach 30 s Wartezeit, die sich je weiterem Fehlversuch verdoppelt (max. 1 h).
 *  - Der Versuch wird VOR der Prüfung gezählt und bei Erfolg auf 0 gesetzt (Abbruch/Absturz mitten in der Prüfung = kein Gratis-Versuch).
 *  - Zustand je Schlüssel in einer eigenen Datei (dir/<hash>.json, Rechte 0600, atomar). Nicht lesbar/kaputt = Wartezeit (und wird so festgeschrieben);
 *    nicht schreibbar = Passwort-Prüfung wird verweigert.
 *  Ohne `dir` (nur Tests) im Speicher. Ehrlich: wer die Datei löschen kann, kann auch die Wallet-Datei kopieren und offline raten –
 *  die Bremse schützt gegen Ausprobieren an der laufenden App, ersetzt kein starkes Passwort.
 */
const FREE_TRIES = 4
const BASE_DELAY_MS = 30 * 1000
const MAX_DELAY_MS = 60 * 60 * 1000
function delayForFailures(n) {
  if (!(n > FREE_TRIES)) return 0
  return Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, n - FREE_TRIES - 1))
}

function createLockout(opts) {
  const dir = opts && opts.dir
  const now = (opts && opts.now) || Date.now
  const fs = require('fs')
  const pathMod = require('path')
  const mem = {}
  const fileOf = function (id) { return pathMod.join(dir, crypto.createHash('sha256').update(String(id)).digest('hex').slice(0, 40) + '.json') }
  function write(id, st) {
    if (!dir) { mem[id] = st; return }
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
      const f = fileOf(id)
      const tmp = f + '.tmp'
      const fd = fs.openSync(tmp, 'w', 0o600)
      try { fs.writeSync(fd, JSON.stringify(st)); try { fs.fsyncSync(fd) } catch (e) { /* egal */ } } finally { fs.closeSync(fd) }
      fs.renameSync(tmp, f)
    } catch (e) { const x = new Error('LOCKOUT_UNWRITABLE'); x.code = 'LOCKOUT_UNWRITABLE'; throw x }
  }
  function clear(id) {
    if (!dir) { delete mem[id]; return }
    try { fs.unlinkSync(fileOf(id)) } catch (e) { if (!e || e.code !== 'ENOENT') { try { write(id, { n: 0, last: 0 }) } catch (x) { /* nächster Fehlversuch zählt weiter */ } } }
  }
  function read(id) {
    const t = now()
    if (!dir) return mem[id] || { n: 0, last: 0 }
    let raw
    try { raw = fs.readFileSync(fileOf(id), 'utf8') } catch (e) {
      if (e && e.code === 'ENOENT') return { n: 0, last: 0 }
      raw = null // nicht lesbar → wie kaputt
    }
    try {
      const j = JSON.parse(raw)
      if (Number.isInteger(j.n) && j.n >= 0 && Number.isFinite(j.last)) return { n: j.n, last: Math.min(j.last, t) }
    } catch (e) { /* unten */ }
    const st = { n: FREE_TRIES + 1, last: t } // kaputt/unlesbar: fail-closed – Wartezeit, und sie wird festgeschrieben (sonst gäbe es sie nie ab)
    write(id, st)
    return st
  }
  function waitMs(st) { return Math.max(0, st.last + delayForFailures(st.n) - now()) }
  function tooMany(st) {
    const e = new Error('Too many tries — wait ' + Math.ceil(waitMs(st) / 1000) + 's')
    e.code = 'TOO_MANY_TRIES'
    return e
  }
  return {
    check: function (id) {
      const w = waitMs(read(id))
      if (w > 0) throw new Error('Locked ' + Math.ceil(w / 1000) + 's')
    },
    ok: function (id) { clear(id) },
    waitMs: function (id) { return waitMs(read(id)) },
    // Mit Bremse ausführen: Versuch zählt VOR der Prüfung; Erfolg setzt zurück. Jeder Fehler der Prüfung bleibt ein gezählter Versuch.
    run: function (id, fn) {
      const st = read(id)
      const w = waitMs(st)
      if (w > 0) throw new Error('Locked ' + Math.ceil(w / 1000) + 's')
      const next = { n: st.n + 1, last: now() }
      write(id, next)
      let r
      try { r = fn() } catch (e) {
        if (delayForFailures(next.n) > 0 && /Wrong password/.test(String(e && e.message))) throw tooMany(next)
        throw e
      }
      clear(id)
      return r
    }
  }
}

/** true, wenn der Text wie ein Geheimnis aussieht (Seed mit gültiger Prüfsumme, WIF, 64 Hex). */
/**
 * r21 (Wiederherstellungs-Prüfung 29.11.): Seed-Listen, wie man sie oft notiert („1. wort 2. wort …“, „wort, wort, …“,
 * eine Zeile je Wort mit Nummer) wurden NICHT als Geheimnis erkannt → blieben nach dem Import in der Zwischenablage.
 * Gleiche Regel wie Android secretLike.ts seedWordsOf().
 */
function seedWordsOf(t) {
  return String(t).toLowerCase().replace(/[0-9]+[.):]?/g, ' ').replace(/[,;:\-–•*]+/g, ' ').trim().split(/\s+/).filter(Boolean)
}
function isSeedWords(words) {
  if ([12, 15, 18, 21, 24].indexOf(words.length) >= 0) {
    try { if (bip39.validateMnemonic(words.join(' '))) return true } catch (e) { /* weiter */ }
  }
  // 11 von 12 gültigen Wörtern (angefangene Eingabe) ebenfalls blocken: alle Wörter in der Liste → Seed-Kandidat
  if (words.length >= 11 && words.every(function (w) { return bip39.wordlists.english.indexOf(w) >= 0 })) return true
  // Vollprüfung 30.11. (V-01): Seed mit Tippfehler (z. B. 11 richtige + 1 falsches Wort) ist fast der ganze Seed → auch als Geheimnis
  // behandeln. Regel (gleich wie Android secretLike.ts): 11–25 Wörter aus Buchstaben (3–8 lang), höchstens 2 nicht in der Wortliste.
  if (words.length >= 11 && words.length <= 25 && words.every(function (w) { return /^[a-z]{3,8}$/.test(w) })) {
    const unknown = words.filter(function (w) { return bip39.wordlists.english.indexOf(w) < 0 }).length
    if (unknown <= 2) return true
  }
  return false
}
function isSecretLike(text) {
  const t = String(text == null ? '' : text).trim()
  if (!t) return false
  if (/^[0-9a-fA-F]{64}$/.test(t)) return true
  if (/^[xtyz]prv[1-9A-HJ-NP-Za-km-z]{100,112}$/.test(t)) return true // r10: erweiterter privater Schlüssel (BIP32)
  if (isSeedWords(t.toLowerCase().split(/\s+/))) return true
  if (isSeedWords(seedWordsOf(t))) return true // r21: nummerierte / mit Kommas getrennte Liste
  if (/^[5KLc9][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(t)) {
    try { PrivateKey.fromWif(t); return true } catch (e) { /* kein WIF */ }
  }
  return false
}

/**
 * Passwort der geöffneten Wallet prüfen (entschlüsselt die Wallet-Datei wirklich).
 * Wirft 'PASSWORD_MISSING' bzw. 'Wrong password'; zählt Fehlversuche in `lockout` (Schlüssel „send:<id>“).
 */
/** Ein gemeinsamer Zähler je Wallet für ALLE Passwort-Wege (Entsperren, Senden, Seed zeigen, Export, Passwort ändern, Löschen). */
function pwKey(id, network) { return 'pw:' + (network === 'main' ? 'main' : 'test') + ':' + id }

function verifySendPassword(store, lockout, sess, password) {
  if (!sess || !sess.id) throw new Error('Locked')
  if (typeof password !== 'string' || !password) throw new Error('PASSWORD_MISSING')
  return lockout.run(pwKey(sess.id, sess.network), function () {
    store.verifyPassword(sess.id, password, sess.network)
    return true
  })
}

/**
 * Best-Effort: Geheimnisse im Session-Objekt kappen. Der Schlüssel (BigNumber-Wörter) wird mit Nullen überschrieben;
 * JS-Strings (Seed) sind unveränderlich → nur die Referenzen werden entfernt (GC räumt später auf). Ehrlich: kein Garantieversprechen.
 */
/**
 * r10 (Sicherheitsrunde 5): Fund – @bsv/sdk 1.10.4 speichert den Schlüssel in `PrivateKey._magnitude` als BigInt (unveränderlich), nicht als Array.
 * Das frühere `Array.isArray(_magnitude) → fill(0)` lief deshalb nie (stilles Nichtstun). Jetzt: Array (ältere SDKs) wird überschrieben,
 * ein BigInt-Wert wird im Objekt durch 0n ersetzt – jede noch gehaltene Referenz auf dieses Schlüsselobjekt ist danach wertlos.
 * Ehrlich: der alte BigInt selbst bleibt bis zur Speicherbereinigung im Heap (JS kann das nicht überschreiben).
 */
function wipePrivateKey(k) {
  if (!k || typeof k !== 'object') return false
  let done = false
  try {
    if (Array.isArray(k._magnitude)) { k._magnitude.fill(0); done = true }
    else if (typeof k._magnitude === 'bigint') { k._magnitude = 0n; done = true }
    if (Array.isArray(k.words)) { k.words.fill(0); done = true } // sehr alte SDK-Form
  } catch (e) { /* eingefroren o. Ä. – egal */ }
  return done
}

function wipeSession(s) {
  if (!s || typeof s !== 'object') return
  wipePrivateKey(s.priv)
  const arrays = { hd: null, hdAddresses: [] }
  Object.keys(arrays).forEach(function (k) {
    try {
      const v = s[k]
      if (v && Array.isArray(v.addresses)) v.addresses.forEach(function (r) { if (r) r.wif = '' })
      if (Array.isArray(v)) v.forEach(function (r) { if (r) r.wif = '' })
      s[k] = arrays[k]
    } catch (e) { /* egal */ }
  })
  ;['mnemonic', 'passphrase'].forEach(function (k) { try { s[k] = '' } catch (e) { /* egal */ } })
  try { if (Buffer.isBuffer(s.dataKey)) s.dataKey.fill(0); s.dataKey = null } catch (e) { /* egal */ } // r7
  try { s.priv = null } catch (e) { /* egal */ }
}

/** Nur diese Seiten dürfen im System-Browser geöffnet werden (Explorer, ChangeNOW-Status, eigenes Repository). */
function isAllowedExternal(url) {
  try {
    const u = new URL(String(url || ''))
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
    const h = u.hostname.toLowerCase()
    if (h === 'x.com') return u.pathname === '/KallubiBSV' // r7: Support-Link („Auf X schreiben“), nur dieses Profil
    if (h === 'github.com') return u.pathname === '/Kallubi/kallubi-wallet-desktop' || u.pathname.indexOf('/Kallubi/kallubi-wallet-desktop/') === 0
    // r10/1.0.5: Test-Explorer nur für Transaktionsseiten (Mainnet geht über den Kallubi Explorer) (/tx/<64 Hex>), Explorer: ?tx= nur mit gültiger txid – kein beliebiger Pfad/Parameter
    if (h === 'test.whatsonchain.com') return /^\/tx\/[0-9a-fA-F]{64}$/.test(u.pathname) && !u.search && !u.hash
    if (h === 'kallubi-bsv-explorer.de' || h.endsWith('.kallubi-bsv-explorer.de')) {
      const tx = u.searchParams.get('tx')
      return tx == null || /^[0-9a-fA-F]{64}$/.test(tx)
    }
    return h === 'changenow.io'
  } catch (e) { return false }
}

/** Was das Fenster laden darf: nur Dateien der App (file:// im App-Ordner) plus data:/blob: (QR-Bilder). Alles andere wird blockiert. */
function isAllowedRequest(url, appDir, packaged) {
  const path = require('path')
  const u = String(url || '')
  if (/^(data:|blob:|about:)/i.test(u)) return true
  if (/^devtools:/i.test(u)) return !packaged
  // Chromium-interne Schemata braucht der Renderer zum Start; kein HTTP(S) nach draußen.
  if (/^(chrome|chrome-untrusted|chrome-error|chrome-extension):/i.test(u)) return true
  if (!/^file:/i.test(u)) return false
  try {
    const p = path.resolve(require('url').fileURLToPath(u))
    const root = path.resolve(appDir)
    return p === root || p.startsWith(root + path.sep)
  } catch (e) { return false }
}

/**
 * r6 (Runde 2, wie Android R3-11): Datei schreiben, ZURÜCKLESEN und exakt vergleichen. Bei Abweichung oder Schreibfehler wird die
 * (möglicherweise abgeschnittene) Datei gelöscht und ein Fehler geworfen – eine kaputte Sicherung darf nie als „gespeichert“ gelten.
 */
function writeFileVerified(file, text) {
  const fs = require('fs')
  let fd = null
  try {
    fd = fs.openSync(file, 'w', 0o600)
    fs.writeSync(fd, text)
    try { fs.fsyncSync(fd) } catch (e) { /* manche Dateisysteme */ }
    fs.closeSync(fd); fd = null
    try { fs.chmodSync(file, 0o600) } catch (e) { /* Windows */ }
    if (fs.readFileSync(file, 'utf8') !== text) throw new Error('SAVE_VERIFY_FAILED')
  } catch (e) {
    try { if (fd != null) fs.closeSync(fd) } catch (x) { /* egal */ }
    try { fs.unlinkSync(file) } catch (x) { /* egal */ }
    throw new Error('SAVE_VERIFY_FAILED')
  }
}

/** r10: Start-Argumente, mit denen sich ein Debugger/Fernsteuerung an das Fenster hängen ließe (Seed/Passwort mitlesbar). `--no-sandbox` o. Ä. bleibt erlaubt. */
function hasDebugSwitch(argv) {
  // R7: Chromium akzeptiert Schalter mit „--“, „-“ UND (Windows) „/“. Die Prüfung kannte nur „--“ – „-remote-debugging-port=…“ umging sie (gemessen).
  return (Array.isArray(argv) ? argv : []).some(function (a) {
    return /^(--?|\/)(remote-debugging-(port|pipe|address)|remote-allow-origins|inspect(-brk|-port|-publish-uid)?(=|$)|debug(-brk|-port)?(=|$)|enable-(node-)?inspector)/i.test(String(a))
  })
}

/** R7: Namen, die Electron/Chromium als Debug-Schalter kennt – zusätzlich zur Argv-Prüfung über den echten Parser (app.commandLine.hasSwitch) abfragen. */
const DEBUG_SWITCH_NAMES = ['remote-debugging-port', 'remote-debugging-pipe', 'remote-debugging-address', 'remote-allow-origins', 'inspect', 'inspect-brk', 'inspect-port', 'inspect-publish-uid', 'debug', 'debug-brk', 'debug-port', 'enable-inspector', 'enable-node-inspector']

function randomId() { return crypto.randomBytes(16).toString('hex') }

/**
 * RC2 (N4, 1.12.2026): Umgebungsvariablen, mit denen fremde Zertifikate der Wallet-Verbindung untergeschoben werden könnten
 * (Node-fetch im Hauptprozess). NODE_TLS_REJECT_UNAUTHORIZED=0 schaltet die Zertifikatsprüfung ab, NODE_EXTRA_CA_CERTS fügt
 * eigene Stammzertifikate hinzu. Ist eine gesetzt, startet die Wallet nicht (mit klarer Meldung). „1“ (Standard) ist erlaubt.
 */
const UNSAFE_ENV_NAMES = ['NODE_TLS_REJECT_UNAUTHORIZED', 'NODE_EXTRA_CA_CERTS', 'NODE_USE_SYSTEM_CA']
function unsafeNetEnv (env, packaged) {
  const e = env || {}
  const out = []
  if (e.NODE_TLS_REJECT_UNAUTHORIZED != null && String(e.NODE_TLS_REJECT_UNAUTHORIZED) !== '1') out.push('NODE_TLS_REJECT_UNAUTHORIZED')
  if (e.NODE_EXTRA_CA_CERTS != null && String(e.NODE_EXTRA_CA_CERTS) !== '') out.push('NODE_EXTRA_CA_CERTS')
  // 8.12.2026 (OK, Prüfung M1): NODE_USE_SYSTEM_CA=1 lässt Node trotz Fuses zusätzlich dem Zertifikatsspeicher des Systems
  // trauen (auch nachinstallierten). Nur im GEPACKTEN Programm prüfen: Electron setzt die Variable beim Start aus dem Quellcode/Test selbst auf „1“.
  if (packaged === true && e.NODE_USE_SYSTEM_CA != null && String(e.NODE_USE_SYSTEM_CA) !== '' && String(e.NODE_USE_SYSTEM_CA) !== '0') out.push('NODE_USE_SYSTEM_CA')
  return out
}
/** Meldetext (DE/EN) für den Start-Abbruch wegen unsicherer Umgebungsvariablen. */
function unsafeNetEnvText (names, de) {
  const n = names.join(', ')
  // i18n-105: de may also be a language code of an additional language
  if (typeof de === 'string' && de !== 'de') {
    try {
      const KL = require('./locales/langs.js')
      if (KL.isExtra(de)) return { title: KL.pick(de, 'startup.title', 'Kallubi Wallet startet nicht', 'Kallubi Wallet will not start'), body: KL.pick(de, 'startup.body', '', 'The environment variable {vars} is set. It could let foreign certificates read or change the wallet connection. Please remove the variable and start Kallubi again.').split('{vars}').join(n) }
    } catch (e) { /* fall back to English */ }
    de = false
  }
  return de
    ? { title: 'Kallubi Wallet startet nicht', body: 'Die Umgebungsvariable ' + n + ' ist gesetzt. Damit könnten fremde Zertifikate die Verbindung der Wallet mitlesen oder verändern. Bitte die Variable entfernen und Kallubi neu starten.' }
    : { title: 'Kallubi Wallet will not start', body: 'The environment variable ' + n + ' is set. It could let foreign certificates read or change the wallet connection. Please remove the variable and start Kallubi again.' }
}

module.exports = { UNSAFE_ENV_NAMES, unsafeNetEnv, unsafeNetEnvText, DEBUG_SWITCH_NAMES, hasDebugSwitch, wipePrivateKey, writeFileVerified, pwKey, delayForFailures, FREE_TRIES, isAllowedExternal, isAllowedRequest, createLockout, isSecretLike, verifySendPassword, wipeSession, randomId }
