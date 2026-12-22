'use strict'
/**
 * r8 (Runde 4): Wechselgeld-Adressen aus dem Seed (wie ElectrumSV: Wechselgeld-Kette …/1/i).
 *
 * Jede ausgehende Transaktion schickt ihr Wechselgeld an eine FRISCHE, nie benutzte Adresse der Wechselgeld-Kette desselben
 * HD-Kontos, aus dem die Wallet auch empfängt (m/44'/0'/0'/0/i → Wechselgeld m/44'/0'/0'/1/i; Rock m/0'/0/i → m/0'/1/i; …).
 *
 * Regeln (identisch zu Android src/services/hdChange.ts – gleiche Testvektoren):
 *  1. HD-fähig = Wallet hat einen Seed UND ihr Pfad ist …/<Konto>/<0|1>/<Index> (nicht kallubi/WIF/Einzel-/gehärtete Pfade).
 *     Alle anderen Wallets (Einzelschlüssel/WIF, Kallubi-Original, Einzel-Pfade) behalten Wechselgeld an der Sendeadresse – bewusst, dokumentiert.
 *  2. Nächster Index = max(gespeicherter Zähler, höchster BENUTZTER Index auf der Kette + 1, höchster lokal gemerkter Index + 1).
 *     Die Kette (Adress-Verlauf) ist die Wahrheit: ein fehlender/zurückgesetzter Zähler kann nie zu Wiederverwendung führen.
 *  3. Vor der Verwendung wird die gewählte Adresse noch einmal einzeln auf „nie benutzt“ geprüft (sonst nächster Index).
 *  4. Der Zähler wird nur ERHÖHT (nie gesenkt), nach einem Senden, das angekommen sein KÖNNTE (angenommen ODER unklar). Klar abgelehnt = kein Vorrücken.
 *  5. Beim Wiederherstellen findet die Gap-Suche (beide Ketten) alle benutzten Wechselgeld-Adressen → der Zähler ergibt sich aus der Kette.
 *  6. Die signierte TX wird vor dem Senden aus den Bytes neu gelesen; der Wechselgeld-Ausgang muss an die SEPARAT neu aus dem Seed
 *     abgeleitete Adresse gehen und darf nicht an einen Empfänger gehen.
 */
const scan = require('./wallet-scan.cjs')
const cfg = require('./wallet-config.cjs')

/** Obergrenze der Wechselgeld-Kette (so tief sucht der Scan; danach: klarer Fehler statt Wiederverwendung). */
const MAX_CHANGE_INDEX = cfg.MAX_SCAN_ADDRESSES

function bad (code, msg) { const e = new Error(msg || code); e.code = code; return e }

/** Konto-Basis (ohne /Kette/Index) aus einem Wallet-Pfad, sonst null. */
function hdBase (p) { return scan.accountBaseFromPath(p) }

function changePath (base, i) { return base + '/1/' + i }

/** Wechselgeld-Basis einer entsperrten Sitzung (null = Wechselgeld bleibt an der Sendeadresse). */
function changeBaseFor (session) {
  if (!session || !session.mnemonic) return null
  const mode = session.derivationMode
  if (mode === 'kallubi' || mode === 'wif') return null
  return hdBase(session.derivationPath)
}

/** Nächster Index (rein): Zähler, Kette und lokale Merkliste – das Maximum gewinnt. usedMax/pendingMax = -1, wenn nichts. */
function nextIndex (persisted, usedMax, pendingMax) {
  const p = Number.isSafeInteger(persisted) && persisted > 0 ? persisted : 0
  const u = Number.isSafeInteger(usedMax) ? usedMax + 1 : 0
  const q = Number.isSafeInteger(pendingMax) ? pendingMax + 1 : 0
  return Math.max(p, u, q, 0)
}

/** Höchster benutzter Index der Wechselgeld-Kette aus Scan-Treffern (scanChain-Format). -1 = keiner. */
function usedMaxFromHits (hits, base) {
  let m = -1
  ;(hits || []).forEach(function (h) {
    if (!h || h.chain !== 1) return
    if (typeof h.path !== 'string' || h.path.indexOf(base + '/1/') !== 0) return
    if (Number.isInteger(h.index) && h.index > m) m = h.index
  })
  return m
}

/**
 * Frische Wechselgeld-Adresse wählen.
 *  addrOf(path) → Adresse; isUsed(addresses[]) → Promise<Map(address → Anzahl TX)>; hasPending(address) → bool
 *  usedMax: bereits bekannter höchster benutzter Index (aus dem Guthaben-Scan), sonst wird gescannt.
 * Wirft bei Netzfehlern (nie raten) und wenn die Kette erschöpft ist.
 */
async function pickFresh (o) {
  const base = o.base
  const gap = o.gap || cfg.GAP_LIMIT_CHANGE
  let usedMax = o.usedMax
  if (!Number.isInteger(usedMax)) {
    const hits = await scan.scanChain(o.addrOf, base, 1, gap, o.isUsed, MAX_CHANGE_INDEX)
    usedMax = usedMaxFromHits(hits, base)
  }
  const persisted = Number.isSafeInteger(o.persisted) ? o.persisted : 0
  let pendingMax = -1
  if (typeof o.hasPending === 'function') {
    const top = Math.min(MAX_CHANGE_INDEX, Math.max(persisted, usedMax + 1) + gap)
    for (let i = 0; i < top; i++) if (o.hasPending(o.addrOf(changePath(base, i)))) pendingMax = i
  }
  let idx = nextIndex(persisted, usedMax, pendingMax)
  for (let tries = 0; tries < 25; tries++, idx++) {
    if (idx >= MAX_CHANGE_INDEX) throw bad('CHANGE_EXHAUSTED', 'Wechselgeld-Adressen aufgebraucht (' + MAX_CHANGE_INDEX + ')')
    const path = changePath(base, idx)
    const address = o.addrOf(path)
    const used = await o.isUsed([address])
    const c = used.get(address)
    if (c == null) throw bad('CHANGE_UNKNOWN', 'Verlauf der Wechselgeld-Adresse unbekannt')
    if (c === 0) return { index: idx, path: path, address: address, usedMax: usedMax }
  }
  throw bad('CHANGE_EXHAUSTED', 'Keine unbenutzte Wechselgeld-Adresse gefunden')
}

/**
 * Prüfung der FERTIGEN Transaktion (aus den Bytes). Adresse wird von `rederive(path)` geliefert – ein ANDERER Rechenweg als beim Bauen
 * (voller Pfad aus dem Seed statt Zwischenspeicher). Der Wechselgeld-Ausgang ist der letzte, steht an der erwarteten Stelle,
 * geht an genau diese Adresse und mit genau diesem Betrag und NICHT an einen Empfänger.
 */
function verifyChangeOutput (rawHex, o) {
  const { Transaction, P2PKH } = require('@bsv/sdk')
  let tx
  try { tx = require('./wallet-txhex.cjs').txFromCheckedHex(rawHex) } catch (e) { throw bad('CHANGE_VERIFY', 'Gebaute Transaktion unlesbar – Senden abgebrochen') }
  const mine = o.rederive(o.path)
  if (typeof mine !== 'string' || mine !== o.address) throw bad('CHANGE_VERIFY', 'Wechselgeld-Adresse stimmt nicht mit der Neuableitung aus dem Seed überein – Senden abgebrochen')
  const scriptHex = new P2PKH().lock(mine).toHex()
  const n = o.recipientCount
  if (o.changeSats > 0) {
    if (tx.outputs.length !== n + 1) throw bad('CHANGE_VERIFY', 'Wechselgeld-Ausgang fehlt – Senden abgebrochen')
    const c = tx.outputs[n]
    if (c.lockingScript.toHex() !== scriptHex || Number(c.satoshis) !== o.changeSats) throw bad('CHANGE_VERIFY', 'Wechselgeld geht nicht an die eigene Wechselgeld-Adresse – Senden abgebrochen')
  } else if (tx.outputs.length !== n) {
    throw bad('CHANGE_VERIFY', 'Unerwarteter Zusatz-Ausgang – Senden abgebrochen')
  }
  for (let i = 0; i < n; i++) {
    if (tx.outputs[i].lockingScript.toHex() === scriptHex) throw bad('CHANGE_VERIFY', 'Ein Empfänger ist die eigene Wechselgeld-Adresse – Senden abgebrochen')
  }
  return true
}


/* ------------------------------------------------------------------------------------------------------------------ */
/* Anbindung an Sitzung + verschlüsselte Nutzerdaten (Abhängigkeiten werden übergeben → ohne Electron testbar)           */
/* deps: { userdata, isUsed(addresses, net), hasPending(address, net), addrDeriver(mnemonic, passphrase, net) → addrOf(path),   */
/*         rederive(mnemonic, passphrase, path, net) → Adresse (UNABHÄNGIGER Rechenweg, z. B. wallet-derive.cjs) }          */
/* ------------------------------------------------------------------------------------------------------------------ */

function netOf (session) { return session && session.network === 'test' ? 'test' : 'main' }

/** { base, net, addrOf, chainId } oder null (Wallet ohne HD-Wechselgeld-Kette). chainId = Adresse von …/1/0 (öffentlich). */
function chainCtx (session, deps) {
  const base = changeBaseFor(session)
  if (!base) return null
  const net = netOf(session)
  const addrOf = deps.addrDeriver(session.mnemonic, session.passphrase || '', net)
  return { base: base, net: net, addrOf: addrOf, chainId: addrOf(changePath(base, 0)) }
}

/** Gespeicherter Zähler (Speicher ∪ Datei). strict: Lesefehler der verschlüsselten Datei wirft (nichts senden); sonst zählt nur der Speicher. */
function persistedNext (session, ctx, deps, strict) {
  const mem = (session.changeNext && session.changeNext[ctx.chainId]) || 0
  let file = 0
  try { file = Number(deps.userdata.getChange(session)[ctx.chainId]) || 0 } catch (e) { if (strict) throw bad('CHANGE_STATE_IO', 'Wechselgeld-Zähler nicht lesbar – Senden abgebrochen') }
  return Math.max(mem, file)
}

/** Zähler erhöhen (nie senken): erst im Speicher (klappt immer), dann verschlüsselt auf die Platte. Plattenfehler stoppen nichts – die Kette ist die Wahrheit. */
function bump (session, ctx, next, deps) {
  if (!Number.isSafeInteger(next) || next <= 0) return 0
  session.changeNext = session.changeNext || {}
  session.changeNext[ctx.chainId] = Math.max(session.changeNext[ctx.chainId] || 0, next)
  try { deps.userdata.bumpChange(session, ctx.chainId, next) } catch (e) { /* Speicher gilt weiter; beim nächsten Entsperren findet die Kette alles */ }
  return session.changeNext[ctx.chainId]
}

/**
 * Für prepareSend: frische Wechselgeld-Adresse wählen. funds = Ergebnis von sweep.fundsForSession (mit funds.change.usedMax).
 * → null (kein HD: Wechselgeld bleibt an der Sendeadresse) oder { change: {address,path,index}, rederive } für core.prepareSend.
 */
async function chooseChange (session, funds, deps) {
  const ctx = chainCtx(session, deps)
  if (!ctx) return null
  if (!funds || !funds.change || funds.change.base !== ctx.base) throw bad('CHANGE_UNKNOWN', 'Wechselgeld-Kette nicht geprüft – Senden abgebrochen')
  const persisted = persistedNext(session, ctx, deps, true)
  const fresh = await pickFresh({
    addrOf: ctx.addrOf,
    base: ctx.base,
    persisted: persisted,
    usedMax: funds.change.usedMax,
    isUsed: function (a) { return deps.isUsed(a, ctx.net) },
    hasPending: function (a) { return deps.hasPending(a, ctx.net) }
  })
  const mn = session.mnemonic; const pp = session.passphrase || ''
  return {
    change: { address: fresh.address, path: fresh.path, index: fresh.index },
    rederive: function (p) { return deps.rederive(mn, pp, p, ctx.net) }
  }
}

/** Nach einem Senden, das angekommen sein KÖNNTE (angenommen ODER unklar): Zähler hinter die benutzte Adresse setzen. */
function noteMaybeBroadcast (session, prep, deps) {
  if (!session || !prep || !prep.changeInfo || !prep.summary || !(Number(prep.summary.change) > 0)) return 0
  const ctx = chainCtx(session, deps)
  if (!ctx) return 0
  return bump(session, ctx, prep.changeInfo.index + 1, deps)
}

/** Fehlertext eines gescheiterten Sendens → KÖNNTE die TX im Netz sein? Nur eine KLARE Ablehnung („Broadcast fehlgeschlagen: …“) heißt: nein. */
function mayHaveBeenBroadcast (msg) { return !/^Broadcast fehlgeschlagen/.test(String(msg || '')) }

/** Alle eigenen Wechselgeld-Adressen 0…Zähler-1 (ohne Netz) – für Verlauf/Anzeige. */
function ownChangeAddresses (session, deps) {
  const ctx = chainCtx(session, deps)
  if (!ctx) return []
  const n = Math.min(persistedNext(session, ctx, deps, false), MAX_CHANGE_INDEX)
  const out = []
  for (let i = 0; i < n; i++) out.push(ctx.addrOf(changePath(ctx.base, i)))
  return out
}

module.exports = { mayHaveBeenBroadcast, chainCtx, persistedNext, bump, chooseChange, noteMaybeBroadcast, ownChangeAddresses, MAX_CHANGE_INDEX, hdBase, changePath, changeBaseFor, nextIndex, usedMaxFromHits, pickFresh, verifyChangeOutput }
