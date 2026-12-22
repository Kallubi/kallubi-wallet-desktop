'use strict'
/** 1.0.5 send speed: bulk UTXO route (20 addresses per request), send reuses a complete balance load from the last 30 s,
 *  cache dropped before broadcast, source transactions fetched in parallel. No network: fetch is a stub. */
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const chain = require('../wallet-chain.cjs')
const cfg = require('../wallet-config.cjs')
const { PrivateKey, Transaction, P2PKH } = require('@bsv/sdk')

const ROOT = path.join(__dirname, '..')
const NODE = 'https://node.kallubi-bsv-explorer.de/v1/bsv/main'
const WOC = 'https://api.whatsonchain.com/v1/bsv/'
const ADDRS = Array.from({ length: 45 }, (_, i) => PrivateKey.fromString((i + 101).toString(16).padStart(64, '0'), 'hex').toAddress())
const TX = (n) => n.toString(16).padStart(64, '0')
const real = globalThis.fetch
function json (v, status) { return new Response(JSON.stringify(v), { status: status || 200, headers: { 'content-type': 'application/json' } }) }
function fake (handler) {
  const calls = []
  globalThis.fetch = async function (u, init) { const url = String(u); calls.push({ url, init: init || {} }); return handler(url, init || {}) }
  return calls
}
beforeEach(() => {
  globalThis.fetch = real
  chain._bulkState.offUntil = 0
  chain._own429.pauseUntil = 0
  chain._own429.tokens = cfg.KALLUBI_BURST
  chain._own429.at = Date.now()
})

test('utxosBulk: 45 addresses = 3 bulk requests (20/20/5), same UTXO form as the per-address route', async () => {
  const calls = fake((url, init) => {
    if (url === NODE + '/addresses/unspent') {
      const b = JSON.parse(init.body)
      return json(b.addresses.map((a, i) => ({ address: a, unspent: [{ txid: TX(i + 1), vout: 0, value: 1000 + i, height: 5 }], truncated: false })))
    }
    return json({ error: 'x' }, 500)
  })
  const m = await chain.utxosBulk(ADDRS, 'main')
  assert.equal(m.size, 45)
  assert.equal(calls.length, 3)
  assert.deepEqual(calls.map((c) => JSON.parse(c.init.body).addresses.length).sort((x, y) => y - x), [20, 20, 5])
  const u = m.get(ADDRS[0])[0]
  assert.equal(u.tx_hash, TX(1)); assert.equal(u.tx_pos, 0); assert.equal(u.value, 1000)
})

test('utxosBulk: truncated or invalid entry → per-address requests, never a partial list', async () => {
  const calls = fake((url, init) => {
    if (url === NODE + '/addresses/unspent') {
      const b = JSON.parse(init.body)
      return json(b.addresses.map((a, i) => ({ address: a, unspent: [{ txid: TX(7), vout: 1, value: 55, height: 1 }], truncated: i === 1 })))
    }
    const m = url.match(/\/address\/([^/]+)\/unspent$/)
    if (m && url.startsWith(NODE)) return json({ unspent: [{ txid: TX(8), vout: 0, value: 77, height: 1 }], truncated: false })
    return json({ error: 'x' }, 500)
  })
  const m = await chain.utxosBulk(ADDRS.slice(0, 3), 'main')
  ADDRS.slice(0, 3).forEach((a) => assert.equal(m.get(a)[0].value, 77))
  assert.equal(calls.filter((c) => /\/address\/[^/]+\/unspent$/.test(c.url) && c.url.startsWith(NODE)).length, 3)
})

test('utxosBulk: bulk route unknown (404) → per-address requests', async () => {
  const calls = fake((url) => {
    if (url === NODE + '/addresses/unspent') return json({ error: 'not found' }, 404)
    if (/\/address\/[^/]+\/unspent$/.test(url) && url.startsWith(NODE)) return json({ unspent: [], truncated: false })
    return json({ error: 'x' }, 500)
  })
  const m = await chain.utxosBulk(ADDRS.slice(0, 2), 'main')
  assert.deepEqual(m.get(ADDRS[1]), [])
  assert.equal(calls.filter((c) => c.url.startsWith(NODE + '/address/')).length, 2)
})

test('utxosBulk: own node fails completely → WhatsOnChain per address (fallback source)', async () => {
  const calls = fake((url) => {
    if (url.startsWith(NODE)) return json({ error: 'down' }, 502)
    if (url.startsWith(WOC) && /\/unspent/.test(url)) return json([{ tx_hash: TX(9), tx_pos: 0, value: 42, height: 3 }])
    return json({ error: 'x' }, 500)
  })
  const m = await chain.utxosBulk(ADDRS.slice(0, 2), 'main')
  assert.equal(m.get(ADDRS[0])[0].value, 42)
  assert.ok(calls.some((c) => c.url.startsWith(WOC)))
})

test('sweep: funded addresses get their UTXOs from the bulk route', () => {
  const src = fs.readFileSync(path.join(ROOT, 'wallet-sweep.cjs'), 'utf8')
  assert.match(src, /chain\.utxosBulk\(need, net\)/)
  assert.match(src, /raw = bulkRaw\.has\(address\) \? bulkRaw\.get\(address\) : await chain\.utxosRaw\(address, net\)/)
})

test('send: a complete fetch from the last 30 s (also the normal load after unlock) is reused; cache dropped before broadcast', () => {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8')
  assert.match(src, /const SEND_REUSE_MS = 30 \* 1000/)
  assert.match(src, /fundsCache\.sid === sidAtStart && fundsCache\.funds && fundsCache\.funds\.complete && Date\.now\(\) - fundsCache\.at < SEND_REUSE_MS/)
  const confirm = src.slice(src.indexOf("ipcMain.handle('chain:confirmSend'"))
  const drop = confirm.indexOf('fundsCache = null')
  const cast = confirm.indexOf('core.broadcastPrepared(')
  assert.ok(drop > 0 && cast > drop, 'fundsCache must be cleared before the broadcast')
})

test('buildSigned: source transactions of several inputs are fetched in parallel, verified, input order kept', async () => {
  const core = require('../wallet-core.cjs')
  const key = PrivateKey.fromRandom()
  const addr = key.toAddress('mainnet')
  const lock = new P2PKH().lock(addr)
  const funding = [1, 2, 3].map((n) => { const t = new Transaction(); t.addOutput({ satoshis: 100000 + n, lockingScript: lock }); return t })
  const hexById = new Map(funding.map((t) => [t.id('hex'), t.toHex()]))
  let active = 0; let maxActive = 0; let n = 0
  chain.rawTx = async function (id) {
    if (!hexById.has(id)) throw new Error('unbekannt')
    n++; active++; maxActive = Math.max(maxActive, active)
    await new Promise((r) => setTimeout(r, 60))
    active--
    return hexById.get(id)
  }
  const sources = [{ address: addr, path: 'session', priv: key, sats: 300000, utxos: funding.map((t) => ({ tx_hash: t.id('hex'), tx_pos: 0, value: t.outputs[0].satoshis, height: 1 })) }]
  const t0 = Date.now()
  // all coins (send all): 3 inputs
  const prep = await core.prepareSend({ priv: key, fromAddr: addr, network: 'main', recipients: [{ address: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', satoshis: 250000 }], feeRate: 100, sources })
  const ms = Date.now() - t0
  assert.equal(prep.summary.inputs, 3)
  assert.equal(n, 3)
  assert.ok(maxActive >= 2, 'source transactions should be fetched in parallel, maxActive=' + maxActive)
  const built = Transaction.fromHex(prep.raw)
  assert.equal(built.inputs.length, 3)
  built.inputs.forEach((inp) => assert.ok(hexById.has(inp.sourceTXID)))
  assert.ok(ms < 400, 'parallel fetch took ' + ms + ' ms')
})

test('buildSigned: a failing source transaction still aborts the send', async () => {
  const core = require('../wallet-core.cjs')
  const key = PrivateKey.fromRandom()
  const addr = key.toAddress('mainnet')
  const lock = new P2PKH().lock(addr)
  const funding = [1, 2, 3].map((n) => { const t = new Transaction(); t.addOutput({ satoshis: 100000 + n, lockingScript: lock }); return t })
  chain.rawTx = async function (id) { if (id === funding[1].id('hex')) throw new Error('Quell-Transaktion nicht gefunden'); const t = funding.find((f) => f.id('hex') === id); return t.toHex() }
  const sources = [{ address: addr, priv: key, utxos: funding.map((t) => ({ tx_hash: t.id('hex'), tx_pos: 0, value: t.outputs[0].satoshis })) }]
  await assert.rejects(() => core.prepareSend({ priv: key, fromAddr: addr, network: 'main', recipients: [{ address: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA', satoshis: 250000 }], feeRate: 100, sources }), /Quell-Transaktion/)
})
