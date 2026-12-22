'use strict'
// Härtung 29.11.2026 – Fuzzing (deterministisch, Startwert FUZZ_SEED, Menge FUZZ_N; Standard ~20 000 Fälle in < 1 Min.).
// Prüft: kein Absturz (nur echte Error-Objekte), keine falsche Signatur, kein Geldverlust bei lügenden Servern.
// Länger laufen lassen: FUZZ_N=20000 node --test tests/r20-fuzz.test.js
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kallubi-fuzz-'))
process.env.HOME = TMP; process.env.USERPROFILE = TMP
const ROOT = path.join(__dirname, '..')
const { Transaction, P2PKH, PrivateKey, Utils, Spend, LockingScript } = require(path.join(ROOT, 'node_modules/@bsv/sdk'))
const core = require(path.join(ROOT, 'wallet-core.cjs'))
const chain = require(path.join(ROOT, 'wallet-chain.cjs'))
const cfg = require(path.join(ROOT, 'wallet-config.cjs'))
const feeMod = require(path.join(ROOT, 'wallet-fee.cjs'))
const KH = require(path.join(ROOT, 'ui-helpers.js'))
const store = require(path.join(ROOT, 'wallet-store.cjs'))
const off = require(path.join(ROOT, 'vendor/kallubi-offline/kallubi-offline.js'))

const SEED = Number(process.env.FUZZ_SEED || 20261129)
const N = Number(process.env.FUZZ_N || 2000)
function rng (seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const R = rng(SEED)
const ri = (n) => Math.floor(R() * n)
const pick = (a) => a[ri(a.length)]
const bytes = (n) => Uint8Array.from({ length: n }, () => ri(256))
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const WEIRD = ['\u200b', '\u202e', '\ufeff', '\u00a0', ' ', '\t', '\n', 'O', '0', 'I', 'l', 'ı', 'Ⅰ', '١', '０', '𝟏', '%', '?', '&', '=', '#', ':', '/', '\\', '"', "'", '<', '>', '\u0000', 'é', '…', '-', '+', 'e', 'E', '.', ',']
function mutateStr (s) {
  let a = Array.from(s)
  const k = 1 + ri(3)
  for (let i = 0; i < k; i++) {
    const op = ri(6); const p = ri(a.length + 1)
    if (op === 0 && a.length) a[Math.min(p, a.length - 1)] = pick(B58)
    else if (op === 1) a.splice(p, 0, pick(WEIRD))
    else if (op === 2 && a.length) a.splice(Math.min(p, a.length - 1), 1)
    else if (op === 3) a = a.slice(0, p)
    else if (op === 4) a.splice(p, 0, pick(B58))
    else if (a.length > 1) { const q = ri(a.length - 1); const t = a[q]; a[q] = a[q + 1]; a[q + 1] = t }
  }
  return a.join('')
}
function isRealError (e) { return e instanceof Error && typeof e.message === 'string' }
// unabhängiges Orakel: Base58Check mit Node-crypto (nicht dem SDK)
function b58decode (s) {
  let n = 0n
  for (const c of s) { const v = B58.indexOf(c); if (v < 0) return null; n = n * 58n + BigInt(v) }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex
  let out = n === 0n ? Buffer.alloc(0) : Buffer.from(hex, 'hex')
  let z = 0; while (z < s.length && s[z] === '1') z++
  return Buffer.concat([Buffer.alloc(z), out])
}
function oracleMainAddr (s) {
  if (typeof s !== 'string') return false
  const t = s.trim()
  if (t !== s.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, '')) return false
  const b = b58decode(t); if (!b || b.length !== 25) return false
  const h = crypto.createHash('sha256').update(crypto.createHash('sha256').update(b.subarray(0, 21)).digest()).digest()
  return b[0] === 0 && h.subarray(0, 4).equals(b.subarray(21))
}
function randAddr (prefix) { return Utils.toBase58Check(Array.from(bytes(20)), [prefix == null ? 0 : prefix]) }

test('F1 Adressen: isValidAddress (Hauptprozess + Fenster) = unabhängiges Base58Check-Orakel', () => {
  let accepted = 0
  for (let i = 0; i < N * 3; i++) {
    const base = ri(10) === 0 ? randAddr(0x6f) : randAddr(0)
    const s = ri(4) === 0 ? base : (ri(8) === 0 ? Array.from({ length: ri(60) }, () => pick(B58.split('').concat(WEIRD))).join('') : mutateStr(base))
    const want = oracleMainAddr(s)
    const a = core.isValidAddress(s, 'main')
    const b = KH.isValidAddress(s, 'main')
    assert.strictEqual(a, want, 'core ' + JSON.stringify(s))
    assert.strictEqual(b, a, 'ui ' + JSON.stringify(s))
    if (a) accepted++
  }
  assert.ok(accepted > N / 2)
})

test('F2 Empfänger/Beträge: normRecipients wirft nur saubere Fehler; Ergebnis immer gültig', () => {
  const vals = [0, 1, 54, 55, 56, -1, 1.5, 2100000000000000, 2100000000000001, Number.MAX_SAFE_INTEGER, NaN, Infinity, '600', '6e2', ' 600', '0x10', null, undefined, true, [], {}, '١٢']
  for (let i = 0; i < N * 2; i++) {
    const recs = Array.from({ length: ri(4) === 0 ? 51 + ri(3) : 1 + ri(3) }, () => ({ address: ri(3) ? randAddr(0) : mutateStr(randAddr(0)), satoshis: ri(2) ? pick(vals) : ri(5e6) }))
    try {
      const out = core.normRecipients({ recipients: recs }, 'main')
      assert.ok(out.length >= 1 && out.length <= 50)
      let sum = 0
      for (const r of out) { assert.ok(core.isValidAddress(r.address, 'main')); assert.ok(Number.isSafeInteger(r.satoshis) && r.satoshis >= cfg.DUST_LIMIT_SATS && r.satoshis <= 21e14); sum += r.satoshis }
      assert.ok(Number.isSafeInteger(sum) && sum <= 21e14)
    } catch (e) { assert.ok(isRealError(e), String(e)) }
  }
})

test('F3 Betragseingabe parseAmount: nur exakte ganze sats, BSV-Wert genau (BigInt-Orakel)', () => {
  const alpha = '0123456789.,  -+eE_\u00a0\u066b٠١0x'
  for (let i = 0; i < N * 4; i++) {
    const s = ri(3) ? String(ri(1e9)) + (ri(2) ? pick(['.', ',']) + String(ri(1e9)).slice(0, ri(11)) : '') : Array.from({ length: ri(14) }, () => pick(alpha.split(''))).join('')
    const unit = pick(['sats', 'bsv', 'usd', 'eur', 'xyz'])
    const price = pick([12.83, 0, -1, NaN, null, 1e-9, 1e12, 41.37])
    const r = KH.parseAmount(s, unit, price)
    if (!r.ok) { assert.ok(typeof r.err === 'string'); continue }
    assert.ok(Number.isSafeInteger(r.sats) && r.sats > 0 && r.sats <= 21e14, s + ' ' + unit)
    // i18n-105: Orakel über die Zerlegung (Tausendertrenner erlaubt, mehrdeutige Eingaben werden abgelehnt)
    const sp = KH.splitAmountText(s)
    assert.ok(!sp.err, s)
    const t = sp.whole + (sp.frac ? '.' + sp.frac : '')
    if (unit === 'sats') assert.strictEqual(BigInt(r.sats), BigInt(t))
    if (unit === 'bsv') {
      const [w, f = ''] = t.split('.')
      assert.strictEqual(BigInt(r.sats), BigInt(w) * 100000000n + BigInt((f + '00000000').slice(0, 8)), s)
    }
  }
})

test('F4 QR/Zahlungslinks: parsePaymentUri – nur gültige Adresse, Betrag exakt, sonst QR_*-Fehler', () => {
  const schemes = ['bitcoin:', 'BITCOIN:', 'bsv:', 'bitcoin-sv:', 'bitcoinsv:', 'bitcoin://', 'ethereum:', 'pay:', 'javascript:', '']
  const params = ['amount=0.00000600', 'amount=1', 'amount=0', 'amount=1e-5', 'amount=0.000000001', 'amount=21000001', 'amount=6%2C0', 'label=Laden', 'message=%E2%80%AEevil', 'req-x=1', 'amount=1&amount=2', 'r=https://x', 'label=%ZZ', '__proto__=1', 'AMOUNT=0.1', '']
  for (let i = 0; i < N * 3; i++) {
    const addr = ri(4) ? randAddr(0) : mutateStr(randAddr(ri(5) ? 0 : 0x6f))
    let s = pick(schemes) + addr
    if (ri(2)) s += '?' + Array.from({ length: 1 + ri(3) }, () => pick(params)).join('&')
    if (ri(6) === 0) s = mutateStr(s)
    if (ri(30) === 0) s = s + 'x'.repeat(1000)
    try {
      const r = KH.parsePaymentUri(s, (a) => KH.isValidAddress(a, 'main'))
      assert.ok(KH.isValidAddress(r.address, 'main'))
      assert.ok(s.includes(r.address))
      if (r.sats != null) assert.ok(Number.isSafeInteger(r.sats) && r.sats > 0 && r.sats <= 21e14)
      assert.ok(!/[\u202a-\u202e\u200b-\u200f]/.test(r.label + r.message))
    } catch (e) { assert.ok(isRealError(e) && /^QR_/.test(e.code), String(e && e.message)) }
  }
})

test('F5 Server-Antworten (UTXO/Verlauf/Saldo, WoC + Node): nur saubere Fehler oder streng gültige Werte', () => {
  const TX = () => Utils.toHex(Array.from(bytes(32)))
  const junk = () => pick([null, undefined, true, 0, -1, 1.5, 2 ** 53, '1', '', 'x', [], {}, TX(), 21e14 + 1, NaN, '1e3', { a: 1 }])
  function utxo () {
    const u = { tx_hash: ri(5) ? TX() : junk(), tx_pos: ri(5) ? ri(4) : junk(), value: ri(4) ? 1 + ri(1e6) : junk(), height: ri(2) ? ri(1e6) : junk() }
    if (ri(10) === 0) delete u.value
    if (ri(15) === 0) u.isSpentInMempoolTx = pick([true, 'true', 1])
    return u
  }
  for (let i = 0; i < N * 2; i++) {
    const list = Array.from({ length: ri(6) }, utxo)
    if (ri(6) === 0 && list.length) list.push(Object.assign({}, list[0], { value: ri(2) ? list[0].value : 777 }))
    const data = pick([list, { result: list }, { result: list, nextPageToken: pick(['abc', 1, null]) }, { error: 'x' }, junk(), { result: junk() }])
    try {
      const r = chain.parseUnspentResponse(data)
      const seen = new Set()
      for (const u of r.utxos) {
        assert.ok(chain.TXID_RE.test(u.tx_hash) && Number.isInteger(u.tx_pos) && u.tx_pos >= 0 && Number.isSafeInteger(u.value) && u.value > 0 && u.value <= 21e14)
        const k = u.tx_hash + ':' + u.tx_pos; assert.ok(!seen.has(k)); seen.add(k)
      }
    } catch (e) { assert.ok(isRealError(e)) }
    for (const fn of ['parseKallubiBalance', 'parseKallubiUnspent', 'parseKallubiHistory']) {
      const d = pick([{ unspent: list }, { confirmed: list.map((u) => ({ tx_hash: u.tx_hash, height: u.height })), unconfirmed: junk() }, { balance: { confirmed: junk(), unconfirmed: junk() } }, { confirmed: junk(), unconfirmed: junk() }, junk(), { error: 'not available' }])
      try { const r = chain[fn](d); assert.ok(r !== undefined) } catch (e) { assert.ok(isRealError(e), fn) }
    }
    const addrs = [randAddr(0), randAddr(0)]
    const h = pick([addrs.map((a) => ({ address: a, confirmed: { result: list.map((u) => ({ tx_hash: u.tx_hash })) }, unconfirmed: { result: [] } })), junk(), [{ address: addrs[0], error: 'x' }], [{ address: junk() }]])
    try { const m = chain.parseHistoryAllResponse(h, addrs); assert.ok(m instanceof Map); m.forEach((v) => assert.ok(Number.isSafeInteger(v) && v >= 0)) } catch (e) { assert.ok(isRealError(e)) }
  }
})

test('F6 Broadcast-Antworten: „angenommen“ nur bei OK oder „schon bekannt“, nie bei fremder txid', () => {
  for (let i = 0; i < N * 2; i++) {
    const txid = Utils.toHex(Array.from(bytes(32)))
    const other = Utils.toHex(Array.from(bytes(32)))
    const ok = R() < 0.5
    const status = ok ? 200 : pick([400, 404, 408, 409, 422, 429, 500, 502, 503, 0])
    const body = pick(['', txid, '"' + txid + '"', other, '"' + other + '"', 'txn-already-known', '257: txn-already-known', 'Missing inputs', 'mandatory-script-verify-flag-failed', '<html>', JSON.stringify({ txid: other }), other + txid])
    const v = core.classifyBroadcastReply(ok, status, body, txid)
    assert.ok(['accepted', 'mismatch', 'rejected', 'uncertain'].includes(v))
    if (v === 'accepted') assert.ok((ok && !body.replace(/"/g, '').match(/[0-9a-f]{64}/i)) || (ok && body.replace(/"/g, '').match(/[0-9a-f]{64}/i)[0] === txid) || core.isAlreadyKnown(body))
    if (ok && body.replace(/"/g, '').startsWith(other)) assert.strictEqual(v, 'mismatch')
  }
})

// ---------- Lügende Datendienste: prepareSend mit erfundenen/verfälschten Münzen ----------
const KEY = PrivateKey.fromString(crypto.createHash('sha256').update('kallubi-fuzz-only-key-no-funds').digest('hex'), 'hex')
const ME = KEY.toAddress('mainnet')
const ME_SCRIPT = new P2PKH().lock(ME).toHex()
const STRANGER = randAddr(0)
function fundingTx (values, toScript) {
  const t = new Transaction()
  t.addInput({ sourceTXID: Utils.toHex(Array.from(bytes(32))), sourceOutputIndex: ri(4), unlockingScript: LockingScript.fromHex('51'), sequence: 0xffffffff })
  values.forEach((v, i) => t.addOutput({ satoshis: v, lockingScript: LockingScript.fromHex(toScript && toScript[i] ? toScript[i] : ME_SCRIPT) }))
  return t
}
function realSpendOk (raw, realVals) {
  const tx = Transaction.fromHex(raw)
  return tx.inputs.every((inp, i) => {
    const other = tx.inputs.filter((_, j) => j !== i).map((o) => ({ sourceTXID: o.sourceTXID, sourceOutputIndex: o.sourceOutputIndex, sequence: o.sequence }))
    try { return new Spend({ sourceTXID: inp.sourceTXID, sourceOutputIndex: inp.sourceOutputIndex, sourceSatoshis: realVals[i], lockingScript: LockingScript.fromHex(ME_SCRIPT), transactionVersion: tx.version, otherInputs: other, outputs: tx.outputs, inputIndex: i, unlockingScript: inp.unlockingScript, inputSequence: inp.sequence, lockTime: tx.lockTime }).validate() } catch (e) { return false }
  })
}
let SAMPLE_RAW = null
test('F7 Lügende Server (UTXO-Werte, Fremd-TX, falsches Skript, Dubletten, kaputte Roh-TX): nie falsch signiert, Gebühr nie zu hoch', async () => {
  const origRaw = chain.rawTx
  const PN = Math.max(150, Math.floor(N / 8))
  const lies = { honest: 0, thrown: 0, ok: 0 }
  try {
    for (let c = 0; c < PN; c++) {
      const honest = new Map() // txid → Transaction (die Wahrheit)
      const served = new Map() // txid → hex, das der Server liefert
      const utxos = []
      const nTx = 1 + ri(4)
      for (let k = 0; k < nTx; k++) {
        const vals = Array.from({ length: 1 + ri(3) }, () => pick([1 + ri(60), 200 + ri(2000), 5000 + ri(200000)]))
        const t = fundingTx(vals, vals.map(() => (ri(25) === 0 ? new P2PKH().lock(STRANGER).toHex() : null)))
        const id = t.id('hex'); honest.set(id, t); served.set(id, t.toHex())
        vals.forEach((v, vout) => utxos.push({ tx_hash: id, tx_pos: vout, value: v, height: 1 }))
      }
      const lie = ri(10)
      const target = utxos[ri(utxos.length)]
      if (lie === 1) target.value = target.value + 1 + ri(100000)
      else if (lie === 2) target.value = Math.max(1, target.value - 1 - ri(50))
      else if (lie === 3) served.set(target.tx_hash, fundingTx([target.value]).toHex())
      else if (lie === 4) { const t = fundingTx([target.value], [new P2PKH().lock(STRANGER).toHex()]); const id = t.id('hex'); honest.set(id, t); served.set(id, t.toHex()); target.tx_hash = id; target.tx_pos = 0 }
      else if (lie === 5) target.tx_pos = target.tx_pos + 5
      else if (lie === 6) utxos.push(Object.assign({}, target))
      else if (lie === 7) served.set(target.tx_hash, Utils.toHex(Array.from(bytes(ri(300)))))
      else if (lie === 8) served.delete(target.tx_hash)
      else if (lie === 9) { const fake = fundingTx([50000000]); const id = fake.id('hex'); honest.set(id, fake); served.set(id, fake.toHex()); utxos.push({ tx_hash: id, tx_pos: 0, value: 50000000, height: 0 }) } // erfundene, nie gesendete TX
      chain.rawTx = async (txid) => { if (!served.has(txid)) throw new Error('HTTP 404'); return served.get(txid) }
      const recs = Array.from({ length: 1 + ri(2) }, () => ({ address: ri(10) ? randAddr(0) : ME, satoshis: pick([55, 600, 1 + ri(3000), 10000 + ri(100000)]) }))
      const rate = pick([undefined, 'auto', 'low', 'normal', 'high', 100, 110, 1000, 4999, 50, 'x', -5])
      let prep
      try {
        prep = await core.prepareSend({ priv: KEY, fromAddr: ME, network: 'main', recipients: recs, feeRate: rate, sources: [{ priv: KEY, address: ME, utxos: utxos }] })
      } catch (e) { assert.ok(isRealError(e), String(e)); lies.thrown++; continue }
      lies.ok++
      const tx = Transaction.fromHex(prep.raw)
      // Wahrheit: Werte der WIRKLICHEN Quell-Ausgänge
      const realVals = tx.inputs.map((inp) => {
        const h = honest.get(inp.sourceTXID); assert.ok(h, 'Eingang ohne echte Quelle')
        const o = h.outputs[inp.sourceOutputIndex]; assert.ok(o, 'Eingang auf nicht vorhandenen Ausgang')
        assert.strictEqual(o.lockingScript.toHex(), ME_SCRIPT, 'Eingang gehört nicht mir')
        return Number(o.satoshis)
      })
      const inSum = realVals.reduce((a, b) => a + b, 0)
      const outSum = tx.outputs.reduce((a, o) => a + Number(o.satoshis), 0)
      const fee = inSum - outSum
      assert.strictEqual(fee, prep.summary.fee, 'Gebühr laut Bestätigung ≠ echte Gebühr (Lüge ' + lie + ')')
      assert.ok(fee >= cfg.MIN_FEE_SATS && fee <= cfg.MAX_FEE_SATS)
      const need = feeMod.feeForSize(tx.toBinary().length, feeMod.normalizeRate(rate))
      // Obergrenze: Rest unter Staubgrenze geht an die Gebühr, dazu die gesparte Wechselgeld-Ausgabe (34 Byte) – mehr nie
      const rateUsed = feeMod.normalizeRate(rate)
      const slack = cfg.DUST_LIMIT_SATS + Math.ceil(34 * rateUsed / 1000) + 3
      assert.ok(fee >= need && fee < need + slack, 'Gebühr ' + fee + ' vs nötig ' + need + ' (Rate ' + rateUsed + ')')
      recs.forEach((r, i) => { assert.strictEqual(tx.outputs[i].lockingScript.toHex(), new P2PKH().lock(r.address).toHex()); assert.strictEqual(Number(tx.outputs[i].satoshis), r.satoshis) })
      assert.ok(tx.outputs.length === recs.length || (tx.outputs.length === recs.length + 1 && tx.outputs[recs.length].lockingScript.toHex() === ME_SCRIPT && Number(tx.outputs[recs.length].satoshis) >= cfg.DUST_LIMIT_SATS))
      assert.ok(realSpendOk(prep.raw, realVals), 'Signatur passt nicht zum echten Betrag (Lüge ' + lie + ')')
      if (lie === 0) lies.honest++
      if ((!SAMPLE_RAW || (SAMPLE_RAW.n < 4 && tx.inputs.length + tx.outputs.length >= 4)) && tx.inputs.length + tx.outputs.length >= 3) SAMPLE_RAW = { raw: prep.raw, expect: { txid: prep.txid, inputs: tx.inputs.map((x) => ({ txid: x.sourceTXID, vout: x.sourceOutputIndex })), outputs: tx.outputs.map((o) => ({ scriptHex: o.lockingScript.toHex(), sats: Number(o.satoshis) })) }, vals: realVals, n: tx.inputs.length + tx.outputs.length }
    }
  } finally { chain.rawTx = origRaw }
  assert.ok(lies.ok > 20 && lies.thrown > 20, JSON.stringify(lies))
})

test('F8 Roh-TX verändert (Bit-Kipper, abgeschnitten, verlängert): Prüfungen vor dem Senden schlagen an', () => {
  assert.ok(SAMPLE_RAW, 'kein Beispiel aus F7')
  const { raw, expect, vals } = SAMPLE_RAW
  const srcs = vals.map((v) => ({ satoshis: v, lockingScriptHex: ME_SCRIPT }))
  core.verifyBuiltTx(raw, expect); core.verifySignedInputs(raw, srcs)
  let caught = 0
  for (let i = 0; i < N * 2; i++) {
    const b = Buffer.from(raw, 'hex')
    let m
    const op = ri(4)
    if (op === 0) { const p = ri(b.length); b[p] ^= 1 << ri(8); m = b }
    else if (op === 1) m = b.subarray(0, ri(b.length))
    else if (op === 2) m = Buffer.concat([b, Buffer.from(bytes(1 + ri(20)))])
    else { m = Buffer.from(b); for (let k = 0; k < 1 + ri(6); k++) m[ri(m.length)] = ri(256) }
    const hex = m.toString('hex')
    let canon = null
    try { canon = require(path.join(ROOT, 'wallet-txhex.cjs')).txFromCheckedHex(hex).toHex() } catch (e) { /* unlesbar */ }
    if (canon === raw) continue // gleiche Transaktion (nur andere Kodierung) – zählt nicht
    let passed = true
    try { core.verifyBuiltTx(hex, expect); core.verifySignedInputs(hex, srcs) } catch (e) { assert.ok(isRealError(e)); passed = false }
    assert.ok(!passed, 'veränderte TX bestand die Prüfung')
    caught++
  }
  assert.ok(caught > N)
})

test('F9 Sicherungsdateien/Wallet-Dateien: kaputte Daten → nur IMPORT_FORMAT/Entschlüsselungsfehler, nie falsche Daten', () => {
  const pw = 'fuzz-passwort-lang-genug'
  const payload = store.encryptJson({ mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about', note: 'fuzz' }, pw)
  let slow = 0
  for (let i = 0; i < N * 2; i++) {
    const p = JSON.parse(JSON.stringify(payload))
    const keys = ['v', 'salt', 'iv', 'tag', 'data', 'kdf', '__proto__', 'constructor']
    const k = pick(keys)
    const op = ri(5)
    if (op === 0) p[k] = pick([null, 1, -1, 3, 99, '', 'zz', [], {}, true, 'a'.repeat(5000000), { name: 'scrypt', N: pick([2 ** 20, 2 ** 31, 3, 16384]), r: pick([8, 1, 1e9]), p: pick([1, 1e6]) }])
    else if (op === 1 && typeof p[k] === 'string') p[k] = mutateStr(p[k])
    else if (op === 2) delete p[k]
    else if (op === 3) p.v = 3, p.kdf = { name: 'scrypt', N: pick([2 ** 22, 2 ** 17, 2 ** 14, 2 ** 13]), r: 8, p: 1 }
    else { const h = Buffer.from(p.data, 'hex'); h[ri(h.length)] ^= 1; p.data = h.toString('hex') }
    const shapeOk = (() => { try { return /^[0-9a-f]{32}$/i.test(p.salt) && /^[0-9a-f]{24}$/i.test(p.iv) && /^[0-9a-f]{32}$/i.test(p.tag) && /^[0-9a-f]+$/i.test(p.data) } catch (e) { return false } })()
    if (shapeOk) { if (slow > 40) continue; slow++ } // jede echte Entschlüsselung kostet ~0,1 s scrypt
    try {
      const back = store.decryptJson(p, pw)
      assert.deepStrictEqual(back, store.decryptJson(payload, pw), 'veränderte Datei ergab andere Daten')
    } catch (e) { assert.ok(isRealError(e), String(e)) }
  }
  for (let i = 0; i < 30; i++) { const wrong = mutateStr(pw); if (wrong === pw) continue /* Tausch gleicher Zeichen */; try { store.decryptJson(payload, wrong) ; assert.fail('falsches Passwort angenommen') } catch (e) { assert.ok(isRealError(e) && !/falsches Passwort angenommen/.test(e.message)) } }
})

test('F10 Offline-QR-Rahmen und Nachrichten (Bytes/Base45/Rahmen-Zusammenbau): kein Absturz, nichts Unechtes', () => {
  for (let i = 0; i < N * 3; i++) {
    const b = bytes(ri(400))
    try { off.decodeMessage(b) } catch (e) { assert.ok(isRealError(e), 'decodeMessage ' + String(e)) }
    const s = ri(2) ? Array.from({ length: ri(200) }, () => pick('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:KS'.split(''))).join('') : mutateStr('KS1:' + Utils.toHex(Array.from(bytes(20))))
    try { off.parseFrame(s) } catch (e) { assert.ok(isRealError(e), 'parseFrame ' + String(e)) }
    try { off.base45Decode(s) } catch (e) { assert.ok(isRealError(e), 'base45 ' + String(e)) }
    try { off.parseTx(b) } catch (e) { assert.ok(isRealError(e), 'parseTx ' + String(e)) }
  }
  const msg = off.encodeAddressSet ? null : null
  void msg
  const asm = new off.FrameAssembler()
  for (let i = 0; i < N; i++) { try { asm.add(mutateStr('KS1')) } catch (e) { assert.ok(isRealError(e)) } }
})

test('F11 Speicher-Bombe: gefälschte Roh-TX mit riesiger Eingangs-Zahl wird VOR dem Lesen abgelehnt (Hash ≠ txid)', async () => {
  const th = require(path.join(ROOT, 'wallet-txhex.cjs'))
  const bomb = '01000000' + 'ff' + 'ffffffff0f000000' + '00'.repeat(40) // „Milliarden Eingänge“ in 50 Byte
  const t0 = Date.now()
  assert.throws(() => th.txFromVerifiedHex(bomb, 'ab'.repeat(32)), /passt nicht/)
  assert.throws(() => th.txidOfRawHex('zz'), /ungültig/)
  assert.throws(() => th.txidOfRawHex('abc'), /ungültig/)
  const origRaw = chain.rawTx
  try {
    chain.rawTx = async () => bomb
    await assert.rejects(core.prepareSend({ priv: KEY, fromAddr: ME, network: 'main', recipients: [{ address: randAddr(0), satoshis: 600 }], feeRate: 'auto', sources: [{ priv: KEY, address: ME, utxos: [{ tx_hash: 'cd'.repeat(32), tx_pos: 0, value: 100000, height: 1 }] }] }))
    const hist = require(path.join(ROOT, 'wallet-history.cjs'))
    await assert.rejects(hist.txDetail('ef'.repeat(32), [ME], 'main'))
  } finally { chain.rawTx = origRaw }
  assert.ok(Date.now() - t0 < 3000, 'zu langsam – wurde doch geparst?')
  // echte TX geht weiter durch
  const real = fundingTx([1234]); assert.strictEqual(th.txFromVerifiedHex(real.toHex(), real.id('hex')).id('hex'), real.id('hex'))
})
