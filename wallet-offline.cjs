'use strict'
/**
 * Offline senden (Beta; Testnet, Mainnet nur nach Freigabe-Schalter) – Hauptprozess. Watch-only: die Wallet kennt nur öffentliche Adressen des Kallubi Signers
 * (alter Offline-Handy) und baut/prüft Zahlungsanfragen. KEIN Schlüssel, KEIN Seed, KEIN Passwort kommt hier vor.
 *
 * Die gesamte Zustandsmaschine (Koppeln, Anfrage bauen, Antwort prüfen, nur EINMAL senden) ist derselbe Code wie in der
 * Android-Wallet (vendor/kallubi-offline, byte-gleich per MANIFEST). Hier stehen nur die Anschlüsse: Datei-Speicher,
 * Kette (vorhandene geprüfte Abfragen) und Broadcast. Das Fenster liefert nur rohe QR-Texte; geparst wird ausschließlich hier.
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const cfg = require('./wallet-config.cjs')
const off = require('./vendor/kallubi-offline/kallubi-offline.js')

const NET = 'test' // Standard-Netz (Testnet); Mainnet nur, wenn die EINE Freigabe MAINNET_ENABLED im gemeinsamen Protokollcode true ist
const DISCLAIMER_VERSION = '1'
const DISCLAIMER_KEY = 'offline-disclaimer'

/** Fehler mit festem Code (die Oberfläche übersetzt den Code; die Meldung selbst wird nie angezeigt). */
function coded (code) { const e = new Error(code); e.code = code; e.offlineCoded = true; return e }

function defaultDir () { return path.join(os.homedir(), '.kallubi-bsv-wallet', 'offline') }

/** Atomarer Datei-Speicher (0700/0600). Schlüsselname wird auf einen sicheren Dateinamen abgebildet. */
/** N8: Offline-Ablage verschlüsseln, wenn das Betriebssystem einen Schlüsselspeicher hat (Windows: DPAPI über safeStorage).
 *  Unter Windows schützt der Dateimodus 0600 nicht. Ohne verfügbare Verschlüsselung bleibt der bisherige Klartext (nur Entwicklung/Test ohne Electron).
 *  Gespeichert wird { kallubiEnc: 1, data: base64 }. Alte Klartext-Dateien werden beim Lesen weiter gelesen und beim nächsten Schreiben verschlüsselt. */
function osCrypt () {
  try {
    const ss = require('electron').safeStorage
    if (ss && typeof ss.isEncryptionAvailable === 'function' && ss.isEncryptionAvailable() && typeof ss.encryptString === 'function' && typeof ss.decryptString === 'function') return ss
  } catch (e) { /* kein Electron oder noch nicht bereit */ }
  return null
}

function fileKv (dir, crypt) {
  function fileOf (key) {
    if (typeof key !== 'string' || !/^[A-Za-z0-9._-]{1,64}$/.test(key)) throw coded('OTHER')
    return path.join(dir, key + '.json')
  }
  function box () { return crypt === undefined ? osCrypt() : crypt }
  function unwrap (raw) {
    let parsed = null
    try { parsed = JSON.parse(raw) } catch (e) { return raw }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.kallubiEnc !== 1) return raw
    const ss = box()
    if (!ss || typeof parsed.data !== 'string') throw new off.KsError('STORE_CORRUPT', 'stored offline data is unreadable (encrypted)')
    try { return ss.decryptString(Buffer.from(parsed.data, 'base64')) } catch (e) { throw new off.KsError('STORE_CORRUPT', 'stored offline data is unreadable (encrypted)') }
  }
  function wrap (value) {
    const ss = box()
    if (!ss) return value
    return JSON.stringify({ kallubiEnc: 1, data: ss.encryptString(value).toString('base64') })
  }
  function writeAtomic (f, text) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    try { fs.chmodSync(dir, 0o700) } catch (e) { /* egal */ }
    const tmp = f + '.' + crypto.randomBytes(6).toString('hex') + '.tmp'
    const fd = fs.openSync(tmp, 'w', 0o600)
    try { fs.writeSync(fd, text); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
    fs.renameSync(tmp, f)
    try { fs.chmodSync(f, 0o600) } catch (e) { /* egal */ }
  }
  return {
    async get (key) {
      const f = fileOf(key)
      if (!fs.existsSync(f)) return null
      const st = fs.statSync(f)
      if (!st.isFile() || st.size > 1024 * 1024) throw new off.KsError('STORE_CORRUPT', 'stored offline data is unreadable (size)')
      const raw = fs.readFileSync(f, 'utf8')
      const plain = unwrap(raw)
      if (plain === raw && box()) {
        try { writeAtomic(f, wrap(plain)) } catch (e) { /* Lesen bleibt gültig, Verschlüsseln beim nächsten Schreiben */ }
      }
      return plain
    },
    async set (key, value) {
      const f = fileOf(key)
      if (typeof value !== 'string' || value.length > 1024 * 1024) throw coded('OTHER')
      writeAtomic(f, wrap(value))
    }
  }
}

/** Protokoll-Netz → Daten-Netz der Wallet ('test' | 'main'); Regtest und alles andere: nie. Mainnet nur mit der Freigabe (sonst MAINNET_REFUSED). */
/* R3 (3.12.2026, Punkt 13) / 1.0.5: Offline-Signer im Mainnet ist ab 1.0.5 AN (Bau-Konstante unten, wie Android-Standard).
   Zusätzlich nötig: Protokoll-Freigabe MAINNET_ENABLED im gemeinsamen Code. */
/* OK B1 (3.12.): in der verpackten App ist der Schalter eine feste Bau-Konstante (wie Android) – die Umgebungsvariable
   wirkt dort NIE (kein Einschalten per Verknüpfung oder „Anleitung“ von Dritten). Nur beim Entwickeln/Testen aus dem Quellordner zählt sie. */
const BUILD_OFFLINE_MAINNET = true // 1.0.5: Offline senden im Mainnet AN (Mainnet-Test KB-54 bestanden, Freigabe 12.12.2026); zusaetzlich nötig: Protokoll-Freigabe MAINNET_ENABLED
function appIsPackaged () {
  try { const e = require('electron'); return !!(e && typeof e === 'object' && e.app && e.app.isPackaged) } catch (e) { return false }
}
function switchFor (o) { return o.build === true || (!o.packaged && o.env === '1') }
function offlineMainnetSwitch () { return switchFor({ build: BUILD_OFFLINE_MAINNET, packaged: appIsPackaged(), env: process.env.KALLUBI_OFFLINE_MAINNET }) }
function mainnetAllowed () { return off.MAINNET_ENABLED === true && offlineMainnetSwitch() }
function walletNetOf (network) {
  off.assertNetworkAllowed(network)
  if (network === 'testnet') return 'test'
  if (network === 'mainnet') { if (!mainnetAllowed()) throw coded('MAINNET_REFUSED'); return 'main' }
  throw coded('NET_MISMATCH')
}
const protoNetOf = function (n) { return n === 'main' ? 'mainnet' : 'testnet' }

function safeSats (n) {
  if (!Number.isSafeInteger(n) || n < 0) throw coded('NET')
  return BigInt(n)
}

/** Kette-Anschluss: vorhandene, streng geprüfte Abfragen + Broadcast mit denselben Schutzregeln wie normales Senden. */
function walletChain (deps, getWalletNet) {
  /** Der Signer muss im selben Netz arbeiten wie die aktive Wallet-Ansicht – sonst fasst nichts die Kette an. */
  const netFor = function (network) {
    const n = walletNetOf(network)
    if (!getWalletNet || getWalletNet() !== n) throw coded('NET_MISMATCH')
    return n
  }
  const chain = deps.chain
  const pending = deps.pending
  const feeMod = deps.fee
  return {
    async balances (addresses, network) {
      const NET = netFor(network)
      const m = await chain.balances(addresses, NET)
      return new Map(Array.from(m.entries()).map(function (e) { return [e[0], safeSats(e[1])] }))
    },
    async utxos (address, network) {
      const NET = netFor(network)
      const raw = await chain.utxosRaw(address, NET)
      return pending.applyPendingToUtxos(address, NET, raw).map(function (u) {
        return { txid: String(u.tx_hash).toLowerCase(), vout: Number(u.tx_pos), satoshis: safeSats(Number(u.value)) }
      })
    },
    /** K-8: Roh-Transaktion einer Münze (eigene, noch unbestätigte Kopie zuerst, sonst Datendienst). Geprüft wird im gemeinsamen Code (Hash = txid, Betrag, eigenes Skript). */
    async rawTx (txid, network) {
      const NET = netFor(network)
      const t = String(txid).toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(t)) throw coded('NET')
      const own = pending.pendingRawHex(t)
      return own || await chain.rawTx(t, NET)
    },
    async used (addresses, network) {
      const NET = netFor(network)
      const m = await chain.addressesUsed(addresses, NET)
      return new Set(addresses.filter(function (a) { return (m.get(a) || 0) > 0 || pending.hasPending(a, NET) }))
    },
    async broadcast (rawHex, info) {
      const NET = netFor(info.network)
      const fee = Number(info.feeSats)
      if (!Number.isSafeInteger(fee) || fee < 0 || fee > cfg.MAX_FEE_SATS) throw coded('FEE_CAP')
      const minFee = Math.floor(((rawHex.length / 2) * cfg.MIN_FEE_RATE * 0.95) / 1000)
      if (fee < minFee) throw coded('FEE_LOW')
      let br
      try {
        br = await deps.broadcastRaw(rawHex, NET, info.txid)
      } catch (e) {
        if (e && e.uncertain) {
          await deps.resolveUncertain(info.txid, NET)
          br = { txid: info.txid }
        } else throw e
      }
      if (br && br.txid && String(br.txid).toLowerCase() !== info.txid) throw coded('BROADCAST_MISMATCH')
      // wie beim normalen Senden lokal merken, bis der Datendienst nachgezogen hat
      const bySource = new Map()
      info.spent.forEach(function (s) { bySource.set(s.address, (bySource.get(s.address) || []).concat([pending.outpoint(s.txid, s.vout)])) })
      const ch = info.change
      bySource.forEach(function (spent, address) {
        pending.recordPendingTx({ txid: info.txid, rawHex: rawHex, network: NET, address: address, spent: spent, change: ch && ch.address === address ? { tx_pos: ch.vout, value: Number(ch.satoshis) } : undefined })
      })
      if (ch && !bySource.has(ch.address)) pending.recordPendingTx({ txid: info.txid, rawHex: rawHex, network: NET, address: ch.address, spent: [], change: { tx_pos: ch.vout, value: Number(ch.satoshis) } })
      return info.txid
    }
  }
}

const str = function (b) { return b === undefined || b === null ? null : String(b) }

/** Fehler → { error: code } (Codes der Protokollschicht; alles andere = 'NET' bzw. 'OTHER'; nie interne Meldungen, nie Geheimnisse). */
function toResult (e) {
  const code = e && typeof e.code === 'string' ? e.code : ''
  if (e instanceof off.KsError && code) return { error: code }
  if (e && e.offlineCoded === true && code) return { error: code }
  if (code === 'BROADCAST_UNCLEAR') return { error: 'BROADCAST_UNCLEAR' }
  const msg = String((e && e.message) || e || '')
  if (/server|netz|network|http|antwort|saldo|verlauf|timeout|zeit|broadcast|fetch/i.test(msg)) return { error: 'NET' }
  return { error: 'OTHER' }
}

/**
 * deps: { dir?, chain, pending, fee, broadcastRaw, resolveUncertain, now?, qr? }
 *   qr(text) → Promise<dataUrl> (nur für Teile, die dieses Modul selbst erzeugt hat)
 */
function createOfflineService (deps) {
  const lastFrames = new Map() // 2.12.: requestIdHex → QR-Teile (öffentlich), nur im Speicher
  const dir = deps.dir || defaultDir()
  const kv = fileKv(dir)
  let walletNet = null // aktives Netz der Wallet-Ansicht ('test' | 'main'); bis die Oberfläche es setzt: alles gesperrt
  const ctl = new off.OfflineController({ kv: kv, chain: walletChain(deps, function () { return walletNet }), now: deps.now })
  /** Sammler für gescannte QR-Teile: höchstens je einer pro Zweck, bei Sperre/Verlassen zurückgesetzt. */
  const assemblers = { pair: new off.FrameAssembler(), answer: new off.FrameAssembler() }
  const lastFrame = { pair: '', answer: '' }

  function signerJson (s) {
    return { id: s.id, name: s.name, label: s.label, network: s.network, fingerprint: s.fingerprint, pairedAt: s.pairedAt, receiveAddresses: s.receiveAddresses, changeAddresses: s.changeAddresses, kind: s.kind }
  }
  function pendingJson (p) {
    return { requestIdHex: p.requestIdHex, signerId: p.signerId, signerName: p.signerName, to: p.to, amount: str(p.amount), fee: str(p.fee), fingerprint: p.fingerprint, createdAt: p.createdAt, expiresAt: p.expiresAt, expired: p.expired, status: p.status, txid: p.txid }
  }
  let previews = new Map() // gescannte, noch nicht bestätigte Kopplung: id → { bytes, preview }

  async function guard (fn) {
    try { return await fn() } catch (e) { return toResult(e) }
  }

  return {
    NET: NET,
    /** Grenzen pro Zahlung (Sats, als Text) je Netz – nur zur Anzeige; durchgesetzt wird sie in prepare(). */
    maxSend () { return { test: String(off.limitsFor('testnet').maxSendSats), main: String(off.limitsFor('mainnet').maxSendSats) } },
    mainnetEnabled () { return mainnetAllowed() },
    /** Die Oberfläche meldet das aktive Netz; unbekannt oder (ohne Freigabe) Mainnet → gesperrt. */
    setWalletNet (n) {
      if (n === 'test' || (n === 'main' && mainnetAllowed())) { walletNet = n; return { ok: true } }
      walletNet = null
      return { error: n === 'main' ? 'MAINNET_REFUSED' : 'NET_MISMATCH' }
    },
    // R3 (Punkt 13, gleich wie Android): Haftungshinweis je Netz – Mainnet braucht eine eigene Zustimmung
    async disclaimerAccepted () {
      try { return (await kv.get(DISCLAIMER_KEY + (walletNet === 'main' ? '.main' : ''))) === DISCLAIMER_VERSION } catch (e) { return false }
    },
    acceptDisclaimer () { return guard(async function () { await kv.set(DISCLAIMER_KEY + (walletNet === 'main' ? '.main' : ''), DISCLAIMER_VERSION); return { ok: true } }) },
    state () {
      return guard(async function () {
        const signers = await ctl.signers()
        const pending = await ctl.pending()
        return { ok: true, signers: signers.map(signerJson), pending: pending.map(pendingJson) }
      })
    },
    /** Einen gescannten QR-Text einsammeln (purpose: 'pair' | 'answer'). Bei vollständiger Nachricht wird sie sofort verarbeitet. */
    scanFrame (purpose, text) {
      return guard(async function () {
        if (purpose !== 'pair' && purpose !== 'answer') throw new off.KsError('BAD_QR', 'unknown purpose')
        if (typeof text !== 'string' || text.length > 2000) throw new off.KsError('BAD_QR', 'bad frame')
        if (text === lastFrame[purpose]) return { ok: true, progress: null, repeat: true }
        lastFrame[purpose] = text
        const asm = assemblers[purpose]
        let st
        try {
          try {
            st = asm.add(text)
          } catch (e) {
            // anderer Code als der bisherige: Sammler neu beginnen (wie jeder Scanner); geprüft wird ohnehin alles
            if (e instanceof off.KsError && e.code === 'WRONG_SESSION') { asm.reset(); st = asm.add(text) } else throw e
          }
        } catch (e) { lastFrame[purpose] = ''; throw e }
        const progress = { received: st.received, total: st.total }
        if (!st.complete) return { ok: true, progress: progress }
        const bytes = asm.message()
        asm.reset()
        lastFrame[purpose] = ''
        if (purpose === 'pair') {
          const preview = ctl.preview(bytes)
          if (!walletNet || walletNetOf(preview.network) !== walletNet) throw coded('NET_MISMATCH')
          const token = crypto.randomBytes(8).toString('hex')
          previews = new Map([[token, { bytes: bytes, preview: preview }]]) // nur die letzte Vorschau bleibt
          return { ok: true, progress: progress, complete: true, token: token, preview: { network: preview.network, fingerprint: preview.fingerprint, label: preview.label, firstAddress: preview.receiveAddresses[0], receiveCount: preview.receiveAddresses.length, changeCount: preview.changeAddresses.length } }
        }
        const res = await ctl.finish(bytes)
        return { ok: true, progress: progress, complete: true, done: { txid: res.txid, to: res.to, amount: str(res.amount), fee: str(res.fee) } }
      })
    },
    scanReset (purpose) {
      if (assemblers[purpose]) { assemblers[purpose].reset(); lastFrame[purpose] = '' }
      if (purpose === 'pair') previews = new Map()
      return { ok: true }
    },
    pair (token, name) {
      return guard(async function () {
        const p = previews.get(String(token))
        if (!p) throw new off.KsError('UNKNOWN_REQUEST', 'no scanned signer to pair')
        const s = await ctl.pair(p.bytes, String(name || ''))
        previews = new Map()
        return { ok: true, signer: signerJson(s) }
      })
    },
    remove (id) { return guard(async function () { await ctl.remove(String(id)); return { ok: true } }) },
    reset () { return guard(async function () { await ctl.reset(); return { ok: true } }) },
    /** 1.0.5: receive address to show for a paired signer (rotates inside the set; see wallet-receive.cjs offlineCheck). */
    receive (id, store) {
      return guard(async function () {
        const s = (await ctl.signers()).filter(function (x) { return x.id === String(id) })[0]
        if (!s) throw new off.KsError('UNKNOWN_SIGNER', 'unknown signer')
        const net = walletNetOf(s.network)
        if (!walletNet || net !== walletNet) throw coded('NET_MISMATCH')
        const r = await require('./wallet-receive.cjs').offlineCheck(s.receiveAddresses, {
          isUsed: function (a) { return deps.chain.addressesUsed(a, net) },
          // 1.0.5 final round: a hit ahead of the shown range needs a real history entry; account pairings also keep the shown index in
          // the signer store (counted by the signer balance even while the wallet is locked)
          hasHistory: function (a) { return deps.chain.history(a, net, 1).then(function (l) { return Array.isArray(l) && l.some(function (x) { return x && /^[0-9a-f]{64}$/i.test(String(x.txid || '')) }) }) },
          noteShown: s.kind === 'account' ? function (i) { return ctl.noteReceiveShown(s.id, i) } : undefined,
          getPersisted: function (first) { return Math.max(store && store.get ? (Number(store.get(first)) || 0) : 0, s.kind === 'account' && Number.isInteger(s.receiveShown) ? s.receiveShown : 0) },
          savePersisted: function (first, i) { if (store && store.save) store.save(first, i) }
        }, s.kind === 'account' ? function (from) { return ctl.receiveAt(s.id, from, 20) } : undefined)
        return Object.assign({ ok: true }, r)
      })
    },
    funds (id) {
      return guard(async function () {
        const f = await ctl.funds(String(id))
        return { ok: true, total: str(f.total), receive: f.receive.map(function (r) { return { address: r.address, sats: str(r.sats) } }), change: f.change.map(function (r) { return { address: r.address, sats: str(r.sats) } }) }
      })
    },
    prepare (id, to, amountSats, feeKb) {
      return guard(async function () {
        if (typeof amountSats !== 'string' || !/^\d{1,16}$/.test(amountSats)) throw new off.KsError('BAD_BUILD', 'amount')
        const amount = BigInt(amountSats)
        if (!walletNet) throw coded('NET_MISMATCH')
        if (amount > off.limitsFor(protoNetOf(walletNet)).maxSendSats) throw new off.KsError('BETA_LIMIT', 'above the beta limit')
        // 28.11.: Standard = gleiche Gebührenregel wie die Wallet (100 sat/kB + 10 %, mind. 50 sats).
        // UI-Fix 2.12.2026: optional eigener Satz 100–1000 sat/kB (max. 10× Normal, Regel des Offline-Protokolls) (Protokoll rechnet in sat/Byte).
        let rate = 'normal'
        if (feeKb != null) {
          if (!Number.isInteger(feeKb) || feeKb < 100 || feeKb > 1000) throw new off.KsError('BAD_BUILD', 'fee rate')
          rate = feeKb / 1000
        }
        let prep = await ctl.prepare(String(id), String(to).trim(), amount, rate)
        // Wallet-Regel: mindestens 50 sats Gebühr (wie normales Senden). Eigener niedriger Satz bei kleiner TX → Satz anheben, neu vorbereiten.
        if (rate !== 'normal' && BigInt(prep.intent.fee) < BigInt(cfg.MIN_FEE_SATS)) {
          const r2 = Math.ceil(rate * cfg.MIN_FEE_SATS / Number(prep.intent.fee) * 1000) / 1000
          await ctl.cancel(prep.requestIdHex, true).catch(function () {})
          prep = await ctl.prepare(String(id), String(to).trim(), amount, r2)
          if (BigInt(prep.intent.fee) < BigInt(cfg.MIN_FEE_SATS)) { await ctl.cancel(prep.requestIdHex, true).catch(function () {}); throw new off.KsError('FEE_LOW', 'below wallet minimum') }
        }
        // Wallet-Obergrenze (10.000 sats) schon hier: Anfrage sofort verwerfen – nichts wird signiert oder gesendet
        if (BigInt(prep.intent.fee) > BigInt(cfg.MAX_FEE_SATS)) { await ctl.cancel(prep.requestIdHex, true).catch(function () {}); throw new off.KsError('FEE_CAP', 'fee above wallet cap') }
        // 2.12.: Teile der Anfrage (öffentliche Daten) für „Anfrage als Datei speichern“ (PC-Signer) merken, höchstens 5
        lastFrames.set(prep.requestIdHex, prep.frames.slice())
        while (lastFrames.size > 5) lastFrames.delete(lastFrames.keys().next().value)
        const qr = deps.qr
        const images = []
        for (const f of prep.frames) images.push(qr ? await qr(f) : '')
        return { ok: true, requestIdHex: prep.requestIdHex, fingerprint: prep.fingerprint, signerName: prep.signerName, frameCount: prep.frames.length, frameImages: images, to: prep.intent.to, amount: str(prep.intent.amount), fee: str(prep.intent.fee), change: str(prep.intent.change) }
      })
    },
    cancel (requestIdHex, force) { return guard(async function () { await ctl.cancel(String(requestIdHex), force === true); lastFrames.delete(String(requestIdHex)); return { ok: true } }) },
    /** 2.12.: QR-Teile einer gerade vorbereiteten, noch offenen Anfrage (nur öffentliche Daten) – für die Datei zum PC-Signer. */
    requestFrames (requestIdHex) {
      return guard(async function () {
        const id = String(requestIdHex)
        const open = (await ctl.pending()).some(function (p) { return p.requestIdHex === id && p.status === 'open' && !p.expired })
        const frames = lastFrames.get(id)
        if (!open || !frames) throw new off.KsError('UNKNOWN_REQUEST', 'no open request')
        for (const f of frames) off.parseFrame(f) // nur echte Protokoll-Teile
        return { ok: true, frames: frames.slice() }
      })
    },
    _dir: dir,
    _controller: ctl // nur für Tests
  }
}

module.exports = { walletNetOf, mainnetAllowed, coded, createOfflineService, fileKv, walletChain, toResult, NET, DISCLAIMER_VERSION, _switchFor: switchFor, BUILD_OFFLINE_MAINNET }
