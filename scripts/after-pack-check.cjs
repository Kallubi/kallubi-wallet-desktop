'use strict'
/**
 * Startprüfung nach jedem Desktop-Packen (F1, 16.12.2026). Läuft als electron-builder afterPack für Windows, Linux und macOS.
 * Hintergrund: Der Bau 1.0.5 (7dc3890c) hatte im app.asar oben @noble/hashes 2.3.0, bip39 braucht ^1.x → die App startete nicht.
 * Prüft im fertig gepackten app.asar:
 *  1) jede Abhängigkeit jedes Pakets löst (Node-Suche über die node_modules-Kette) auf eine passende Version auf,
 *  2) bip39 rechnet den bekannten BIP39-Testvektor richtig,
 *  3) alle eigenen *.cjs-Module laden ohne Fehler (electron als Platzhalter).
 * Bei einem Fehler bricht der Bau ab. Ausgabe: eine Zeile "KALLUBI-PACKCHECK OK ..." im Bau-Log.
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

function findAsar (dir, depth) {
  if (depth > 6) return null
  let list = []
  try { list = fs.readdirSync(dir, { withFileTypes: true }) } catch (e) { return null }
  for (const e of list) if (e.isFile() && e.name === 'app.asar') return path.join(dir, e.name)
  for (const e of list) if (e.isDirectory()) { const r = findAsar(path.join(dir, e.name), depth + 1); if (r) return r }
  return null
}

function pkgDirs (nm, out) {
  let list = []
  try { list = fs.readdirSync(nm, { withFileTypes: true }) } catch (e) { return out }
  for (const e of list) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue
    const d = path.join(nm, e.name)
    if (e.name.startsWith('@')) { pkgDirs(d, out); continue }
    if (fs.existsSync(path.join(d, 'package.json'))) { out.push(d); pkgDirs(path.join(d, 'node_modules'), out) }
  }
  return out
}

/** Node-Suche: <dir>/node_modules/<name>, dann die Ordner darüber bis zur App-Wurzel. */
function resolvePkg (fromDir, name, root) {
  let d = fromDir
  for (;;) {
    const c = path.join(d, 'node_modules', name, 'package.json')
    if (fs.existsSync(c)) return c
    if (path.resolve(d) === path.resolve(root)) return null
    const up = path.dirname(d)
    if (up === d) return null
    d = up
  }
}

function caretOk (version, range) {
  // genügt für die Bereiche in diesem Baum (^x.y.z, ~x.y.z, x.y.z, >=x); sonst semver, wenn vorhanden
  try { return require('semver').satisfies(version, range, { includePrerelease: true }) } catch (e) { /* weiter */ }
  const m = /^\^?(\d+)\./.exec(range)
  const v = /^(\d+)\./.exec(version)
  return !m || !v || m[1] === v[1]
}

function checkTree (root) {
  const problems = []
  const dirs = pkgDirs(path.join(root, 'node_modules'), [])
  const app = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const check = function (dir, deps, optional) {
    for (const name of Object.keys(deps || {})) {
      const range = String(deps[name])
      const pj = resolvePkg(dir, name, root)
      if (!pj) { if (!optional[name]) problems.push(path.relative(root, dir) + ' → ' + name + ' fehlt'); continue }
      if (/^(file:|link:|git|http|npm:|workspace:)/.test(range) || range === '*' || range === 'latest') continue
      const v = JSON.parse(fs.readFileSync(pj, 'utf8')).version
      if (!caretOk(v, range)) problems.push(path.relative(root, dir) + ' → ' + name + ' braucht ' + range + ', gefunden ' + v + ' (' + path.relative(root, pj) + ')')
    }
  }
  check(root, app.dependencies, {})
  for (const d of dirs) {
    let p
    try { p = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')) } catch (e) { problems.push(path.relative(root, d) + ' package.json unlesbar'); continue }
    check(d, p.dependencies, p.optionalDependencies || {})
  }
  return { problems: problems, packages: dirs.length }
}

const LOAD_SCRIPT = [
  "const Module = require('module'); const path = require('path'); const fs = require('fs');",
  "const root = process.argv[1];",
  "const stub = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : stub, apply: () => stub, construct: () => stub });",
  "const orig = Module._load; Module._load = function (req) { if (req === 'electron') return stub; return orig.apply(this, arguments) };",
  "const bip39 = require(path.join(root, 'node_modules', 'bip39'));",
  "const seed = bip39.mnemonicToSeedSync('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about', 'TREZOR').toString('hex');",
  "if (seed !== 'c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04') throw new Error('bip39 Testvektor falsch');",
  "if (!bip39.validateMnemonic('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about')) throw new Error('bip39 validate falsch');",
  "const files = fs.readdirSync(root).filter((f) => f.endsWith('.cjs')).sort(); const bad = [];",
  "for (const f of files) { try { require(path.join(root, f)) } catch (e) { bad.push(f + ': ' + (e.code || '') + ' ' + e.message.split('\\n')[0]) } }",
  "if (bad.length) { console.error(bad.join('\\n')); process.exit(3) }",
  "console.log('loaded ' + files.length + ' cjs, bip39 ok');"
].join('\n')

function checkAsar (asarFile, opts) {
  const asar = require('@electron/asar')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-packcheck-'))
  try {
    asar.extractAll(asarFile, tmp)
    // asar.unpacked (native Teile) daneben übernehmen, falls vorhanden
    const unpacked = asarFile + '.unpacked'
    if (fs.existsSync(unpacked)) fs.cpSync(unpacked, tmp, { recursive: true })
    const t = checkTree(tmp)
    const hp = resolvePkg(path.join(tmp, 'node_modules', 'bip39'), '@noble/hashes', tmp)
    const hv = hp ? JSON.parse(fs.readFileSync(hp, 'utf8')).version : 'fehlt'
    if (t.problems.length) throw new Error('Abhängigkeiten im app.asar passen nicht:\n  ' + t.problems.join('\n  '))
    const out = execFileSync(process.execPath, ['-e', LOAD_SCRIPT, tmp], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: tmp, NODE_ENV: 'production' }, timeout: 120000 })
    const line = 'KALLUBI-PACKCHECK OK ' + path.basename(path.dirname(asarFile)) + ': ' + t.packages + ' Pakete, bip39 → @noble/hashes ' + hv + ', ' + out.trim()
    console.log(line)
    if (opts && opts.keep) return { dir: tmp, line: line, hashes: hv }
    return { line: line, hashes: hv }
  } finally {
    if (!(opts && opts.keep)) fs.rmSync(tmp, { recursive: true, force: true })
  }
}

module.exports = async function afterPack (context) {
  const a = findAsar(context.appOutDir, 0)
  if (!a) throw new Error('KALLUBI-PACKCHECK: kein app.asar in ' + context.appOutDir)
  checkAsar(a)
}
module.exports.checkAsar = checkAsar
module.exports.checkTree = checkTree
module.exports.findAsar = findAsar

if (require.main === module) {
  // Aufruf von Hand: node scripts/after-pack-check.cjs <app.asar|Ordner> [--keep]
  const arg = process.argv[2]
  const f = arg && arg.endsWith('.asar') ? arg : findAsar(arg || '.', 0)
  try { const r = checkAsar(f, { keep: process.argv.includes('--keep') }); if (r.dir) console.log('EXTRACTED ' + r.dir) } catch (e) { console.error('KALLUBI-PACKCHECK FEHLER: ' + e.message); process.exit(1) }
}
