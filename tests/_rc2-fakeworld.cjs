'use strict'
// RC2-Regressionstests: gefälschte Gegenstelle (nur 127.0.0.1, nur Testdaten) aus der andersartigen Prüfung RC1
// (/workspace/andersartige-pruefung-rc1/h/fakeworld.cjs). Unterschied: res.url zeigt wieder die echte https-Adresse,
// damit die neue Umleitungs-Prüfung nur bei ECHTER Umleitung anschlägt. Gleiche Datei in Desktop und Android.
const http = require('http')
const REAL_FETCH = globalThis.fetch // vor _helpers laden (dort ist fetch gesperrt); geht nur an 127.0.0.1
const W = { our: new Set(), utxos: new Map(), raw: new Map(), log: [], override: null, broadcasts: [] }
function send (res, r) {
  if (r.hang) { res.writeHead(200, { 'content-type': 'application/json' }); res.write('['); return }
  if (r.stream) {
    res.writeHead(r.status || 200, { 'content-type': 'application/json' })
    let sent = 0; const chunk = Buffer.alloc(1 << 20, 0x20)
    const pump = () => { while (sent < r.stream) { sent += chunk.length; if (res.destroyed) return; if (!res.write(chunk)) return res.once('drain', pump) } res.end() }
    res.on('error', () => {}); res.on('close', () => { sent = r.stream }); return pump()
  }
  const h = Object.assign({ 'content-type': 'application/json' }, r.headers || {})
  const body = typeof r.body === 'string' ? r.body : JSON.stringify(r.body)
  res.writeHead(r.status || 200, h); res.end(body)
}
function defaults (host, path, method, body) {
  const p = path.replace(/^\/v1\/bsv\/(main|test)/, '')
  if (host === 'api.coingecko.com') return { body: { 'bitcoin-cash-sv': { eur: 40, usd: 45 } } }
  if (host === 'status.kallubi-bsv-explorer.de') return { body: { synced: false, chain: 'main', blocks: 1, headers: 10 } }
  if (host === 'swap.kallubi-bsv-explorer.de') return { status: 404, body: { ok: false, error: 'not_found' } }
  if (p === '/exchangerate') return { body: { rate: 45 } }
  if (p === '/addresses/confirmed/balance') return { body: (body.addresses || []).map(a => ({ address: a, confirmed: (W.utxos.get(a) || []).reduce((s, u) => s + u.value, 0), error: '' })) }
  if (p === '/addresses/unconfirmed/balance') return { body: (body.addresses || []).map(a => ({ address: a, unconfirmed: 0, error: '' })) }
  let m
  if ((m = p.match(/^\/address\/([^/]+)\/unspent\/all/))) return { body: { address: m[1], result: (W.utxos.get(m[1]) || []).map(u => Object.assign({ height: 100, isSpentInMempoolTx: false }, u)), error: '' } }
  if ((m = p.match(/^\/address\/([^/]+)\/(un)?confirmed\/history/))) return { body: { address: m[1], result: [], error: '' } }
  if ((m = p.match(/^\/tx\/([0-9a-f]{64})\/hex$/))) return W.raw.has(m[1]) ? { body: W.raw.get(m[1]), headers: { 'content-type': 'text/plain' } } : { status: 404, body: 'not found' }
  if (p === '/txs/hex') return { body: (body.txids || []).map(t => W.raw.has(t) ? { txid: t, hex: W.raw.get(t) } : { txid: t, error: 'unknown' }) }
  if (p === '/tx/raw') { W.broadcasts.push(body.txhex); return { status: 400, body: 'mock: nicht gesendet' } }
  return { status: 404, body: 'unknown ' + p }
}
let server = null
function serve () {
  if (server) return server
  server = new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let data = ''
      req.on('data', c => { data += c; if (data.length > 5e6) req.destroy() })
      req.on('end', () => {
        const u = new URL('http://x' + req.url); const host = u.pathname.split('/')[1]; const path = u.pathname.slice(host.length + 1) + u.search
        let body = {}; try { body = JSON.parse(data || '{}') } catch (e) {}
        W.log.push(req.method + ' ' + host + path.split('?')[0])
        let r = W.override && W.override(host, path, req.method, body)
        if (!r) r = defaults(host, path, req.method, body)
        send(res, r)
      })
    })
    srv.unref()
    srv.listen(0, '127.0.0.1', () => resolve(srv.address().port))
  })
  return server
}
let saved = null
/** Gegenstelle starten und fetch umbiegen (https://HOST/… → 127.0.0.1). stop() stellt das vorige fetch wieder her. */
async function start () {
  const port = await serve()
  const realFetch = REAL_FETCH
  if (saved === null) saved = globalThis.fetch
  const back = (s) => { const m = String(s).match(/^http:\/\/127\.0\.0\.1:\d+\/([^/]+)(\/.*)?$/); return m ? 'https://' + m[1] + (m[2] || '/') : s }
  globalThis.fetch = async function (url, init) {
    const s = String(url)
    const m = s.match(/^https:\/\/([^/]+)(\/.*)?$/)
    if (!m) throw new TypeError('fetch failed (nur https erlaubt im Test): ' + s.slice(0, 40))
    const res = await realFetch('http://127.0.0.1:' + port + '/' + m[1] + (m[2] || '/'), init)
    try { Object.defineProperty(res, 'url', { value: back(res.url), configurable: true }) } catch (e) {}
    return res
  }
  return { port, W, redirectTo: (host, path) => ({ status: 302, headers: { location: 'http://127.0.0.1:' + port + '/' + host + path }, body: '' }) }
}
function stop () { if (saved !== null) { globalThis.fetch = saved; saved = null } W.override = null }
module.exports = { start, stop, W }
