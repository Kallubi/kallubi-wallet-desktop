const { app, BrowserWindow, ipcMain, shell, dialog, Menu } = require('electron')
const path = require('path')
const fs = require('fs')

const store = require('./wallet-store.cjs')
const NATIVE_I18N = (() => { try { return require('./locales/langs.js') } catch (e) { return null } })() // i18n-105
/* i18n-105: startup error dialog before any window exists – system language if supported, else English (German stays German). */
function startupLang () {
  const loc = String(app.getLocale() || '')
  if (/^de/i.test(loc)) return true
  const map = { zh: 'zh-Hans', es: 'es', pt: 'pt-BR', ru: 'ru', fr: 'fr', ja: 'ja', ko: 'ko', tr: 'tr', id: 'id', vi: 'vi' }
  return map[loc.slice(0, 2).toLowerCase()] || false
}
const core = require('./wallet-core.cjs')
const sweep = require('./wallet-sweep.cjs')
const timelock = require('./wallet-timelock.cjs')
const nodeMod = require('./wallet-node.cjs')
const settings = require('./wallet-settings.cjs')
const chain = require('./wallet-chain.cjs')
const seedcheck = require('./wallet-seedcheck.cjs')
const passphraseRule = require('./wallet-passphrase.cjs') // r22: gleiche Passphrase-Regel wie Android
const walletPaths = require('./wallet-paths.cjs')
const historyMod = require('./wallet-history.cjs')
const swapMemFile = require('./wallet-swapmem.cjs')
const cfg = require('./wallet-config.cjs')
const guard = require('./wallet-guard.cjs')
const netHard = require('./wallet-chromium-net.cjs')
const { V, bad } = require('./wallet-ipc.cjs')
const userdataMod = require('./wallet-userdata.cjs')
const updateMod = require('./wallet-update.cjs') // Launch-Fix 11.12.: manuelle Update-Pruefung (nur Anzeige)
const changeMod = require('./wallet-change.cjs')
const pendingMod = require('./wallet-pending.cjs')
const deriveMod = require('./wallet-derive.cjs')
const offlineMod = require('./wallet-offline.cjs')
const KH = require('./ui-helpers.js')
const userdata = userdataMod.createStore({ isValidAddress: function (a, net) { return KH.isValidAddress(String(a || '').trim(), net === 'test' ? 'test' : 'main') } })

// r8: Wechselgeld-Adressen (Kette …/1/i) – Abhängigkeiten für wallet-change.cjs
const recvMod = require('./wallet-receive.cjs')
const changeDeps = {
  userdata: userdata,
  isUsed: function (addrs, net) { return chain.addressesUsed(addrs, net) },
  // 1.0.5 final round: a receive hit ahead of the shown range counts only with a real history entry (txid)
  hasHistory: function (addr, net) { return chain.history(addr, net, 1).then(function (l) { return Array.isArray(l) && l.some(function (x) { return x && /^[0-9a-f]{64}$/i.test(String(x.txid || '')) }) }) },
  hasPending: function (addr, net) { return pendingMod.hasPending(addr, net) },
  addrDeriver: function (m, p, net) { return sweep.fastAddressDeriver(m, p, net) },
  rederive: function (m, p, pth, net) { return deriveMod.deriveBip32(m, p, pth, net).address } // anderer Rechenweg als fastAddressDeriver
}

// r10 (Sicherheitsrunde 5): Debug-Schalter. Die Fuses sperren --inspect/RunAsNode, NICHT aber Chromiums --remote-debugging-port/-pipe:
// wer die App so startet, könnte Seed/Passwort aus dem Fenster mitlesen. Gepackte App: sofort beenden, ohne Fenster.
// R7: zusätzlich Chromiums eigener Parser (kennt „-schalter“ und „/schalter“); gemessen: „-remote-debugging-port=…“ umging die reine Argv-Prüfung
if (app.isPackaged && (guard.hasDebugSwitch(process.argv) || guard.DEBUG_SWITCH_NAMES.some(function (n) { return app.commandLine.hasSwitch(n) }))) { app.exit(2) }
// RC2 (N4): Umgebungsvariablen, die fremde Zertifikate erlauben (NODE_TLS_REJECT_UNAUTHORIZED, NODE_EXTRA_CA_CERTS; gepackt zusätzlich NODE_USE_SYSTEM_CA) → nicht starten,
// sondern eine klare Meldung zeigen (gilt gepackt UND im Test-Start). Kein Fenster, kein Netz, keine Wallet-Datei wird geöffnet.
const unsafeEnv = guard.unsafeNetEnv(process.env, app.isPackaged)

const isAllowedExternal = guard.isAllowedExternal
function isAllowedRequest(url) { return guard.isAllowedRequest(url, __dirname, app.isPackaged) }

if (process.platform === 'linux') {
  app.commandLine.appendSwitch('ozone-platform-hint', 'x11')
}
// Vor whenReady: Chromium-Hintergrundnetz (Komponenten-Update, Safe Browsing, Wörterbücher, QUIC, …) aus.
netHard.applyCommandLine(app)
// Sofort, nicht erst in whenReady: sonst lädt defaultSession das en-US-Hunspell-Wörterbuch von gvt1.com.
netHard.hookSessions(app, isAllowedRequest)

// r6: EINE Quelle für die Auto-Sperre: dieser Hauptprozess (wallet-settings.cjs, 1–60 Min., Standard 10; „aus“ gibt es nicht).
// Aktivität = IPC-Aufrufe, Tastatur (before-input-event) und Maus/Scrollen (ui:activity aus dem Fenster).
let idleMs = settings.load().autoLockMin * 60 * 1000
const lockout = guard.createLockout({ dir: require('path').join(require('os').homedir(), '.kallubi-bsv-wallet', 'lockout') })

let mainWindow = null
let session = null
let swapEstimate = null   // r9: letzte Swap-Schätzung (nur im Main, wird beim Sperren verworfen)
let swapQuoteSeq = 0      // r9: nur die zuletzt GESTARTETE Schätzung darf gespeichert werden (späte Antworten alter Anfragen nicht)
// r5 (#13): Swap-Prüfdaten liegen dauerhaft in swap-checks.json (wallet-swapmem.cjs), nicht mehr nur im Speicher
let scanJob = null // r5 (K2): laufender Wiederherstellungs-Scan { id, cancelled }
let idleTimer = null
let fundsCache = null
// 1.0.5 final round (N2): generation of the coin data; every send moves it on, so a balance run that started before a send can neither
// refill fundsCache nor be shared with a run that starts after it (a second send within 30 s never sees already spent coins)
let fundsGen = 0
// Nachtrag 9: zuletzt VOLLSTÄNDIG geladenes Guthaben dieser Sitzung (nur Main). Anzeige „Stand hh:mm“ statt „unbekannt“ und Tresor-Rückfall.
let lastGood = null      // { sid, at, sats }
let lastPersistedBal = null // { sid, at, sats } – zuletzt verschlüsselt gemerkt (sparsam schreiben)
const fundsInflight = new Map() // gleichzeitige Abrufe teilen sich EINEN Lauf (weniger Anfragen an den Datendienst)
let prepared = null // { id, at, sessionId, prep }

function publicSession(s) {
  if (!s) return null
  return {
    id: s.id,
    name: s.name,
    note: s.note || '',
    address: s.address,
    network: s.network,
    derivationMode: s.derivationMode || 'kallubi',
    derivationPath: s.derivationPath || 'kallubi',
    hasMnemonic: !!(s && s.mnemonic)
  }
}

/** r6: abgeleitete Schlüssel in gemerkten Münz-Listen ebenfalls überschreiben */
function wipeFunds(cache) {
  try {
    const f = cache && cache.funds
    if (f && Array.isArray(f.sources)) f.sources.forEach(function (x) { if (x) { guard.wipePrivateKey(x.priv); x.priv = null } }) // r10: wirkt jetzt auch mit @bsv/sdk 1.10.4 (BigInt)
  } catch (e) { /* egal */ }
}

function dropSession() {
  const old = session
  const oldCache = fundsCache
  session = null; fundsCache = null; swapEstimate = null; try { recvMod.offlineClear() } catch (e) { /* memory only */ }
  lastGood = null; lastPersistedBal = null; fundsInflight.clear()
  prepared = null
  if (scanJob) scanJob.cancelled = true
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null }
  guard.wipeSession(old) // r6: Schlüssel/Seed im Session-Objekt überschreiben bzw. Referenzen kappen
  wipeFunds(oldCache)
  clearSecretClipboard()
  cameraUntil = 0
  if (offlineSvc) { offlineSvc.scanReset('pair'); offlineSvc.scanReset('answer') }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('session:locked')
  }
}

function touchIdle() {
  if (idleTimer) clearTimeout(idleTimer)
  if (!session) return
  idleTimer = setTimeout(dropSession, idleMs)
}

/* r6: Zwischenablage – NIE Seed/WIF/Schlüssel (ui:copy lehnt sie ab). Alles, was die App kopiert (Adresse, txid), wird nach
   60 s wieder geleert – aber nur, wenn dort noch genau das steht. Beim Sperren und Beenden sofort. */
const CLIPBOARD_CLEAR_SEC = 60
let secretClip = null // { hash, timer }
function sha(t) { return require('crypto').createHash('sha256').update(String(t)).digest('hex') }
/** r10: Wer Seed/Schlüssel zum Importieren eingefügt hat, lässt ihn sonst in der Zwischenablage liegen → nach dem Import leeren (nur wenn dort ein Geheimnis steht). */
async function clearClipboardIfSecret() {
  try {
    const { clipboard } = require('electron')
    const now = await clipboard.readText()
    if (now && guard.isSecretLike(now)) { await clipboard.writeText(''); return true }
  } catch (e) { /* egal */ }
  return false
}
async function clearSecretClipboard() {
  if (!secretClip) return false
  const cur = secretClip
  secretClip = null
  if (cur.timer) clearTimeout(cur.timer)
  try {
    const { clipboard } = require('electron')
    const now = await clipboard.readText() // Electron 45: kann ein Promise sein
    if (sha(now) === cur.hash) { await clipboard.writeText(''); return true }
  } catch (e) { /* egal */ }
  return false
}

/* r5 (#45): Sperre nach Fehlversuchen auch für „Seed anzeigen“, „Senden“ und „Wallet löschen“ (r6: wallet-guard.cjs, getestet) */
function withLockout(key, fn) { return lockout.run(key, fn) }

function wrap(fn) {
  return async function (evt, payload) {
    try {
      // Nur Aufrufe aus dem eigenen Hauptfenster (Hauptframe) annehmen
      if (!mainWindow || !evt || evt.sender !== mainWindow.webContents || (evt.senderFrame && evt.senderFrame !== evt.sender.mainFrame)) {
        throw new Error('IPC: unbekannter Absender')
      }
      // r6: Hintergrund-Abfragen (Kurs, Node-Status, Swap-Status …) dürfen die Auto-Sperre NICHT verlängern – nur echte Bedienung
      // (Tastatur: before-input-event, Maus/Scrollen: ui:activity, Entsperren/Einstellungen: dort ausdrücklich).
      const result = await fn(V.obj(payload))
      return { ok: true, result: result }
    } catch (e) {
      // r5: keine IP-Adressen in Fehlermeldungen (z. B. „connect ECONNREFUSED 1.2.3.4:443“)
      const msg = (e && e.message) ? e.message : String(e)
      return { ok: false, error: String(msg).replace(/\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?::\d+)?\b/g, '<ip>').replace(/\[?[0-9a-f]{1,4}(:[0-9a-f]{0,4}){4,7}\]?(:\d+)?/gi, '<ip>') }
    }
  }
}

// r10: Verteidigung in der Tiefe – JEDER WebContents (auch ein künftig neu geöffneter) darf nicht navigieren, keine Fenster öffnen, keine Webviews einbetten.
app.on('web-contents-created', function (_e, contents) {
  contents.on('will-attach-webview', function (ev) { ev.preventDefault() })
  contents.setWindowOpenHandler(function (details) {
    if (isAllowedExternal(details.url)) shell.openExternal(details.url)
    return { action: 'deny' }
  })
})

let cameraUntil = 0
function cameraPermitted(wc, perm, details) {
  if (perm !== 'media' || Date.now() >= cameraUntil) return false
  if (!mainWindow || mainWindow.isDestroyed() || wc !== mainWindow.webContents) return false
  const types = details && details.mediaTypes
  if (Array.isArray(types) && !(types.length > 0 && types.every(function (t) { return t === 'video' }))) return false
  return true
}

function createWindow() {
  const win = new BrowserWindow({
    icon: require('path').join(__dirname, 'logo.png'),
    width: 1100,
    height: 760,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#050508',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      safeDialogs: true,
      spellcheck: false,
      devTools: !app.isPackaged // RC2 (N5): im fertigen Programm gibt es keine Entwicklertools (zusätzlich zum Schließen bei devtools-opened)
    },
    title: 'Kallubi Wallet'
  })
  mainWindow = win
  win.setMenuBarVisibility(false)
  // r6: Screenshots/Bildschirmaufnahme/Bildschirmfreigabe sperren – IMMER (Windows: WDA_EXCLUDEFROMCAPTURE, macOS: sharingType none).
  // Unter Linux (X11/Wayland) gibt es dafür keine zuverlässige Funktion: dort wirkt es nicht – wird im Bericht und in „Über“ offen gesagt.
  try { win.setContentProtection(true) } catch (e) { /* nicht unterstützt */ }
  // Keine Browser-Berechtigungen (Kamera, Mikrofon, Benachrichtigungen, …)
  // EINZIGE Ausnahme: die Kamera (nur Video, nur das eigene Hauptfenster), solange der Bildschirm „Offline senden“ sie ausdrücklich
  // angefordert hat (offline:camera, höchstens 5 Minuten, beim Sperren/Verlassen sofort wieder zu). Mikrofon & alles andere bleibt verboten.
  win.webContents.session.setPermissionRequestHandler(function (wc, perm, cb, details) { cb(cameraPermitted(wc, perm, details)) })
  win.webContents.session.setPermissionCheckHandler(function (wc, perm, _origin, details) { return cameraPermitted(wc, perm, details) })
  // r6: kein Fremdinhalt – das Fenster darf NUR die eigenen Dateien laden (file:// aus dem App-Ordner) und data:/blob: für QR-Bilder.
  // Alle Netzwerkzugriffe laufen im Hauptprozess (wallet-chain/-swap), nie im Fenster.
  // Zusätzlich: Rechtschreibprüfung aus (keine Wörterbuch-Downloads) und dieselbe Allowlist auf dieser Session.
  netHard.hardenSession(win.webContents.session, isAllowedRequest)
  win.webContents.on('will-attach-webview', function (e) { e.preventDefault() })
  if (app.isPackaged) {
    win.webContents.on('devtools-opened', function () {
      win.webContents.closeDevTools()
    })
  }
  win.webContents.setWindowOpenHandler(function (details) {
    if (isAllowedExternal(details.url)) shell.openExternal(details.url)
    return { action: 'deny' }
  })
  // r5: nur genau die eigene index.html (vorher: jede Datei namens index.html)
  const ownIndex = require('url').pathToFileURL(path.join(__dirname, 'index.html')).href
  function allowNav(url) {
    if (url === 'about:blank') return true
    return String(url).split(/[?#]/)[0] === ownIndex
  }
  win.webContents.on('will-navigate', function (e, url) {
    if (!allowNav(url)) e.preventDefault()
  })
  win.webContents.on('will-frame-navigate', function (e, url) {
    if (!allowNav(url)) e.preventDefault()
  })
  win.webContents.on('will-redirect', function (e, url) {
    if (!allowNav(url)) e.preventDefault()
  })
  // r6: kein Rechtsklick-Menü mit Kopieren/Ausschneiden in Geheimnis-Feldern (Seed) – das Menü ist ohnehin nicht nötig
  win.webContents.on('context-menu', function (e) { e.preventDefault() })
  win.webContents.on('before-input-event', function (e, input) {
    touchIdle()
    // r6: Textgröße per Tastatur (Strg/Cmd + / − / 0) – die Menüleiste ist aus, daher hier selbst behandeln
    if (input && input.type === 'keyDown' && (input.control || input.meta) && !input.alt) {
      const k = input.key
      if (k === '+' || k === '=') { e.preventDefault(); changeZoom('in') }
      else if (k === '-' || k === '_') { e.preventDefault(); changeZoom('out') }
      else if (k === '0') { e.preventDefault(); changeZoom('reset') }
    }
  })
  win.webContents.on('did-finish-load', function () { try { win.webContents.setZoomFactor(settings.load().zoom) } catch (x) {} })
  win.on('closed', function () { clearSecretClipboard() })
  win.loadFile(path.join(__dirname, 'index.html'))
}

ipcMain.handle('wallets:list', wrap(function (p) {
  return store.listWallets(V.network(p.network))
}))

ipcMain.handle('wallets:generate', wrap(function (p) {
  const g = store.generateNewSeedWallet(passphraseRule.assertNewPassphrase(V.str(p.passphrase, 300, 'passphrase')), V.network(p.network), V.str(p.mode, 10, 'mode'), V.str(p.path, 120, 'path'), V.optInt(p.words, 12, 24, 'words'))
  return {
    mnemonic: g.mnemonic,
    address: g.address,
    derivationMode: g.derivationMode,
    derivationPath: g.derivationPath
  }
}))

ipcMain.handle('wallets:saveNew', wrap(function (p) {
  const r = store.saveNewWallet(V.str(p.name, 80, 'name'), V.str(p.password, 500, 'password'), V.str(p.mnemonic, 400, 'mnemonic'), passphraseRule.assertNewPassphrase(V.str(p.passphrase, 300, 'passphrase')), V.network(p.network), V.str(p.mode, 10, 'mode'), V.str(p.path, 120, 'path') || undefined)
  return { id: r.id, name: r.name, address: r.address, network: r.network, derivationMode: r.derivationMode, derivationPath: r.derivationPath }
}))

/*
 * r5 (K2/K3): Wiederherstellen nur mit gültigem Seed. Mit p.template (aus dem HD-Scan) wird der Pfad aus der
 * Tabelle genommen; p.found = Treffer des Scans (werden gegen den Seed geprüft und als bekannte Adressen gemerkt,
 * damit der Saldo alle gefundenen Adressen zählt). Ableitung/Verschlüsselung selbst unverändert.
 */
ipcMain.handle('wallets:restore', wrap(async function (p) {
  const plain = seedcheck.assertSeed(V.str(p.mnemonic, 400, 'mnemonic'), { allowElectrum: true })
  const seedType = seedcheck.checkSeed(plain).seedType // r23: 'bip39' | 'electrum' | 'both'
  let mode = V.str(p.mode, 10, 'mode')
  let dpath = V.str(p.path, 120, 'path') || undefined
  let electrumTpl = false
  if (p.template) {
    const t = walletPaths.byId(String(p.template))
    if (!t) throw new Error('Unbekannter Pfad')
    const rp = walletPaths.receivePath(t)
    mode = rp === 'kallubi' ? 'kallubi' : 'bip44'
    dpath = rp === 'kallubi' ? undefined : rp
    electrumTpl = t.seed === 'electrum'
  }
  // r23: ElectrumSV-Standard-Seed → Geheimnis „electrum:<wörter>“ (Electrum-Seed-Rechnung). Reiner Electrum-Seed: immer so;
  // Seed, der beides ist: nur mit der Electrum-Vorlage. BIP39-Seed + Electrum-Vorlage geht nicht.
  if (electrumTpl && seedType === 'bip39') throw new Error('SEED_NOT_ELECTRUM')
  const useElectrum = seedType === 'electrum' || (seedType === 'both' && electrumTpl)
  if (useElectrum && !electrumTpl) { mode = 'bip44'; dpath = walletPaths.receivePath(walletPaths.byId('electrumStd')) } // reiner Electrum-Seed: immer ElectrumSV-Pfad m/0/0
  const words = useElectrum ? require('./wallet-derive.cjs').ELECTRUM_PREFIX + plain : plain
  // r22: Passphrase GENAU wie eingegeben; nur wenn der Scan die gekürzte Form gefunden hat (ältere Android-Wallets), diese
  const ppRaw = V.str(p.passphrase, 300, 'passphrase')
  const pp = p.passphraseVariant === 'trimmed' ? ppRaw.trim() : ppRaw
  const r = store.restoreFromMnemonic(V.str(p.name, 80, 'name'), V.str(p.password, 500, 'password'), words, pp, V.network(p.network), mode, dpath)
  let remembered = 0
  if (Array.isArray(p.found) && p.found.length) {
    try {
      remembered = sweep.rememberFound(r.id, { mnemonic: words, passphrase: pp, network: r.network }, p.found.slice(0, 2000))
    } catch (e) { remembered = 0 }
  }
  await clearClipboardIfSecret()
  return { id: r.id, name: r.name, address: r.address, network: r.network, derivationMode: r.derivationMode, derivationPath: r.derivationPath, remembered: remembered }
}))

/** r5 (K3): Seed prüfen (Wortzahl, Wortliste, Prüfsumme, Electrum-Seed) – gibt KEINE Wörter zurück. */
ipcMain.handle('wallets:checkSeed', wrap(function (p) {
  const r = seedcheck.checkSeed(V.str(p.mnemonic, 600, 'mnemonic'))
  // Vollprüfung 30.11. (V-01): Der Seed steht jetzt im Feld – eine eingefügte Kopie in der Zwischenablage sofort leeren,
  // auch wenn der Seed (noch) ungültig ist, die Wiederherstellung abgebrochen wird oder fehlschlägt (vorher nur nach Erfolg).
  if (r && r.count >= 11) clearClipboardIfSecret().catch(function () {})
  return r
}))

/** r5 (K2): HD-Scan über alle bekannten Pfade (Gap 200; Tiefensuche 500/1000). Fortschritt über 'scan:progress'. */
ipcMain.handle('wallets:scanAll', wrap(async function (p) {
  const words = seedcheck.assertSeed(V.str(p.mnemonic, 400, 'mnemonic'), { allowElectrum: true }) // r23: auch ElectrumSV-Standard-Seeds
  V.str(p.passphrase, 300, 'passphrase'); V.optInt(p.gap, 1, 1000, 'gap')
  if (scanJob) scanJob.cancelled = true
  const job = { id: require('crypto').randomBytes(8).toString('hex'), cancelled: false }
  scanJob = job
  let lastSent = 0
  try {
    // r22: Passphrase mit Leerzeichen am Rand → genau eingegebene UND gekürzte Form suchen (gleiche Regel wie Android)
    const variants = passphraseRule.passphraseVariants(p.passphrase || '')
    const results = []
    for (const vpp of variants) {
      results.push(await scanOnce(vpp))
    }
    const counts = results.map(function (r) { return r.templates.reduce(function (a, t) { return a + (t.txCount || 0) }, 0) })
    const k = passphraseRule.pickVariant(counts)
    return Object.assign(results[k], { passphraseVariant: k === 1 ? 'trimmed' : 'exact', passphraseVariants: variants.length })
  } finally {
    if (scanJob === job) scanJob = null
  }
  function scanOnce (vpp) {
    return sweep.scanAllTemplates({
      mnemonic: words,
      passphrase: vpp,
      network: V.network(p.network),
      gap: p.gap == null ? cfg.GAP_RESTORE : p.gap,
      centbeeDeep: p.centbeeDeep === true, // r23: Centbee-Tiefensuche (Lücke 3500)
      shouldStop: function () { return job.cancelled },
      onProgress: function (info) {
        const now = Date.now()
        if (now - lastSent < 150 && info.done < info.total) return
        lastSent = now
        touchIdle()
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('scan:progress', { done: info.done, total: info.total, checked: info.checked, current: String(info.current || '').slice(0, 120) })
        }
      }
    })
  }
}))
ipcMain.handle('wallets:scanCancel', wrap(function () {
  if (scanJob) scanJob.cancelled = true
  clearClipboardIfSecret().catch(function () {}) // V-01: auch beim Abbrechen
  return true
}))
ipcMain.handle('wallets:pathTable', wrap(function () {
  return walletPaths.TEMPLATES.map(function (t) {
    return { id: t.id, kind: t.kind, seed: t.seed || 'bip39', base: t.base || null, path: t.path || null, chains: t.chains || null, wallets: t.wallets, walletsEn: t.walletsEn }
  })
}))

ipcMain.handle('wallets:importWif', wrap(async function (p) {
  const r = store.importFromWif(V.str(p.name, 80, 'name'), V.str(p.password, 500, 'password'), V.str(p.rawKey, 200, 'rawKey'), V.network(p.network))
  await clearClipboardIfSecret()
  return r
}))

ipcMain.handle('wallets:unlock', wrap(function (p) {
  const wid = V.id(p.id), wnet = V.network(p.network)
  const pw = V.str(p.password, 500, 'password')
  const opened = withLockout(guard.pwKey(wid, wnet), function () { return store.unlockWallet(wid, pw, wnet) })
  if (session) { guard.wipeSession(session); wipeFunds(fundsCache); fundsCache = null; prepared = null }
  lastGood = null; lastPersistedBal = null; fundsInflight.clear()
  session = opened
  touchIdle()
  return publicSession(session)
}))

ipcMain.handle('wallets:delete', wrap(function (p) {
  const did = V.id(p.id), dnet = V.network(p.network)
  const dpw = V.str(p.password, 500, 'password')
  withLockout(guard.pwKey(did, dnet), function () { return store.deleteWallet(did, dpw, dnet) })
  // r5: Adress-Cache dieser Wallet (nur öffentliche Adressen) mit in den Ordner „deleted“ verschieben – nichts endgültig löschen
  try {
    const cf = sweep._fileOf(did)
    if (fs.existsSync(cf)) {
      const bin = require('path').join(require('os').homedir(), '.kallubi-bsv-wallet', 'wallets', dnet === 'test' ? 'test' : 'main', 'deleted')
      fs.mkdirSync(bin, { recursive: true, mode: 0o700 })
      fs.renameSync(cf, require('path').join(bin, require('path').basename(cf, '.json') + '-' + Date.now() + '.json'))
    }
  } catch (e) { /* nicht vorhanden */ }
  try { userdata.remove(dnet, did) } catch (e) { /* nicht vorhanden */ } // r7: verschlüsselte Nutzerdaten dieser Wallet entfernen
  if (session && session.id === did) dropSession()
  return true
}))

ipcMain.handle('wallets:revealMnemonic', wrap(function (p) {
  const rid = V.id(p.id), rnet = V.network(p.network)
  const rpw = V.str(p.password, 500, 'password')
  return withLockout(guard.pwKey(rid, rnet), function () { return store.revealMnemonic(rid, rpw, rnet) })
}))

ipcMain.handle('wallets:updateMeta', wrap(function (p) {
  const patch = V.obj(p.patch)
  return store.updateWalletMeta(V.id(p.id), { name: patch.name == null ? undefined : V.str(patch.name, 80, 'name'), note: patch.note == null ? undefined : V.str(patch.note, 500, 'note') }, V.network(p.network))
}))

ipcMain.handle('wallets:scan', wrap(async function (p) {
  return store.scanMnemonic(seedcheck.assertSeed(V.str(p.mnemonic, 400, 'mnemonic')), V.str(p.passphrase, 300, 'passphrase'), V.network(p.network), function (addr, net) {
    return core.getBalance(addr, net)
  })
}))

ipcMain.handle('wallets:logout', wrap(function () {
  dropSession()
  return true
}))

ipcMain.handle('wallets:session', wrap(function () {
  return publicSession(session)
}))

// 1.0.5: light check – one bulk "used" request for the shown receive address and the next 19; the window reloads the balance on advance
ipcMain.handle('wallets:receiveCheck', wrap(async function () {
  if (!session) throw new Error('Locked')
  const sess = session
  const r = await recvMod.windowCheck(sess, changeDeps)
  if (session !== sess) throw new Error('Locked')
  return { advanced: !!r.advanced, address: r.address, path: r.path || null, index: r.index, rotating: !!r.rotating }
}))

// 1.0.5: current receive address (rotating for HD wallets, fixed otherwise) without network – the balance load updates it
ipcMain.handle('wallets:receive', wrap(function () {
  if (!session) throw new Error('Locked')
  return receiveLocal(session)
}))
function receiveLocal (session) {
  let rows = []
  try { rows = sweep.loadKnown(session.id || session.address || 'none') } catch (e) { rows = [] }
  const net = session.network === 'test' ? 'test' : 'main'
  let ok = rows
  try { const ad = changeDeps.addrDeriver(session.mnemonic || '', session.passphrase || '', net); ok = rows.filter(function (x) { try { return session.mnemonic && x.address === ad(x.path) } catch (e) { return false } }) } catch (e) { ok = [] }
  const c = recvMod.currentLocal(session, changeDeps, ok)
  return { address: c.address, path: c.path || null, index: c.index, rotating: !!c.rotating }
}
/** 1.0.5: payout address for a buy = the receive address the Receive screen shows (light chain check first; on error the last known one). */
async function swapPayoutAddress (s) {
  try { const r = await recvMod.windowCheck(s, changeDeps); if (session === s && r && r.address) return r.address } catch (e) { /* last known address */ }
  if (session !== s) throw new Error('Locked')
  const a = receiveLocal(s).address
  return a && swapOwnSet(s).has(a) ? a : s.address
}

/**
 * Guthaben der entsperrten Wallet (alle eigenen Adressen, nur frei ausgebbare UTXOs).
 * Ergebnis: { complete, sats, addresses, errors, rows } – bei complete:false ist sats null
 * (UI zeigt dann "Saldo unbekannt", niemals 0).
 */
/**
 * Nachtrag 9: opts.fresh = UTXO-Listen garantiert frisch (Senden/Max). Ohne fresh darf die Anzeige UTXO-Listen dieser Sitzung wiederverwenden,
 * wenn sich der Saldo der Adresse nicht geändert hat (wallet-sweep.cjs). Gleichzeitige gleiche Abrufe teilen sich einen Lauf.
 */
function sessionFunds(gap, opts) {
  if (!session) return Promise.reject(new Error('Locked'))
  const fresh = !!(opts && opts.fresh)
  const key = session.id + '|' + (gap || '') + '|' + (fresh ? 'fresh' : '') + '|' + fundsGen
  const running = fundsInflight.get(key)
  if (running) return running
  const p = sessionFundsRun(gap, fresh).finally(function () { if (fundsInflight.get(key) === p) fundsInflight.delete(key) })
  fundsInflight.set(key, p)
  return p
}
function rememberGood(sess, sats) {
  const at = Date.now()
  lastGood = { sid: sess.id, at: at, sats: sats }
  // verschlüsselt merken (nur Anzeige beim nächsten Entsperren); selten schreiben: bei Änderung oder alle 5 Minuten
  const lp = lastPersistedBal
  if (lp && lp.sid === sess.id && lp.sats === sats && at - lp.at < 5 * 60 * 1000) return
  try { userdata.setBalance(sess, sats, at); lastPersistedBal = { sid: sess.id, at: at, sats: sats } } catch (e) { /* nur Anzeige */ }
}
async function sessionFundsRun(gap, fresh) {
  if (!session) throw new Error('Locked')
  const sess = session
  const gen = fundsGen
  const sid = session.id
  // r8: gespeicherter Wechselgeld-Zähler → alle bisher vergebenen Wechselgeld-Adressen zählen sofort mit (Lesefehler: nur Speicherstand, Senden prüft streng)
  let changeNext = 0
  try {
    const cx = changeMod.chainCtx(session, changeDeps)
    if (cx) changeNext = changeMod.persistedNext(session, cx, changeDeps, false)
  } catch (e) { /* ohne Zähler: Gap-Suche findet die benutzten Adressen */ }
  let receiveCursor = -1
  try { receiveCursor = recvMod.candidateCursor(session, changeDeps) } catch (e) { /* gap scan still finds every used receive address */ }
  const f = await sweep.fundsForSession(session, { gap: gap, changeNext: changeNext, fresh: fresh, receiveCursor: receiveCursor })
  if (f.complete && session && session.id === sid && session === sess) {
    if (gen === fundsGen) fundsCache = { sid: sid, at: Date.now(), funds: f, fresh: !!fresh }
    rememberGood(sess, f.sats)
    try {
      await recvMod.confirmFunds(sess, f, changeDeps) // N10 (F3): scan hits move the address only with a confirmed history entry
      if (session === sess) f.receiveShown = recvMod.afterFunds(sess, f, changeDeps)
    } catch (e) { /* display only (1.0.5 rotating receive address) */ }
    if (f.change) session.changeAddrs = f.change.addresses.slice(0, 1100)
  }
  return f
}
/** r5: nur für die Gebühr-SCHÄTZUNG beim Tippen (spart Anfragen). Senden/Max/Zeitsperre holen immer frisch. */
const FUNDS_CACHE_MS = 20 * 1000
const SEND_REUSE_MS = 30 * 1000
async function estimateFunds() {
  if (!session) throw new Error('Locked')
  if (fundsCache && fundsCache.sid === session.id && Date.now() - fundsCache.at < FUNDS_CACHE_MS) return fundsCache.funds
  return sessionFunds()
}
// p.gap: leer = Standard (20), sonst Tiefensuche 100/500/1000 (wallet-config.cjs)
ipcMain.handle('chain:balance', wrap(async function (p) {
  const sid = session && session.id
  const pub = sweep.publicFunds(await sessionFunds(V.optInt(p && p.gap, 1, 1000, 'gap')))
  // Nachtrag 9: unvollständig → zusätzlich den letzten VOLLSTÄNDIGEN Stand dieser Sitzung mitgeben (Anzeige „Stand hh:mm“, nie für Geldentscheidungen)
  if (!pub.complete && lastGood && session && session.id === sid && lastGood.sid === sid) pub.lastGood = { sats: lastGood.sats, at: lastGood.at }
  return pub
}))
// Nachtrag 9: sofort beim Entsperren – letzter vollständiger Stand (Sitzung oder verschlüsselt gemerkt), damit die Übersicht nicht leer wartet
ipcMain.handle('chain:lastBalance', wrap(function () {
  if (!session) throw new Error('Locked')
  if (lastGood && lastGood.sid === session.id) return { sats: lastGood.sats, at: lastGood.at }
  try { const b = userdata.getBalance(session); if (b) return { sats: b.sats, at: b.at } } catch (e) { /* keine Ablage */ }
  return null
}))

/*
 * Senden in zwei Schritten:
 *  1. chain:prepareSend – TX wird hier im Main-Prozess gebaut + signiert, aber NICHT gesendet.
 *     Die UI bekommt nur die Zusammenfassung (Empfänger, Betrag, Gebühr, Summe) für den Dialog.
 *  2. chain:confirmSend – sendet GENAU diese vorbereitete TX (gültig 2 Minuten, nur einmal).
 */
const PREPARED_TTL_MS = 2 * 60 * 1000

ipcMain.handle('chain:prepareSend', wrap(async function (p) {
  return prepareFor(V.recipients(p.recipients), V.fee(p.feeRate))
}))

// Baut + signiert eine TX (sendet NICHT). Wird von „Senden“ und von der Swap-Einzahlung benutzt.
async function prepareFor(recipients, feeRate) {
  if (!session || !session.priv) throw new Error('Locked')
  prepared = null
  const net = (session.network === 'test' || session.network === 'testnet') ? 'test' : 'main'
  // Vorher: collectSources(mnemonic, …) bekam falsche Argumente → es wurde nur die
  // Index-Adresse benutzt, obwohl das Guthaben aller HD-Adressen angezeigt wurde.
  const sidAtStart = session.id
  // 1.0.5 fix: a complete fetch from the last SEND_REUSE_MS (also the normal balance load right after unlock) is reused; a running balance
  // refresh is awaited first instead of starting a second full address scan in parallel.
  let funds = (fundsCache && fundsCache.sid === sidAtStart && fundsCache.funds && fundsCache.funds.complete && Date.now() - fundsCache.at < SEND_REUSE_MS) ? fundsCache.funds : null
  if (!funds) {
    const running = Array.from(fundsInflight.entries()).filter(function (kv) { return kv[0].indexOf(sidAtStart + '|') === 0 }).map(function (kv) { return kv[1] })
    if (running.length) { try { await Promise.all(running) } catch (e) { /* the fresh fetch below decides */ } }
    if (!session || session.id !== sidAtStart) throw new Error('Locked')
    funds = await sessionFunds(undefined, { fresh: true }) // Nachtrag 9: Senden immer mit frischen UTXO-Listen
  }
  if (!session || session.id !== sidAtStart) throw new Error('Locked') // r6: inzwischen gesperrt/gewechselt → nichts signieren
  if (!funds.complete) throw new Error('Saldo konnte nicht vollständig geladen werden – bitte später erneut versuchen. (' + funds.errors[0] + ')')
  if (!funds.sources.length) throw new Error('Keine ausgebbaren Münzen (UTXOs) gefunden')
  // r8: frische Wechselgeld-Adresse (HD-Wallets) – null bei WIF/Kallubi/Einzeladresse (Wechselgeld bleibt an der Sendeadresse)
  const ch = await changeMod.chooseChange(session, funds, changeDeps)
  if (!session || session.id !== sidAtStart) throw new Error('Locked')
  const prep = await core.prepareSend({
    priv: session.priv,
    fromAddr: session.address,
    network: net,
    recipients: recipients,
    feeRate: feeRate, // sat/kB, Prüfung in wallet-fee.cjs
    sources: funds.sources,
    change: ch ? ch.change : null,
    rederive: ch ? ch.rederive : null
  })
  if (!session || session.id !== sidAtStart) throw new Error('Locked')
  // App-interne Zeitsperren (timelocks.json) respektieren
  const locked = Number(timelock.getLockedSats(session.address)) || 0
  if (locked > 0 && prep.summary.total > funds.sats - locked) throw new Error('Zu wenig verfügbar (gesperrt: ' + locked + ' sats)')
  const id = require('crypto').randomBytes(16).toString('hex')
  prepared = { id: id, at: Date.now(), sessionId: session.id, prep: prep, large: isLargeSend(prep.summary, funds.sats), sendAll: isSendAll(prep.summary, funds.sats) }
  return Object.assign({ prepareId: id, expiresInSec: PREPARED_TTL_MS / 1000, network: net, sendAll: prepared.sendAll, large: prepared.large, needsPassword: true }, prep.summary)
}

/** r6: Warnstufen für die Bestätigung (Hauptprozess entscheidet, nicht das Fenster) */
const LARGE_SEND_SATS = cfg.LARGE_SEND_SATS || 10000000 // 0,1 BSV
function isSendAll(summary, totalSats) {
  return Number(summary.change || 0) === 0 && Number(totalSats) > 0 && Number(summary.total) >= Number(totalSats)
}
function isLargeSend(summary, totalSats) {
  const amt = Number(summary.amount || 0)
  return amt >= LARGE_SEND_SATS || (Number(totalSats) > 0 && amt >= Number(totalSats) * 0.5 && amt >= 100000)
}

/** r5: Text für die zweite, native Bestätigung (Main zeigt die Werte der wirklich signierten TX). */
function nativeConfirmText(summary, lang, network, warn) {
  const en = lang !== 'de' // before i18n-105: everything except 'de' was English; still true for unknown values
  const X = en && lang !== 'en' && NATIVE_I18N && NATIVE_I18N.isExtra(lang) ? lang : null
  const tx = function (key, d, e) { return X ? NATIVE_I18N.pick(X, key, d, e) : (en ? e : d) }
  const loc = (typeof KH !== 'undefined' && KH && KH.numLocale) ? KH.numLocale(lang) : (en ? 'en-US' : 'de-DE') // i18n-105: Format der gewählten Sprache
  const fmtS = function (n) { return Number(n || 0).toLocaleString(loc, { numberingSystem: 'latn' }) + ' sats' }
  const fmtB = function (n) { return (typeof KH !== 'undefined' && KH && KH.formatBsv) ? KH.formatBsv(Number(n || 0), lang === 'de' ? 'de' : (en && !X ? 'en' : lang)).replace(/\u00a0BSV$/, ' BSV') : (Number(n || 0) / 1e8).toLocaleString(loc, { minimumFractionDigits: 8, maximumFractionDigits: 8 }) + ' BSV' }
  const lines = []
  ;(summary.recipients || []).forEach(function (r) {
    lines.push(tx('native.to', 'An: ', 'To: ') + r.address)
    lines.push(tx('native.amount', 'Betrag: ', 'Amount: ') + fmtB(r.satoshis) + ' (' + fmtS(r.satoshis) + ')')
  })
  lines.push(tx('native.networkFee', 'Netzwerkgebühr: ', 'Network fee: ') + fmtS(summary.fee))
  lines.push(tx('native.total', 'Gesamt: ', 'Total: ') + fmtB(summary.total) + ' (' + fmtS(summary.total) + ')')
  lines.push(network === 'main' ? tx('native.netMain', 'Netz: MAINNET (echtes Geld)', 'Network: MAINNET (real money)') : tx('native.netTest', 'Netz: TESTNET (Testgeld)', 'Network: TESTNET (test coins)'))
  return {
    title: tx('native.title', 'BSV senden', 'Send BSV'),
    message: (warn && warn.sendAll ? tx('native.warnAll', 'ACHTUNG: Das sendet dein GESAMTES Guthaben. ', 'WARNING: this sends your ENTIRE balance. ') : '') +
      (warn && warn.large && !warn.sendAll ? tx('native.warnLarge', 'ACHTUNG: großer Betrag. ', 'WARNING: large amount. ') : '') +
      tx('native.message', 'Jetzt wirklich senden? Das kann man nicht rückgängig machen.', 'Really send now? This cannot be undone.'),
    detail: lines.join('\n'),
    buttons: [tx('native.cancel', 'Abbrechen', 'Cancel'), tx('native.sendNow', 'Jetzt senden', 'Send now')]
  }
}

ipcMain.handle('chain:confirmSend', wrap(async function (p) {
  if (!session || !session.priv) throw new Error('Locked')
  V.hex(p.prepareId, 32, 'prepareId')
  // r6 (H4): VOR dem Senden das Wallet-Passwort erneut prüfen – hier im Hauptprozess, nicht im Fenster. Die Wallet-Datei wird wirklich
  // entschlüsselt. 5 Fehlversuche → 30 s Sperre und die Sitzung wird gesperrt. Bei falschem Passwort bleibt die vorbereitete TX (2 Min.) erhalten.
  try {
    guard.verifySendPassword(store, lockout, session, p.password)
  } catch (e) {
    if (e && e.code === 'TOO_MANY_TRIES') { prepared = null; dropSession() }
    throw e
  }
  const cur = prepared
  prepared = null // nur einmal verwendbar
  if (!cur || p.prepareId !== cur.id) throw new Error('Keine passende vorbereitete Transaktion – bitte erneut „Senden“')
  if (cur.sessionId !== session.id) throw new Error('Wallet gewechselt – bitte erneut „Senden“')
  if (Date.now() - cur.at > PREPARED_TTL_MS) throw new Error('Bestätigung abgelaufen (2 Min.) – bitte erneut „Senden“')
  // r5: zweite Bestätigung als echtes System-Fenster (kann vom Web-Inhalt nicht nachgebaut/umgangen werden)
  const t = nativeConfirmText(cur.prep.summary, V.lang(p.lang), session.network, { sendAll: cur.sendAll, large: cur.large })
  const ans = await dialog.showMessageBox(mainWindow, {
    type: 'warning', title: t.title, message: t.message, detail: t.detail,
    buttons: t.buttons, defaultId: 0, cancelId: 0, noLink: true
  })
  if (!ans || ans.response !== 1) { const e = new Error('SEND_CANCELLED'); throw e }
  // r10: das System-Fenster kann lange offen stehen – danach darf eine inzwischen abgelaufene (veraltete Münzen) Transaktion nicht mehr raus
  if (Date.now() - cur.at > PREPARED_TTL_MS + 3 * 60 * 1000) throw new Error('Bestätigung abgelaufen (2 Min.) – bitte erneut „Senden“')
  fundsCache = null
  fundsGen++
  if (!session || session.id !== cur.sessionId) throw new Error('Wallet gewechselt – bitte erneut „Senden“')
  const sessAtSend = session // r8: auch wenn währenddessen gesperrt wird, gehört der Zähler zu DIESER Wallet
  const noteChange = function () { try { changeMod.noteMaybeBroadcast(sessAtSend, cur.prep, changeDeps) } catch (x) { /* Zähler ist nur eine Absicherung; die Kette ist die Wahrheit */ } }
  let sent
  try {
    sent = await core.broadcastPrepared(cur.prep)
  } catch (e) {
    const msg = String((e && e.message) || e)
    // Klare Ablehnung durch den Server → Geld ist NICHT raus (Wechselgeld-Zähler rückt NICHT vor).
    if (!changeMod.mayHaveBeenBroadcast(msg)) throw e
    // r8: ab hier kann die TX im Netz sein (unklar / Antwort mit fremder txid) → Wechselgeld-Adresse gilt als benutzt, nie wieder verwenden
    noteChange()
    if (/fremde txid/.test(msg)) throw e
    throw new Error('BROADCAST_UNCLEAR ' + cur.prep.txid)
  }
  noteChange() // r8: Wechselgeld-Zähler hinter die benutzte Adresse (angenommen)
  // 1.0.5: show the sent tx in the history right away (unconfirmed) until the node lists it
  try {
    const sm = cur.prep.summary || {}
    historyMod.noteSent({ txid: sent.txid, raw: cur.prep.raw, network: sessAtSend.network, addresses: (sm.fromAddresses || []).concat(sm.changeAddress ? [sm.changeAddress] : []) })
  } catch (x) { /* display only */ }
  return sent
}))

/** r5 (#36): Höchstbetrag „Alles senden“ – Main rechnet mit ALLEN Münzen und echter Gebühr. */
ipcMain.handle('chain:maxSend', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  const funds = await sessionFunds(undefined, { fresh: true }) // Nachtrag 9: Max immer mit frischen UTXO-Listen
  if (!funds.complete) throw new Error('Saldo konnte nicht vollständig geladen werden – bitte später erneut versuchen.')
  const values = []
  funds.sources.forEach(function (s) { s.utxos.forEach(function (u) { values.push(Number(u.value)) }) })
  const locked = Number(timelock.getLockedSats(session.address)) || 0
  return core.maxSendable(values, V.fee(p && p.feeRate), locked)
}))

/** r5 (#11): Gebühr-Schätzung mit den echten Münzen (ohne Signieren). */
ipcMain.handle('chain:estimateFee', wrap(async function (p) {
  const funds = await estimateFunds()
  if (!funds.complete) return null
  const values = []
  funds.sources.forEach(function (s) { s.utxos.forEach(function (u) { values.push(Number(u.value)) }) })
  values.sort(function (a, b) { return b - a })
  const amount = Number(p && p.amount)
  const outputs = Math.max(1, Math.min(Number(p && p.outputs) || 1, 50))
  if (!Number.isSafeInteger(amount) || amount <= 0) return null
  try {
    const plan = require('./wallet-fee.cjs').planCoins(values, amount, outputs, V.fee(p && p.feeRate))
    return { fee: plan.fee, inputs: plan.count }
  } catch (e) { return { insufficient: true } }
}))

ipcMain.handle('chain:cancelSend', wrap(function () {
  prepared = null
  return true
}))

// r5 (#7, #41): Verlauf über ALLE eigenen Adressen (wie der Saldo), „Mehr laden“ bis 100
// 1.0.5: address set derived from the seed like the balance (receive 0..cursor, change 0..counter, plus cache) - never waits for a balance load
function historyAddrs (s) {
  return historyMod.historyAddresses(s, { sessionAddresses: sweep.sessionAddresses, recvMod: recvMod, changeMod: changeMod, changeDeps: changeDeps })
}
ipcMain.handle('chain:history', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  return historyMod.historyAll(historyAddrs(session), session.network, V.optInt(p && p.limit, 1, 500, 'limit') || 20)
}))
// r5 (#7): Betrag + Richtung einer Transaktion (aus den Roh-TX, nur lesend)
ipcMain.handle('chain:txDetail', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  return historyMod.txDetail(V.hex64(p.txid), historyAddrs(session), session.network)
}))
// 1.0.5: history as CSV (same columns as the Android wallet); rows are checked in wallet-history.cjs
ipcMain.handle('history:exportCsv', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  const rows = p && p.rows
  if (!Array.isArray(rows) || rows.length > 500) throw new Error('IPC_INVALID')
  const csv = historyMod.csvFromRows(rows)
  const res = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'kallubi-transactions-' + new Date().toISOString().slice(0, 10) + '.csv',
    filters: [{ name: 'CSV', extensions: ['csv'] }]
  })
  if (res.canceled || !res.filePath) return { saved: false }
  guard.writeFileVerified(res.filePath, csv)
  return { saved: true, rows: rows.length }
}))
// r5 (#39, #40): echte Adressprüfung (Prüfsumme + Netz) schon beim Tippen
ipcMain.handle('util:validateAddress', wrap(function (p) {
  const net = V.network(p.network)
  return core.isValidAddress(V.str(p.address, 200, 'address').trim(), net)
}))

ipcMain.handle('chain:price', wrap(async function () {
  return chain.price()
}))

/* ---------- r4/r9: Swap über den Kallubi-Swap-Proxy (nur KAUFEN). Netzwerk nur hier im Main-Prozess. ---------- */
const swapLib = require('./wallet-swap.cjs')
const swapClient = swapLib.createClient(swapLib.resolveBase(process.env.KALLUBI_SWAP_BASE, app.isPackaged))
function swapSession() {
  if (!session) throw new Error('Locked')
  if (session.network !== 'main') throw new Error('Swap nur im Mainnet')
  return session
}
// OK B2 (3.12.): alle eigenen Adressen der Sitzung (ohne Netz) – Rückerstattungs-/Zielfeld darf keine davon sein.
// BSV-Mainnet „1…“ gilt formal auch als BTC/BCH-Altadresse; eine Rückerstattung dorthin wäre für Nutzer verloren. Gleiche Menge wie Android ownAddressesLocal.
const SWAP_OWN_GAP = 20
let swapOwnMemo = null
function swapOwnSet (s) {
  let recvOwn = []
  try { recvOwn = recvMod.ownLocal(s, changeDeps, SWAP_OWN_GAP) } catch (e) { recvOwn = [] } // 1.0.5: receive addresses 0..shown+20
  const key = (s.changeAddrs || []).length + '|' + sweep.knownPaths(s.id).length + '|' + recvOwn.length
  if (swapOwnMemo && swapOwnMemo.s === s && swapOwnMemo.key === key) return swapOwnMemo.set
  const set = new Set(sweep.sessionAddresses(s))
  recvOwn.forEach(function (a) { set.add(a) })
  try { changeMod.ownChangeAddresses(s, changeDeps).forEach(function (a) { set.add(a) }) } catch (e) { /* weiter */ }
  if (s.mnemonic) {
    try {
      const cx = changeMod.chainCtx(s, changeDeps)
      if (cx) {
        const n = Math.min(changeMod.MAX_CHANGE_INDEX, changeMod.persistedNext(s, cx, changeDeps, false) + SWAP_OWN_GAP)
        for (let i = 0; i < n; i++) set.add(cx.addrOf(changeMod.changePath(cx.base, i)))
      }
    } catch (e) { /* weiter */ }
    try {
      const d = sweep.fastAddressDeriver(s.mnemonic, s.passphrase || '', cfg.netKey(s.network))
      sweep.accountBases(s, sweep.loadKnown(s.id)).forEach(function (b) { for (let i = 0; i < SWAP_OWN_GAP; i++) { set.add(d(b + '/0/' + i)); set.add(d(b + '/1/' + i)) } })
    } catch (e) { /* weiter */ }
  }
  swapOwnMemo = { s: s, key: key, set: set }
  return set
}
ipcMain.handle('swap:isOwn', wrap(async function (p) {
  const s = swapSession()
  V.obj(p)
  const a = String(p.address == null ? '' : p.address).trim()
  return a.length > 0 && a.length <= 200 && swapOwnSet(s).has(a)
}))
// Alle Swap-Prüfungen gelten HIER (Main) – ein Aufruf am Fenster vorbei hilft nichts.
let swapCreating = false  // verhindert zwei gleichzeitige Anlegen-Aufrufe (Doppelklick)
// Verkauf (BSV → X): nur wenn Build-Schalter UND Proxy ihn freigeben. Sonst wird er hier hart abgelehnt.
async function swapRequireSell() {
  if (!swapLib.SELL_FLAG) throw new Error('Swap: sell_disabled')
  const caps = await swapClient.capabilities()
  if (!swapLib.sellAllowed(caps)) throw new Error('Swap: sell_disabled')
}
ipcMain.handle('swap:config', wrap(async function () {
  if (session && session.network !== 'main') throw new Error('Swap nur im Mainnet')
  return swapClient.config()
}))
ipcMain.handle('swap:quote', wrap(async function (p) {
  swapSession()
  V.obj(p)
  const from = V.str(p.from, 12, 'from', { required: true }); const to = V.str(p.to, 12, 'to', { required: true })
  if (!swapLib.COINS[from] || !swapLib.COINS[to] || from === to || (from !== 'bsv' && to !== 'bsv')) throw new Error('Ungültiges Tauschpaar')
  if (from === 'bsv') await swapRequireSell()
  const amount = swapLib.checkAmount(V.str(String(p.amount == null ? '' : p.amount), 40, 'amount'), from)
  swapEstimate = null
  const seq = ++swapQuoteSeq
  const res = await swapClient.quote(from, to, amount)
  if (seq === swapQuoteSeq && session && session.network === 'main') swapEstimate = swapLib.rememberEstimate(from, to, amount, res)
  return res
}))
ipcMain.handle('swap:create', wrap(async function (p) {
  const s = swapSession()
  V.obj(p)
  if (swapCreating) throw new Error('Swap: swap_busy')
  swapCreating = true
  try {
    // 1.0.5: buy (X → BSV) pays out to the current rotating receive address; sell (off in this build) keeps the main address as refund
    const toBsv = String(p.to || '').trim().toLowerCase() === 'bsv'
    const payout = toBsv ? await swapPayoutAddress(s) : s.address
    if (session !== s) throw new Error('Locked')
    const body = swapLib.buildCreate({ from: V.str(p.from, 12, 'from'), to: V.str(p.to, 12, 'to'), amount: V.str(String(p.amount == null ? '' : p.amount), 40, 'amount'), address: V.str(p.address, 200, 'address'), refundAddress: V.str(p.refundAddress, 200, 'refundAddress') }, payout, s.network)
    // OK B2: eigene Wallet-Adresse nie als Rückerstattung bzw. Ziel (gleiche Prüfung wie Android)
    const ownSet = swapOwnSet(s)
    if (body.from !== 'bsv' && ownSet.has(String(body.refundAddress).trim())) throw new Error('Swap: refund_is_own')
    if (body.from === 'bsv' && ownSet.has(String(body.address).trim())) throw new Error('Das ist deine eigene BSV-Adresse – bitte die Adresse der anderen Coin eintragen')
    if (body.from === 'bsv') await swapRequireSell()
    // Anlegen nur mit passender, frischer, aktiver Schätzung über dem Mindestbetrag – und nur einmal je Schätzung
    const est = swapEstimate; swapEstimate = null
    swapLib.checkEstimateFor(est, body)
    const res = await swapClient.create(body)
    swapLib.checkCreated(res, body)
    // Merkdatei nur für spätere Einzahlungs-Prüfung (Verkauf); beim Kauf darf ein Schreibfehler den bereits angelegten Auftrag nicht verstecken
    try {
      swapMemFile.remember(res.id, {
        from: body.from,
        provider: swapLib.providerFor(body.from),
        payinAddress: res.payinAddress,
        sats: body.from === 'bsv' ? swapLib.bsvToSats(body.amount) : 0,
        demo: !!res.demo
      })
    } catch (e) { if (body.from === 'bsv') throw e }
    return Object.assign({}, res, { ownAddress: payout, walletAddress: s.address })
  } finally { swapCreating = false }
}))
ipcMain.handle('swap:status', wrap(async function (p) {
  const s = swapSession()
  V.obj(p)
  const id = V.str(p.id, 80, 'id')
  const mem = swapMemFile.get(id)
  const st = await swapClient.status(id, mem && mem.provider)
  // Antwort muss zu genau diesem Tausch gehören (Nummer) – sonst nicht anzeigen/speichern
  if (!st || typeof st.id !== 'string' || st.id !== id) throw new Error('Swap: ungültige Antwort')
  // Kauf: die Auszahlung geht immer an die eigene Adresse dieser Wallet (wenn der Dienst sie nennt)
  // 1.0.5: every own address counts (main, rotated receive addresses up to cursor+20, change) – older swaps to the main address stay valid
  if (st.payoutAddress && st.toCurrency === 'bsv' && !swapLib.isOwnPayout(st.payoutAddress, swapOwnSet(s))) throw new Error('Swap gehört nicht zu dieser Wallet')
  return st
}))
// BSV → X: Einzahlung an den Anbieter. Nur mit Verkauf (in diesem Build AUS). Adresse + Betrag kommen aus dem Swap (by-id), NICHT aus dem Renderer.
ipcMain.handle('swap:prepareDeposit', wrap(async function (p) {
  const s = swapSession()
  await swapRequireSell()
  const id = V.str(p.id, 80, 'id')
  const mem = swapMemFile.get(id)
  if (mem && mem.demo) throw new Error('DEMO-Swap: keine echte Zahlung möglich')
  const st = await swapClient.status(id, mem && mem.provider)
  if (!st || st.id !== id) throw new Error('Swap: ungültige Antwort')
  const dep = swapLib.depositFromStatus(st, s.address, mem)
  const prep = await prepareFor([{ address: dep.address, satoshis: dep.satoshis }], V.fee(p.feeRate))
  return Object.assign({ swapId: id }, prep)
}))

ipcMain.handle('timelock:list', wrap(function () {
  if (!session) throw new Error('Locked')
  return timelock.loadLocks().filter(function (l) { return l.address === session.address })
}))

// r5 (#10): nur ganze sats, höchstens das frei verfügbare Guthaben (Main prüft selbst)
// R3 (Punkt 4): frei verfügbares Guthaben für Tresor anlegen/aufstocken – Quelle ist IMMER der Main-Saldo (nie das Fenster).
//  1. Letzter vollständiger Stand dieser Sitzung, höchstens LASTGOOD_DIRECT_MS (2 Min.) alt → sofort, ohne neuen Abruf.
//  2. Sonst EIN frischer Abruf; ist der unvollständig: letzter vollständiger Stand derselben Sitzung, höchstens 10 Min. alt.
async function vaultAvailable () {
  const sid = session.id
  async function fetchFunds () {
    try { return await sessionFunds() } catch (e) {
      if (/^Locked$/.test(String((e && e.message) || e))) throw e
      return { complete: false, sats: null, errors: [String((e && e.message) || e)] }
    }
  }
  const lgCache = function () {
    return (lastGood && lastGood.sid === sid) ? { sid: sid, at: lastGood.at, funds: { complete: true, sats: lastGood.sats } } : (fundsCache || null)
  }
  let funds = null
  let cacheMs = timelock.LASTGOOD_DIRECT_MS
  const recent = lgCache()
  if (!(recent && Date.now() - recent.at <= timelock.LASTGOOD_DIRECT_MS)) {
    funds = await fetchFunds()
    cacheMs = timelock.LASTGOOD_MAX_MS
  }
  if (!session || session.id !== sid) throw new Error('Locked')
  const locked = Number(timelock.getLockedSats(session.address)) || 0
  return timelock.availableSatsForLock({ fresh: funds, cache: lgCache(), sessionId: session.id, now: Date.now(), cacheMs: cacheMs, lockedSats: locked }).availableSats
}

// r5 (#10): nur ganze sats, höchstens das frei verfügbare Guthaben (Main prüft selbst)
ipcMain.handle('timelock:create', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  const availableSats = await vaultAvailable()
  return timelock.createTimelock({
    address: session.address,
    lockSats: V.int(p.lockSats, 1, 21e14, 'lockSats'),
    // R3: Schnellwahl (1w/1m/3m/6m/1y) ODER eigenes Ende (Datum + Uhrzeit, Unix-Sekunden; 1 Min. bis 20 Jahre) ODER ganze Stunden (alt)
    preset: p.preset != null ? V.str(p.preset, 4, 'preset') : undefined,
    hours: p.untilUnix != null || p.preset != null ? undefined : V.int(p.hours, 1, 175200, 'hours'),
    untilUnix: p.untilUnix != null ? V.int(p.untilUnix, 1, 9999999999, 'untilUnix') : undefined,
    name: p.name != null ? V.str(p.name, 80, 'name') : undefined,
    goalSats: p.goalSats != null ? V.int(p.goalSats, 1, 21e14, 'goalSats') : undefined,
    availableSats: availableSats
  })
}))

ipcMain.handle('timelock:early', wrap(function (p) {
  if (!session) throw new Error('Locked')
  return timelock.requestEarly({ id: V.str(p.id, 64, 'id'), address: session.address })
}))
ipcMain.handle('timelock:earlyCancel', wrap(function (p) {
  if (!session) throw new Error('Locked')
  return timelock.cancelEarly({ id: V.str(p.id, 64, 'id'), address: session.address })
}))
ipcMain.handle('timelock:topup', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  const availableSats = await vaultAvailable()
  return timelock.topUp({ id: V.str(p.id, 64, 'id'), address: session.address, addSats: V.int(p.addSats, 1, 21e14, 'addSats'), availableSats: availableSats })
}))

ipcMain.handle('timelock:unlock', wrap(function (p) {
  if (!session) throw new Error('Locked')
  return timelock.unlockTimelock({ lockEntry: V.obj(p.lockEntry), address: session.address })
}))

ipcMain.handle('timelock:lockedSats', wrap(function () {
  if (!session) throw new Error('Locked')
  return timelock.getLockedSats(session.address)
}))


/* r7: verschlüsselte Nutzerdaten je Wallet (Adressbuch, zuletzt verwendet, Kauf-Verlauf) – Schlüssel nur hier, Fenster bekommt nur die Listen */
function udSession(p) {
  if (!session) throw new Error('Locked')
  // Jede Anfrage nennt die Wallet, für die das Fenster sie gestellt hat. Wurde inzwischen gesperrt und eine ANDERE Wallet entsperrt,
  // darf eine verspätete Anfrage nicht in deren Ablage schreiben (Fund der Fehlersuche, Runde 3).
  if (V.id(p && p.walletId) !== session.id) throw new Error('Locked')
  return session
}
function udList(v, max, name) {
  if (!Array.isArray(v) || v.length > max) throw bad(name)
  if (JSON.stringify(v).length > userdataMod.LIMITS.bytes) throw bad(name)
  return v
}
ipcMain.handle('userdata:load', wrap(function (p) {
  const r = userdata.load(udSession(p))
  return { contacts: r.doc.contacts, recent: r.doc.recent, swaps: r.doc.swaps, status: r.status }
}))
ipcMain.handle('userdata:save', wrap(function (p) {
  const kind = V.str(p.kind, 12, 'kind', { required: true })
  if (userdataMod.KINDS.indexOf(kind) < 0) throw bad('kind')
  return userdata.save(udSession(p), kind, udList(p.list, userdataMod.LIMITS[kind], 'list'))
}))
ipcMain.handle('userdata:migrate', wrap(function (p) {
  const sess = udSession(p)
  const L = userdataMod.LIMITS
  // das Fenster schickt die alten Klartext-Listen; höchstens die Obergrenzen + etwas Reserve, nie mehr als 512 KB
  return userdata.migrate(sess, {
    contacts: p.contacts == null ? [] : udList(p.contacts, L.contacts * 2, 'contacts'),
    recent: p.recent == null ? [] : udList(p.recent, 50, 'recent'),
    swaps: p.swaps == null ? [] : udList(p.swaps, 500, 'swaps')
  })
}))

ipcMain.handle('node:status', wrap(async function () {
  const st = settings.load()
  const n = await nodeMod.getSyncStatus()
  return Object.assign({ source: st.source }, n)
}))
ipcMain.handle('node:setSource', wrap(function (p) {
  const src = V.str(p && p.source, 10, 'source') || 'auto'
  if (settings.SOURCES.indexOf(src) < 0) throw new Error('Bad source')
  return settings.save({ source: src })
}))

ipcMain.handle('ui:copy', wrap(async function (p) {
  const { clipboard } = require('electron')
  const text = V.str(p && p.text, 2000, 'text')
  if (!text) throw new Error('COPY_EMPTY')
  // r6 (H1): Seed-Wörter, WIF und Hex-Schlüssel gehen NIE in die Zwischenablage – auch nicht, wenn ein Fehler in der Oberfläche es versucht.
  // Ausnahme: 64 Hex-Zeichen mit kind:'txid' (Transaktions-ID, öffentlich; sieht aus wie ein Schlüssel).
  const isTxid = p && p.kind === 'txid' && /^[0-9a-f]{64}$/i.test(text.trim())
  if (!isTxid && guard.isSecretLike(text)) throw new Error('COPY_SECRET_BLOCKED')
  // Ab Electron 44 kann writeText ein Promise liefern → abwarten
  await clipboard.writeText(text)
  // Alles, was wir kopieren, nach 60 s wieder löschen (nur wenn dort noch genau das steht)
  if (secretClip && secretClip.timer) clearTimeout(secretClip.timer)
  secretClip = { hash: sha(text), timer: null }
  secretClip.timer = setTimeout(clearSecretClipboard, CLIPBOARD_CLEAR_SEC * 1000)
  return { clearsInSec: CLIPBOARD_CLEAR_SEC }
}))

/* r5 (#12): Einstellungen, die Main kennen muss (Sperrzeit) + „Saldo verbergen“ merken (#18) */
ipcMain.handle('settings:get', wrap(function () {
  const st = settings.load()
  return { autoLockMin: st.autoLockMin, hideBalance: st.hideBalance }
}))
ipcMain.handle('settings:set', wrap(function (p) {
  const patch = {}
  if (p.autoLockMin != null) patch.autoLockMin = V.int(p.autoLockMin, 1, 60, 'autoLockMin')
  if (p.hideBalance != null) patch.hideBalance = !!p.hideBalance
  const st = settings.save(patch)
  idleMs = st.autoLockMin * 60 * 1000
  touchIdle()
  return { autoLockMin: st.autoLockMin, hideBalance: st.hideBalance }
}))
// r5 (#12): Mausklicks/Scrollen im Fenster zählen als Aktivität (wrap() ruft touchIdle auf)
function changeZoom(dir) {
  const cur = settings.load().zoom
  const next = settings.normZoom(dir === 'in' ? cur + 0.1 : dir === 'out' ? cur - 0.1 : 1)
  settings.save({ zoom: next })
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.setZoomFactor(next)
  return next
}
ipcMain.handle('ui:zoom', wrap(function (p) {
  const dir = V.str(p && p.dir, 6, 'dir')
  if (dir !== 'in' && dir !== 'out' && dir !== 'reset') throw new Error('IPC_INVALID')
  return changeZoom(dir)
}))
ipcMain.handle('ui:activity', wrap(function () { touchIdle(); return true }))

ipcMain.handle('ui:openExternal', wrap(function (p) {
  const url = V.url(p && p.url)
  if (!isAllowedExternal(url)) throw new Error('Blocked URL')
  shell.openExternal(url)
  return true
}))

ipcMain.handle('ui:importFile', wrap(async function () {
  const res = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  })
  if (res.canceled || !res.filePaths || !res.filePaths[0]) return null
  return readJsonFileSafe(res.filePaths[0])
}))

/** r5 (#49): nur .json-Dateien bis 1 MB lesen (keine beliebigen Dateien ins Fenster) */
function readJsonFileSafe(file) {
  if (!/\.json$/i.test(String(file))) throw new Error('IMPORT_NOT_JSON')
  const st = fs.statSync(file)
  if (!st.isFile() || st.size > 1024 * 1024) throw new Error('IMPORT_TOO_BIG')
  return fs.readFileSync(file, 'utf8')
}


/* ---------- Offline senden (Beta, nur Testnet): Watch-only + Kallubi Signer. Kein Schlüssel im Fenster, nichts wird dort geparst. ---------- */
let offlineSvc = null
function offlineService() {
  if (!offlineSvc) {
    offlineSvc = offlineMod.createOfflineService({
      chain: chain,
      pending: pendingMod,
      fee: require('./wallet-fee.cjs'),
      broadcastRaw: core.broadcastRaw,
      resolveUncertain: core.resolveUncertainBroadcast,
      qr: function (t) { return require('qrcode').toDataURL(t, { width: 440, margin: 2, errorCorrectionLevel: 'L' }) }
    })
  }
  return offlineSvc
}
function offlinePurpose(v) { if (v !== 'pair' && v !== 'answer') throw bad('purpose'); return v }
ipcMain.handle('offline:status', wrap(async function () {
  const svc = offlineService()
  // 1.0.5: ui = entry points visible (build switch; unpacked test runs may turn it on with KALLUBI_OFFLINE_UI=1)
  const ui = cfg.OFFLINE_SIGNER_UI === true || (!app.isPackaged && process.env.KALLUBI_OFFLINE_UI === '1')
  return { ui: ui, network: offlineMod.NET, mainnetEnabled: svc.mainnetEnabled(), maxSend: svc.maxSend(), disclaimer: await svc.disclaimerAccepted(), state: await svc.state() }
}))
ipcMain.handle('offline:net', wrap(function (p) { return offlineService().setWalletNet(V.str(p.net, 8, 'net', { required: true })) }))
ipcMain.handle('offline:acceptDisclaimer', wrap(function () { return offlineService().acceptDisclaimer() }))
ipcMain.handle('offline:scan', wrap(function (p) { return offlineService().scanFrame(offlinePurpose(p.purpose), V.str(p.text, 2000, 'text', { required: true })) }))
ipcMain.handle('offline:scanReset', wrap(function (p) { return offlineService().scanReset(offlinePurpose(p.purpose)) }))
ipcMain.handle('offline:pair', wrap(function (p) { return offlineService().pair(V.hex(p.token, 16, 'token'), V.str(p.name, 60, 'name')) }))
ipcMain.handle('offline:remove', wrap(function (p) { return offlineService().remove(V.hex(p.id, 16, 'id')) }))
ipcMain.handle('offline:reset', wrap(function (p) { if (V.bool(p.confirm) !== true) throw bad('confirm'); return offlineService().reset() }))
// 1.0.5: rotating receive address of a paired signer; cursor stored encrypted in the open wallet's data (locked: memory only, the chain decides)
ipcMain.handle('offline:receive', wrap(function (p) {
  const sess = session
  return offlineService().receive(V.hex(p.id, 16, 'id'), {
    get: function (first) { if (!sess || session !== sess) return 0; try { return Number(userdata.getChange(sess)[first]) || 0 } catch (e) { return 0 } },
    save: function (first, i) { if (sess && session === sess) userdata.bumpChange(sess, first, i) }
  })
}))
ipcMain.handle('offline:funds', wrap(function (p) { return offlineService().funds(V.hex(p.id, 16, 'id')) }))
ipcMain.handle('offline:prepare', wrap(function (p) {
  const sats = V.str(p.sats, 16, 'sats', { required: true })
  if (!/^\d{1,16}$/.test(sats)) throw bad('sats')
  // UI-Fix 2.12.2026: optional eigener Gebührensatz (ganze Zahl 100–1000 sat/kB; das Offline-Protokoll lehnt mehr als 10× die Normalgebühr ab), sonst die Wallet-Regel „normal“
  let feeKb
  if (p.feeKb != null) { feeKb = p.feeKb; if (!Number.isInteger(feeKb) || feeKb < 100 || feeKb > 1000) throw bad('feeRate') }
  return offlineService().prepare(V.hex(p.id, 16, 'id'), V.str(p.to, 200, 'to', { required: true }), sats, feeKb)
}))
ipcMain.handle('offline:cancel', wrap(function (p) { return offlineService().cancel(V.hex(p.requestId, 32, 'requestId'), V.bool(p.force)) }))
ipcMain.handle('offline:saveRequest', wrap(async function (p) {
  // 2.12.: Anfrage für den PC-Signer als Datei speichern (Text mit einem QR-Teil pro Zeile + PNG je Teil). Nur öffentliche Daten.
  const id = V.hex(p.requestId, 32, 'requestId')
  const r = await offlineService().requestFrames(id)
  if (!r || !r.ok) return r
  const res = await dialog.showOpenDialog(mainWindow, { title: 'Kallubi – Anfrage speichern / Save request', properties: ['openDirectory', 'createDirectory'] })
  if (res.canceled || !res.filePaths || !res.filePaths[0]) return { cancelled: true }
  const dirOut = res.filePaths[0]
  const base = 'kallubi-anfrage-' + id.slice(0, 8)
  const QRCode = require('qrcode')
  const txt = path.join(dirOut, base + '.txt')
  try {
    for (let i = 0; i < r.frames.length; i++) {
      fs.writeFileSync(path.join(dirOut, base + '-teil-' + (i + 1) + '-von-' + r.frames.length + '.png'), await QRCode.toBuffer(r.frames[i], { width: 440, margin: 2, errorCorrectionLevel: 'L' }))
    }
    const body = '# Kallubi Wallet – Anfrage für den PC-Signer (nur öffentliche Daten). Öffnen mit: kallubi-sign offline sign ' + base + '.txt\n' + r.frames.join('\n') + '\n'
    fs.writeFileSync(txt, body)
    if (fs.readFileSync(txt, 'utf8') !== body) throw new Error('SAVE_VERIFY_FAILED')
  } catch (e) { return { error: 'SAVE_FAILED' } }
  return { ok: true, name: base + '.txt', parts: r.frames.length }
}))
ipcMain.handle('offline:camera', wrap(function (p) {
  cameraUntil = V.bool(p.on) ? Date.now() + 5 * 60 * 1000 : 0
  return { ok: true }
}))

ipcMain.handle('ui:qr', wrap(async function (p) {
  const QRCode = require('qrcode')
  const w = Math.max(64, Math.min(Math.round(Number((p && p.width) || 180)) || 180, 600))
  const qtext = V.str(p && p.text, 1000, 'text')
  if (guard.isSecretLike(qtext)) throw new Error('COPY_SECRET_BLOCKED') // r6: auch kein Seed/Schlüssel als QR-Bild
  return QRCode.toDataURL(qtext, { width: w, margin: 2 })
}))

ipcMain.handle('ui:decodeQr', wrap(async function (p) {
  const jsQR = require('jsqr')
  const width = Number(p.width)
  const height = Number(p.height)
  // r5 (#49): Größe begrenzen (Renderer verkleinert auf max. 1024 px)
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 1024 || height > 1024) throw new Error('QR_TOO_BIG')
  if (!p.data || p.data.length !== width * height * 4) throw new Error('QR_BAD_DATA')
  if (!p.data || typeof p.data.length !== 'number') throw new Error('QR_BAD_DATA')
  const data = Uint8ClampedArray.from(p.data)
  const code = jsQR(data, width, height)
  return code ? { data: code.data } : null
}))

ipcMain.handle('wallets:exportEncrypted', wrap(async function (p) {
  if (!session) throw new Error('Locked')
  // r6 (Fehlersuche): auch die Sicherungsdatei nur nach Passwort – sonst könnte jemand an der entsperrten App sie für Offline-Rateversuche mitnehmen.
  const expPw = V.str(p.password, 500, 'password')
  if (!expPw) throw new Error('PASSWORD_MISSING')
  const expId = session.id, expNet = session.network
  withLockout(guard.pwKey(expId, expNet), function () { return store.verifyPassword(expId, expPw, expNet) })
  const src = require('path').join(require('os').homedir(), '.kallubi-bsv-wallet', 'wallets', session.network === 'main' ? 'main' : 'test', session.id + '.enc.json')
  if (!fs.existsSync(src)) throw new Error('Wallet file not found')
  const res = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'kallubi-wallet-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '.json' // kein Wallet-Name/keine Adresse im Dateinamen
  })
  if (res.canceled || !res.filePath) return { saved: false }
  const enc = JSON.parse(fs.readFileSync(src, 'utf8'))
  // r6: „flaches“ Format – die verschlüsselten Felder (salt/iv/tag/data/v) stehen oben in der Datei, daneben Zusatzfelder (kein Schlüssel).
  // So kann die ANDROID-Wallet die Datei direkt importieren (erkennt salt/iv/tag/data) und der Desktop auch (alt: Hülle mit „encrypted“ wird weiter gelesen).
  const payload = Object.assign({
    type: 'kallubi-wallet-export',
    network: session.network,
    name: session.name || '',
    address: session.address,
    // r5 (#1): Pfade der gefundenen Adressen (z. B. m/0/0), damit nach dem Import der volle Saldo zählt – keine Schlüssel, keine Adressen
    knownPaths: sweep.knownPaths(session.id),
    exportedAt: new Date().toISOString()
  }, enc)
  guard.writeFileVerified(res.filePath, JSON.stringify(payload, null, 2)) // r6 (Runde 2): zurücklesen + vergleichen, sonst Datei löschen + Fehler
  return { saved: true, file: res.filePath }
}))

// r5 (#1, #2): Import über wallet-store.importEncryptedPayload – erst prüfen, dann mit eigener ID speichern
// r6: erkennt drei Formate: Desktop (flach oder mit Hülle „encrypted“) und ANDROID-Sicherung (Liste mit encryptedMnemonic v2/v3/v4)
ipcMain.handle('wallets:importEncrypted', wrap(async function (p) {
  const password = V.str(p.password, 500, 'password')
  if (!password) throw new Error('PASSWORD_MISSING')
  const res = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  })
  if (res.canceled || !res.filePaths || !res.filePaths[0]) return null // abgebrochen → keine Meldung
  let data
  try { data = JSON.parse(readJsonFileSafe(res.filePaths[0])) } catch (e) {
    if (/IMPORT_/.test(String(e.message))) throw e
    throw new Error('Unknown export format')
  }
  const net = V.network(p.network)
  const androidImp = require('./wallet-android-import.cjs')
  if (androidImp.isAndroidBackup(data)) {
    const r = store.importAndroidBackup(data, password, V.str(p.name, 80, 'name'), net)
    const first = r.imported[0]
    if (!first && !r.skipped) throw new Error('IMPORT_FORMAT')
    if (!first) throw duplicateImportError(r)
    // r22: gemerkte Pfade aus der Android-Sicherung übernehmen (Adressen frisch aus dem Seed abgeleitet + geprüft)
    let remembered = 0
    r.imported.forEach(function (w) {
      if (w.knownPaths && w.knownPaths.length) {
        try { remembered += sweep.rememberPaths(w.id, store.unlockWallet(w.id, password, net), w.knownPaths) } catch (e) { /* optional */ }
      }
    })
    return { id: first.id, name: first.name, address: first.address, network: first.network, remembered: remembered, count: r.imported.length, skipped: r.skipped, weakPassword: r.weakPassword, android: true }
  }
  let encObj = null
  let meta = {}
  if (data && data.type === 'kallubi-wallet-export' && data.encrypted) {
    encObj = data.encrypted
    meta = { name: typeof data.name === 'string' ? data.name : '' }
  } else if (data && data.salt && data.data) {
    encObj = { v: data.v, salt: data.salt, iv: data.iv, tag: data.tag, data: data.data }
    if (data.kdf) encObj.kdf = data.kdf
    meta = { name: typeof data.name === 'string' ? data.name : '' }
  } else throw new Error('Unknown export format')
  const r = store.importEncryptedPayload(encObj, password, V.str(p.name, 80, 'name'), net, meta)
  let remembered = 0
  if (data && Array.isArray(data.knownPaths) && data.knownPaths.length) {
    try { remembered = sweep.rememberPaths(r.id, store.unlockWallet(r.id, password, net), data.knownPaths.slice(0, 2000)) } catch (e) { remembered = 0 }
  }
  return { id: r.id, name: r.name, address: r.address, network: r.network, remembered: remembered, weakPassword: [...password].length < store.MIN_NEW_PASSWORD }
}))
function duplicateImportError(r) { const e = new Error('WALLET_EXISTS: ' + (r.skipped > 1 ? r.skipped + ' ×' : '')); e.code = 'WALLET_EXISTS'; return e }

// r6: Passwort der geöffneten Wallet ändern (altes prüfen, neues mind. 12 Zeichen) – gleiche Sperre bei Fehlversuchen
ipcMain.handle('wallets:changePassword', wrap(function (p) {
  if (!session) throw new Error('Locked')
  const oldPw = V.str(p.oldPassword, 500, 'oldPassword', { required: true })
  const newPw = V.str(p.newPassword, 500, 'newPassword', { required: true })
  const sid = session.id
  if ([...newPw].length < 12) throw new Error('Password min. 12') // vor der Bremse: Tippfehler beim NEUEN Passwort ist kein Fehlversuch
  withLockout(guard.pwKey(sid, session.network), function () { return store.changePassword(sid, oldPw, newPw, session.network) })
  return true
}))

// r6: Über – Version, Quellcode-Link, Prüfsumme der laufenden App-Datei (AppImage/portable/Exe), Schutz-Status
ipcMain.handle('app:about', wrap(async function () {
  return aboutInfo()
}))
// Manuelle Update-Pruefung: nur Versionsnummer holen und vergleichen (kein Download, kein Installieren). Hintergrund-Abfrage, verlaengert die Auto-Sperre nicht.
ipcMain.handle('app:checkUpdate', wrap(async function () {
  return updateMod.checkForUpdate(app.getVersion())
}))
let aboutCache = null
async function aboutInfo() {
  if (aboutCache) return aboutCache
  const crypto = require('crypto')
  let file = process.env.APPIMAGE || process.env.PORTABLE_EXECUTABLE_FILE || (app.isPackaged ? process.execPath : null)
  let sha256 = null
  let size = 0
  try {
    if (file && fs.existsSync(file)) {
      const st = fs.statSync(file)
      size = st.size
      if (st.size <= 600 * 1024 * 1024) {
        sha256 = await new Promise(function (resolve, reject) {
          const h = crypto.createHash('sha256')
          fs.createReadStream(file).on('data', function (d) { h.update(d) }).on('end', function () { resolve(h.digest('hex')) }).on('error', reject)
        })
      }
    }
  } catch (e) { sha256 = null }
  aboutCache = {
    name: 'Kallubi Wallet',
    version: app.getVersion(),
    electron: process.versions.electron,
    platform: process.platform,
    repo: cfg.REPO_URL,
    file: file ? path.basename(file) : null,
    size: size,
    sha256: sha256,
    packaged: app.isPackaged,
    screenProtection: process.platform === 'win32' || process.platform === 'darwin' ? 'active' : 'unsupported'
  }
  return aboutCache
}

// r6 (Runde 2): nur EINE Instanz – zwei Fenster würden dieselben Wallet-Dateien, Bremse und Zwischenablage-Timer gleichzeitig schreiben.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', function () {
    if (mainWindow && !mainWindow.isDestroyed()) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus() }
  })
  app.whenReady().then(function () {
    if (unsafeEnv.length) {
      const txt = guard.unsafeNetEnvText(unsafeEnv, startupLang())
      try { dialog.showErrorBox(txt.title, txt.body) } catch (e) { /* ohne Bildschirm */ }
      app.exit(2)
      return
    }
    // RC2 (N5): kein Programm-Menü (Windows/Linux) – das Standardmenü enthält „Entwicklertools“. macOS braucht ein Menü für
    // Kopieren/Einfügen und Beenden: dort nur App- und Bearbeiten-Menü, ohne Ansicht/Entwicklertools.
    try {
      if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]))
      else Menu.setApplicationMenu(null)
    } catch (e) { /* Menü ist nur Zusatzschutz */ }
    // defaultSession härten, bevor das Fenster lädt (derselbe Partition wie das Fenster).
    try { netHard.hardenSession(require('electron').session.defaultSession, isAllowedRequest) } catch (e) { /* Session nach ready */ }
    createWindow()
  })
}
// r5 (K1): beim Beenden einen kopierten Seed aus der Zwischenablage entfernen
let quitting = false
app.on('before-quit', function (e) {
  if (!secretClip || quitting) return
  e.preventDefault()
  quitting = true
  clearSecretClipboard().finally(function () { app.quit() })
})
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})
app.on('activate', function () {
  if (unsafeEnv.length) return
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

/** HD-Konto per Gap-Suche durchsuchen (Wallet-Vorlage, z. B. RockWallet). Speichert nichts. */
/** Seed-Import: BIP44 oder Kallubi-Modus automatisch erkennen (nur lesen, speichert nichts). */
ipcMain.handle('wallets:detect', wrap(async function (p) {
  p = p || {}
  return sweep.detectDerivation({ mnemonic: seedcheck.assertSeed(V.str(p.mnemonic, 400, 'mnemonic')), passphrase: V.str(p.passphrase, 300, 'passphrase'), network: V.network(p.network), gap: V.optInt(p.gap, 1, 1000, 'gap') })
}))

ipcMain.handle('wallets:scanHd', wrap(async function (p) {
  p = p || {}
  return sweep.scanSeedAccount({
    mnemonic: seedcheck.assertSeed(V.str(p.mnemonic, 400, 'mnemonic')),
    passphrase: V.str(p.passphrase, 300, 'passphrase'),
    network: V.network(p.network),
    preset: V.str(p.preset, 30, 'preset') || 'bip44',
    gap: V.optInt(p.gap, 1, 1000, 'gap')
  })
}))
