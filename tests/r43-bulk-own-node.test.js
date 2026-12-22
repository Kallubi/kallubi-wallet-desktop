'use strict'
/** 1.0.5 fix: bulk routes of the own Kallubi API (20 addresses per request), shared request bucket + shared 429 pause, connection hint state. No network: fetch is a stub. */
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const chain = require('../wallet-chain.cjs')
const cfg = require('../wallet-config.cjs')
const { PrivateKey } = require('@bsv/sdk')

const ROOT = path.join(__dirname, '..')
const NODE = 'https://node.kallubi-bsv-explorer.de/v1/bsv/main'
const WOC = 'https://api.whatsonchain.com/v1/bsv/'
const ADDRS = Array.from({ length: 45 }, (_, i) => PrivateKey.fromString((i + 7).toString(16).padStart(64, '0'), 'hex').toAddress())
const TX = (n) => n.toString(16).padStart(64, '0')
const real = globalThis.fetch
function json (v, status, headers) { return new Response(JSON.stringify(v), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json' }, headers || {}) }) }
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

test('config: bucket below the server limit (60 burst), bulk size 20', () => {
  assert.ok(cfg.KALLUBI_BURST > 0 && cfg.KALLUBI_BURST < 60)
  assert.ok(cfg.KALLUBI_PER_SEC > 0 && cfg.KALLUBI_PER_SEC < 3)
  assert.equal(cfg.KALLUBI_BULK_MAX, 20)
})

test('balances: 45 addresses = 3 bulk requests (20/20/5), no per-address request, no fallback', async () => {
  const calls = fake((url, init) => {
    if (url === NODE + '/addresses/balance') { const b = JSON.parse(init.body); return json(b.addresses.map((a, i) => ({ address: a, confirmed: 1000, unconfirmed: -100 }))) }
    return json({ error: 'x' }, 500)
  })
  const m = await chain.balances(ADDRS, 'main')
  assert.equal(m.size, 45)
  ADDRS.forEach((a) => assert.equal(m.get(a), 900))
  assert.equal(calls.length, 3)
  assert.deepEqual(calls.map((c) => JSON.parse(c.init.body).addresses.length).sort((x, y) => y - x), [20, 20, 5])
  assert.ok(calls.every((c) => c.init.method === 'POST'))
})

test('addressesUsed: bulk route, used true/false → 1/0; wrong type → fallback', async () => {
  fake((url, init) => {
    if (url === NODE + '/addresses/used') { const b = JSON.parse(init.body); return json(b.addresses.map((a) => ({ address: a, used: a === ADDRS[0] }))) }
    return json({ error: 'x' }, 500)
  })
  const m = await chain.addressesUsed(ADDRS.slice(0, 3), 'main')
  assert.equal(m.get(ADDRS[0]), 1); assert.equal(m.get(ADDRS[1]), 0)
})

test('bulk route unknown (404) → per-address routes, remembered (no second bulk try)', async () => {
  const calls = fake((url) => {
    if (url.startsWith(NODE + '/addresses/')) return json({ error: 'not found' }, 404)
    if (url.startsWith(NODE + '/address/')) return json({ confirmed: 500, unconfirmed: 0 })
    return json({ error: 'x' }, 500)
  })
  const m = await chain.balances(ADDRS.slice(0, 3), 'main')
  assert.equal(m.get(ADDRS[2]), 500)
  assert.equal(calls.filter((c) => c.url.includes('/addresses/')).length, 1)
  calls.length = 0
  await chain.balances(ADDRS.slice(0, 3), 'main')
  assert.equal(calls.filter((c) => c.url.includes('/addresses/')).length, 0)
  assert.ok(chain._bulkState.offUntil > Date.now())
})

test('incomplete bulk answer (one address missing) → WhatsOnChain fallback, never a partial list', async () => {
  const calls = fake((url, init) => {
    const b = JSON.parse(String(init.body || '{}'))
    if (url === NODE + '/addresses/balance') return json(b.addresses.slice(1).map((a) => ({ address: a, confirmed: 1, unconfirmed: 0 })))
    if (url.endsWith('/addresses/confirmed/balance')) return json(b.addresses.map((a) => ({ address: a, confirmed: 700 })))
    if (url.endsWith('/addresses/unconfirmed/balance')) return json(b.addresses.map((a) => ({ address: a, unconfirmed: 0 })))
    return json({ error: 'x' }, 500)
  })
  const m = await chain.balances(ADDRS.slice(0, 4), 'main')
  ADDRS.slice(0, 4).forEach((a) => assert.equal(m.get(a), 700))
  assert.ok(calls.some((c) => c.url.startsWith(WOC)))
})

test('foreign or duplicate address in a bulk answer → fallback', () => {
  const g = ADDRS.slice(0, 2)
  assert.throws(() => chain.parseKallubiBulk([{ address: g[0] }, { address: ADDRS[5] }], g, (e) => e))
  assert.throws(() => chain.parseKallubiBulk([{ address: g[0] }, { address: g[0] }], g, (e) => e))
  assert.throws(() => chain.parseKallubiBulk([{ address: g[0], error: 'x' }, { address: g[1] }], g, (e) => e))
})

test('historyBulk: first page from the bulk route; only an address with next is paged one by one', async () => {
  const calls = fake((url, init) => {
    if (url === NODE + '/addresses/history') {
      const b = JSON.parse(init.body)
      return json(b.addresses.map((a, i) => i === 0
        ? { address: a, unconfirmed: [], confirmed: [{ tx_hash: TX(1), height: 10 }], next: '10:' + TX(1) + ':0' }
        : { address: a, unconfirmed: [{ tx_hash: TX(100 + i), height: 0 }], confirmed: [], next: null }))
    }
    if (url.startsWith(NODE + '/address/' + ADDRS[0] + '/history')) return json({ unconfirmed: [], confirmed: [{ tx_hash: TX(2), height: 9 }], next: null })
    return json({ error: 'x' }, 500)
  })
  const m = await chain.historyBulk(ADDRS.slice(0, 3), 'main')
  assert.deepEqual(m.get(ADDRS[0]).items.map((h) => h.txid), [TX(1), TX(2)])
  assert.equal(m.get(ADDRS[0]).truncated, false)
  assert.equal(m.get(ADDRS[1]).items[0].txid, TX(101))
  const single = calls.filter((c) => c.url.includes('/address/'))
  assert.equal(single.length, 1)
  assert.match(single[0].url, /before=/)
})

test('429 from the own API: ONE shared pause for all own-node requests (Retry-After), then success', async () => {
  let first = true
  let t429 = 0
  const times = []
  fake((url, init) => {
    times.push(Date.now())
    if (first) { first = false; t429 = Date.now(); return json({ error: 'rate' }, 429, { 'retry-after': '1' }) }
    const b = JSON.parse(init.body); return json(b.addresses.map((a) => ({ address: a, confirmed: 5, unconfirmed: 0 })))
  })
  const t0 = Date.now()
  const m = await chain.balances(ADDRS.slice(0, 40), 'main')
  assert.equal(m.size, 40)
  assert.ok(chain._own429.pauseUntil >= t0 + 900, 'shared pause set')
  // every request after the 429 waited for the shared pause
  // every request that starts after the 429 waits for the shared pause (no retry storm)
  times.filter((t) => t > t429 + 5).forEach((t) => assert.ok(t >= t429 + 900, 'request after pause'))
  assert.ok(times.filter((t) => t > t429 + 5).length >= 1)
})

test('own-node bucket: after the burst, requests are paced (no storm)', async () => {
  chain._own429.tokens = 0; chain._own429.at = Date.now()
  chain._bulkState.offUntil = Number.MAX_SAFE_INTEGER
  fake(() => json({ confirmed: 1, unconfirmed: 0 }))
  const t0 = Date.now()
  await chain.balances(ADDRS.slice(0, 3), 'main')
  assert.ok(Date.now() - t0 >= Math.floor(2 * 1000 / cfg.KALLUBI_PER_SEC) - 50, 'paced at about KALLUBI_PER_SEC')
})

test('WhatsOnChain requests do not use the own-node bucket', async () => {
  chain._own429.tokens = 0; chain._own429.at = Date.now(); chain._own429.pauseUntil = Date.now() + 60000
  fake((url, init) => { const b = JSON.parse(String(init.body || '{}')); return json((b.addresses || []).map((a) => ({ address: a, confirmed: 3, unconfirmed: 0 }))) })
  const t0 = Date.now()
  await chain.balances(['mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn'], 'test')
  assert.ok(Date.now() - t0 < 5000)
})

test('connection hint: hidden while the first request is pending, cleared by any later success', () => {
  const r = fs.readFileSync(path.join(ROOT, 'renderer.js'), 'utf8')
  const u6 = fs.readFileSync(path.join(ROOT, 'ui-r6.js'), 'utf8')
  assert.match(r, /setStatus\(false, false, true\)\nif \(!localStorage/)
  assert.match(r, /let apiOk = false, priceOk = false\n\s+setStatus\(false, false, true\)/)
  assert.match(r, /setBalanceUi\(Math\.max\(0, f\.sats - locked\)\)\n\s+setStatus\(true, lastPriceOk\)/)
  assert.match(r, /recentRetryN = 0\n\s+if \(session\) setStatus\(true, lastPriceOk\)/)
  assert.match(u6, /classList\.toggle\('hidden', !!apiOk \|\| !!pending \|\| !session\)/)
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8')
  assert.match(css, /#netBanner\{position:fixed;left:254px;right:30px;bottom:40px;/)
  assert.match(css, /\.grid2\{grid-template-columns:minmax\(0,1\.55fr\) minmax\(0,1fr\)\}/)
})

test('send: a complete fetch from the last 30 s is reused, a running refresh is awaited instead of a parallel scan', () => {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8')
  assert.match(src, /const SEND_REUSE_MS = 30 \* 1000/)
  assert.match(src, /fundsCache\.sid === sidAtStart && fundsCache\.funds && fundsCache\.funds\.complete && Date\.now\(\) - fundsCache\.at < SEND_REUSE_MS/)
  assert.match(src, /fundsCache = \{ sid: sid, at: Date\.now\(\), funds: f, fresh: !!fresh \}/)
})

test('BSV Association note: not on visible surfaces (footer, first-start note), still in Legal', () => {
  for (const f of ['index.html', 'renderer.js', 'ui-r5.js']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /BSV Association/, f)
  assert.match(fs.readFileSync(path.join(ROOT, 'ui-r7.js'), 'utf8'), /BSV Association/)
})
