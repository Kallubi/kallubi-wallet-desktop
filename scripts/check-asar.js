#!/usr/bin/env node
'use strict'
/**
 * Kallubi Paket-Prüfung (ohne Abhängigkeiten, ohne Netzwerk): prüft den INHALT einer fertigen app.asar.
 *
 *   node scripts/check-asar.js <app.asar> [--package package.json]
 *   node scripts/check-asar.js --dir <unpacked-app-dir>         (Ordner statt asar, z. B. dist/linux-unpacked/resources/app)
 *
 * Der Build bricht ab (Exit 1; Aufruf aus scripts/after-pack.cjs), wenn
 *  1. eine Datei im Paket steht, die NICHT auf der Positivliste (package.json → build.files) steht
 *     (node_modules = nur Produktions-Abhängigkeiten, die electron-builder selbst hinzufügt),
 *  2. zusätzlich ein verbotener Name vorkommt: *.enc*, *seed* (außer wallet-seedcheck.cjs), wallet*.json, .env*,
 *     Schlüssel-/Keystore-Dateien, *.bak*, *.mjs, step*, apply-sweep*, test-core*, Tests/Skripte/Screens,
 *  3. der INHALT verdächtig ist: verschlüsselter Wallet-Blob (salt+iv+tag, auch unter fremdem Namen), WIF-Schlüssel, PEM-Schlüssel,
 *  4. hd-boot.js (wird von index.html geladen und ist erlaubt) mehr kann als die kleine Anzeige-Hilfe von 1.0.4
 *     (kein Netz, kein Timer, kein Schlüssel; die alte Entwickler-Fassung aus 1.0.3 fällt hier durch).
 * Gibt nie Dateiinhalte aus, nur Pfade und Regelnamen.
 */
const fs = require('fs')
const path = require('path')

// ---------- asar lesen (eigener, kleiner Parser: getrennt vom Werkzeug, das die Datei gebaut hat) ----------
function readAsarHeader (buf) {
  if (buf.length < 16 || buf.readUInt32LE(0) !== 4) throw new Error('keine gültige asar-Datei')
  const jsonLen = buf.readUInt32LE(12)
  const json = buf.toString('utf8', 16, 16 + jsonLen)
  return { header: JSON.parse(json), dataStart: 8 + buf.readUInt32LE(4) }
}
function flatten (node, prefix, out) {
  for (const name of Object.keys(node.files || {})) {
    const e = node.files[name]
    const p = prefix + '/' + name
    if (e.files) { out.push({ path: p, dir: true }); flatten(e, p, out) } else out.push({ path: p, dir: false, size: Number(e.size), offset: Number(e.offset || 0), unpacked: !!e.unpacked, link: e.link })
  }
  return out
}
function listAsar (asarPath) {
  // nur den Kopf lesen (die Datei ist groß)
  const fd = fs.openSync(asarPath, 'r')
  try {
    const head = Buffer.alloc(16)
    fs.readSync(fd, head, 0, 16, 0)
    if (head.readUInt32LE(0) !== 4) throw new Error('keine gültige asar-Datei')
    const jsonLen = head.readUInt32LE(12)
    const full = Buffer.alloc(16 + jsonLen)
    fs.readSync(fd, full, 0, full.length, 0)
    const { header, dataStart } = readAsarHeader(full)
    const entries = flatten(header, '', [])
    return {
      entries,
      read (e) {
        const b = Buffer.alloc(e.size)
        fs.readSync(fd, b, 0, e.size, dataStart + e.offset)
        return b
      },
      close () { fs.closeSync(fd) }
    }
  } catch (err) { fs.closeSync(fd); throw err }
}
function listDir (dir) {
  const entries = []
  ;(function walk (d, prefix) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = prefix + '/' + e.name
      if (e.isDirectory()) { entries.push({ path: p, dir: true }); walk(path.join(d, e.name), p) } else entries.push({ path: p, dir: false, size: fs.statSync(path.join(d, e.name)).size, fsPath: path.join(d, e.name) })
    }
  })(dir, '')
  return { entries, read (e) { return fs.readFileSync(e.fsPath) }, close () {} }
}

// ---------- Regeln ----------
// Name-Regeln außerhalb von node_modules (Geheimnisse und Entwickler-Reste)
const NAME_RULES = [
  [/\.enc(\.|$)/i, 'verschlüsselte Wallet-Datei (*.enc*)'],
  [/(^|\/)wallet[^/]*\.json[^/]*$/i, 'wallet*.json'],
  [/seed/i, 'Name enthält "seed"'],
  [/(^|\/)\.env(\.|$)/i, '.env'],
  [/\.(pem|key|p12|pfx|jks|keystore|ppk|wif|mnemonic|asc|gpg)$/i, 'Schlüssel-/Keystore-Datei'],
  [/(^|\/)(id_rsa|id_ed25519)/i, 'SSH-Schlüssel'],
  [/\.bak([-._][^/]*)?$/i, 'Sicherungskopie (*.bak*)'],
  [/\.(mjs|sh|py|bat|ps1|orig|rej|swp|log)$/i, 'Entwickler-Skript/Rest'],
  [/(^|\/)(step\d|test-core|apply-sweep|testnet-wallet|timelocks|wallets-index)/i, 'Entwickler-Skript/Testdaten'],
  [/^\/(tests?|scripts|security|screens[^/]*|docs|dist|out|\.git|\.github)(\/|$)/i, 'Ordner, der nicht ins Paket gehört'],
  [/^\/wallets(\/|$)/i, 'wallets/-Ordner']
]
// Ausnahmen für die Name-Regeln (genau dieser Pfad, nichts anderes)
const NAME_EXCEPTIONS = new Set(['/wallet-seedcheck.cjs'])
// node_modules: nur echte Geheimnis-Muster (Bibliotheken heißen legitim z. B. Mnemonic.js, __tests, wallet/)
const NODE_MODULES_RULES = [
  [/\.enc\.json/i, 'verschlüsselte Wallet-Datei'],
  [/seed-neu/i, 'seed-neu'],
  [/(^|\/)wallet\.enc/i, 'wallet.enc*'],
  [/(^|\/)\.env(\.|$)/i, '.env'],
  [/(^|\/)(id_rsa|id_ed25519)/i, 'SSH-Schlüssel'],
  [/\.(jks|keystore|p12|pfx|wif|mnemonic)$/i, 'Schlüssel-/Keystore-Datei'],
  // 28.11.2026: Quell-/Testdateien von Bibliotheken (enthalten z. B. BIP39-Testvektoren) gehören nicht ins Paket
  [/\/node_modules\/@bsv\/sdk\/src(\/|$)/, 'Quellcode der BSV-Bibliothek (src)'],
  // Nur Jest-Ordner __tests__ – NICHT __tests: @bsv/sdk lädt dist/*/auth/certificates/__tests/CompletedProtoWallet.js zur Laufzeit
  [/\/__tests__(\/|$)/, 'Test-Ordner einer Bibliothek'],
  [/\.test\.[cm]?[jt]sx?$/i, 'Test-Datei einer Bibliothek'],
  [/\.vectors\.[cm]?[jt]s$/i, 'Testvektor-Datei einer Bibliothek']
]
// 28.11.2026: Einzige erlaubte Art von Muster in build.files: AUSSCHLÜSSE innerhalb von node_modules
// (z. B. "!**/node_modules/@bsv/sdk/src/**"). Sie können nur Dateien entfernen, nie welche hinzufügen.
const NM_EXCLUDE_RE = /^!\*\*\/node_modules\/[A-Za-z0-9@._\-\/*{},]+$/
const WIF_RE = /\b[5KLc][1-9A-HJ-NP-Za-km-z]{50,51}\b/
const PEM_RE = /-----BEGIN [A-Z ]*PRIVATE KEY-----/
const XPRV_RE = /\bxprv[1-9A-HJ-NP-Za-km-z]{100,}\b/
const TEXT_EXT = /\.(js|cjs|mjs|json|html|css|txt|md|yml|yaml)$/i
const MAX_SCAN = 4 * 1024 * 1024

function isEncryptedBlob (txt) {
  // verschlüsselter Wallet-Blob: JSON-Objekt mit salt, iv, tag, data (Format v1–v3), egal wie die Datei heißt
  if (txt.length > 200000 || txt[0] !== '{') return false
  try {
    const o = JSON.parse(txt)
    return !!o && typeof o === 'object' && 'salt' in o && 'iv' in o && 'tag' in o && 'data' in o
  } catch (e) { return false }
}
// hd-boot.js: darf nur die kleine Anzeige-Hilfe von 1.0.4 sein
function hdBootProblems (txt) {
  const out = []
  if (txt.length > 4096) out.push('hd-boot.js ist größer als 4 KB (Entwickler-Fassung?)')
  const bad = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /\bsetInterval\s*\(/, /\bsetTimeout\s*\(/, /\bwif\b/i, /privateKey|PrivateKey|mnemonic/i, /\bkallubi\.[a-zA-Z]+\s*\(/, /https?:\/\//]
  for (const re of bad) if (re.test(txt)) out.push('hd-boot.js enthält ' + String(re))
  return out
}

/**
 * Prüft eine Liste von Einträgen. Rückgabe: Liste von Problemen { path, rule }.
 * @param {{path:string,dir:boolean}[]} entries  Pfade mit führendem "/", relativ zum App-Stamm
 * @param {string[]} allowlist                   Dateien aus build.files (ohne führenden "/")
 * @param {{read:(e:object)=>Buffer}} src        liest Dateiinhalt
 */
function check (entries, allowlist, src) {
  const problems = []
  const allow = new Set(allowlist.map(function (f) { return '/' + f.replace(/^\.?\//, '') }))
  allow.add('/package.json') // electron-builder fügt package.json immer hinzu
  const allowedDirs = new Set()
  allow.forEach(function (f) { let d = path.posix.dirname(f); while (d && d !== '/') { allowedDirs.add(d); d = path.posix.dirname(d) } })
  for (const e of entries) {
    const p = e.path
    const inNm = p === '/node_modules' || p.startsWith('/node_modules/')
    if (inNm) {
      for (const [re, name] of NODE_MODULES_RULES) if (re.test(p)) problems.push({ path: p, rule: 'verboten in node_modules: ' + name })
      continue
    }
    if (e.dir) {
      if (!allowedDirs.has(p)) problems.push({ path: p, rule: 'Ordner nicht auf der Positivliste' })
      continue
    }
    if (!NAME_EXCEPTIONS.has(p)) for (const [re, name] of NAME_RULES) if (re.test(p)) problems.push({ path: p, rule: 'verbotener Name: ' + name })
    if (!allow.has(p)) problems.push({ path: p, rule: 'nicht auf der Positivliste (package.json build.files)' })
  }
  // Inhalt (alle Dateien außerhalb node_modules, auch wenn sie auf der Liste stehen)
  for (const e of entries) {
    if (e.dir || e.path.startsWith('/node_modules/')) continue
    if (e.link) { problems.push({ path: e.path, rule: 'Symlink im Paket' }); continue }
    if (e.unpacked) { problems.push({ path: e.path, rule: 'Datei liegt außerhalb der asar (unpacked)' }); continue }
    let buf
    try { buf = src.read(e) } catch (err) { problems.push({ path: e.path, rule: 'nicht lesbar' }); continue }
    if (buf.length <= MAX_SCAN && (TEXT_EXT.test(e.path) || buf.length < 100000)) {
      const txt = buf.toString('utf8')
      if (isEncryptedBlob(txt.trim())) problems.push({ path: e.path, rule: 'Inhalt: verschlüsselter Wallet-Blob (salt/iv/tag/data)' })
      if (PEM_RE.test(txt)) problems.push({ path: e.path, rule: 'Inhalt: privater PEM-Schlüssel' })
      if (XPRV_RE.test(txt)) problems.push({ path: e.path, rule: 'Inhalt: erweiterter privater Schlüssel (xprv)' })
      if (TEXT_EXT.test(e.path) && WIF_RE.test(txt)) problems.push({ path: e.path, rule: 'Inhalt: sieht aus wie ein WIF-Schlüssel' })
      if (e.path === '/hd-boot.js') for (const m of hdBootProblems(txt)) problems.push({ path: e.path, rule: m })
    }
  }
  return problems
}

function readAllowlist (pkgPath) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const files = pkg && pkg.build && pkg.build.files
  if (!Array.isArray(files) || files.length === 0) throw new Error('package.json: build.files fehlt')
  const bad = files.filter(function (f) { return typeof f !== 'string' || (/[*?!{}\[\]]/.test(f) && !NM_EXCLUDE_RE.test(f)) })
  if (bad.length) throw new Error('package.json: build.files muss eine reine Liste von Dateien sein (keine Muster): ' + bad.join(', '))
  return files.filter(function (f) { return !NM_EXCLUDE_RE.test(f) })
}

function checkTarget (target, pkgPath, opts) {
  const allow = readAllowlist(pkgPath)
  const src = opts && opts.dir ? listDir(target) : listAsar(target)
  try { return { problems: check(src.entries, allow, src), count: src.entries.length } } finally { src.close() }
}

module.exports = { check, checkTarget, listAsar, listDir, readAllowlist, hdBootProblems, isEncryptedBlob, NM_EXCLUDE_RE }

if (require.main === module) {
  const args = process.argv.slice(2)
  const dirMode = args.includes('--dir')
  const pi = args.indexOf('--package')
  const pkgPath = pi >= 0 ? args[pi + 1] : path.join(__dirname, '..', 'package.json')
  const target = args.filter(function (a, i) { return a !== '--dir' && a !== '--package' && (pi < 0 || i !== pi + 1) })[0]
  if (!target) { console.error('Aufruf: node scripts/check-asar.js <app.asar> [--package package.json]  |  --dir <ordner>'); process.exit(2) }
  try {
    const r = checkTarget(target, pkgPath, { dir: dirMode })
    if (r.problems.length) {
      console.error('FEHLER: ' + r.problems.length + ' Problem(e) im Paket ' + target)
      r.problems.forEach(function (p) { console.error('  ' + p.path + '  ←  ' + p.rule) })
      process.exit(1)
    }
    console.log('OK: ' + target + ' – ' + r.count + ' Einträge, alle auf der Positivliste, keine verbotenen Namen/Inhalte')
  } catch (err) { console.error('FEHLER: ' + err.message); process.exit(1) }
}
