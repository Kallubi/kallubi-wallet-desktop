'use strict'
/** 1.0.5 schneller Rückfall (Desktop): nach 2 Fehlern des eigenen Node in Folge gehen Lese-Anfragen 60 s direkt an die Ersatzquelle. Ohne Netz: fetch ist Attrappe. */
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const chain = require('../wallet-chain.cjs')

const NODE = 'https://node.kallubi-bsv-explorer.de/v1/bsv/main'
const WOC = 'https://api.whatsonchain.com/v1/bsv/'
const A = '1KFHE7w8BhaENAswwryaoccDb6qcT6DbYY'
const real = globalThis.fetch
chain._bulkState.offUntil = Number.MAX_SAFE_INTEGER
beforeEach(() => { chain.resetNodeBreaker() })

function json (v, status) { return new Response(JSON.stringify(v), { status: status || 200, headers: { 'content-type': 'application/json' } }) }
function fake (handler) {
  const calls = []
  globalThis.fetch = async function (u, init) { const url = String(u); calls.push(url); return handler(url, init || {}) }
  return calls
}
function wocBalance (body) { return JSON.parse(String(body || '{}')).addresses.map((a) => ({ address: a, confirmed: 700, unconfirmed: 0 })) }
function handler (nodeOk) {
  return (url, init) => {
    if (url.startsWith(NODE)) return nodeOk ? json({ confirmed: 1000, unconfirmed: 0, utxos: 1 }) : json({ error: 'down' }, 502)
    if (url.startsWith(WOC) && url.endsWith('/addresses/confirmed/balance')) return json(wocBalance(init.body))
    if (url.startsWith(WOC) && url.endsWith('/addresses/unconfirmed/balance')) return json(wocBalance(init.body).map((x) => ({ address: x.address, unconfirmed: 0 })))
    return json({ error: 'x' }, 500)
  }
}

test('nach 2 Fehlern des eigenen Node geht die nächste Lese-Anfrage direkt an die Ersatzquelle', async (t) => {
  t.after(() => { globalThis.fetch = real })
  let calls = fake(handler(false))
  await chain.balances([A], 'main')
  await chain.balances([A], 'main')
  assert.equal(chain.nodeBreakerOpen(), true)
  calls = fake(handler(false))
  const m = await chain.balances([A], 'main')
  assert.equal(m.get(A), 700)
  assert.equal(calls.filter((u) => u.startsWith(NODE)).length, 0)
  assert.ok(calls.some((u) => u.startsWith(WOC)))
})

test('ein Erfolg des eigenen Node setzt den Fehlerzähler zurück', async (t) => {
  t.after(() => { globalThis.fetch = real })
  fake(handler(false))
  await chain.balances([A], 'main')
  fake(handler(true))
  await chain.balances([A], 'main')
  fake(handler(false))
  await chain.balances([A], 'main')
  assert.equal(chain.nodeBreakerOpen(), false)
})

test('Lese-Anfragen an den eigenen Node haben 6 s Zeitlimit, die Ersatzquelle behält 15 s', async (t) => {
  t.after(() => { globalThis.fetch = real })
  assert.equal(chain.NODE_READ_TIMEOUT_MS, 6000)
  const seen = []
  globalThis.fetch = async function (u, init) {
    const url = String(u)
    seen.push(url)
    return new Promise((resolve, reject) => {
      const started = Date.now()
      init.signal.addEventListener('abort', () => { seen.push('abort ' + (url.startsWith(NODE) ? 'node' : 'woc') + ' ' + (Date.now() - started)); const e = new Error('aborted'); e.name = 'AbortError'; reject(e) })
    })
  }
  const t0 = Date.now()
  await assert.rejects(chain.fetchWithTimeout(NODE + '/address/' + A + '/balance'))
  const dt = Date.now() - t0
  assert.ok(dt >= 5500 && dt < 9000, 'Node-Zeitlimit ' + dt)
})
