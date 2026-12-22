'use strict'
const NATIVE_LANGS = ['zh-Hans', 'es', 'pt-BR', 'ru', 'fr', 'ja', 'ko', 'tr', 'id', 'vi']
/**
 * r6: strenge Prüfung aller Eingaben vom Fenster (IPC). Der Hauptprozess vertraut dem Renderer nicht:
 * falscher Typ / zu lang / unbekannter Wert → Fehler 'IPC_INVALID' (nichts wird ausgeführt).
 */
function bad(name) { const e = new Error('IPC_INVALID'); e.field = name; return e }

const V = {
  obj: function (p) { if (p == null) return {}; if (typeof p !== 'object' || Array.isArray(p)) throw bad('payload'); return p },
  str: function (v, max, name, opts) {
    if (v == null || v === '') { if (opts && opts.required) throw bad(name); return '' }
    if (typeof v !== 'string' || v.length > (max || 200)) throw bad(name)
    return v
  },
  id: function (v) { if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(v)) throw bad('id'); return v },
  network: function (v) { if (v == null || v === '') return 'main'; if (v !== 'main' && v !== 'test') throw bad('network'); return v },
  int: function (v, min, max, name) {
    const n = Number(v)
    if (v == null || typeof v === 'boolean' || !Number.isSafeInteger(n) || n < min || n > max) throw bad(name)
    return n
  },
  optInt: function (v, min, max, name) { return v == null || v === '' ? undefined : V.int(v, min, max, name) },
  bool: function (v) { return v === true },
  lang: function (v) { return v === 'en' ? 'en' : (NATIVE_LANGS.indexOf(v) >= 0 ? v : 'de') }, // i18n-105: + 10 languages
  hex: function (v, len, name) { if (typeof v !== 'string' || !new RegExp('^[0-9a-f]{' + len + '}$', 'i').test(v)) throw bad(name || 'hex'); return v.toLowerCase() },
  hex64: function (v, name) { if (typeof v !== 'string' || !/^[0-9a-f]{64}$/i.test(v)) throw bad(name || 'txid'); return v.toLowerCase() },
  fee: function (v) {
    if (v == null || v === '') return undefined
    if (typeof v === 'number') { if (!Number.isFinite(v)) throw bad('feeRate'); return v }
    if (typeof v === 'string' && v.length <= 12) return v
    throw bad('feeRate')
  },
  recipients: function (v) {
    if (!Array.isArray(v) || v.length < 1 || v.length > 20) throw bad('recipients')
    return v.map(function (r) {
      if (!r || typeof r !== 'object') throw bad('recipients')
      const a = V.str(r.address, 120, 'address', { required: true })
      const s = Number(r.satoshis)
      if (!Number.isSafeInteger(s) || s <= 0 || s > 21e14) throw bad('satoshis')
      return { address: a.trim(), satoshis: s }
    })
  },
  url: function (v) { return V.str(v, 500, 'url', { required: true }) }
}

module.exports = { V, bad }
