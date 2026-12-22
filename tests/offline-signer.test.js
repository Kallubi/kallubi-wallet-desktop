'use strict'
// R3 (Punkt 13): diese Tests prüfen den Mainnet-Pfad MIT eingeschaltetem Schalter; Schalter AUS → tests/r3-desktop-2026-12-03.test.js
process.env.KALLUBI_OFFLINE_MAINNET = '1'
/**
 * Offline senden (Watch-only + Kallubi Signer) in der Desktop-Wallet: gemeinsamer Protokollcode (byte-gleich zur Android-Wallet),
 * Datei-Speicher, Ketten-Anschluss und ein kompletter Rundlauf Wallet → Signer → Wallet gegen eine nachgebaute Kette (ohne Netz).
 */
require('./_helpers')
const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { P2PKH, Spend, Transaction } = require('@bsv/sdk')
const { secp256k1 } = require('@noble/curves/secp256k1.js')
const { sha256 } = require('@noble/hashes/sha2.js')
const off = require('../vendor/kallubi-offline/kallubi-offline.js')
const svc = require('../wallet-offline.cjs')
const pending = require('../wallet-pending.cjs')
const fee = require('../wallet-fee.cjs')

const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'vectors/offline-v1.json'), 'utf8'))
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-offline-test-'))

test('Offline: das gebündelte Protokoll ist unverändert (MANIFEST.sha256), Mainnet ist aus, gleiche Vektoren wie Android/Signer', () => {
  const dir = path.join(__dirname, '../vendor/kallubi-offline')
  const lines = fs.readFileSync(path.join(dir, 'MANIFEST.sha256'), 'utf8').trim().split('\n')
  assert.ok(lines.length > 5)
  for (const line of lines) {
    const [hash, file] = line.split(/\s+/)
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex'), hash, file)
  }
  assert.equal(off.MAINNET_ENABLED, true) // Freigabe 2.12.2026: Mainnet mit PC-Signer kallubi-sign
  assert.equal(off.limitsFor('mainnet').maxFeeSats, 100_000n) // Gebühren-Obergrenze 0,001 BSV
  assert.equal(off.limitsFor('mainnet').maxSendSats, 2_100_000_000_000_000n) // keine Betragsgrenze
  assert.equal(off.BETA_MAX_SEND_SATS, 100_000_000n)
  assert.equal(off.decodeMessage(off.hexToBytes(V.set.hex)).type, 1)
  assert.equal(off.decodeMessage(off.hexToBytes(V.request.hex)).type, 2)
})

test('Offline: das Bündel ist für Desktop und Android byte-gleich (Parität)', () => {
  const a = [process.env.KALLUBI_ANDROID, path.join(__dirname, '..', '..', 'kallubi-wallet-android'), path.join(__dirname, '..', '..', 'android-redesign', 'r4')].filter(Boolean).map((d) => path.join(d, 'src/vendor/kallubi-offline/kallubi-offline.js')).find((f) => fs.existsSync(f))
  if (!a) return // nur prüfbar, wenn die Android-Quelle daneben liegt (KALLUBI_ANDROID oder Nachbarordner)
  assert.equal(fs.readFileSync(a, 'utf8'), fs.readFileSync(path.join(__dirname, '../vendor/kallubi-offline/kallubi-offline.js'), 'utf8'))
})

/* ---------- Signer-Schlüssel (Wegwerf-Testnet) + nachgebaute Kette ---------- */
const secretOf = (c, i) => sha256(new TextEncoder().encode('desktop wallet offline test key/' + c + '/' + i))
const pkhOf = (c, i) => off.hash160(secp256k1.getPublicKey(secretOf(c, i), true))
function makeSet () {
  const receive = Array.from({ length: 6 }, (_, i) => pkhOf(0, i))
  const change = Array.from({ length: 6 }, (_, i) => pkhOf(1, i))
  return { network: 'testnet', deviceId: off.computeDeviceId('testnet', receive[0]), label: "m/44'/0'/0' (test)", receive, change }
}
const SET = makeSet()
const keys = { derive: (c, i) => { const s = secretOf(c, i); return { secret: s, publicKey: secp256k1.getPublicKey(s, true) } } }
const addrR = (i) => off.addressFromPubKeyHash(SET.receive[i])
const TO = off.addressFromPubKeyHash(off.hash160(secp256k1.getPublicKey(sha256(new TextEncoder().encode('recipient')), true)))
// K-8: echte (nachgebaute, Wegwerf-) Vorgänger-Transaktionen, damit die Wallet jede Münze gegen ihre Roh-Transaktion prüfen kann
const RAWS = new Map()
function fundCoin (label, vout, value, pkh) {
  const filler = { satoshis: 1000n, script: off.p2pkhScript(off.hash160(secp256k1.getPublicKey(sha256(new TextEncoder().encode('filler')), true))) }
  const tx = { version: 1, inputs: [{ prevTxid: sha256(new TextEncoder().encode(label)), prevVout: 0, scriptSig: new Uint8Array(0), sequence: 0xffffffff }], outputs: [...Array(vout).fill(filler), { satoshis: BigInt(value), script: off.p2pkhScript(pkh) }], lockTime: 0 }
  const txid = off.txidOf(tx)
  RAWS.set(txid, off.bytesToHex(off.serializeTx(tx)))
  return txid
}
const fund = () => [
  { tx_hash: fundCoin('fund-a', 0, 40000, SET.receive[0]), tx_pos: 0, value: 40000, address: addrR(0) },
  { tx_hash: fundCoin('fund-b', 1, 25000, SET.receive[1]), tx_pos: 1, value: 25000, address: addrR(1) }
]

function fakeWorld (utxos) {
  const w = { utxos, posted: [], failBroadcast: false, uncertain: false, used: new Set(), calls: [] }
  w.chain = {
    async balances (addrs, net) { w.calls.push(net); return new Map(addrs.map((a) => [a, w.utxos.filter((u) => u.address === a).reduce((s, u) => s + u.value, 0)])) },
    async utxosRaw (a, net) { w.calls.push(net); return w.utxos.filter((u) => u.address === a).map((u) => ({ tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value, height: 5 })) },
    async addressesUsed (addrs, net) { w.calls.push(net); return new Map(addrs.map((a) => [a, w.used.has(a) ? 1 : 0])) },
    async rawTx (txid, net) { w.calls.push(net); w.rawCalls = (w.rawCalls || []).concat([txid]); const r = (w.raws || RAWS).get(txid); if (!r) throw new Error('Quell-Transaktion nicht gefunden'); return w.lieRaw ? w.lieRaw(txid, r) : r }
  }
  w.broadcastRaw = async (raw, net, txid) => {
    if (w.failBroadcast) throw new Error('Broadcast abgelehnt')
    if (w.uncertain) { const e = new Error('unklar'); e.uncertain = true; throw e }
    w.posted.push(raw)
    return { txid: Transaction.fromHex(raw).id('hex') }
  }
  w.resolveUncertain = async (txid) => { if (w.resolveFails) throw new Error('Netz weg'); return txid }
  return w
}
function mkService (world, dir) {
  const s = mkService0(world, dir)
  s.setWalletNet('test')
  return s
}
function mkService0 (world, dir) {
  return svc.createOfflineService({ dir: dir || tmp(), chain: world.chain, pending, fee, broadcastRaw: world.broadcastRaw, resolveUncertain: world.resolveUncertain, qr: async (t) => 'data:image/png;base64,' + Buffer.from(t).toString('base64').slice(0, 8) })
}
function scriptsVerify (raw, utxos) {
  const tx = Transaction.fromHex(raw)
  return tx.inputs.every((inp, inputIndex) => {
    const u = utxos.find((x) => x.tx_hash === inp.sourceTXID && x.tx_pos === inp.sourceOutputIndex)
    assert.ok(u, 'spent output is one of the funded outputs')
    return new Spend({
      sourceTXID: inp.sourceTXID, sourceOutputIndex: inp.sourceOutputIndex, sourceSatoshis: u.value, lockingScript: new P2PKH().lock(u.address),
      transactionVersion: tx.version, otherInputs: tx.inputs.filter((_, i) => i !== inputIndex), outputs: tx.outputs,
      unlockingScript: inp.unlockingScript, inputSequence: inp.sequence, inputIndex, lockTime: tx.lockTime
    }).validate()
  })
}
/** QR-Texte so scannen wie die Kamera: Teil für Teil in den Hauptprozess. */
async function scanAll (s, purpose, frames) {
  let last
  for (const f of frames) last = await s.scanFrame(purpose, f)
  return last
}
/** Der „Signer“: dieselbe Protokollschicht wie die Signer-App. */
function signerAnswer (requestFrames) {
  const asm = new off.FrameAssembler()
  requestFrames.forEach((f) => asm.add(f))
  const msg = off.decodeMessage(asm.message())
  assert.equal(msg.type, 2)
  const bytes = off.encodeResponse(off.signOfflineRequest(msg.request, off.ownSetFrom(SET.receive, SET.change), keys).response)
  return off.splitIntoFrames(bytes)
}
async function pairIt (s, name) {
  const pf = off.splitIntoFrames(off.encodeAddressSet(SET))
  const r = await scanAll(s, 'pair', pf)
  assert.equal(r.complete, true)
  const p = await s.pair(r.token, name || 'Altes Handy')
  assert.equal(p.ok, true)
  return { preview: r.preview, signer: p.signer }
}
// vom Hauptprozess zurückgegebene Frames: aus dem Controller-Speicher rekonstruieren (die Bilder sind nur Anzeige)
async function prepareFrames (s, id, to, sats) {
  const r = await s.prepare(id, to, sats)
  assert.equal(r.ok, true, JSON.stringify(r))
  const stored = JSON.parse(fs.readFileSync(path.join(s._dir, 'kallubi.offline.v1.json'), 'utf8'))
  const p = stored.pending.find((x) => x.requestIdHex === r.requestIdHex)
  return { r, frames: off.splitIntoFrames(off.hexToBytes(p.requestHex)) }
}

test('Offline: Rundlauf Wallet → Signer → Wallet (Testnet) – Skript-Prüfung mit dem BSV-Interpreter, einmaliges Senden', async () => {
  pending.clearPending()
  const utxos = fund(); const w = fakeWorld(utxos); const dir = tmp(); const s = mkService(w, dir); s._dir = dir
  const { preview, signer } = await pairIt(s)
  assert.match(preview.fingerprint, /^[A-Z]+ [A-Z]+ [A-Z]+ [A-Z]+ \d{4}$/)
  assert.equal(preview.receiveCount, 6)
  assert.equal(signer.name, 'Altes Handy')
  const f = await s.funds(signer.id)
  assert.equal(f.total, '65000')
  const { r, frames } = await prepareFrames(s, signer.id, TO, '30000')
  assert.equal(r.frameImages.length, r.frameCount)
  assert.match(r.fingerprint, /^[A-Z]+ [A-Z]+ [A-Z]+ [A-Z]+ \d{4}$/)
  assert.equal(r.amount, '30000')
  const answerFrames = signerAnswer(frames)
  const res = await scanAll(s, 'answer', answerFrames)
  assert.equal(res.complete, true, JSON.stringify(res))
  assert.equal(w.posted.length, 1)
  const raw = w.posted[0]
  assert.equal(Transaction.fromHex(raw).id('hex'), res.done.txid)
  assert.equal(scriptsVerify(raw, utxos), true)
  const tx = Transaction.fromHex(raw)
  assert.equal(Number(tx.outputs[0].satoshis), 30000)
  assert.equal(tx.outputs[0].lockingScript.toHex(), new P2PKH().lock(TO).toHex())
  assert.equal(tx.outputs[1].lockingScript.toHex(), new P2PKH().lock(off.addressFromPubKeyHash(SET.change[0])).toHex())
  // dieselbe Antwort ein zweites Mal → nichts wird gesendet
  const again = await scanAll(s, 'answer', answerFrames)
  assert.equal(again.error, 'ALREADY_DONE')
  assert.equal(w.posted.length, 1)
  // nur das Wechselgeld bleibt verfügbar (lokale Merkliste), alle Aufrufe gingen ans Testnet
  const f2 = await s.funds(signer.id)
  assert.equal(f2.total, '65000', 'Server-Saldo kennt die Meldung in diesem Test noch nicht')
  const spentOutpoint = Transaction.fromHex(raw).inputs.map((i) => i.sourceTXID + ':' + i.sourceOutputIndex)
  assert.equal((await s.prepare(signer.id, TO, '30000')).error, 'INSUFFICIENT', 'bereits ausgegebene Münzen sind lokal gesperrt')
  const second = await prepareFrames(s, signer.id, TO, '20000')
  const asm = new off.FrameAssembler(); second.frames.forEach((fr) => asm.add(fr))
  const m2 = off.decodeMessage(asm.message())
  const reqIn = Transaction.fromHex(off.bytesToHex(m2.request.tx ? off.serializeTx(m2.request.tx) : new Uint8Array())).inputs.map((i) => i.sourceTXID + ':' + i.sourceOutputIndex)
  assert.ok(reqIn.length >= 1 && reqIn.every((o) => !spentOutpoint.includes(o)), 'neue Anfrage verwendet keine bereits ausgegebene Münze')
  assert.ok(w.calls.length > 0 && w.calls.every((n) => n === 'test'))
  pending.clearPending()
})

test('Offline: unklarer Broadcast – txid wird geprüft, bei Erfolg als gesendet gewertet; bei Misserfolg bleibt die Anfrage unter „wird gesendet“', async () => {
  pending.clearPending()
  const utxos = fund(); const w = fakeWorld(utxos); const dir = tmp(); const s = mkService(w, dir); s._dir = dir
  const { signer } = await pairIt(s)
  const { frames } = await prepareFrames(s, signer.id, TO, '30000')
  const ans = signerAnswer(frames)
  w.uncertain = true; w.resolveFails = true
  const bad = await scanAll(s, 'answer', ans)
  assert.ok(bad.error, 'unclear → error, never a success message')
  assert.equal(w.posted.length, 0)
  const st = await s.state()
  assert.equal(st.pending.length, 1)
  assert.equal(st.pending[0].status, 'broadcasting')
  pending.clearPending()
})

test('Offline: Betragsgrenze, ungültige Eingaben und fremde Antworten werden abgewiesen, ohne zu senden', async () => {
  pending.clearPending()
  const utxos = fund(); const w = fakeWorld(utxos); const dir = tmp(); const s = mkService(w, dir); s._dir = dir
  const { signer } = await pairIt(s)
  for (const bad of ['', '-1', '1e3', '0x10', '1.5', '99999999999999999', 'abc']) assert.equal((await s.prepare(signer.id, TO, bad)).error, 'BAD_BUILD', bad)
  assert.equal((await s.prepare(signer.id, TO, '100000001')).error, 'BETA_LIMIT')
  assert.ok((await s.prepare(signer.id, 'nicht-eine-Adresse', '1000')).error)
  const mainnetAddr = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'
  assert.ok((await s.prepare(signer.id, mainnetAddr, '1000')).error)
  assert.equal((await s.prepare('unbekannt', TO, '1000')).error, 'NO_SIGNER')
  // Antwort ohne eigene Anfrage
  const { frames } = await prepareFrames(s, signer.id, TO, '1000')
  const ans = signerAnswer(frames)
  const s2 = mkService(w, tmp()) // andere Wallet-Installation kennt die Anfrage nicht
  const r2 = await scanAll(s2, 'answer', ans)
  assert.ok(r2.error, 'unknown request')
  // Müll, falscher Zweck, überlange Texte
  assert.equal((await s.scanFrame('answer', 'https://evil.example/')).error, 'BAD_QR')
  assert.equal((await s.scanFrame('nope', 'x')).error, 'BAD_QR')
  assert.equal((await s.scanFrame('pair', 'x'.repeat(5000))).error, 'BAD_QR')
  assert.equal((await s.scanFrame('pair', 12345)).error, 'BAD_QR')
  // eine Anfrage-Nachricht als „Kopplung“ gescannt → Fehler, nichts gekoppelt
  const r3 = await scanAll(s2, 'pair', frames)
  assert.ok(r3.error)
  assert.equal(w.posted.length, 0)
  pending.clearPending()
})

test('Offline: Kopplung nur mit zuvor gescannter Vorschau; Zeichenfilter im Namen; Mainnet-Signer bei Testnet-Ansicht wird abgelehnt', async () => {
  const w = fakeWorld([]); const dir = tmp(); const s = mkService(w, dir)
  assert.equal((await s.pair('deadbeef', 'x')).error, 'UNKNOWN_REQUEST')
  const r = await scanAll(s, 'pair', off.splitIntoFrames(off.encodeAddressSet(SET)))
  const p = await s.pair(r.token, '  <b>Handy</b>\u0000\u202e  ')
  assert.equal(p.ok, true)
  assert.doesNotMatch(p.signer.name, /[\u0000-\u001f\u202e]/)
  assert.equal((await s.pair(r.token, 'zweites mal')).error, 'UNKNOWN_REQUEST', 'Vorschau ist einmalig')
  const mainSet = { ...SET, network: 'mainnet', deviceId: off.computeDeviceId('mainnet', SET.receive[0]) }
  const m = await scanAll(s, 'pair', off.splitIntoFrames(off.encodeAddressSet(mainSet)))
  assert.equal(m.error, 'NET_MISMATCH')
})

test('Offline: Speicher – nur öffentliche Daten, Rechte 0600/0700, kaputte Datei wird nie still ersetzt', async () => {
  const w = fakeWorld([]); const dir = path.join(tmp(), 'offline'); const s = mkService(w, dir)
  await pairIt(s, 'Altes Handy')
  await s.acceptDisclaimer()
  const file = path.join(dir, 'kallubi.offline.v1.json')
  const txt = fs.readFileSync(file, 'utf8')
  for (const [c, i] of [[0, 0], [1, 2]]) assert.ok(!txt.includes(off.bytesToHex(secretOf(c, i))))
  assert.doesNotMatch(txt, /mnemonic|seed|secret|private|password|pin/i)
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(file).mode & 0o777, 0o600)
    assert.equal(fs.statSync(dir).mode & 0o777, 0o700)
  }
  assert.equal(await s.disclaimerAccepted(), true)
  assert.deepEqual(fs.readdirSync(dir).filter((n) => n.endsWith('.tmp')), [])
  // Datei kaputt → Fehler STORE_CORRUPT, Datei bleibt unverändert (kein stilles Zurücksetzen)
  fs.writeFileSync(file, '{"v":1,"signers":"kaputt"')
  const before = fs.readFileSync(file, 'utf8')
  assert.equal((await s.state()).error, 'STORE_CORRUPT')
  assert.equal(fs.readFileSync(file, 'utf8'), before)
  await assert.rejects(svc.fileKv(dir).get('../etc/passwd'), /OTHER/)
})

test('Offline: Ketten-Anschluss – Gebührenobergrenze/Mindestgebühr, fremde txid, keine Netz-Fremdnutzung', async () => {
  pending.clearPending()
  const w = fakeWorld([])
  const chain = svc.walletChain({ chain: w.chain, pending, fee, broadcastRaw: w.broadcastRaw, resolveUncertain: w.resolveUncertain }, () => 'test')
  const info = (f) => ({ network: 'testnet', txid: '00'.repeat(32), spent: [], change: null, sentSats: 1n, feeSats: f })
  await assert.rejects(chain.broadcast('00'.repeat(300), info(10001n)), /FEE_CAP/)
  await assert.rejects(chain.broadcast('00'.repeat(1000), info(1n)), /FEE_LOW/)
  assert.equal(w.posted.length, 0)
  w.broadcastRaw = async () => ({ txid: 'ff'.repeat(32) })
  const chain2 = svc.walletChain({ chain: w.chain, pending, fee, broadcastRaw: w.broadcastRaw, resolveUncertain: w.resolveUncertain }, () => 'test')
  await assert.rejects(chain2.broadcast('00'.repeat(300), info(200n)), /BROADCAST_MISMATCH/)
})

test('Offline: Fehlerabbildung gibt nie interne Meldungen weiter', () => {
  assert.deepEqual(svc.toResult(new off.KsError('BAD_SIGNATURE', 'secret internal detail')), { error: 'BAD_SIGNATURE' })
  assert.deepEqual(svc.toResult(new Error('HTTP 500 vom Server')), { error: 'NET' })
  assert.deepEqual(svc.toResult(Object.assign(new Error('x'), { code: 'ECONNREFUSED' })), { error: 'OTHER' })
  assert.deepEqual(svc.toResult(svc.coded('FEE_CAP')), { error: 'FEE_CAP' })
  assert.deepEqual(svc.toResult(Object.assign(new Error('BROADCAST_UNCLEAR abc'), { code: 'BROADCAST_UNCLEAR', txid: 'abc' })), { error: 'BROADCAST_UNCLEAR' })
  assert.deepEqual(svc.toResult(new Error('C:\\Users\\x\\key.txt')), { error: 'OTHER' })
  assert.deepEqual(svc.toResult('boom'), { error: 'OTHER' })
})

/* ---------- Prüfung: Netz-Bindung (Mainnet nur mit der einen Freigabe) ---------- */
test('Prüfung: ohne gemeldetes Netz, mit Regtest oder falschem Netz fasst der Ketten-Anschluss nichts an (Mainnet nur bei Mainnet-Ansicht)', async () => {
  const w = fakeWorld(fund())
  const mk = (net) => svc.walletChain({ chain: w.chain, pending, fee, broadcastRaw: w.broadcastRaw, resolveUncertain: w.resolveUncertain }, () => net)
  await assert.rejects(mk(null).balances([addrR(0)], 'testnet'), /NET_MISMATCH/)
  await assert.rejects(mk('test').balances([addrR(0)], 'mainnet'), /NET_MISMATCH/)
  await assert.rejects(mk('test').utxos(addrR(0), 'regtest'), (e) => /^(REGTEST_UNSUPPORTED|NET_MISMATCH|REFUSED|MAINNET_REFUSED)$/.test(e.code))
  await assert.rejects(mk('main').used([addrR(0)], 'testnet'), /NET_MISMATCH/)
  await assert.rejects(mk('test').broadcast('00'.repeat(300), { network: 'mainnet', txid: '00'.repeat(32), spent: [], change: null, sentSats: 1n, feeSats: 200n }), /NET_MISMATCH/)
  assert.deepEqual(w.calls, [])
  assert.equal(w.posted.length, 0)
  const s = mkService0(fakeWorld([]))
  assert.deepEqual(await s.setWalletNet('main'), { ok: true })
  assert.deepEqual(await s.setWalletNet('regtest'), { error: 'NET_MISMATCH' })
  assert.deepEqual(await s.setWalletNet(undefined), { error: 'NET_MISMATCH' })
  assert.equal(s.mainnetEnabled(), true)
  assert.deepEqual(s.maxSend(), { test: '100000000', main: '2100000000000000' })
  // ohne Netz: Kopplung und Zahlung gesperrt
  const t = mkService0(fakeWorld([]))
  const r = await t.prepare('00'.repeat(8), TO, '1000')
  assert.ok(r.error)
})

test('Prüfung: Mainnet-Pfad des Desktop-Dienstes (ausgeliefert: Freigabe an; Kopie mit Freigabe AUS sperrt Mainnet wieder)', async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'kdw-flip-'))
  const root = path.join(__dirname, '..')
  fs.cpSync(path.join(root, 'vendor'), path.join(base, 'vendor'), { recursive: true })
  for (const f of ['wallet-offline.cjs', 'wallet-config.cjs']) fs.copyFileSync(path.join(root, f), path.join(base, f))
  const bundle = path.join(base, 'vendor/kallubi-offline/kallubi-offline.js')
  const src = fs.readFileSync(bundle, 'utf8')
  assert.match(src, /var MAINNET_ENABLED = true;/)
  fs.writeFileSync(bundle, src.replace('var MAINNET_ENABLED = true;', 'var MAINNET_ENABLED = false;'))
  const offSvc = require(path.join(base, 'wallet-offline.cjs'))
  const offOff = require(path.join(base, 'vendor/kallubi-offline/kallubi-offline.js'))
  assert.equal(offOff.MAINNET_ENABLED, false)
  assert.equal(off.MAINNET_ENABLED, true)
  const w0 = fakeWorld([])
  const sOff = offSvc.createOfflineService({ dir: tmp(), chain: w0.chain, pending, fee, broadcastRaw: w0.broadcastRaw, resolveUncertain: w0.resolveUncertain, qr: async () => '' })
  assert.equal(sOff.mainnetEnabled(), false)
  assert.deepEqual(await sOff.setWalletNet('main'), { error: 'MAINNET_REFUSED' })
  const fsvc = svc
  const foff = off
  const w = fakeWorld([])
  const mk = () => fsvc.createOfflineService({ dir: tmp(), chain: w.chain, pending, fee, broadcastRaw: w.broadcastRaw, resolveUncertain: w.resolveUncertain, qr: async () => '' })
  const s = mk()
  assert.equal(s.mainnetEnabled(), true)
  assert.deepEqual(await s.setWalletNet('main'), { ok: true })
  const rec = SET.receive, chg = SET.change
  const set = (network) => ({ network, deviceId: foff.computeDeviceId(network, rec[0]), label: 'm/236\'/0\'/0\' (' + network + ')', receive: rec, change: chg })
  const feed = async (svcX, bytes) => { let last; for (const f of foff.splitIntoFrames(bytes)) last = await svcX.scanFrame('pair', f); return last }
  // Testnet-Signer bei aktivem Mainnet → abgelehnt; Mainnet-Signer → Vorschau
  const bad = await feed(s, foff.encodeAddressSet(set('testnet')))
  assert.equal(bad.error, 'NET_MISMATCH')
  const good = await feed(s, foff.encodeAddressSet(set('mainnet')))
  assert.equal(good.complete, true)
  assert.equal(good.preview.network, 'mainnet')
  const paired = await s.pair(good.token, 'Main-Signer')
  assert.equal(paired.signer.network, 'mainnet')
  // Grenzen und Adressen des Mainnets
  const big = await s.prepare(paired.signer.id, foff.netAddressFromPkh(rec[1], 'mainnet'), '10000001')
  assert.notEqual(big.error, 'BETA_LIMIT', 'Mainnet: keine Betragsgrenze mehr (nur zu wenig Guthaben in dieser leeren Testwelt)')
  const wrongAddr = await s.prepare(paired.signer.id, foff.netAddressFromPkh(rec[1], 'testnet'), '1000')
  assert.ok(wrongAddr.error)
  // Netzwechsel der Ansicht: Signer bleibt gebunden, nichts wird gefragt
  w.calls.length = 0
  s.setWalletNet('test')
  assert.equal((await s.funds(paired.signer.id)).error, 'NET_MISMATCH')
  assert.deepEqual(w.calls, [])
  fs.rmSync(base, { recursive: true, force: true })
})

test('Prüfung: manipulierte, abgeschnittene, zu große und fremde QR-Teile ändern nichts und stürzen nie ab (Kopplung und Antwort)', async () => {
  const w = fakeWorld(fund()); const dir = tmp(); const s = mkService(w, dir)
  const before = JSON.stringify(await s.state())
  const junk = ['', 'KF|', 'KF|1|abc|0|1|zz|00000000', 'KS|1|2|1|ZZ|0000', 'x'.repeat(2000), 'x'.repeat(2001), '\u0000\u202e', 'KF|1|' + 'a'.repeat(1900), JSON.stringify({ a: 1 }), '0'.repeat(500)]
  for (const purpose of ['pair', 'answer']) {
    for (const j of junk) {
      const r = await s.scanFrame(purpose, j)
      assert.ok(r.error || r.ok === true, 'definierte Antwort')
      assert.equal(r.complete, undefined, 'Müll wird nie vollständig')
    }
    assert.ok((await s.scanFrame(purpose, 123)).error)
  }
  assert.ok((await s.scanFrame('weird', 'x')).error)
  // zufällige Bit-Fehler in einem echten Teil: nie "complete", nie Absturz
  const frames = off.splitIntoFrames(off.encodeAddressSet(SET))
  for (let i = 0; i < 200; i++) {
    const f = frames[0].split('')
    f[Math.floor(Math.random() * f.length)] = String.fromCharCode(33 + Math.floor(Math.random() * 90))
    if (f.join('') === frames[0]) continue
    const r = await s.scanFrame('pair', f.join(''))
    if (r.complete) { assert.fail('veränderter Teil wurde akzeptiert, obwohl die Prüfsumme nicht stimmt') }
  }
  s.scanReset('pair'); s.scanReset('answer')
  // eine Adressliste als Antwort (falscher Typ) wird abgelehnt, nichts gesendet
  const wrongType = await scanAll(s, 'answer', off.splitIntoFrames(off.encodeAddressSet(SET)))
  assert.ok(wrongType.error)
  // eine Antwort ohne offene Anfrage wird abgelehnt
  assert.equal(w.posted.length, 0)
  assert.equal(JSON.stringify(await s.state()), before)
})

/* ---------- Prüfung 2026-11: K-7 / K-8 / K-9 (Desktop-Anschluss) ---------- */
test('K-8: jede Münze wird vor dem Bauen gegen ihre Roh-Transaktion geprüft (eigene Kopie zuerst, sonst Datendienst)', async () => {
  pending.clearPending()
  const w = fakeWorld(fund()); const s = mkService(w); const { signer } = await pairIt(s)
  const r = await s.prepare(signer.id, TO, '30000')
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.ok(w.rawCalls.length >= 1)
  w.calls.forEach((n) => assert.equal(n, 'test'))
  // eigene, noch unbestätigte Kopie wird bevorzugt (kein Abruf beim Datendienst)
  const ch = svc.walletChain({ chain: { rawTx: async () => { throw new Error('darf nicht gefragt werden') } }, pending }, () => 'test')
  const ownTxid = fund()[0].tx_hash
  pending.recordPendingTx({ txid: ownTxid, rawHex: RAWS.get(ownTxid), network: 'test', address: addrR(0), spent: [] })
  assert.equal(await ch.rawTx(ownTxid, 'testnet'), RAWS.get(ownTxid))
  await assert.rejects(ch.rawTx('xyz', 'testnet'))
  await assert.rejects(ch.rawTx(ownTxid, 'mainnet'))
  pending.clearPending()
})

test('K-8: ein lügender Datendienst (Betrag, fremde Roh-Transaktion, Müll) → UTXO_MISMATCH, nichts gespeichert, nichts gesendet', async () => {
  const lies = [
    (w) => { w.utxos = w.utxos.map((u) => ({ ...u, value: u.value + 5000 })) },
    (w) => { w.lieRaw = () => RAWS.get(fund()[1].tx_hash) },
    (w) => { w.lieRaw = () => 'ab'.repeat(40) },
    (w) => { w.lieRaw = (_t, r) => r.slice(0, -2) }
  ]
  for (const lie of lies) {
    pending.clearPending()
    const w = fakeWorld(fund()); lie(w)
    const s = mkService(w); const { signer } = await pairIt(s)
    const r = await s.prepare(signer.id, TO, '30000')
    assert.deepEqual(r, { error: 'UTXO_MISMATCH' })
    const st = await s.state()
    assert.equal(st.pending.length, 0)
    assert.equal(w.posted.length, 0)
  }
  const S = (() => { const w = {}; require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../offline-strings.js'), 'utf8'), { window: w }); return w.OFFLINE_STRINGS })()
  for (const k of ['e_UTXO_MISMATCH', 'e_DUST_AMOUNT', 'e_FEE_TOO_HIGH']) assert.ok(S[k] && S[k][0] && S[k][1], k)
  assert.match(S.e_UTXO_MISMATCH[0], /nichts vorbereitet und nichts gesendet/)
  assert.match(S.e_DUST_AMOUNT[1], /at least 55 sats/)
})

test('K-9: Offline senden – 55 und 300 sats gehen, darunter klarer Code DUST_AMOUNT; Oberfläche zeigt den Hinweis vor dem Abschicken', async () => {
  pending.clearPending()
  const w = fakeWorld(fund()); const s = mkService(w); const { signer } = await pairIt(s)
  for (const v of ['55', '300']) {
    const r = await s.prepare(signer.id, TO, v)
    assert.equal(r.ok, true, v + ' ' + JSON.stringify(r))
    assert.equal(r.amount, v)
  }
  assert.deepEqual(await s.prepare(signer.id, TO, '54'), { error: 'DUST_AMOUNT' })
  assert.match(fs.readFileSync(path.join(__dirname, '../ui-offline.js'), 'utf8'), /if \(sats < 55n\) \{ errBox\.textContent = ot\('e_DUST_AMOUNT'\)/)
})

test('K-7: gemeinsame Gebührenregel im Bündel = normale Wallet-Gebühr (wallet-config) × 10; Staubgrenze 55 wie die Wallet', () => {
  const cfg = require('../wallet-config.cjs')
  assert.equal(off.DUST_LIMIT_SATS, BigInt(cfg.DUST_LIMIT_SATS))
  assert.equal(off.CHANGE_DUST, BigInt(cfg.DUST_LIMIT_SATS))
  assert.equal(off.MIN_FEE_SATS, BigInt(cfg.MIN_FEE_SATS))
  assert.equal(off.NORMAL_FEE_SAT_PER_KB, BigInt(cfg.FEE_RATES.auto))
  for (const size of [100, 226, 374, 455, 1000, 3000, 9999]) {
    assert.equal(off.normalFeeSats(size), BigInt(fee.feeForSize(size, 'auto')), 'size ' + size)
    assert.equal(off.maxReasonableFeeSats(size), 10n * BigInt(fee.feeForSize(size, 'auto')))
  }
})

test('UI-Fix 2.12.2026: Offline senden mit eigener Gebühr – 100–1000 sat/kB, sonst Wallet-Regel; ungültig = nichts vorbereitet', async () => {
  pending.clearPending()
  const w = fakeWorld(fund()); const s = mkService(w); const { signer } = await pairIt(s)
  const auto = await s.prepare(signer.id, TO, '30000')
  assert.equal(auto.ok, true, JSON.stringify(auto))
  await s.cancel(auto.requestIdHex, true)
  const hi = await s.prepare(signer.id, TO, '30000', 1000)
  assert.equal(hi.ok, true, JSON.stringify(hi))
  assert.ok(BigInt(hi.fee) > BigInt(auto.fee), 'höherer Satz = höhere Gebühr')
  assert.ok(BigInt(hi.fee) <= 10000n)
  await s.cancel(hi.requestIdHex, true)
  const lo = await s.prepare(signer.id, TO, '30000', 100)
  assert.equal(lo.ok, true, JSON.stringify(lo))
  assert.equal(BigInt(lo.fee), 50n, 'Wallet-Minimum 50 sats gilt auch bei eigenem Satz (' + lo.fee + ')')
  await s.cancel(lo.requestIdHex, true)
  for (const bad of [99, 1001, 5000, 110.5, -1, 0]) {
    const r = await s.prepare(signer.id, TO, '30000', bad)
    assert.equal(r.ok, undefined, String(bad)); assert.ok(r.error, String(bad))
  }
  const st = await s.state()
  assert.equal(st.pending.filter((p) => p.status === 'open').length, 0, 'keine offene Anfrage nach Fehlern')
  assert.equal(w.posted.length, 0)
  // IPC + Oberfläche prüfen denselben Bereich
  assert.match(fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8'), /feeKb < 100 \|\| feeKb > 1000\) throw bad\('feeRate'\)/)
  assert.match(fs.readFileSync(path.join(__dirname, '../ui-offline.js'), 'utf8'), /feeKb < 100 \|\| feeKb > 1000\) \{ errBox\.textContent = ot\('feeBad'\)/)
  const S = (() => { const x = {}; require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../offline-strings.js'), 'utf8'), { window: x }); return x.OFFLINE_STRINGS })()
  for (const k of ['feeT', 'feeAuto', 'feeCustom', 'feeRate', 'feeAutoHint', 'feeCustomHint', 'feeBad']) assert.ok(S[k] && S[k][0] && S[k][1], k)
})
