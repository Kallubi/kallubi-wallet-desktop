// 1.0.5 (B1 neu): in der verpackten App (app.isPackaged) ist Offline-Mainnet per Bau-Konstante AN – die Umgebungsvariable ändert dort nichts.
// Läuft in echtem Electron; mit packaged-e2e.sh gegen den Inhalt von app.asar.
const { app } = require('electron')
const path = require('path')
const ROOT = path.join(__dirname, '..')
const results = []
function ok (name, cond, extra) { results.push(!!cond); console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  → ' + JSON.stringify(extra))) }
app.whenReady().then(() => {
  process.env.KALLUBI_OFFLINE_MAINNET = '1'
  const off = require(path.join(ROOT, 'wallet-offline.cjs'))
  ok('Bau-Konstante BUILD_OFFLINE_MAINNET = true', off.BUILD_OFFLINE_MAINNET === true, off.BUILD_OFFLINE_MAINNET)
  const real = app.isPackaged
  Object.defineProperty(app, 'isPackaged', { configurable: true, get: () => true })
  let msg = ''
  try { off.walletNetOf('mainnet') } catch (e) { msg = e.code || e.message }
  ok('Verpackt → Mainnet AN (Bau-Konstante), kein MAINNET_REFUSED', off.mainnetAllowed() === true && msg === '', { allowed: off.mainnetAllowed(), msg })
  ok('Verpackt: Testnet geht weiter', off.walletNetOf('testnet') === 'test')
  Object.defineProperty(app, 'isPackaged', { configurable: true, get: () => false })
  ok('Quellordner: Mainnet ebenfalls AN', off.mainnetAllowed() === true)
  process.env.KALLUBI_OFFLINE_MAINNET = ''
  ok('Ohne Umgebungsvariable bleibt es AN (Bau-Konstante)', off.mainnetAllowed() === true)
  Object.defineProperty(app, 'isPackaged', { configurable: true, get: () => real })
  const f = results.filter((x) => !x).length
  console.log(`\nE2E-B1: ${results.length - f} bestanden, ${f} fehlgeschlagen`)
  app.exit(f ? 1 : 0)
})
