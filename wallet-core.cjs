const { P2PKH, Transaction, Utils, Spend, Hash, LockingScript } = require('@bsv/sdk')
const settings = require('./wallet-settings.cjs')
const chain = require('./wallet-chain.cjs')
const pending = require('./wallet-pending.cjs')
const cfg = require('./wallet-config.cjs')
const feeMod = require('./wallet-fee.cjs')
const changeMod = require('./wallet-change.cjs')
const txhex = require('./wallet-txhex.cjs')
const KH = require('./ui-helpers.js')

function wocBase(network) {
  return chain.wocBase(network)
}

/** Saldo einer Adresse (bestätigt+unbestätigt). Wirft bei Fehler – nie stillschweigend 0. */
async function getBalance(address, network) {
  if (!address) throw new Error('No address')
  if (!network) throw new Error('NETWORK_REQUIRED') // r13 (SEC-20): kein stillschweigender Testnet-Rückfall mehr
  const m = await chain.balances([address], cfg.netKey(network))
  return { confirmed: m.get(address), unconfirmed: 0 }
}

/** Frei ausgebbare UTXOs: streng geprüft, ohne isSpentInMempoolTx, mit lokaler Korrektur. */
async function listUtxos(address, network) {
  if (!address) throw new Error('No address')
  if (!network) throw new Error('NETWORK_REQUIRED') // Prüfung 2026-11: kein stiller Testnet-Rückfall (wie getBalance)
  const net = cfg.netKey(network)
  const raw = await chain.utxosRaw(address, net)
  return pending.applyPendingToUtxos(address, net, raw)
}

/** WoC-Fehlertext "schon bekannt" → die TX ist bereits im Netz (gilt als Erfolg). */
function isAlreadyKnown(text) {
  // RC2: dieselbe Regel wie Android chain.ts (vorher leicht verschieden)
  return /already in (the )?mempool|txn-already-known|txn-already-in-mempool|transaction already (exists|known)|already known/i.test(String(text || ''))
}

/**
 * r6 (Runde 2, wie Android classifyBroadcastReply): Antwort des Datendienstes einordnen.
 * accepted | mismatch (Antwort nennt fremde txid) | rejected (sicher abgelehnt) | uncertain (5xx / 429 / 408).
 * RC2 (H1, 1.12.2026): HTTP 2xx OHNE unsere txid (HTML-Seite eines WLAN-Portals, leerer Text, JSON-Fehler) ist KEIN Erfolg mehr,
 * sondern „unklar“ → die App prüft dann, ob die TX wirklich im Netz ist (resolveUncertainBroadcast). Gleich wie Android.
 */
function classifyBroadcastReply(ok, status, text, txid) {
  const body = String(text || '')
  if (ok) {
    const m = body.replace(/"/g, '').match(/[0-9a-f]{64}/i)
    if (m) return m[0].toLowerCase() === String(txid).toLowerCase() ? 'accepted' : 'mismatch'
    if (isAlreadyKnown(body)) return 'accepted'
    return 'uncertain'
  }
  if (isAlreadyKnown(body)) return 'accepted'
  if (status >= 500 || status === 429 || status === 408) return 'uncertain'
  return 'rejected'
}

function isUnclearNodeBroadcast (e) {
  const m = String((e && e.message) || e || '')
  if (/fremde txid|passt nicht/i.test(m)) return false
  return /Antwort unklar|HTTP \d+|Zeitüberschreitung|Netzwerkfehler/i.test(m)
}

/** Fehler: unklar, ob die Transaktion im Netz ist. Trägt die txid (Code BROADCAST_UNCLEAR). */
function uncertainError(txid) {
  const e = new Error('BROADCAST_UNCLEAR ' + txid)
  e.code = 'BROADCAST_UNCLEAR'
  e.txid = txid
  return e
}

/** Ist die TX dem Netz bekannt? (Roh-TX holen; deren lokale txid muss stimmen.) Wirft nie. */
async function txIsKnown(txid, network, fetchRaw) {
  try {
    const hex = await (fetchRaw || chain.rawTx)(txid, network)
    return txhex.txidOfRawHex(hex) === String(txid).toLowerCase() // r20: nur Hash, kein Parsen fremder Daten
  } catch (e) { return false }
}

/** Nach unklarem Broadcast bis zu 3× prüfen (2,5 s Abstand), ob die TX angekommen ist; sonst Fehler mit txid. */
async function resolveUncertainBroadcast(txid, network, opts) {
  const waitMs = opts && opts.waitMs != null ? opts.waitMs : 2500
  for (let i = 0; i < 3; i++) {
    if (await txIsKnown(txid, network, opts && opts.fetchRaw)) return txid
    if (i < 2 && waitMs > 0) await new Promise(function (r) { setTimeout(r, waitMs) })
  }
  throw uncertainError(txid)
}

async function broadcastWoc(raw, network, localTxid) {
  let res
  try {
    res = await chain.fetchWithTimeout(chain.wocBase(network) + '/tx/raw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ txhex: raw })
    })
  } catch (e) {
    // Verbindung weg / Zeitüberschreitung NACH dem Absenden: die TX kann im Netz sein → unklar (nicht „Fehler“)
    const err = new Error('Broadcast unklar: ' + String((e && e.message) || e))
    err.uncertain = true
    throw err
  }
  const body = String(await res.text()).trim()
  const verdict = classifyBroadcastReply(res.ok, res.status, body, localTxid)
  if (verdict === 'mismatch') throw new Error('Broadcast: Server meldet fremde txid – bitte im Explorer prüfen: ' + localTxid)
  if (verdict === 'uncertain') { const err = new Error('Broadcast unklar: HTTP ' + res.status + (res.ok ? ' ohne txid' : '')); err.uncertain = true; throw err }
  if (verdict === 'rejected') throw new Error('Broadcast fehlgeschlagen: ' + body.slice(0, 200))
  return { via: 'woc', txid: localTxid, body: res.ok ? '' : 'already known' }
}

/**
 * Senden:
 *  - Mainnet + Einstellung 'auto' + eigener Node meldet "synced" → eigener Node
 *    (Erfolg nur, wenn der Node genau unsere txid zurückgibt)
 *  - sonst, oder bei Fehler/unklarer Antwort → WhatsOnChain
 *  - Testnet → immer WhatsOnChain
 */
async function broadcastRaw(raw, network, localTxid) {
  const net = cfg.netKey(network)
  const txid = localTxid || txhex.txFromCheckedHex(raw).id('hex')
  const src = settings.load().source
  let nodeNote = ''
  if (net === 'main' && src === 'auto') {
    const nodeMod = require('./wallet-node.cjs')
    const st = await nodeMod.getSyncStatus()
    if (st.synced) {
      try {
        return await nodeMod.sendRaw(raw, txid)
      } catch (e) {
        nodeNote = ' (Node: ' + e.message + ')'
        // Unklare Antwort (kein txid / Netz / HTTP): erst auf dem eigenen Node nachsehen,
        // bevor ein zweiter Broadcast über den Datendienst geht. Fremde txid = kein Nachsehen.
        if (isUnclearNodeBroadcast(e)) {
          try {
            const found = await resolveUncertainBroadcast(txid, net, { fetchRaw: chain.rawTxFromOwnNode, waitMs: 500 })
            if (found) return { via: 'kallubi-node', txid: txid, body: '', note: nodeNote }
          } catch (x) { /* nicht gefunden oder weiter unklar → Datendienst */ }
        }
      }
    } else {
      nodeNote = ' (Node nicht synchron)'
    }
  }
  const r = await broadcastWoc(raw, net, txid)
  r.note = nodeNote
  return r
}

/** Adresse streng prüfen: Base58-Prüfsumme + passendes Netz (P2PKH). */
function isValidAddress(address, network) {
  try {
    const a = String(address || '').trim()
    // Härtung 29.11.2026 (Fuzzing): das SDK überspringt beim Base58-Lesen einen Zeilenumbruch MITTEN in der Adresse
    // ("1Boat…\n…") – vorher galt so ein Text als gültig. Jetzt: nur reine Base58-Zeichen, Länge 26–35 (wie Fenster/Android).
    if (!/^[1-9A-HJ-NP-Za-km-z]{26,35}$/.test(a)) return false
    const r = Utils.fromBase58Check(a)
    const prefix = Array.isArray(r.prefix) ? r.prefix[0] : Number(r.prefix)
    if (!r.data || r.data.length !== 20) return false
    return cfg.netKey(network) === 'main' ? prefix === 0x00 : prefix === 0x6f
  } catch (e) { return false }
}

function normRecipients(opts, network) {
  const list = []
  const raw = Array.isArray(opts.recipients) ? opts.recipients : (opts.toAddr ? [{ address: opts.toAddr, satoshis: opts.sendSats || opts.satoshis }] : [])
  raw.forEach(function (r) {
    const addr = String((r && (r.address || r.addr || r.toAddr)) || '').trim()
    const sats = Number(r && (r.satoshis != null ? r.satoshis : (r.sats != null ? r.sats : r.sendSats)))
    // RC2 (N2/N3): leer → „Bitte eine Empfänger-Adresse eingeben“; Adresse einer anderen Coin / P2SH → „keine BSV-Adresse“ (gleich wie Android)
    if (!isValidAddress(addr, network)) throw new Error(KH.addressErrorCode(addr, cfg.netKey(network)) || ('Ungültige Empfänger-Adresse: ' + addr))
    if (!Number.isSafeInteger(sats) || sats <= 0) throw new Error('Ungültiger Betrag für ' + addr)
    if (sats < cfg.DUST_LIMIT_SATS) throw new Error('Betrag zu klein (unter ' + cfg.DUST_LIMIT_SATS + ' sats): ' + addr)
    if (sats > 2100000000000000) throw new Error('Ungültiger Betrag für ' + addr) // R7: nie mehr als 21 Mio. BSV (wie Android)
    list.push({ address: addr, satoshis: sats })
  })
  if (list.length > 20) throw new Error('Zu viele Empfänger (max. 20)') // r20: gleich wie Android (vorher 50)
  // R7: auch die SUMME muss ein gültiger Betrag bleiben (sonst Rundungsfehler jenseits von 2^53 bei Summen/Gebührenrechnung)
  const total = list.reduce(function (a, r) { return a + r.satoshis }, 0)
  if (!Number.isSafeInteger(total) || total > 2100000000000000) throw new Error('Gesamtbetrag ungültig')
  return list
}

function utxoValue(u) {
  return Number(u && u.value) || 0
}

function utxoId(u) {
  return {
    txid: u.tx_hash || u.txid || u.txHash,
    vout: (u.tx_pos != null) ? u.tx_pos : u.vout,
    value: utxoValue(u)
  }
}

function coinKey(u) {
  const id = utxoId(u)
  return id.txid + ':' + id.vout
}

function gatherWork(opts, network) {
  const work = []
  const seen = new Set()
  function push(w) {
    const k = coinKey(w.u)
    if (seen.has(k)) return // gleiche Münze nie doppelt verwenden
    seen.add(k)
    work.push(w)
  }
  if (Array.isArray(opts.sources) && opts.sources.length) {
    opts.sources.forEach(function (s) {
      const list = s.utxos || []
      list.forEach(function (u) {
        if (!s.priv) return
        push({ u: u, priv: s.priv, address: s.address })
      })
    })
  }
  if (!work.length && opts.priv && opts.fromAddr && Array.isArray(opts._utxos)) {
    opts._utxos.forEach(function (u) {
      push({ u: u, priv: opts.priv, address: opts.fromAddr })
    })
  }
  return work
}

/**
 * Schritt 1: Transaktion bauen und signieren – OHNE zu senden.
 * Gibt die fertige TX + eine Zusammenfassung für den Bestätigungsdialog zurück.
 */
async function prepareSend(opts) {
  opts = opts || {}
  const priv = opts.priv
  const fromAddr = opts.fromAddr
  const network = cfg.netKey(opts.network || 'main')
  const recs = normRecipients(opts, network)
  if (!recs.length) throw new Error('Send: no recipients')
  const sendSats = recs.reduce(function (s, r) { return s + r.satoshis }, 0)
  let work = gatherWork(opts, network)
  if (!work.length) {
    if (!priv || !fromAddr) throw new Error('Send: missing wallet')
    const utxos = await listUtxos(fromAddr, network)
    utxos.forEach(function (u) {
      work.push({ u: u, priv: priv, address: fromAddr })
    })
  }
  if (!work.length) throw new Error('Keine UTXOs')

  // P5: größenabhängige Gebühr (Satz in sat/kB), Minimum + Obergrenze aus wallet-config.cjs
  const rate = feeMod.normalizeRate(opts.feeRate)
  const hadOrdinal = work.some(function (w) { return utxoId(w.u).value === feeMod.ORDINAL_SATS })
  // r24: 1-sat-Münzen (mögliche Ordinals) nie ausgeben – weder für Betrag noch Gebühr (gleich wie Android)
  work = work.filter(function (w) { const id = utxoId(w.u); return id.txid && id.vout != null && feeMod.isSpendableValue(id.value) })
  if (!work.length && hadOrdinal) throw feeMod.spendableError()
  work.sort(function (a, b) { return utxoValue(b.u) - utxoValue(a.u) })
  let plan
  try {
    plan = feeMod.planCoins(work.map(function (w) { return utxoValue(w.u) }), sendSats, recs.length, rate)
  } catch (e) {
    // r24: reicht es nur MIT 1-sat-Münzen nicht → klare Meldung „nicht genug ausgebbares Guthaben“ (gleich wie Android)
    if (hadOrdinal && e && e.code === 'INSUFFICIENT') throw feeMod.spendableError()
    throw e
  }
  const chosenWork = work.slice(0, plan.count)
  const inputSum = plan.sum
  // r8: HD-Wallets (mit Seed): Wechselgeld an eine FRISCHE eigene Adresse der Wechselgeld-Kette (opts.change = { address, path, index }, von main.js
  // gewählt, opts.rederive = unabhängige Neuableitung aus dem Seed). Sonst (WIF/Kallubi/Einzeladresse) bleibt es an der Sendeadresse.
  const changeOpt = opts.change || null
  let changeAddr = fromAddr || (chosenWork[0] && chosenWork[0].address)
  if (changeOpt) {
    if (typeof opts.rederive !== 'function') throw new Error('Wechselgeld: Neuableitung fehlt – Senden abgebrochen')
    changeAddr = String(changeOpt.address || '')
    if (!isValidAddress(changeAddr, network)) throw new Error('Wechselgeld-Adresse ungültig – Senden abgebrochen')
    if (recs.some(function (r) { return r.address === changeAddr })) throw new Error('Ein Empfänger ist die eigene Wechselgeld-Adresse – Senden abgebrochen')
  } else if (priv && fromAddr) {
    // ohne Wechselgeld-Kette: Wechselgeld geht an die Sendeadresse – sie muss zum Schlüssel passen
    const own = String(priv.toPublicKey().toAddress(network === 'main' ? 'mainnet' : 'testnet'))
    if (own !== fromAddr) throw new Error('Schlüssel passt nicht zur Wallet-Adresse – Senden abgebrochen')
  }
  let fee = plan.fee
  let change = plan.change
  let built = await buildSigned(chosenWork, recs, change, changeAddr, network)

  // Nach dem Signieren: echte Größe prüfen, ggf. Gebühr nachziehen
  const required = feeMod.feeForSize(built.size, rate)
  if (fee < required) {
    const diff = required - fee
    if (change > 0 && change - diff >= cfg.DUST_LIMIT_SATS) {
      change -= diff
      fee = required
      built = await buildSigned(chosenWork, recs, change, changeAddr, network)
    } else {
      throw new Error('Guthaben reicht nicht (inkl. Gebühr)')
    }
  }
  feeMod.checkFeeCap(fee)
  // r6 (Runde 2): signierte Bytes gegen die bestätigten Eingänge/Ausgänge prüfen (Empfänger, Beträge, Wechselgeld, Version, Sperrzeit, Signaturen)
  verifyBuiltTx(built.raw, {
    txid: built.txid,
    inputs: chosenWork.map(function (w) { const id = utxoId(w.u); return { txid: id.txid, vout: id.vout } }),
    outputs: recs.map(function (r) { return { scriptHex: new P2PKH().lock(r.address).toHex(), sats: r.satoshis } })
      .concat(change > 0 ? [{ scriptHex: new P2PKH().lock(changeAddr).toHex(), sats: change }] : [])
  })
  // Prüfung 2026-11: jede Signatur separat gegen eigenen Betrag + eigenes Sperrskript prüfen (BIP143/FORKID, Sighash 0x41)
  verifySignedInputs(built.raw, chosenWork.map(function (w) {
    return { satoshis: utxoId(w.u).value, lockingScriptHex: new P2PKH().lock(w.address).toHex() }
  }))
  // r8: der Wechselgeld-Ausgang muss an die separat neu aus dem Seed abgeleitete Adresse gehen (nicht an einen Empfänger, richtiger Betrag)
  if (changeOpt) {
    changeMod.verifyChangeOutput(built.raw, { rederive: opts.rederive, path: changeOpt.path, address: changeAddr, recipientCount: recs.length, changeSats: change })
  }
  const res = summarize(built, recs, chosenWork, inputSum, fee, change, changeAddr, network)
  res.changeInfo = changeOpt ? { path: changeOpt.path, index: changeOpt.index, address: changeAddr } : null
  res.summary.changeFresh = !!changeOpt // r8: Wechselgeld an neue eigene Adresse (HD) statt an die Sendeadresse
  return res
}

async function buildSigned(chosenWork, recs, change, changeAddr, network) {
  const tx = new Transaction()
  // 1.0.5: source transactions are fetched in parallel (at most 3 at a time) instead of one after the other; each is still verified
  // exactly as before (txid, amount, locking script). Inputs keep their order.
  const sourceTxs = new Array(chosenWork.length)
  {
    let next = 0
    let failed = null
    const workers = Array.from({ length: Math.min(3, chosenWork.length) }, async function () {
      while (next < chosenWork.length && !failed) {
        const i = next++
        try { sourceTxs[i] = await loadSourceTx(utxoId(chosenWork[i].u), chosenWork[i].address, network) } catch (e) { failed = failed || e }
      }
    })
    await Promise.all(workers)
    if (failed) throw failed
  }
  for (let i = 0; i < chosenWork.length; i++) {
    const id = utxoId(chosenWork[i].u)
    const sourceTransaction = sourceTxs[i]
    tx.addInput({
      sourceTransaction: sourceTransaction,
      sourceOutputIndex: id.vout,
      unlockingScriptTemplate: new P2PKH().unlock(chosenWork[i].priv),
      sequence: 0xffffffff
    })
  }
  recs.forEach(function (r) {
    tx.addOutput({
      satoshis: r.satoshis,
      lockingScript: new P2PKH().lock(r.address)
    })
  })
  if (change > 0) {
    if (!changeAddr) throw new Error('Keine Wechselgeld-Adresse')
    tx.addOutput({
      satoshis: change,
      lockingScript: new P2PKH().lock(changeAddr)
    })
  }
  await tx.sign()
  return { raw: tx.toHex(), txid: tx.id('hex'), size: tx.toBinary().length, tx: tx }
}

/**
 * r6 (Runde 2, wie Android verifyBuiltTx): die signierte TX wird aus den BYTES neu gelesen und muss genau der Bestätigung entsprechen:
 * Eingänge (txid/vout, Sequence 0xffffffff) in Reihenfolge, Ausgänge in Reihenfolge mit Skript + Betrag, Version 1, Sperrzeit 0,
 * jeder Eingang trägt ein Entsperr-Skript (Signatur + Schlüssel). Sonst Abbruch VOR dem Senden.
 * expect = { inputs: [{ txid, vout }], outputs: [{ scriptHex, sats }] }
 */
function verifyBuiltTx(rawHex, expect) {
  let tx
  try { tx = txhex.txFromCheckedHex(rawHex) } catch (e) { throw new Error('Gebaute Transaktion unlesbar – Senden abgebrochen') }
  const bad = function (what) { return new Error('Gebaute Transaktion stimmt nicht mit der Bestätigung überein (' + what + ') – Senden abgebrochen') }
  if (tx.version !== 1) throw bad('Version')
  if (tx.lockTime !== 0) throw bad('Sperrzeit')
  if (tx.inputs.length !== expect.inputs.length) throw bad('Eingänge')
  tx.inputs.forEach(function (inp, i) {
    const e = expect.inputs[i]
    if (String(inp.sourceTXID).toLowerCase() !== String(e.txid).toLowerCase() || inp.sourceOutputIndex !== e.vout) throw bad('Eingang ' + (i + 1))
    if (inp.sequence !== 0xffffffff) throw bad('Sequence')
    if (!inp.unlockingScript || inp.unlockingScript.chunks.length < 2) throw bad('Signatur fehlt')
  })
  if (tx.outputs.length !== expect.outputs.length) throw bad('Ausgänge')
  tx.outputs.forEach(function (o, i) {
    const e = expect.outputs[i]
    if (Number(o.satoshis) !== e.sats || o.lockingScript.toHex() !== e.scriptHex) throw bad('Ausgang ' + (i + 1))
  })
  if (expect.txid && tx.id('hex') !== String(expect.txid).toLowerCase()) throw bad('txid')
}

/**
 * Prüfung 2026-11 (unabhängige Signaturprüfung): die signierte TX wird aus den BYTES neu gelesen und JEDE Eingangs-Signatur
 * wird mit dem Skript-Interpreter des SDK gegen den EIGENEN Betrag und das EIGENE Sperrskript (aus der eigenen Adresse,
 * nicht aus Serverdaten) geprüft. Zusätzlich: Sighash-Byte muss genau 0x41 (ALL|FORKID) sein, und der öffentliche Schlüssel
 * muss zum Sperrskript passen. Sonst Abbruch VOR dem Senden.
 * sources = [{ satoshis, lockingScriptHex }] in Eingangs-Reihenfolge.
 */
function verifySignedInputs(rawHex, sources) {
  const bad = function (what) { return new Error('Signaturprüfung fehlgeschlagen (' + what + ') – Senden abgebrochen') }
  let tx
  try { tx = txhex.txFromCheckedHex(rawHex) } catch (e) { throw bad('unlesbar') }
  if (!Array.isArray(sources) || sources.length !== tx.inputs.length) throw bad('Eingänge')
  tx.inputs.forEach(function (inp, i) {
    const src = sources[i]
    if (!src || !Number.isSafeInteger(src.satoshis) || src.satoshis <= 0 || typeof src.lockingScriptHex !== 'string') throw bad('Quelle ' + (i + 1))
    const chunks = (inp.unlockingScript && inp.unlockingScript.chunks) || []
    if (chunks.length !== 2 || !chunks[0].data || !chunks[1].data) throw bad('Form ' + (i + 1))
    const sig = chunks[0].data
    const pub = chunks[1].data
    if (sig[sig.length - 1] !== 0x41) throw bad('Sighash ' + (i + 1))
    if (pub.length !== 33 || (pub[0] !== 0x02 && pub[0] !== 0x03)) throw bad('Schlüssel ' + (i + 1))
    const pkh = Utils.toHex(Hash.hash160(pub))
    if (src.lockingScriptHex !== '76a914' + pkh + '88ac') throw bad('Schlüssel passt nicht ' + (i + 1))
    const otherInputs = tx.inputs.filter(function (_, j) { return j !== i }).map(function (o) {
      return { sourceTXID: o.sourceTXID, sourceOutputIndex: o.sourceOutputIndex, sequence: o.sequence }
    })
    let ok = false
    try {
      ok = new Spend({
        sourceTXID: inp.sourceTXID,
        sourceOutputIndex: inp.sourceOutputIndex,
        sourceSatoshis: src.satoshis,
        lockingScript: LockingScript.fromHex(src.lockingScriptHex),
        transactionVersion: tx.version,
        otherInputs: otherInputs,
        outputs: tx.outputs,
        inputIndex: i,
        unlockingScript: inp.unlockingScript,
        inputSequence: inp.sequence,
        lockTime: tx.lockTime
      }).validate() === true
    } catch (e) { ok = false }
    if (!ok) throw bad('Eingang ' + (i + 1))
  })
  return true
}

function summarize(built, recs, chosenWork, inputSum, fee, change, changeAddr, network) {
  const outSum = recs.reduce(function (s, r) { return s + r.satoshis }, 0) + change
  // Sicherheitsprüfung: Eingänge = Ausgänge + Gebühr
  if (inputSum !== outSum + fee) throw new Error('Interner Fehler: Summen passen nicht')
  const amount = recs.reduce(function (s, r) { return s + r.satoshis }, 0)
  return {
    raw: built.raw,
    txid: built.txid,
    network: network,
    chosenWork: chosenWork,
    change: change > 0 ? { address: changeAddr, tx_pos: recs.length, value: change } : null,
    summary: {
      txid: built.txid,
      network: network,
      recipients: recs.map(function (r) { return { address: r.address, satoshis: r.satoshis } }),
      amount: amount,
      fee: fee,
      total: amount + fee,
      size: built.size,
      feeRate: Math.round((fee * 1000 / built.size) * 10) / 10, // sat/kB
      change: change,
      changeAddress: change > 0 ? changeAddr : '',
      inputs: chosenWork.length,
      fromAddresses: chosenWork.map(function (w) { return w.address }).filter(function (a, i, arr) { return arr.indexOf(a) === i })
    }
  }
}

/**
 * r5 (#36): Höchstbetrag für „Alles senden“ an EINEN Empfänger (kein Wechselgeld).
 * values = Beträge aller frei ausgebbaren Münzen, reserved = gesperrt (App-Zeitsperre).
 * Gebühr für ALLE Eingänge + 2 Byte Reserve je Eingang (Signaturen schwanken um 1–2 Byte),
 * damit die Prüfung nach dem Signieren sicher passt. Rest (wenige sats) geht an die Gebühr.
 */
function maxSendable (values, rate, reserved) {
  const all = (values || []).map(Number).filter(function (v) { return Number.isSafeInteger(v) && v > 0 })
  if (!all.length) return { sats: 0, fee: 0, inputs: 0 }
  const r = feeMod.normalizeRate(rate)
  // r6: sehr viele kleine Münzen → die Gebühr würde die Obergrenze (MAX_FEE_SATS) sprengen. Dann nur die größten Münzen nehmen,
  // die darunter bleiben (Rest bleibt im Wallet, `partial: true`). Münzen, die weniger wert sind als ihre eigene Gebühr, werden nicht mitgenommen.
  const vals = all.slice().sort(function (a, b) { return b - a })
  const marginal = Math.ceil(cfg.TX_INPUT_BYTES * r / 1000) + 2
  // Kleine feste Reserve (8 Byte), nicht 2 Byte je Eingang: die alte Reserve erzeugte
  // nach der BSV-Staubgrenze (55) ein Wechselgeld bei „Alles senden“. Der Rest muss
  // unter der Staubgrenze bleiben und der Gebühr zufallen.
  function feeFor (n) { return feeMod.feeForSize(feeMod.estimateSize(n, 1) + 8, r) }
  let n = vals.length
  while (n > 0 && vals[n - 1] <= marginal) n--
  while (n > 0) {
    try { feeFor(n); break } catch (e) { n -= Math.max(1, Math.floor(n / 50)) }
  }
  if (n <= 0) return { sats: 0, fee: 0, inputs: 0 }
  // feinjustieren: größtes n, dessen Gebühr noch unter der Obergrenze liegt
  while (n < vals.length && vals[n] > marginal) { try { feeFor(n + 1) } catch (e) { break } n++ }
  const used = vals.slice(0, n)
  const sum = used.reduce(function (a, b) { return a + b }, 0)
  const fee = feeFor(n)
  const partial = n < all.length
  let sats = sum - fee
  const res = Number(reserved) || 0
  if (res > 0) sats = Math.min(sats, sum - res - fee)
  if (sats < cfg.DUST_LIMIT_SATS) return { sats: 0, fee: fee, inputs: n, partial: partial }
  return { sats: sats, fee: fee, inputs: n, partial: partial }
}

/** Schritt 2: genau die vorbereitete TX senden und lokal merken (Saldo-nach-Senden-Fehler). */
async function broadcastPrepared(prep, opts) {
  let br
  try {
    br = await broadcastRaw(prep.raw, prep.network, prep.txid)
  } catch (e) {
    if (e && e.uncertain) {
      // r6 (Runde 2): Netz weg / Zeitüberschreitung / 502 / 429 → bis zu 3× prüfen, ob die TX angekommen ist; sonst Fehler mit txid
      await resolveUncertainBroadcast(prep.txid, prep.network, opts)
      br = { via: 'woc', txid: prep.txid, note: '' }
    } else throw e
  }
  if (br && br.txid && String(br.txid).toLowerCase() !== prep.txid) {
    throw new Error('Broadcast: Server meldet fremde txid – bitte im Explorer prüfen: ' + prep.txid)
  }
  recordSent(prep.txid, prep.raw, prep.network, prep.chosenWork, prep.change)
  return {
    txid: prep.txid,
    via: br.via || 'unknown',
    note: br.note || '',
    inputs: prep.chosenWork.length,
    fromAddresses: prep.summary.fromAddresses
  }
}

/** Bauen + sofort senden (nur noch intern/Tests – die UI nutzt prepare + confirm). */
async function send(opts) {
  return broadcastPrepared(await prepareSend(opts))
}

/**
 * Quell-Transaktion holen und PRÜFEN (txid, Betrag, Sperrskript passt zur eigenen Adresse).
 * Eigenes, noch unbestätigtes Wechselgeld kommt aus der lokalen Merkliste.
 */
async function loadSourceTx(id, address, network) {
  const hex = pending.pendingRawHex(id.txid) || await chain.rawTx(id.txid, network)
  const t = txhex.txFromVerifiedHex(hex, id.txid) // r20: erst Hash = txid, dann lesen (Schutz vor Speicher-Bombe)
  const out = t.outputs[id.vout]
  if (!out) throw new Error('Quell-TX: Ausgang fehlt')
  if (Number(out.satoshis) !== Number(id.value)) throw new Error('Quell-TX: Betrag passt nicht')
  const expect = new P2PKH().lock(address).toHex()
  if (out.lockingScript.toHex() !== expect) throw new Error('Quell-TX: Ausgang gehört nicht zur eigenen Adresse')
  return t
}

/** Nach erfolgreichem Broadcast: verbrauchte UTXOs + Wechselgeld lokal merken (Saldo-nach-Senden-Fehler). */
function recordSent(txid, raw, network, chosenWork, change) {
  const net = cfg.netKey(network)
  const byAddr = new Map()
  chosenWork.forEach(function (w) {
    const id = utxoId(w.u)
    if (!byAddr.has(w.address)) byAddr.set(w.address, [])
    byAddr.get(w.address).push(pending.outpoint(id.txid, id.vout))
  })
  if (change && change.address && !byAddr.has(change.address)) byAddr.set(change.address, [])
  byAddr.forEach(function (spent, address) {
    pending.recordPendingTx({
      txid: txid,
      rawHex: raw,
      network: net,
      address: address,
      spent: spent,
      change: (change && change.address === address) ? { tx_pos: change.tx_pos, value: change.value } : undefined
    })
  })
}

module.exports = { verifyBuiltTx, verifySignedInputs, classifyBroadcastReply, resolveUncertainBroadcast, txIsKnown, isUnclearNodeBroadcast, maxSendable, getBalance, listUtxos, send, prepareSend, broadcastPrepared, isValidAddress, normRecipients, wocBase, broadcastRaw, broadcastWoc, isAlreadyKnown, loadSourceTx, recordSent }
