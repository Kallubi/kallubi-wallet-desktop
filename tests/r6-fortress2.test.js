'use strict'
// Runde 2 (Parität mit Android „Runde 3“): strenger QR-Leser, Datensatz-gegen-Seed, verifyBuiltTx, unklarer Broadcast,
// Server-Antworten, Zeitlimit beim Lesen, Sicherungsformat, Textbereinigung, Listen-Schutz.
const { home, ABANDON } = require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { PrivateKey, Transaction, P2PKH } = require('@bsv/sdk')
const KH = require('../ui-helpers.js')
const store = require('../wallet-store.cjs')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const pending = require('../wallet-pending.cjs')
const PW = 'lang-genug-1234'
const TO = '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA'
const ME = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'

/* ---------- strenger QR-/BIP21-Leser ---------- */
const okMain = (a) => KH.isValidAddress(a, 'main')
const P = (s) => KH.parsePaymentUri(s, okMain)
test('QR: kein Rückfall – Text mit Adresse darin wird abgelehnt', () => {
  assert.throws(() => P('Zahle an ' + TO + ', nicht an ' + ME), { code: 'QR_INVALID' })
  assert.throws(() => P('https://example.com/pay?to=' + TO), { code: 'QR_INVALID' })
  assert.throws(() => P('pay:' + TO), { code: 'QR_INVALID' }, 'Schema „pay:“ gibt es wie bei Android nicht')
  assert.throws(() => P('bitcoin:' + TO + ' extra'), { code: 'QR_INVALID' })
})
test('QR: doppelte Parameter, > 1000 Zeichen, req-Parameter, kaputte Beträge, falsche Prüfsumme/Netz werden abgelehnt', () => {
  assert.throws(() => P('bitcoin:' + TO + '?amount=1&amount=2'), { code: 'QR_INVALID' })
  assert.throws(() => P('bitcoin:' + TO + '?label=a&LABEL=b'), { code: 'QR_INVALID' })
  assert.throws(() => P('bitcoin:' + TO + '?message=' + 'a'.repeat(1000)), { code: 'QR_INVALID' })
  assert.throws(() => P('bitcoin:' + TO + '?req-foo=1'), { code: 'QR_REQ_PARAM' })
  assert.throws(() => P('bitcoin:' + TO + '?amount=1&req-pay=x'), { code: 'QR_REQ_PARAM' })
  for (const bad of ['abc', '-1', '1e3', '0', '1.123456789', '1000000000', '1,5', '', '0x10', ' 1']) {
    assert.throws(() => P('bitcoin:' + TO + '?amount=' + bad), { code: 'QR_BAD_AMOUNT' }, bad)
  }
  assert.throws(() => P('bitcoin:1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabB'), { code: 'QR_INVALID' }, 'Prüfsumme')
  assert.throws(() => KH.parsePaymentUri('bitcoin:' + TO, (a) => KH.isValidAddress(a, 'test')), { code: 'QR_INVALID' }, 'falsches Netz')
})
test('QR: gültige Formen; Label/Nachricht werden von Bidi-/Steuerzeichen befreit', () => {
  assert.equal(P(TO).sats, null)
  assert.equal(P('bitcoin:' + TO + '?amount=0.00000001').sats, 1)
  assert.equal(P('bsv://' + TO + '?amount=1.5').sats, 150000000)
  assert.equal(P('bitcoin-sv:' + TO).address, TO)
  const r = P('bitcoin:' + TO + '?label=' + encodeURIComponent('Ev\u202eil\u200b\u0007 Shop') + '&message=ok%0Aok')
  assert.equal(r.label, 'Ev il Shop')
  assert.equal(r.message, 'ok ok')
})
test('cleanText: Steuer-, Bidi-, Nullbreit-, Soft-Hyphen-Zeichen raus, gekürzt', () => {
  assert.equal(KH.cleanText('a\u202Eb\u200Bc\u00ADd\u2066e\u0000f\ufeffg'), 'a b c d e f g')
  assert.equal(KH.cleanText('x'.repeat(200), 80).length, 80)
  assert.equal(KH.cleanText(null), '')
})

/* ---------- Namen: fremder Text ---------- */
test('Namen aus fremden Dateien/Eingaben sind bereinigt (Wallet-Name, Notiz)', () => {
  const g = store.generateNewSeedWallet('', 'test', 'bip44')
  const r = store.saveNewWallet('Mein\u202e Konto\u200b', PW, g.mnemonic, '', 'test', 'bip44')
  assert.equal(r.name, 'Mein Konto')
  const m = store.updateWalletMeta(r.id, { name: 'A\u202eB\u0001', note: 'n\u2067x' }, 'test')
  assert.equal(m.name, 'A B')
  assert.equal(m.note, 'n x')
})

/* ---------- Datensatz gegen Seed beim Entsperren ---------- */
function walletFileOf(net, id) { return path.join(home, '.kallubi-bsv-wallet', 'wallets', net, id + '.enc.json') }
function rewrite(net, id, pw, mut) {
  const f = walletFileOf(net, id)
  const inner = store.decryptJson(JSON.parse(fs.readFileSync(f, 'utf8')), pw)
  mut(inner)
  fs.writeFileSync(f, JSON.stringify(store.encryptJson(inner, pw)))
}
test('Entsperren: Adresse im Datensatz passt nicht zum Seed → RECORD_MISMATCH (auch bei verifyPassword)', () => {
  const r = store.saveNewWallet('A', PW, ABANDON, '', 'main', 'bip44')
  assert.equal(store.unlockWallet(r.id, PW, 'main').address, r.address)
  rewrite('main', r.id, PW, (i) => { i.address = ME })
  assert.throws(() => store.unlockWallet(r.id, PW, 'main'), /RECORD_MISMATCH/)
  assert.throws(() => store.verifyPassword(r.id, PW, 'main'), /RECORD_MISMATCH/)
})
test('Entsperren: WIF passt nicht zum Seed / falsches Netz / HD-Zeile mit fremder Adresse → RECORD_MISMATCH', () => {
  const g = store.generateNewSeedWallet('', 'main', 'bip44')
  const w = store.saveNewWallet('B2', PW, g.mnemonic, '', 'main', 'bip44')
  rewrite('main', w.id, PW, (i) => { i.wif = PrivateKey.fromRandom().toWif() })
  assert.throws(() => store.unlockWallet(w.id, PW, 'main'), /RECORD_MISMATCH/)
  const g2 = store.generateNewSeedWallet('', 'main', 'bip44')
  const w2 = store.saveNewWallet('B3', PW, g2.mnemonic, '', 'main', 'bip44')
  rewrite('main', w2.id, PW, (i) => { i.network = 'test' })
  assert.throws(() => store.unlockWallet(w2.id, PW, 'main'), /RECORD_MISMATCH/)
  const g3 = store.generateNewSeedWallet('', 'main', 'bip44')
  const w3 = store.saveNewWallet('B4', PW, g3.mnemonic, '', 'main', 'bip44')
  rewrite('main', w3.id, PW, (i) => { i.hd = { scheme: 'hd-account', addresses: [{ path: "m/0'/0/0", address: ME, wif: PrivateKey.fromRandom().toWif(), total: 5 }] } })
  assert.throws(() => store.unlockWallet(w3.id, PW, 'main'), /RECORD_MISMATCH/)
})
test('Entsperren: veränderte Anzeige-Liste (Klartext) wird auf die geprüfte Adresse zurückgesetzt', () => {
  const g = store.generateNewSeedWallet('', 'main', 'bip44')
  const w = store.saveNewWallet('C', PW, g.mnemonic, '', 'main', 'bip44')
  const idx = path.join(home, '.kallubi-bsv-wallet', 'wallets', 'main', 'wallets-index.json')
  const file = fs.existsSync(idx) ? idx : fs.readdirSync(path.dirname(idx)).map((f) => path.join(path.dirname(idx), f)).find((f) => /index/.test(f))
  const list = JSON.parse(fs.readFileSync(file, 'utf8'))
  const arr = Array.isArray(list) ? list : list.wallets
  arr.find((x) => x.id === w.id).address = ME
  fs.writeFileSync(file, JSON.stringify(list))
  assert.equal(store.listWallets('main').find((x) => x.id === w.id).address, ME)
  const s = store.unlockWallet(w.id, PW, 'main')
  assert.equal(s.address, w.address)
  assert.equal(store.listWallets('main').find((x) => x.id === w.id).address, w.address)
})

/* ---------- beschädigte Wallet-Liste wird nie überschrieben ---------- */
test('Beschädigte Wallet-Liste: INDEX_CORRUPT, nichts wird überschrieben', () => {
  const dir = path.join(home, '.kallubi-bsv-wallet', 'wallets', 'test')
  const file = fs.readdirSync(dir).map((f) => path.join(dir, f)).find((f) => /index/.test(f))
  const before = fs.readFileSync(file, 'utf8')
  fs.writeFileSync(file, '{kaputt')
  assert.throws(() => store.listWallets('test'), /INDEX_CORRUPT/)
  const g = store.generateNewSeedWallet('', 'test', 'bip44')
  assert.throws(() => store.saveNewWallet('X', PW, g.mnemonic, '', 'test', 'bip44'), /INDEX_CORRUPT/)
  assert.equal(fs.readFileSync(file, 'utf8'), '{kaputt', 'nicht überschrieben')
  fs.writeFileSync(file, JSON.stringify([{ id: '../evil', name: 'x' }]))
  assert.throws(() => store.listWallets('test'), /INDEX_CORRUPT/, 'unsichere ID')
  fs.writeFileSync(file, before)
  assert.ok(Array.isArray(store.listWallets('test')))
})

/* ---------- Sicherungsformat streng ---------- */
test('Sicherungsdatei: Salz 16 / IV 12 / Tag 16 Byte, gerades Hex, Größe – sonst IMPORT_FORMAT', () => {
  const good = store.encryptJson({ wif: PrivateKey.fromRandom().toWif(), mnemonic: '' }, PW)
  assert.doesNotThrow(() => store.decryptJson(good, PW))
  const t = (patch) => assert.throws(() => store.decryptJson(Object.assign({}, good, patch), PW), /IMPORT_FORMAT/)
  t({ salt: good.salt.slice(2) }); t({ salt: good.salt + '00' }); t({ iv: good.iv + '00' }); t({ iv: good.iv.slice(2) })
  t({ tag: good.tag.slice(2) }); t({ data: '' }); t({ data: 'abc' }); t({ salt: 'zz'.repeat(16) }); t({ data: 5 }); t({ iv: null })
  t({ data: 'ab'.repeat(1024 * 1024 + 1) })
  assert.throws(() => store.decryptJson(null, PW), /IMPORT_FORMAT/)
  assert.throws(() => store.decryptJson([], PW), /IMPORT_FORMAT/)
  const flipped = Object.assign({}, good, { data: (good.data[0] === 'a' ? 'b' : 'a') + good.data.slice(1) })
  assert.throws(() => store.decryptJson(flipped, PW)) // GCM-Tag schlägt an
})
test('Android-Sicherung: kurzes Salz wird abgelehnt', () => {
  const imp = require('../wallet-android-import.cjs')
  assert.throws(() => imp.decryptAndroidSecret('v4:14:8:1:' + 'aa'.repeat(8) + ':' + 'bb'.repeat(12) + ':' + 'cc'.repeat(40), PW), /IMPORT_FORMAT/)
  assert.throws(() => imp.decryptAndroidSecret('v3:' + 'aa'.repeat(8) + ':' + 'bb'.repeat(12) + ':' + 'cc'.repeat(40), PW), /IMPORT_FORMAT/)
})

/* ---------- Transaktion vor dem Senden aus den Bytes neu prüfen ---------- */
function mkTx(opts) {
  opts = opts || {}
  const k = PrivateKey.fromRandom()
  const addr = k.toAddress('mainnet')
  const src = new Transaction()
  src.addOutput({ satoshis: 100000, lockingScript: new P2PKH().lock(addr) })
  return { k, addr, src }
}
async function built(mut) {
  const { k, addr, src } = mkTx()
  const tx = new Transaction()
  tx.addInput({ sourceTransaction: src, sourceOutputIndex: 0, unlockingScriptTemplate: new P2PKH().unlock(k), sequence: 0xffffffff })
  tx.addOutput({ satoshis: 50000, lockingScript: new P2PKH().lock(TO) })
  tx.addOutput({ satoshis: 49000, lockingScript: new P2PKH().lock(addr) })
  if (mut) mut(tx)
  await tx.sign()
  const expect = { inputs: [{ txid: src.id('hex'), vout: 0 }], outputs: [{ scriptHex: new P2PKH().lock(TO).toHex(), sats: 50000 }, { scriptHex: new P2PKH().lock(addr).toHex(), sats: 49000 }] }
  return { raw: tx.toHex(), expect }
}
test('verifyBuiltTx: passende TX ok; jede Abweichung wird abgelehnt', async () => {
  const b = await built()
  assert.doesNotThrow(() => core.verifyBuiltTx(b.raw, b.expect))
  const x = (e) => assert.throws(() => core.verifyBuiltTx(b.raw, e), /stimmt nicht mit der Bestätigung/)
  x(Object.assign({}, b.expect, { outputs: [b.expect.outputs[0], { scriptHex: b.expect.outputs[1].scriptHex, sats: 48999 }] }))
  x(Object.assign({}, b.expect, { outputs: [{ scriptHex: new P2PKH().lock(ME).toHex(), sats: 50000 }, b.expect.outputs[1]] }))
  x(Object.assign({}, b.expect, { outputs: [b.expect.outputs[1], b.expect.outputs[0]] })) // Reihenfolge
  x(Object.assign({}, b.expect, { outputs: [b.expect.outputs[0]] }))
  x(Object.assign({}, b.expect, { inputs: [{ txid: 'ab'.repeat(32), vout: 0 }] }))
  x(Object.assign({}, b.expect, { inputs: [{ txid: b.expect.inputs[0].txid, vout: 1 }] }))
  x(Object.assign({}, b.expect, { inputs: b.expect.inputs.concat(b.expect.inputs) }))
  x(Object.assign({}, b.expect, { txid: 'cd'.repeat(32) }))
  assert.throws(() => core.verifyBuiltTx('zz', b.expect), /unlesbar/)
})
test('verifyBuiltTx: Version ≠ 1, Sperrzeit ≠ 0, Sequence, fehlende Signatur werden abgelehnt', async () => {
  const v2 = await built((tx) => { tx.version = 2 })
  assert.throws(() => core.verifyBuiltTx(v2.raw, v2.expect), /Version/)
  const lt = await built((tx) => { tx.lockTime = 500000 })
  assert.throws(() => core.verifyBuiltTx(lt.raw, lt.expect), /Sperrzeit/)
  const sq = await built((tx) => { tx.inputs[0].sequence = 0 })
  assert.throws(() => core.verifyBuiltTx(sq.raw, sq.expect), /Sequence/)
  const b = await built()
  const { Script } = require('@bsv/sdk')
  const unsigned = new Transaction()
  unsigned.addInput({ sourceTXID: b.expect.inputs[0].txid, sourceOutputIndex: 0, unlockingScript: new Script(), sequence: 0xffffffff })
  b.expect.outputs.forEach((o) => unsigned.addOutput({ satoshis: o.sats, lockingScript: Script.fromHex(o.scriptHex) }))
  assert.throws(() => core.verifyBuiltTx(unsigned.toHex(), b.expect), /Signatur fehlt/)
})

/* ---------- Broadcast-Antworten + unklarer Ausgang ---------- */
test('classifyBroadcastReply: accepted / mismatch / rejected / uncertain', () => {
  const id = 'ab'.repeat(32)
  const c = core.classifyBroadcastReply
  assert.equal(c(true, 200, '"' + id + '"', id), 'accepted')
  assert.equal(c(true, 200, '"' + 'cd'.repeat(32) + '"', id), 'mismatch')
  assert.equal(c(false, 400, '257: txn-already-known', id), 'accepted')
  assert.equal(c(false, 400, '64: dust', id), 'rejected')
  assert.equal(c(false, 409, 'txn-mempool-conflict', id), 'rejected')
  for (const st of [500, 502, 503, 504, 429, 408]) assert.equal(c(false, st, 'x', id), 'uncertain', String(st))
})
async function prepared() {
  const k = PrivateKey.fromRandom(); const addr = k.toAddress('mainnet')
  const src = new Transaction(); src.addOutput({ satoshis: 200000, lockingScript: new P2PKH().lock(addr) })
  const hex = src.toHex(); const txid = src.id('hex')
  const origRaw = chain.rawTx
  chain.rawTx = async (id) => { if (id !== txid) throw new Error('unbekannt'); return hex }
  pending.clearPending()
  const p = await core.prepareSend({ network: 'main', recipients: [{ address: TO, satoshis: 10000 }], sources: [{ address: addr, priv: k, utxos: [{ tx_hash: txid, tx_pos: 0, value: 200000 }] }] })
  return { p, hex, txid, addr, restore: () => { chain.rawTx = origRaw } }
}
test('Broadcast unklar (502 / 429 / Netz weg): TX beim 2. Mal bekannt → Erfolg, lokal als gesendet gemerkt', async () => {
  const s = await prepared()
  require('../wallet-node.cjs')._resetCache()
  chain.getJson = async () => ({ synced: false })
  for (const reply of [() => ({ ok: false, status: 502, text: async () => 'Bad Gateway' }), () => ({ ok: false, status: 429, text: async () => 'slow down' }), () => { throw new Error('Netzwerkfehler: ECONNRESET') }]) {
    pending.clearPending()
    chain.fetchWithTimeout = async () => reply()
    let n = 0
    const known = async (id) => { n++; if (n < 2) throw new Error('404'); return s.p.raw }
    const r = await core.broadcastPrepared(s.p, { waitMs: 0, fetchRaw: known })
    assert.equal(r.txid, s.p.txid)
    assert.equal(n, 2)
    assert.ok(pending.applyPendingToUtxos(s.addr, 'main', [{ tx_hash: s.txid, tx_pos: 0, value: 200000 }]).every((u) => u.tx_hash !== s.txid), 'Münze als ausgegeben gemerkt')
  }
  s.restore()
})
test('Broadcast unklar und nicht bekannt: genau 3 Prüfungen, dann Fehler mit txid (nicht als gesendet gemerkt)', async () => {
  const s = await prepared()
  require('../wallet-node.cjs')._resetCache()
  chain.getJson = async () => ({ synced: false })
  chain.fetchWithTimeout = async () => ({ ok: false, status: 503, text: async () => '' })
  let n = 0
  await assert.rejects(core.broadcastPrepared(s.p, { waitMs: 0, fetchRaw: async () => { n++; throw new Error('404') } }), (e) => e.code === 'BROADCAST_UNCLEAR' && e.message === 'BROADCAST_UNCLEAR ' + s.p.txid)
  assert.equal(n, 3)
  assert.equal(pending.applyPendingToUtxos(s.addr, 'main', [{ tx_hash: s.txid, tx_pos: 0, value: 200000 }]).length, 1)
  // falsche TX unter der txid zählt NICHT als „bekannt“
  const other = new Transaction(); other.addOutput({ satoshis: 1, lockingScript: new P2PKH().lock(TO) })
  assert.equal(await core.txIsKnown(s.p.txid, 'main', async () => other.toHex()), false)
  // sichere Ablehnung wird NICHT als unklar behandelt
  chain.fetchWithTimeout = async () => ({ ok: false, status: 400, text: async () => '64: dust' })
  await assert.rejects(core.broadcastPrepared(s.p, { waitMs: 0 }), /^Error: Broadcast fehlgeschlagen/)
  s.restore()
})

/* ---------- Server-Antworten ---------- */
test('UTXO-Antwort: Duplikate, > 21 Mio. BSV, Brüche, Boolean, negative/riesige Positionen', () => {
  const id = 'ab'.repeat(32)
  const u = (o) => Object.assign({ tx_hash: id, tx_pos: 0, value: 1000 }, o)
  assert.equal(chain.parseUnspentResponse([u(), u()]).utxos.length, 1, 'gleiche Münze, gleicher Betrag → zusammengefasst')
  assert.throws(() => chain.parseUnspentResponse([u(), u({ value: 2000 })]), /widersprüchlich/)
  assert.throws(() => chain.parseUnspentResponse([u({ value: 21e14 + 1 })]), /Ungültiger UTXO/)
  assert.equal(chain.parseUnspentResponse([u({ value: 21e14 })]).utxos.length, 1)
  for (const bad of [0.5, -1, true, '1e3x', NaN, Infinity]) assert.throws(() => chain.parseUnspentResponse([u({ value: bad })]), /Ungültiger UTXO/, String(bad))
  assert.throws(() => chain.parseUnspentResponse(Array(100001).fill(u())), /Unerwartete UTXO-Antwort/)
  assert.throws(() => chain.parseUnspentResponse([u({ tx_pos: -1 })]), /Ungültiger UTXO/)
  assert.throws(() => chain.parseUnspentResponse([u({ tx_pos: 2 ** 32 })]), /Ungültiger UTXO/)
  assert.throws(() => chain.parseUnspentResponse([u({ tx_pos: 1.5 })]), /Ungültiger UTXO/)
})
test('UTXO-Seiten: gleiche Münze auf zwei Seiten wird nur einmal gezählt, Widerspruch abgelehnt', async () => {
  const id = 'ab'.repeat(32)
  const page = (v, next) => JSON.stringify({ result: [{ tx_hash: id, tx_pos: 0, value: v }], nextPageToken: next })
  // 1.0.5: prüft das Blättern der WhatsOnChain-Quelle direkt (Mainnet fragt sonst zuerst die eigene API)
  const orig = global.fetch
  let calls = 0
  global.fetch = async () => new Response(calls++ === 0 ? page(1000, 'T') : page(1000, null))
  const list = await chain._providers.woc.utxos(ME, 'main')
  assert.equal(list.length, 1)
  calls = 0
  global.fetch = async () => new Response(calls++ === 0 ? page(1000, 'T') : page(999, null))
  await assert.rejects(chain._providers.woc.utxos(ME, 'main'), /widersprüchlich/)
  global.fetch = orig
})
test('Saldo-Antwort: negativer Gesamtsaldo, Brüche, Unsinn, > 21 Mio. BSV werden abgelehnt', async () => {
  const orig = global.fetch
  const run = (conf, unconf) => {
    global.fetch = async (url) => new Response(JSON.stringify(/unconfirmed/.test(url) ? [{ address: ME, unconfirmed: unconf }] : [{ address: ME, confirmed: conf }]))
    return chain.balances([ME], 'main')
  }
  assert.equal((await run(1000, -400)).get(ME), 600, 'Ausgaben im Mempool dürfen den Saldo mindern')
  await assert.rejects(run(1000, -1001), /Unerwartete Antwort/)
  await assert.rejects(run(-5, 0), /Unerwartete Antwort/)
  await assert.rejects(run(1.5, 0), /Unerwartete Antwort/)
  await assert.rejects(run('abc', 0), /Unerwartete Antwort/)
  await assert.rejects(run(null, 0), /Unerwartete Antwort/)
  await assert.rejects(run(true, 0), /Unerwartete Antwort/)
  await assert.rejects(run(21e14 + 1, 0), /Unerwartete Antwort/)
  await assert.rejects(run(21e14, 1), /Unerwartete Antwort/)
  global.fetch = orig
})
test('Zeitlimit gilt auch beim LESEN des Antworttextes; zu große Antworten werden abgewiesen', async () => {
  const orig = global.fetch
  global.fetch = async (url, init) => {
    const body = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('[')); /* nie fertig */ init.signal.addEventListener('abort', () => c.error(Object.assign(new Error('x'), { name: 'AbortError' }))) } })
    return new Response(body, { status: 200 })
  }
  const t0 = Date.now()
  await assert.rejects(chain.fetchText('https://x.test/a', {}, 300), /Zeitüberschreitung/)
  assert.ok(Date.now() - t0 < 3000)
  global.fetch = async () => new Response('x', { status: 200, headers: { 'content-length': String(50 * 1024 * 1024) } })
  await assert.rejects(chain.fetchText('https://x.test/a'), /Antwort zu groß/)
  global.fetch = async () => new Response(new ReadableStream({ start(c) { for (let i = 0; i < 12; i++) c.enqueue(new Uint8Array(1024 * 1024)); c.close() } }), { status: 200 })
  await assert.rejects(chain.fetchText('https://x.test/a'), /Antwort zu groß/)
  global.fetch = async () => new Response('ok', { status: 200 })
  assert.equal((await chain.fetchText('https://x.test/a')).text, 'ok')
  global.fetch = orig
})
test('Swap-Client: Zeitlimit umfasst das Lesen der Antwort', async () => {
  const swap = require('../wallet-swap.cjs')
  const hang = async (url, init) => ({ ok: true, status: 200, json: () => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort')))) })
  const c = swap.createClient('https://x.test/v1', hang, 300)
  const t0 = Date.now()
  await assert.rejects(c.config(), /Zeitüberschreitung|Swap/)
  assert.ok(Date.now() - t0 < 5000)
})

/* ---------- Ordner-Speichern + Import-Konsistenz ---------- */
test('writeFileVerified: schreibt, liest zurück, setzt 0600; bei Fehler wird die Datei gelöscht', () => {
  const guard = require('../wallet-guard.cjs')
  const f = path.join(home, 'sicherung-test.json')
  guard.writeFileVerified(f, '{"a":1}')
  assert.equal(fs.readFileSync(f, 'utf8'), '{"a":1}')
  assert.equal(fs.statSync(f).mode & 0o777, 0o600)
  // Ziel ist ein Verzeichnis → Fehler, nichts bleibt liegen
  const d = path.join(home, 'ordner-statt-datei'); fs.mkdirSync(d)
  assert.throws(() => guard.writeFileVerified(d, 'x'), /SAVE_VERIFY_FAILED/)
  // Rückleseabweichung (Datei wird beim Lesen verändert)
  const realRead = fs.readFileSync
  fs.readFileSync = function (p2, enc) { return String(p2) === f ? 'abgeschnitten' : realRead.call(fs, p2, enc) }
  try { assert.throws(() => guard.writeFileVerified(f, 'voller Inhalt'), /SAVE_VERIFY_FAILED/) } finally { fs.readFileSync = realRead }
  assert.equal(fs.existsSync(f), false, 'kaputte Datei gelöscht')
})
test('Import einer Desktop-Sicherung, deren Seed nicht zum Schlüssel passt → IMPORT_MISMATCH (nichts gespeichert)', () => {
  const other = store.generateNewSeedWallet('', 'main', 'bip44')
  const k = PrivateKey.fromRandom()
  const enc = store.encryptJson({ mnemonic: other.mnemonic, passphrase: '', wif: k.toWif(), address: k.toAddress('mainnet'), network: 'main', derivationMode: 'bip44', derivationPath: "m/44'/0'/0'/0/0" }, PW)
  const before = store.listWallets('main').length
  assert.throws(() => store.importEncryptedPayload(enc, PW, 'X', 'main', {}), /IMPORT_MISMATCH/)
  assert.equal(store.listWallets('main').length, before)
})
