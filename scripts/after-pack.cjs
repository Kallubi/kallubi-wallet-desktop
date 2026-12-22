'use strict'
/**
 * electron-builder afterPack: ZUERST den Paket-Inhalt prüfen (bricht den Build bei einer Datei außerhalb der Positivliste ab),
 * DANN die Startprüfung (after-pack-check.cjs, F1), DANN die Electron-Fuses setzen (scripts/fuses.cjs). Gilt für Linux, Windows und macOS.
 */
const fs = require('fs')
const path = require('path')
const { checkTarget } = require('./check-asar.js')
const fuses = require('./fuses.cjs')

function findAsars (dir, out, depth) {
  if (depth > 6) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules') findAsars(p, out, depth + 1) } else if (e.name === 'app.asar') out.push(p)
  }
  return out
}

exports.default = async function (context) {
  const asars = findAsars(context.appOutDir, [], 0)
  if (asars.length !== 1) throw new Error('Paket-Prüfung: erwartet genau eine app.asar in ' + context.appOutDir + ', gefunden: ' + asars.length)
  const unpacked = asars[0] + '.unpacked'
  if (fs.existsSync(unpacked)) throw new Error('Paket-Prüfung: ' + unpacked + ' darf nicht existieren')
  const r = checkTarget(asars[0], path.join(__dirname, '..', 'package.json'))
  if (r.problems.length) {
    throw new Error('Paket-Prüfung fehlgeschlagen (' + asars[0] + '):\n' + r.problems.map(function (p) { return '  ' + p.path + '  ←  ' + p.rule }).join('\n'))
  }
  console.log('  • Paket-Prüfung OK: ' + r.count + ' Einträge, nur Positivliste')
  // F1 (16.12.2026): Startprüfung – Abhängigkeiten im asar passen (z. B. bip39 → @noble/hashes 1.x), bip39 rechnet richtig, alle .cjs laden
  require('./after-pack-check.cjs').checkAsar(asars[0])
  return fuses.default(context)
}
