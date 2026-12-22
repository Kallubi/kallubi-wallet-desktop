'use strict'
/**
 * r8 (Runde 4): HD-Wechselgeld-Adressen. Gleiche Vektoren/Regeln wie Android (tests/hd-change.test.ts).
 * Kein Netzwerk: Datendienst wird durch ein nachgebautes Hauptbuch ersetzt.
 */
const { home, ABANDON } = require('./_helpers')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { Transaction, P2PKH, PrivateKey, HD, Mnemonic } = require('@bsv/sdk')
const derive = require('../wallet-derive.cjs')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const sweep = require('../wallet-sweep.cjs')
const pending = require('../wallet-pending.cjs')
const changeMod = require('../wallet-change.cjs')
const udMod = require('../wallet-userdata.cjs')

const BASE = "m/44'/0'/0'"
const TO = '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA' // fremde Empfangsadresse (Test)
const V = { // Vektoren (BIP44-Konto 0, Seed „abandon … about“, ohne Zusatzwort) – zusätzlich mit @bsv/sdk HD gegengerechnet
  recv0: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA',
  chg: ['1J3J6EvPrv8q6AC3VCjWV45Uf3nssNMRtH', '13vKxXzHXXd8HquAYdpkJoi9ULVXUgfpS5'],
  chg19: '1EKd83gWmFJj4MtsQkZWkxbnLBvLYDKRPc',
  c236: '125GFsvYsDtyzGkExfsX8DoHuXu2UsMUEZ',
  rock: '1MseVFBWLkbPeGMpkAsahBujinBq3QjGo4',
  centbee: '1GBgeWnJqeAYobmsrfSKCANp9yKUUCRfKH',
  bch: '1Af595W3Us1EHWB3dyLu5PVwGoKQswMN1Y',
  testChg0: 'mr5dBNj2GpkhtyZcZf4RjLY9V3iEtNDjqB'
}
const A = (p, net) => derive.deriveBip32(ABANDON, '', p, net || 'main').address

/* ---------------- Hauptbuch (nachgebauter Datendienst) ---------------- */
function ledger () {
  const L = { utxos: new Map(), used: new Set(), raws: new Map(), own: new Map() /* scriptHex → address */, broadcasts: 0 }
  L.fund = function (address, sats) {
    const t = new Transaction(); t.addOutput({ satoshis: sats, lockingScript: new P2PKH().lock(address) })
    L.apply(t.toHex())
  }
  L.apply = function (hex) {
    const t = Transaction.fromHex(hex); const id = t.id('hex')
    L.raws.set(id, hex)
    t.inputs.forEach(function (i) { L.utxos.delete(i.sourceTXID + ':' + i.sourceOutputIndex) })
    t.outputs.forEach(function (o, n) {
      const a = L.addrOfScript(o.lockingScript.toHex())
      L.used.add(a)
      L.utxos.set(id + ':' + n, { address: a, tx_hash: id, tx_pos: n, value: Number(o.satoshis) })
    })
    L.broadcasts++
  }
  L.addrOfScript = function (hex) { // P2PKH: 76a914 <20> 88ac
    const { Utils } = require('@bsv/sdk')
    return Utils.toBase58Check(Utils.toArray(hex.slice(6, 46), 'hex'), [0x00])
  }
  L.install = function () {
    chain.addressesUsed = async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, L.used.has(a) ? 1 : 0) }); return m }
    chain.balances = async function (addrs) {
      const m = new Map(); addrs.forEach(function (a) { m.set(a, Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).reduce(function (s, u) { return s + u.value }, 0)) }); return m
    }
    chain.utxosRaw = async function (a) { return Array.from(L.utxos.values()).filter(function (u) { return u.address === a }).map(function (u) { return { tx_hash: u.tx_hash, tx_pos: u.tx_pos, value: u.value } }) }
    chain.rawTx = async function (id) { if (!L.raws.has(id)) throw new Error('unbekannt'); return L.raws.get(id) }
  }
  return L
}

function mkSession (path0, extra) {
  const d = derive.deriveBip32(ABANDON, '', path0 || BASE + '/0/0', 'main')
  const inner = { mnemonic: ABANDON, passphrase: '' }
  return Object.assign({ id: 'w_r8_' + Math.random().toString(36).slice(2), address: d.address, priv: d.priv, network: 'main', mnemonic: ABANDON, passphrase: '', derivationMode: 'bip44', derivationPath: path0 || BASE + '/0/0', hd: null, dataKey: udMod.masterKey(inner) }, extra || {})
}
function mkDeps (udDir, L) {
  const ud = udMod.createStore({ dir: udDir, isValidAddress: function (a) { return core.isValidAddress(a, 'main') } })
  return {
    userdata: ud,
    isUsed: function (addrs, net) { return chain.addressesUsed(addrs, net) },
    hasPending: function (a, net) { return pending.hasPending(a, net) },
    addrDeriver: function (m, p, net) { return sweep.fastAddressDeriver(m, p, net) },
    rederive: function (m, p, pth, net) { return derive.deriveBip32(m, p, pth, net).address }
  }
}
function tmpDir () { return fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-r8-')) }

/** Ein vollständiger Sendevorgang wie in main.js (Guthaben → Wechselgeld wählen → bauen → „senden“ → Zähler). */
async function doSend (s, deps, sats, opts) {
  opts = opts || {}
  const cx = changeMod.chainCtx(s, deps)
  const nxt = cx ? changeMod.persistedNext(s, cx, deps, false) : 0
  const funds = await sweep.fundsForSession(s, { changeNext: nxt })
  assert.equal(funds.complete, true, funds.errors.join(';'))
  const ch = await changeMod.chooseChange(s, funds, deps)
  const prep = await core.prepareSend({ priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: opts.to || TO, satoshis: sats }], feeRate: 150, sources: funds.sources, change: ch ? ch.change : null, rederive: ch ? ch.rederive : null })
  if (opts.rejected) return { prep, advanced: false } // klare Ablehnung: nichts gesendet, Zähler bleibt
  core.recordSent(prep.txid, prep.raw, 'main', prep.chosenWork, prep.change)
  L_apply(opts.ledger, prep.raw)
  changeMod.noteMaybeBroadcast(s, prep, deps)
  return { prep, funds }
}
let L_apply = function (L, raw) { L.apply(raw) }

beforeEach(function () { pending.clearPending() })

/* ---------------- Ableitung ---------------- */
test('Vektoren: Wechselgeld-Kette m/…/1/i (Seed „abandon … about“) – gleich wie Android, zusätzlich mit @bsv/sdk gegengerechnet', () => {
  assert.equal(A(BASE + '/0/0'), V.recv0)
  assert.equal(A(BASE + '/1/0'), V.chg[0])
  assert.equal(A(BASE + '/1/1'), V.chg[1])
  assert.equal(A(BASE + '/1/19'), V.chg19)
  assert.equal(A("m/44'/236'/0'/1/0"), V.c236)
  assert.equal(A("m/0'/1/0"), V.rock)
  assert.equal(A("m/44'/0/1/0"), V.centbee)
  assert.equal(A("m/44'/145'/0'/1/2"), V.bch)
  assert.equal(derive.deriveBip32(ABANDON, '', BASE + '/1/0', 'test').address.length >= 26, true)
  // schneller Ableiter (Scan/Wechselgeld-Wahl) == voller Pfad == @bsv/sdk
  const fast = sweep.fastAddressDeriver(ABANDON, '', 'main')
  const hd = HD.fromSeed(Mnemonic.fromString(ABANDON).toSeed(''))
  for (let i = 0; i < 25; i++) {
    const p = changeMod.changePath(BASE, i)
    assert.equal(fast(p), A(p)); assert.equal(fast(p), hd.derive(p).privKey.toPublicKey().toAddress('mainnet'))
  }
  // Zusatzwort ändert die Kette
  assert.notEqual(derive.deriveBip32(ABANDON, 'x', BASE + '/1/0', 'main').address, V.chg[0])
})

test('HD-fähig: nur Seed + Pfad …/<Konto>/<0|1>/<Index>; WIF, Kallubi, Einzel-/gehärtete Pfade → kein Wechselgeld-Kette', () => {
  const b = (p, extra) => changeMod.changeBaseFor(Object.assign({ mnemonic: ABANDON, derivationMode: 'bip44', derivationPath: p }, extra || {}))
  assert.equal(b("m/44'/0'/0'/0/0"), BASE)
  assert.equal(b("m/44'/0'/0'/1/7"), BASE)
  assert.equal(b("m/44'/236'/0'/0/0"), "m/44'/236'/0'")
  assert.equal(b("m/0'/0/0"), "m/0'")
  assert.equal(b("m/44'/0/0/0"), "m/44'/0")
  assert.equal(b("m/44'/145'/0'/0/3"), "m/44'/145'/0'")
  for (const p of ['kallubi', 'wif', "m/0'", "m/44'/0'/0'", "m/44'/0'/0'/0'/0'", "m/44'/0'/0'/0", "m/44'/0'/0'/2/0", '', undefined]) assert.equal(b(p), null, String(p))
  assert.equal(b("m/44'/0'/0'/0/0", { derivationMode: 'kallubi' }), null)
  assert.equal(b("m/44'/0'/0'/0/0", { derivationMode: 'wif' }), null)
  assert.equal(b("m/44'/0'/0'/0/0", { mnemonic: '' }), null, 'ohne Seed (WIF-Wallet) nie')
  assert.equal(changeMod.changeBaseFor(null), null)
})

test('Nächster Index: Maximum aus Zähler, Kette und lokaler Merkliste (rein)', () => {
  const n = changeMod.nextIndex
  assert.equal(n(0, -1, -1), 0)
  assert.equal(n(0, 3, -1), 4, 'Zähler zurückgesetzt → Kette entscheidet')
  assert.equal(n(7, 3, -1), 7, 'Zähler vorn (unklares Senden) gewinnt')
  assert.equal(n(2, 3, 5), 6, 'lokal gemerkt gewinnt')
  assert.equal(n(undefined, undefined, undefined), 0)
  assert.equal(n(-5, -1, -1), 0)
  assert.equal(n(NaN, 1.5, 'x'), 0)
})

/* ---------------- frische Adresse wählen ---------------- */
function fakeUsed (usedSet) { return async function (addrs) { const m = new Map(); addrs.forEach(function (a) { m.set(a, usedSet.has(a) ? 2 : 0) }); return m } }

test('pickFresh: erste Adresse …/1/0; benutzte werden übersprungen; Zähler zurückgesetzt/zu weit vorn → nie Wiederverwendung', async () => {
  const addrOf = sweep.fastAddressDeriver(ABANDON, '', 'main')
  const at = (i) => addrOf(changeMod.changePath(BASE, i))
  const base = { addrOf, base: BASE }
  let r = await changeMod.pickFresh(Object.assign({ persisted: 0, isUsed: fakeUsed(new Set()) }, base))
  assert.equal(r.index, 0); assert.equal(r.address, V.chg[0]); assert.equal(r.path, BASE + '/1/0')
  // Kette: 0..3 benutzt, Zähler bei 0 (Datei weg) → 4
  r = await changeMod.pickFresh(Object.assign({ persisted: 0, isUsed: fakeUsed(new Set([at(0), at(1), at(2), at(3)])) }, base))
  assert.equal(r.index, 4)
  // Zähler weiter vorn als die Kette (unklares Senden): 5 – Lücke ist okay
  r = await changeMod.pickFresh(Object.assign({ persisted: 5, isUsed: fakeUsed(new Set([at(0), at(1)])) }, base))
  assert.equal(r.index, 5)
  // Adresse am gewählten Index ist (außerhalb des Scan-Fensters) doch benutzt → Einzelprüfung überspringt sie
  r = await changeMod.pickFresh(Object.assign({ persisted: 0, usedMax: -1, isUsed: fakeUsed(new Set([at(0), at(1)])) }, base))
  assert.equal(r.index, 2, 'usedMax kam zu niedrig herein (Scan-Lücke) – die Einzelprüfung fängt es ab')
  // lokal gemerkte (noch nicht beim Server sichtbare) Wechselgeld-Adresse zählt
  r = await changeMod.pickFresh(Object.assign({ persisted: 0, isUsed: fakeUsed(new Set()), hasPending: (a) => a === at(2) }, base))
  assert.equal(r.index, 3)
  // Netzfehler / unvollständige Antwort → Fehler, NIE raten
  await assert.rejects(changeMod.pickFresh(Object.assign({ persisted: 0, isUsed: async () => { throw new Error('HTTP 503') } }, base)), /503/)
  await assert.rejects(changeMod.pickFresh(Object.assign({ persisted: 0, usedMax: -1, isUsed: async () => new Map() }, base)), (e) => e.code === 'CHANGE_UNKNOWN')
  // Kette erschöpft → Fehler statt Wiederverwendung
  await assert.rejects(changeMod.pickFresh(Object.assign({ persisted: changeMod.MAX_CHANGE_INDEX, usedMax: 3, isUsed: fakeUsed(new Set()) }, base)), (e) => e.code === 'CHANGE_EXHAUSTED')
})

/* ---------------- Ende-zu-Ende: mehrere Sendungen, nie dieselbe Wechselgeld-Adresse ---------------- */
test('Mehrere Sendungen: jedes Wechselgeld an eine NEUE Adresse …/1/0, …/1/1, …/1/2; Saldo stimmt; Zähler verschlüsselt gespeichert', async () => {
  const L = ledger(); L.install(); L.fund(V.recv0, 1000000)
  const dir = tmpDir(); const s = mkSession(); const deps = mkDeps(dir, L)
  const seen = []
  for (let k = 0; k < 4; k++) {
    const { prep } = await doSend(s, deps, 10000 + k, { ledger: L })
    assert.equal(prep.summary.changeAddress, A(BASE + '/1/' + k), 'Sendung ' + k)
    assert.equal(prep.summary.changeFresh, true)
    assert.notEqual(prep.summary.changeAddress, s.address, 'nie zurück an die Sendeadresse')
    assert.ok(!seen.includes(prep.summary.changeAddress)); seen.push(prep.summary.changeAddress)
    // Signierte TX: Ausgang 0 = Empfänger, Ausgang 1 = Wechselgeld an die Kette
    const t = Transaction.fromHex(prep.raw)
    assert.equal(t.outputs.length, 2)
    assert.equal(t.outputs[1].lockingScript.toHex(), new P2PKH().lock(A(BASE + '/1/' + k)).toHex())
    pending.clearPending() // „Server hat aufgeholt“
  }
  // Saldo (alle Adressen) = Start − gesendet − Gebühren
  const f = await sweep.fundsForSession(s, { changeNext: 4 })
  assert.equal(f.complete, true)
  assert.equal(f.sats, Array.from(L.utxos.values()).filter((u) => [V.recv0].concat(seen).includes(u.address)).reduce((a, u) => a + u.value, 0))
  assert.equal(f.change.usedMax, 3)
  // Zähler steht verschlüsselt auf der Platte (Klartext-Suche negativ), und überlebt einen Neustart (neue Store-Instanz)
  const cx = changeMod.chainCtx(s, deps)
  assert.equal(cx.chainId, V.chg[0])
  assert.equal(mkDeps(dir, L).userdata.getChange(s)[cx.chainId], 4)
  const files = []; (function walk (d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name))) })(dir)
  assert.ok(files.length >= 1)
  files.forEach((f2) => { const txt = fs.readFileSync(f2, 'utf8'); assert.ok(!txt.includes(V.chg[0]) && !txt.includes('"change"'), 'kein Klartext im Datei-Inhalt') })
})

test('Zähler zurückgesetzt/Datei gelöscht (frischer Start): die KETTE findet die benutzten Adressen – keine Wiederverwendung, Guthaben vollständig', async () => {
  const L = ledger(); L.install(); L.fund(V.recv0, 500000)
  const s = mkSession(); let deps = mkDeps(tmpDir(), L)
  await doSend(s, deps, 20000, { ledger: L }); pending.clearPending()
  await doSend(s, deps, 20000, { ledger: L }); pending.clearPending()
  // „Neuinstallation“: leerer Zähler, neue Sitzung desselben Seeds
  deps = mkDeps(tmpDir(), L); const s2 = mkSession(); 
  const liveBefore = Array.from(L.utxos.values()).reduce((a, u) => a + u.value, 0)
  const { prep, funds } = await doSend(s2, deps, 20000, { ledger: L })
  assert.equal(prep.summary.changeAddress, A(BASE + '/1/2'), 'Index 0 und 1 sind laut Kette benutzt')
  assert.equal(funds.sats, liveBefore, 'Guthaben vollständig: Empfangs- und Wechselgeld-Adressen zusammen')
})

test('Wiederherstellen: Gap-Suche findet Guthaben auf der Wechselgeld-Kette (…/1/3), auch ohne gespeicherten Zähler', async () => {
  const L = ledger(); L.install()
  L.fund(A(BASE + '/1/3'), 70000); L.fund(V.recv0, 1000)
  const s = mkSession(); const deps = mkDeps(tmpDir(), L)
  const f = await sweep.fundsForSession(s, { changeNext: 0 })
  assert.equal(f.complete, true); assert.equal(f.sats, 71000)
  assert.equal(f.change.usedMax, 3)
  assert.ok(f.change.addresses.includes(A(BASE + '/1/3')))
  // und die Wahl der nächsten Adresse folgt der Kette
  const ch = await changeMod.chooseChange(s, f, deps)
  assert.equal(ch.change.index, 4)
  // Guthaben hinter einer Lücke (Zähler 8, Funds bei …/1/6 hinter 2 leeren Plätzen > nach Gap-Scan ok): über den Zähler direkt gefunden
  const L2 = ledger(); L2.install(); L2.fund(A(BASE + '/1/30'), 5000)
  const f2 = await sweep.fundsForSession(mkSession(), { changeNext: 31 })
  assert.equal(f2.sats, 5000, 'Zähler macht 0…30 sofort zu Kandidaten – auch hinter einer Lücke größer als das Gap-Limit')
  const f3 = await sweep.fundsForSession(mkSession(), { changeNext: 0 })
  assert.equal(f3.sats, 0, 'ohne Zähler und hinter Gap-Lücke > 20 nicht sichtbar (bekannte Grenze der Gap-Suche)')
})

test('Ausgeben vom Wechselgeld: Eingänge von Empfangs- UND Wechselgeld-Adressen, jeder mit eigenem Schlüssel; Wechselgeld wandert weiter', async () => {
  const L = ledger(); L.install(); L.fund(V.recv0, 30000); L.fund(A(BASE + '/1/0'), 30000)
  const s = mkSession(); const deps = mkDeps(tmpDir(), L)
  const { prep } = await doSend(s, deps, 55000, { ledger: L })
  assert.equal(prep.summary.inputs, 2)
  assert.equal(prep.summary.changeAddress, A(BASE + '/1/1'), '…/1/0 ist benutzt (hat Guthaben) → …/1/1')
  const t = Transaction.fromHex(prep.raw)
  t.inputs.forEach((i) => assert.ok(i.unlockingScript.chunks.length === 2))
})

/* ---------------- Zähler: nur vor, nach (möglicherweise) gesendet ---------------- */
test('Zähler rückt NUR nach angenommen/unklar vor – nicht nach klarer Ablehnung, nie rückwärts', async () => {
  const L = ledger(); L.install(); L.fund(V.recv0, 500000)
  const s = mkSession(); const deps = mkDeps(tmpDir(), L)
  const cx = () => changeMod.persistedNext(s, changeMod.chainCtx(s, deps), deps, true)
  assert.equal(cx(), 0)
  // 1) klar abgelehnt → Zähler bleibt, nächste Wahl = dieselbe (nie gesendet)
  const r = await doSend(s, deps, 10000, { ledger: L, rejected: true })
  assert.equal(changeMod.mayHaveBeenBroadcast('Broadcast fehlgeschlagen: 258: txn-mempool-conflict'), false)
  assert.equal(cx(), 0)
  assert.equal(r.prep.summary.changeAddress, V.chg[0])
  // 2) unklar (Zeitüberschreitung): kann angekommen sein → Zähler rückt vor
  assert.equal(changeMod.mayHaveBeenBroadcast('Broadcast unklar: HTTP 502'), true)
  assert.equal(changeMod.mayHaveBeenBroadcast('BROADCAST_UNCLEAR abc'), true)
  assert.equal(changeMod.mayHaveBeenBroadcast('Broadcast: Server meldet fremde txid – bitte im Explorer prüfen: x'), true)
  assert.equal(changeMod.noteMaybeBroadcast(s, r.prep, deps), 1)
  assert.equal(cx(), 1)
  // das TX ist NICHT im Hauptbuch (unklar, evtl. nie angekommen) → nächste Sendung nimmt …/1/1 (Lücke, nie …/1/0 wieder)
  const r2 = await doSend(s, deps, 10000, { ledger: L })
  assert.equal(r2.prep.summary.changeAddress, A(BASE + '/1/1'))
  // 3) nie rückwärts: ein kleinerer Wert ändert nichts
  const ud = deps.userdata
  assert.equal(ud.bumpChange(s, V.chg[0], 1), 2)
  assert.equal(ud.getChange(s)[V.chg[0]], 2)
  // 4) ohne Wechselgeld-Ausgang (Alles senden) → nichts zu verbrauchen
  assert.equal(changeMod.noteMaybeBroadcast(s, { changeInfo: { index: 9 }, summary: { change: 0 } }, deps), 0)
  assert.equal(cx(), 2)
  // 5) Plattenfehler verhindert Vorrücken im Speicher nicht
  const broken = Object.assign({}, deps, { userdata: { getChange: () => { throw new Error('io') }, bumpChange: () => { throw new Error('io') } } })
  const s3 = mkSession(); const cx3 = changeMod.chainCtx(s3, broken)
  assert.equal(changeMod.bump(s3, cx3, 3, broken), 3)
  assert.equal(changeMod.persistedNext(s3, cx3, broken, false), 3)
  assert.throws(() => changeMod.persistedNext(mkSession(), cx3, broken, true), (e) => e.code === 'CHANGE_STATE_IO')
})

test('Verschlüsselte Ablage: nur gültige Ketten-Kennungen/Zahlen, Obergrenze, Manipulation fliegt raus', () => {
  const dir = tmpDir(); const ud = udMod.createStore({ dir, isValidAddress: () => true }); const s = mkSession()
  assert.deepEqual(udMod.sanitizeChange({ [V.chg[0]]: 3, 'zu kurz': 4, [V.chg[1]]: -1, [V.recv0]: 1.5, __proto__: { x: 1 } }), { [V.chg[0]]: 3 })
  assert.deepEqual(udMod.sanitizeChange(undefined), {})
  assert.throws(() => udMod.sanitizeChange([1]), (e) => e.code === 'USERDATA_INVALID')
  assert.throws(() => ud.bumpChange(s, 'kaputt', 1), (e) => e.code === 'USERDATA_INVALID')
  assert.throws(() => ud.bumpChange(s, V.chg[0], 1001), (e) => e.code === 'USERDATA_INVALID')
  assert.throws(() => ud.bumpChange(Object.assign({}, s, { dataKey: null }), V.chg[0], 1), /Locked/)
  assert.equal(ud.bumpChange(s, V.chg[0], 5), 5)
  // andere Nutzerdaten bleiben beim Zählerschreiben (und umgekehrt) erhalten
  ud.save(s, 'contacts', [{ name: 'A', address: V.recv0 }])
  assert.equal(ud.getChange(s)[V.chg[0]], 5)
  ud.bumpChange(s, V.chg[0], 6)
  assert.equal(ud.load(s).doc.contacts.length, 1)
  assert.equal(ud.migrate(s, { contacts: [], recent: [], swaps: [] }).ok, true)
  assert.equal(ud.getChange(s)[V.chg[0]], 6, 'Übernahme (migrate) löscht den Zähler nicht')
  // Datei von einer anderen Wallet unterschieben → nicht lesbar → beiseitegelegt, Zähler leer (Kette entscheidet), nichts abgestürzt
  const other = mkSession(); const f = ud._fileOf('main', other.id)
  fs.copyFileSync(ud._fileOf('main', s.id), f)
  assert.deepEqual(ud.getChange(other), {})
})

/* ---------------- Prüfung der fertigen Transaktion ---------------- */
function rawWith (outs) {
  const L = ledger(); const t0 = new Transaction(); t0.addOutput({ satoshis: 100000, lockingScript: new P2PKH().lock(V.recv0) })
  const k = derive.deriveBip32(ABANDON, '', BASE + '/0/0', 'main').priv
  const t = new Transaction()
  t.addInput({ sourceTransaction: t0, sourceOutputIndex: 0, unlockingScriptTemplate: new P2PKH().unlock(k), sequence: 0xffffffff })
  outs.forEach((o) => t.addOutput({ satoshis: o.sats, lockingScript: new P2PKH().lock(o.address) }))
  return t.sign().then(() => t.toHex())
}
const chg0 = V.chg[0]
const rederive = (p) => derive.deriveBip32(ABANDON, '', p, 'main').address

test('Prüfung aus den Bytes: Wechselgeld an FREMDE Adresse / Empfänger = Wechselgeld / falscher Betrag / fehlender oder zusätzlicher Ausgang / Neuableitung weicht ab → Abbruch', async () => {
  const ok = await rawWith([{ address: TO, sats: 40000 }, { address: chg0, sats: 59000 }])
  const a = { rederive, path: BASE + '/1/0', address: chg0, recipientCount: 1, changeSats: 59000 }
  assert.equal(changeMod.verifyChangeOutput(ok, a), true)
  const foreign = A(BASE + '/0/5') // eigene, aber NICHT die gewählte Wechselgeld-Adresse
  await assert.rejects(async () => changeMod.verifyChangeOutput(await rawWith([{ address: TO, sats: 40000 }, { address: foreign, sats: 59000 }]), a), /nicht an die eigene Wechselgeld-Adresse/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(await rawWith([{ address: TO, sats: 40000 }, { address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', sats: 59000 }]), a), /nicht an die eigene Wechselgeld-Adresse/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(await rawWith([{ address: TO, sats: 40000 }, { address: chg0, sats: 58999 }]), a), /Wechselgeld/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(await rawWith([{ address: chg0, sats: 40000 }, { address: chg0, sats: 59000 }]), a), /Empfänger/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(await rawWith([{ address: TO, sats: 99000 }]), a), /Ausgang fehlt/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(ok, Object.assign({}, a, { changeSats: 0 })), /Zusatz-Ausgang/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(ok, Object.assign({}, a, { rederive: () => foreign })), /Neuableitung/)
  await assert.rejects(async () => changeMod.verifyChangeOutput(ok, Object.assign({}, a, { path: BASE + '/1/1' })), /Neuableitung|Wechselgeld/)
  assert.throws(() => changeMod.verifyChangeOutput('zz', a), /unlesbar/)
})

test('prepareSend: Wechselgeld-Adresse wird aus dem Seed neu abgeleitet – eine untergeschobene Adresse/Neuableitung bricht VOR dem Senden ab', async () => {
  const L = ledger(); L.install(); L.fund(V.recv0, 200000)
  const s = mkSession(); const deps = mkDeps(tmpDir(), L)
  const funds = await sweep.fundsForSession(s, { changeNext: 0 })
  const ch = await changeMod.chooseChange(s, funds, deps)
  const base = { priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: TO, satoshis: 50000 }], sources: funds.sources }
  // gut
  const good = await core.prepareSend(Object.assign({ change: ch.change, rederive: ch.rederive }, base))
  assert.equal(good.summary.changeAddress, chg0)
  // untergeschobene Adresse (eine fremde, gültige Adresse als „Wechselgeld“)
  await assert.rejects(core.prepareSend(Object.assign({ change: { address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', path: BASE + '/1/0', index: 0 }, rederive: ch.rederive }, base)), /Neuableitung/)
  // Empfänger ist die Wechselgeld-Adresse
  await assert.rejects(core.prepareSend(Object.assign({}, base, { recipients: [{ address: chg0, satoshis: 50000 }], change: ch.change, rederive: ch.rederive })), /Empfänger/)
  // keine Neuableitung geliefert
  await assert.rejects(core.prepareSend(Object.assign({ change: ch.change }, base)), /Neuableitung fehlt/)
  // ungültige Adresse / falsches Netz
  await assert.rejects(core.prepareSend(Object.assign({ change: { address: 'moVVbE1DQM8edra9mwTmmxnA8qMM9nVV1E', path: BASE + '/1/0', index: 0 }, rederive: ch.rederive }, base)), /ungültig/)
  // chooseChange ohne geprüfte Kette
  await assert.rejects(changeMod.chooseChange(s, { change: null }, deps), /nicht geprüft/)
  await assert.rejects(changeMod.chooseChange(s, { change: { base: "m/0'", usedMax: -1 } }, deps), /nicht geprüft/)
})

/* ---------------- Einzelschlüssel (WIF) / Kallubi ---------------- */
test('WIF- und Kallubi-Wallets: KEINE Wechselgeld-Kette – Wechselgeld bleibt an der Sendeadresse (dokumentiert); falscher Schlüssel bricht ab', async () => {
  const k = PrivateKey.fromRandom(); const addr = String(k.toAddress('mainnet'))
  const t0 = new Transaction(); t0.addOutput({ satoshis: 90000, lockingScript: new P2PKH().lock(addr) })
  chain.rawTx = async () => t0.toHex()
  const sources = [{ address: addr, priv: k, utxos: [{ tx_hash: t0.id('hex'), tx_pos: 0, value: 90000 }] }]
  const wif = { mnemonic: '', derivationMode: 'wif', derivationPath: 'wif' }
  assert.equal(changeMod.changeBaseFor(wif), null)
  assert.equal(changeMod.chainCtx(wif, { addrDeriver: () => { throw new Error('nie') } }), null)
  assert.equal(await changeMod.chooseChange(wif, null, {}), null)
  const p = await core.prepareSend({ priv: k, fromAddr: addr, network: 'main', recipients: [{ address: TO, satoshis: 20000 }], sources })
  assert.equal(p.summary.changeAddress, addr)
  assert.equal(p.summary.changeFresh, false)
  assert.equal(p.changeInfo, null)
  assert.equal(changeMod.noteMaybeBroadcast({}, p, {}), 0)
  await assert.rejects(core.prepareSend({ priv: PrivateKey.fromRandom(), fromAddr: addr, network: 'main', recipients: [{ address: TO, satoshis: 20000 }], sources }), /Schlüssel passt nicht/)
  // Kallubi-Original (Seed vorhanden, aber sha256-Ableitung): ebenfalls Sendeadresse
  const kal = { mnemonic: ABANDON, derivationMode: 'kallubi', derivationPath: 'kallubi' }
  assert.equal(changeMod.changeBaseFor(kal), null)
})

test('Verlauf kennt Wechselgeld-Adressen als eigene (session.changeAddrs → sessionAddresses)', () => {
  const s = mkSession(); s.changeAddrs = [chg0, V.chg[1]]
  const own = sweep.sessionAddresses(s)
  assert.ok(own.includes(chg0) && own.includes(V.chg[1]) && own.includes(V.recv0))
  const L = ledger(); const deps = mkDeps(tmpDir(), L)
  changeMod.bump(s, changeMod.chainCtx(s, deps), 3, deps)
  assert.deepEqual(changeMod.ownChangeAddresses(s, deps), [0, 1, 2].map((i) => A(BASE + '/1/' + i)))
})
