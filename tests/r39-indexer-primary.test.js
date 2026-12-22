'use strict'
/** 1.0.5: eigene Kallubi-API zuerst (Mainnet), WhatsOnChain als automatischer Rückfall. Ohne Netz: fetch ist eine Attrappe. */
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const chain = require('../wallet-chain.cjs')

const NODE = 'https://node.kallubi-bsv-explorer.de/v1/bsv/main'
const WOC = 'https://api.whatsonchain.com/v1/bsv/'
const A = '1KFHE7w8BhaENAswwryaoccDb6qcT6DbYY'
const T1 = 'aa'.repeat(32)
const T2 = 'bb'.repeat(32)
const T3 = 'cc'.repeat(32)
const real = globalThis.fetch
const restore = () => { globalThis.fetch = real }
// these tests cover the per-address routes (bulk routes not available); bulk routes: r43-bulk-own-node.test.js
chain._bulkState.offUntil = Number.MAX_SAFE_INTEGER
// 1.0.5 schneller Rückfall: jeder Test startet mit geschlossenem Schalter (frühere Rückfall-Tests öffnen ihn sonst für 60 s)
beforeEach(() => { chain.resetNodeBreaker() })

function json (v, status) { return new Response(JSON.stringify(v), { status: status || 200, headers: { 'content-type': 'application/json' } }) }
function fake (handler) {
  const calls = []
  globalThis.fetch = async function (u, init) { const url = String(u); calls.push(url); return handler(url, init || {}) }
  return calls
}
function wocBalances (url, init) {
  const body = JSON.parse(String(init.body || '{}'))
  if (url.endsWith('/addresses/confirmed/balance')) return json(body.addresses.map((a) => ({ address: a, confirmed: 700 })))
  if (url.endsWith('/addresses/unconfirmed/balance')) return json(body.addresses.map((a) => ({ address: a, unconfirmed: 0 })))
  return null
}

test('Mainnet-Saldo: zuerst die eigene API, WhatsOnChain wird nicht gefragt', async (t) => {
  t.after(restore)
  const calls = fake((url) => url.startsWith(NODE) ? json({ confirmed: 1000, unconfirmed: -200, utxos: 2 }) : json({ error: 'x' }, 500))
  const m = await chain.balances([A], 'main')
  assert.equal(m.get(A), 800)
  assert.ok(calls[0].startsWith(NODE + '/address/' + A + '/balance'))
  assert.equal(calls.filter((u) => u.startsWith(WOC)).length, 0)
})

test('Rückfall: HTTP 500 der eigenen API → Saldo von WhatsOnChain', async (t) => {
  t.after(restore)
  const calls = fake((url, init) => url.startsWith(NODE) ? json({ error: 'boom' }, 500) : wocBalances(url, init))
  const m = await chain.balances([A], 'main')
  assert.equal(m.get(A), 700)
  assert.ok(calls[0].startsWith(NODE))
  assert.ok(calls.some((u) => u.startsWith(WOC + 'main/addresses/confirmed/balance')))
})

test('Rückfall: Zeitüberschreitung der eigenen API → Saldo von WhatsOnChain', async (t) => {
  t.after(restore)
  fake((url, init) => {
    if (url.startsWith(NODE)) { const e = new Error('aborted'); e.name = 'AbortError'; throw e }
    return wocBalances(url, init)
  })
  const m = await chain.balances([A], 'main')
  assert.equal(m.get(A), 700)
})

test('Rückfall: Fehler-Objekt mit HTTP 200 (z. B. {"error":"query"}) wird nie als 0 gelesen', async (t) => {
  t.after(restore)
  fake((url, init) => url.startsWith(NODE) ? json({ error: 'query' }) : wocBalances(url, init))
  const m = await chain.balances([A], 'main')
  assert.equal(m.get(A), 700)
})

test('UTXOs: native Antwort {unspent, truncated:false} wird auf tx_hash/tx_pos umgesetzt', async (t) => {
  t.after(restore)
  const calls = fake((url) => url.startsWith(NODE)
    ? json({ unspent: [{ txid: T1, vout: 1, value: 5000, height: 0, spentInMempool: false }, { txid: T2, vout: 0, value: 900, height: 900000, spentInMempool: true }], truncated: false })
    : json({ error: 'x' }, 500))
  const u = await chain.utxosRaw(A, 'main')
  assert.equal(u.length, 2)
  assert.deepEqual([u[0].tx_hash, u[0].tx_pos, u[0].value, u[0].height], [T1, 1, 5000, 0])
  assert.equal(u[1].isSpentInMempoolTx, true)
  assert.equal(calls.filter((x) => x.startsWith(WOC)).length, 0)
})

test('Rückfall: abgeschnittene UTXO-Liste (truncated) → vollständige Liste von WhatsOnChain', async (t) => {
  t.after(restore)
  const calls = fake((url) => {
    if (url.startsWith(NODE)) return json({ unspent: [{ txid: T1, vout: 0, value: 1, height: 5 }], truncated: true })
    if (url.includes('/unspent/all')) return json({ result: [{ tx_hash: T3, tx_pos: 2, value: 4242, height: 7 }] })
    return json({ error: 'x' }, 404)
  })
  const u = await chain.utxosRaw(A, 'main')
  assert.equal(u.length, 1)
  assert.equal(u[0].tx_hash, T3)
  assert.equal(u[0].value, 4242)
  assert.ok(calls.some((x) => x.startsWith(WOC + 'main/address/' + A + '/unspent/all')))
})

test('Verlauf: unbestätigte zuerst (Höhe 0), Blättern mit before=<next>', async (t) => {
  t.after(restore)
  const next = '500:' + T3 + ':0'
  const calls = fake((url) => {
    if (!url.startsWith(NODE)) return json({ error: 'x' }, 500)
    if (url.includes('before=')) return json({ unconfirmed: [], confirmed: [{ tx_hash: T3, height: 400 }] })
    return json({ unconfirmed: [{ tx_hash: T1, height: 0 }], confirmed: [{ tx_hash: T2, height: 600 }], next: next })
  })
  const h = await chain.history(A, 'main', 50)
  assert.deepEqual(h.map((x) => x.txid), [T1, T2, T3])
  assert.equal(h[0].height, 0)
  assert.ok(calls[1].includes('before=' + encodeURIComponent(next)))
})

test('Sammel-Verlauf: kurze Adresse vollständig, sehr lange Adresse als unvollständig markiert (wird einzeln nachgeholt)', async (t) => {
  t.after(restore)
  const B = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'
  let pageB = 0
  fake((url) => {
    if (!url.startsWith(NODE)) return json({ error: 'x' }, 500)
    if (url.includes('/address/' + A + '/')) return json({ unconfirmed: [], confirmed: [{ tx_hash: T1, height: 10 }] })
    pageB++
    const id = pageB.toString(16).padStart(64, '0')
    return json({ unconfirmed: [], confirmed: [{ tx_hash: id, height: 1000 - pageB }], next: (1000 - pageB) + ':' + id + ':0' })
  })
  const m = await chain.historyBulk([A, B], 'main')
  assert.deepEqual(m.get(A), { items: [{ txid: T1, height: 10 }], truncated: false })
  assert.equal(m.get(B).truncated, true)
  assert.equal(m.get(B).items.length, 10)
})

test('Testnet bleibt unverändert: nur WhatsOnChain-Testnet, die eigene API wird nie gefragt', async (t) => {
  t.after(restore)
  const TA = 'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn'
  const calls = fake((url, init) => {
    const body = JSON.parse(String(init.body || '{}'))
    if (url.endsWith('/addresses/confirmed/balance')) return json(body.addresses.map((a) => ({ address: a, confirmed: 5 })))
    if (url.endsWith('/addresses/unconfirmed/balance')) return json(body.addresses.map((a) => ({ address: a, unconfirmed: 0 })))
    return json({ error: 'x' }, 404)
  })
  const m = await chain.balances([TA], 'test')
  assert.equal(m.get(TA), 5)
  assert.equal(calls.filter((u) => u.startsWith(NODE)).length, 0)
  assert.ok(calls.every((u) => u.startsWith(WOC + 'test/')))
})

test('Einstellung „Nur öffentlicher Dienst“: eigene API wird für Adress-Daten nicht gefragt', async (t) => {
  t.after(restore)
  const settings = require('../wallet-settings.cjs')
  const orig = settings.load
  settings.load = () => Object.assign(orig(), { source: 'woc' })
  try {
    const calls = fake((url, init) => wocBalances(url, init) || json({ error: 'x' }, 404))
    const m = await chain.balances([A], 'main')
    assert.equal(m.get(A), 700)
    assert.equal(calls.filter((u) => u.startsWith(NODE)).length, 0)
  } finally { settings.load = orig }
})
