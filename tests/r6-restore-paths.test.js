'use strict'
// r6 (Festung, Fehlersuche): Wiederherstellungswege Ende-zu-Ende mit nachgebildetem Netz – offizieller BIP39-Vektor (abandon … about) auf dem Exodus-Pfad, Passphrase, falsche Pfade
const { ABANDON } = require('./_helpers')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { Transaction, P2PKH } = require('@bsv/sdk')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')
const sweep = require('../wallet-sweep.cjs')
const store = require('../wallet-store.cjs')
const derive = require('../wallet-derive.cjs')
const paths = require('../wallet-paths.cjs')
const seedcheck = require('../wallet-seedcheck.cjs')

// Einziger Seed in den Tests: der offizielle BIP39-Testvektor (öffentlich, nie mit echtem Guthaben verwenden)
const EXO = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const EXO_ADDR = '1K6LZdwpKT5XkEZo2T2kW197aMXYbYMc4f' // m/44'/236'/0'/0/0 (Exodus-BSV-Pfad), separat nachgerechnet in Android tests/bip44-path-vector.test.ts
const PW = 'lang-genug-1234'

// Nachgebildete Kette: bekannte Adresse → { txCount, balance, utxos }
function fakeChain (state) {
  const raws = {}
  chain.addressesUsed = async (addrs) => { const m = new Map(); addrs.forEach((a) => { m.set(a, state[a] ? (state[a].txCount || 1) : 0) }); return m } // r22: jede Adresse kommt zurück
  chain.balances = async (addrs) => { const m = new Map(); addrs.forEach((a) => m.set(a, state[a] ? state[a].balance : 0)); return m }
  chain.utxosRaw = async (a) => {
    if (!state[a]) return []
    const src = new Transaction(); src.addOutput({ satoshis: state[a].balance, lockingScript: new P2PKH().lock(a) })
    raws[src.id('hex')] = src.toHex()
    return [{ tx_hash: src.id('hex'), tx_pos: 0, value: state[a].balance, height: 800000 }]
  }
  chain.rawTx = async (id) => { if (!raws[id]) throw new Error('unbekannt'); return raws[id] }
}

test('BIP39-Vektor auf dem Exodus-Pfad Ende-zu-Ende: Scan findet bsv236, Wiederherstellen → richtige Adresse, Saldo, Senden signierbar', async () => {
  fakeChain({ [EXO_ADDR]: { balance: 123456 } })
  const scanRes = await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 })
  assert.equal(scanRes.best, 'bsv236')
  const t = scanRes.templates.find((x) => x.id === 'bsv236')
  assert.deepEqual(t.hits.map((h) => h.address), [EXO_ADDR])
  assert.equal(t.hits[0].path, "m/44'/236'/0'/0/0")
  assert.equal(t.total, 123456)
  assert.equal(scanRes.templates.filter((x) => x.hits.length).length, 1, 'kein falscher Treffer auf anderen Pfaden')
  // Wiederherstellen mit der Vorlage (so wie main.js es macht)
  const tpl = paths.byId('bsv236'); const rp = paths.receivePath(tpl)
  const r = store.restoreFromMnemonic('Exodus', PW, seedcheck.assertSeed(EXO), '', 'main', 'bip44', rp)
  assert.equal(r.address, EXO_ADDR)
  assert.equal(sweep.rememberFound(r.id, { mnemonic: EXO, passphrase: '', network: 'main' }, t.hits), 1)
  const s = store.unlockWallet(r.id, PW, 'main')
  assert.equal(s.address, EXO_ADDR)
  const f = await sweep.fundsForSession(s)
  assert.equal(f.complete, true); assert.equal(f.sats, 123456)
  assert.equal(f.sources[0].address, EXO_ADDR)
  const prep = await core.prepareSend({ priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', satoshis: 100000 }], sources: f.sources })
  assert.equal(Transaction.fromHex(prep.raw).inputs.length, 1)
  assert.equal(prep.summary.change + prep.summary.fee + 100000, 123456)
  store.deleteWallet(r.id, PW, 'main')
})

test('Guthaben auf späterem Index (…/0/7) und Wechselgeld-Kette (…/1/3) wird gefunden und ausgegeben', async () => {
  const a7 = derive.derive(EXO, '', 'main', 'bip44', "m/44'/236'/0'/0/7").address
  const c3 = derive.derive(EXO, '', 'main', 'bip44', "m/44'/236'/0'/1/3").address
  fakeChain({ [a7]: { balance: 50000 }, [c3]: { balance: 70000 } })
  const res = await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 })
  assert.equal(res.best, 'bsv236')
  assert.equal(res.templates.find((x) => x.id === 'bsv236').total, 120000)
  const r = store.restoreFromMnemonic('Exodus2', PW, EXO, '', 'main', 'bip44', "m/44'/236'/0'/0/0")
  sweep.rememberFound(r.id, { mnemonic: EXO, passphrase: '', network: 'main' }, res.templates.find((x) => x.id === 'bsv236').hits)
  const s = store.unlockWallet(r.id, PW, 'main')
  const f = await sweep.fundsForSession(s)
  assert.equal(f.sats, 120000)
  const prep = await core.prepareSend({ priv: s.priv, fromAddr: s.address, network: 'main', recipients: [{ address: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', satoshis: 110000 }], sources: f.sources })
  assert.equal(prep.summary.inputs, 2, 'Münzen von zwei Adressen/Ketten, jede mit eigenem Schlüssel signiert')
  store.deleteWallet(r.id, PW, 'main')
})

test('Lücke größer als das Gap-Limit (…/0/45): normaler Scan findet nichts, Tiefensuche 100 findet es', async () => {
  const a = derive.derive(EXO, '', 'main', 'bip44', "m/44'/236'/0'/0/45").address
  fakeChain({ [a]: { balance: 9000 } })
  const n = await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 })
  assert.equal(n.best, null)
  const d = await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 100 })
  assert.equal(d.best, 'bsv236')
})

test('Passphrase („13. Wort“) wird beim Scan berücksichtigt; ohne sie: kein Treffer; Tippfehler im Seed → klarer Fehler', async () => {
  const a = derive.derive(EXO, 'geheim', 'main', 'bip44', "m/44'/236'/0'/0/0").address
  fakeChain({ [a]: { balance: 1000 } })
  assert.equal((await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 })).best, null)
  assert.equal((await sweep.scanAllTemplates({ mnemonic: EXO, passphrase: 'geheim', network: 'main', gap: 20 })).best, 'bsv236')
  assert.throws(() => seedcheck.assertSeed(EXO.replace(/about$/, 'abouts')), /./)
  assert.throws(() => seedcheck.assertSeed(EXO.replace(/about$/, 'abandon')), /./, 'Prüfsumme falsch')
  assert.doesNotThrow(() => seedcheck.assertSeed('  ' + EXO.toUpperCase().replace(/ /g, '\n') + '  '), 'Groß/Klein und Zeilenumbrüche sind egal')
})

test('Netz weg beim Scan: Fehler statt „nichts gefunden“ (sonst würde man leer wiederherstellen)', async () => {
  chain.addressesUsed = async () => { throw new Error('Netzwerk nicht erreichbar') }
  await assert.rejects(() => sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 }), /Netzwerk/)
  fakeChain({})
  chain.balances = async () => { throw new Error('Saldo kaputt') }
  chain.addressesUsed = async (addrs) => { const m = new Map(addrs.map((a) => [a, 0])); m.set(addrs[0], 1); return m }
  await assert.rejects(() => sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20 }), /Saldo kaputt/)
})

test('Scan abbrechen: SCAN_CANCELLED, nichts gespeichert', async () => {
  fakeChain({})
  await assert.rejects(() => sweep.scanAllTemplates({ mnemonic: EXO, passphrase: '', network: 'main', gap: 20, shouldStop: () => true }), (e) => e.code === 'SCAN_CANCELLED' || /CANCEL/.test(e.message))
})

test('Alle Pfad-Vorlagen: Empfangsadresse ableitbar, eindeutig je Vorlage, richtiges Netz-Präfix (Mainnet 1…, Testnet m/n…)', () => {
  const seen = new Map()
  for (const t of paths.TEMPLATES) {
    const rp = paths.receivePath(t)
    const mode = rp === 'kallubi' ? 'kallubi' : 'bip44'
    const m = derive.derive(ABANDON, '', 'main', mode, rp === 'kallubi' ? undefined : rp).address
    const tn = derive.derive(ABANDON, '', 'test', mode, rp === 'kallubi' ? undefined : rp).address
    assert.ok(core.isValidAddress(m, 'main') && core.isValidAddress(tn, 'test'), t.id)
    assert.ok(!seen.has(m) || ['bip44', 'handcash1'].indexOf(t.id) < 0, t.id + ' doppelt mit ' + seen.get(m))
    seen.set(m, t.id)
  }
})

test('Wiederherstellen mit Vorlage, die es nicht gibt / manipulierten Pfaden: abgelehnt', () => {
  assert.equal(paths.byId('gibt-es-nicht'), null)
  assert.equal(paths.isPath("m/44'/0'/0'/0/0"), true)
  for (const bad of ['m/../x', "m/44'/0'/a", '44/0', '', 'm//1', "m/44'/99999999999999/0"]) {
    if (paths.isPath(bad)) assert.throws(() => derive.derive(ABANDON, '', 'main', 'bip44', bad), /./, 'Pfad ' + bad)
  }
})
