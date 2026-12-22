const { contextBridge, ipcRenderer } = require('electron')

function call(channel, payload) {
  return ipcRenderer.invoke(channel, payload || {}).then(function (res) {
    if (!res || !res.ok) throw new Error((res && res.error) || 'IPC error')
    return res.result
  })
}

contextBridge.exposeInMainWorld('kallubi', {
  listWallets: function (network) { return call('wallets:list', { network: network }) },
  generateSeed: function (opts) { return call('wallets:generate', opts) },
  saveNewWallet: function (opts) { return call('wallets:saveNew', opts) },
  restoreWallet: function (opts) { return call('wallets:restore', opts) },
  importWif: function (opts) { return call('wallets:importWif', opts) },
  unlockWallet: function (opts) { return call('wallets:unlock', opts) },
  deleteWallet: function (opts) { return call('wallets:delete', opts) },
  revealMnemonic: function (opts) { return call('wallets:revealMnemonic', opts) },
  updateMeta: function (opts) { return call('wallets:updateMeta', opts) },
  scanHd: function (opts) { return call('wallets:scanHd', opts) },
  detectDerivation: function (opts) { return call('wallets:detect', opts) },
  scanMnemonic: function (opts) { return call('wallets:scan', opts) },
  logout: function () { return call('wallets:logout') },
  session: function () { return call('wallets:session') },
  receiveAddress: function () { return call('wallets:receive') },
  receiveCheck: function () { return call('wallets:receiveCheck') },
  getBalance: function (opts) { return call('chain:balance', opts) },
  lastBalance: function () { return call('chain:lastBalance') },
  prepareSend: function (opts) { return call('chain:prepareSend', opts) },
  confirmSend: function (opts) { return call('chain:confirmSend', opts) },
  cancelSend: function () { return call('chain:cancelSend') },
  history: function (opts) { return call('chain:history', opts) },
  price: function () { return call('chain:price') },
  locks: function () { return call('timelock:list') },
  createLock: function (opts) { return call('timelock:create', opts) },
  unlockLock: function (opts) { return call('timelock:unlock', opts) },
  lockEarly: function (opts) { return call('timelock:early', opts) },
  lockEarlyCancel: function (opts) { return call('timelock:earlyCancel', opts) },
  lockTopUp: function (opts) { return call('timelock:topup', opts) },
  lockedSats: function () { return call('timelock:lockedSats') },
  userdataLoad: function (opts) { return call('userdata:load', opts) },
  userdataSave: function (opts) { return call('userdata:save', opts) },
  userdataMigrate: function (opts) { return call('userdata:migrate', opts) },
  nodeStatus: function () { return call('node:status') },
  nodeSetSource: function (opts) { return call('node:setSource', opts) },
  // r6: Zwischenablage nur für öffentliche Texte (Adresse, txid). Seed/WIF/Schlüssel lehnt der Hauptprozess ab. Löscht nach 60 s.
  copy: function (text, kind) { return call('ui:copy', { text: text, kind: kind === 'txid' ? 'txid' : undefined }) },
  checkSeed: function (opts) { return call('wallets:checkSeed', opts) },
  scanAll: function (opts) { return call('wallets:scanAll', opts) },
  scanCancel: function () { return call('wallets:scanCancel') },
  pathTable: function () { return call('wallets:pathTable') },
  onScanProgress: function (fn) {
    ipcRenderer.removeAllListeners('scan:progress')
    ipcRenderer.on('scan:progress', function (_e, info) { fn(info) })
  },
  maxSend: function (opts) { return call('chain:maxSend', opts) },
  estimateFee: function (opts) { return call('chain:estimateFee', opts) },
  txDetail: function (opts) { return call('chain:txDetail', opts) },
  exportHistoryCsv: function (opts) { return call('history:exportCsv', opts) },
  validateAddress: function (opts) { return call('util:validateAddress', opts) },
  getSettings: function () { return call('settings:get') },
  setSettings: function (opts) { return call('settings:set', opts) },
  activity: function () { return call('ui:activity') },
  openExternal: function (url) { return call('ui:openExternal', { url: url }) },
  importFile: function () { return call('ui:importFile') },
  qrDataUrl: function (opts) { return call('ui:qr', opts) },
  decodeQr: function (opts) { return call('ui:decodeQr', opts) },
  changePassword: function (opts) { return call('wallets:changePassword', opts) },
  setZoom: function (opts) { return call('ui:zoom', opts) },
  about: function () { return call('app:about') },
  checkUpdate: function () { return call('app:checkUpdate') },
  exportEncrypted: function (opts) { return call('wallets:exportEncrypted', opts) },
  importEncrypted: function (opts) { return call('wallets:importEncrypted', opts) },
  swapConfig: function () { return call('swap:config') },
  swapQuote: function (opts) { return call('swap:quote', opts) },
  swapCreate: function (opts) { return call('swap:create', opts) },
  swapIsOwn: function (opts) { return call('swap:isOwn', opts) },
  swapStatus: function (opts) { return call('swap:status', opts) },
  swapPrepareDeposit: function (opts) { return call('swap:prepareDeposit', opts) },
  // Offline senden (Beta, Testnet): rohe QR-Texte hinein, fertige Ergebnisse heraus – der Hauptprozess prüft alles
  offlineStatus: function () { return call('offline:status') },
  offlineNet: function (net) { return call('offline:net', { net: net }) },
  offlineAcceptDisclaimer: function () { return call('offline:acceptDisclaimer') },
  offlineScan: function (purpose, text) { return call('offline:scan', { purpose: purpose, text: text }) },
  offlineScanReset: function (purpose) { return call('offline:scanReset', { purpose: purpose }) },
  offlinePair: function (token, name) { return call('offline:pair', { token: token, name: name }) },
  offlineRemove: function (id) { return call('offline:remove', { id: id }) },
  offlineReset: function () { return call('offline:reset', { confirm: true }) },
  offlineFunds: function (id) { return call('offline:funds', { id: id }) },
  offlineReceive: function (id) { return call('offline:receive', { id: id }) },
  offlinePrepare: function (id, to, sats, feeKb) { return call('offline:prepare', { id: id, to: to, sats: sats, feeKb: feeKb }) },
  offlineCancel: function (requestId, force) { return call('offline:cancel', { requestId: requestId, force: force === true }) },
  offlineSaveRequest: function (requestId) { return call('offline:saveRequest', { requestId: requestId }) },
  offlineCamera: function (on) { return call('offline:camera', { on: on === true }) },
  onLocked: function (fn) {
    ipcRenderer.on('session:locked', function () { fn() })
  }
})
