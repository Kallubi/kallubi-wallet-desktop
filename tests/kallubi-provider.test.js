'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const cfg = require('../wallet-config.cjs')
const chain = require('../wallet-chain.cjs')
const core = require('../wallet-core.cjs')

const TX = 'aa'.repeat(32)

test('Datenquelle: eigene Kallubi-API zuerst (Mainnet), WhatsOnChain als Rückfall, Basis-URL erlaubt', () => {
  assert.equal(cfg.DATA_SOURCE, 'kallubi')
  assert.equal(cfg.DATA_FALLBACK, 'woc')
  assert.equal(cfg.KALLUBI_API_BASE, 'https://node.kallubi-bsv-explorer.de')
  assert.equal(cfg.isAllowedKallubiUrl(cfg.KALLUBI_API_BASE), true)
  assert.equal(cfg.isAllowedKallubiUrl('http://127.0.0.1:8791'), false)
  assert.equal(chain._providers.kallubi.ready(), true)
  assert.equal(chain._providers.kallubi.ready('test'), false)
  assert.match(chain.kallubiV1(), /\/v1\/bsv\/main$/)
})

test('Kallubi-Parser: Balance, Unspent (Felder der Explorer-API), Verlauf, unvollständig → Fehler', () => {
  assert.deepEqual(chain.parseKallubiBalance({ confirmed: 100, unconfirmed: -20, utxos: 1 }), { confirmed: 100, unconfirmed: -20, total: 80 })
  assert.throws(() => chain.parseKallubiBalance({ confirmed: -1, unconfirmed: 0 }), /Unerwartete/)
  assert.throws(() => chain.parseKallubiBalance({ error: 'index unavailable' }))

  const u = chain.parseKallubiUnspent({
    unspent: [
      { txid: TX, vout: 1, value: 300, height: 10, spentInMempool: true },
      { tx_hash: 'bb'.repeat(32), tx_pos: 0, value: 50, height: 0 }
    ],
    truncated: false
  })
  assert.equal(u.utxos.length, 2)
  assert.equal(u.utxos[0].tx_hash, TX)
  assert.equal(u.utxos[0].tx_pos, 1)
  assert.equal(u.utxos[0].isSpentInMempoolTx, true)
  assert.throws(() => chain.parseKallubiUnspent({ unspent: [{ txid: TX, vout: 0, value: 1 }], truncated: true }), /unvollständig/)
  assert.throws(() => chain.parseKallubiUnspent({ unspent: 'nope' }))

  const h = chain.parseKallubiHistory({
    unconfirmed: [{ tx_hash: TX, height: 0, received: 10, spent: 0 }],
    confirmed: [{ tx_hash: 'cc'.repeat(32), height: 100, received: 0, spent: 10 }],
    next: '99:' + 'dd'.repeat(32) + ':3'
  })
  assert.equal(h.items.length, 2)
  assert.equal(h.items[0].txid, TX)
  assert.equal(h.next, '99:' + 'dd'.repeat(32) + ':3')
  assert.equal(chain.parseKallubiHistory({ unconfirmed: [], confirmed: [], next: 'bad' }).next, null)
  assert.throws(() => chain.parseKallubiHistory({ confirmed: 'x' }))
})

test('Unklarer Node-Broadcast: fremde txid ist NICHT unklar; HTTP/ohne txid schon', () => {
  assert.equal(core.isUnclearNodeBroadcast(new Error('Node-Broadcast: Antwort unklar')), true)
  assert.equal(core.isUnclearNodeBroadcast(new Error('Node-Broadcast HTTP 502')), true)
  assert.equal(core.isUnclearNodeBroadcast(new Error('Zeitüberschreitung bei der Netzwerkanfrage')), true)
  assert.equal(core.isUnclearNodeBroadcast(new Error('Node-Broadcast: fremde txid')), false)
  assert.equal(core.isUnclearNodeBroadcast(new Error('Broadcast: Server meldet fremde txid')), false)
})
