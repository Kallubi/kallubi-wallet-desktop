// SPDX-License-Identifier: Apache-2.0
// Kallubi Sign offline protocol – generated bundle. Do not edit; rebuild with scripts/build-offline-bundle.mjs in kallubi-sign.
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod3) => __copyProps(__defProp({}, "__esModule", { value: true }), mod3);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/offline/index.ts
var index_exports = {};
__export(index_exports, {
  ABSURD_FEE_FACTOR: () => ABSURD_FEE_FACTOR,
  ACCOUNT_GAP: () => ACCOUNT_GAP,
  ACCOUNT_KEY_VERSION: () => ACCOUNT_KEY_VERSION,
  BETA_MAX_FEE_SATS: () => BETA_MAX_FEE_SATS,
  BETA_MAX_SEND_SATS: () => BETA_MAX_SEND_SATS,
  CHANGE_DUST: () => CHANGE_DUST,
  CHANGE_FAR_GAP: () => CHANGE_FAR_GAP,
  CHANGE_OUTPUT_BYTES: () => CHANGE_OUTPUT_BYTES,
  DEFAULT_CHUNK_BYTES: () => DEFAULT_CHUNK_BYTES,
  DEFAULT_FEE_RATE: () => DEFAULT_FEE_RATE,
  DUST_LIMIT_SATS: () => DUST_LIMIT_SATS,
  FRAME_VERSION: () => FRAME_VERSION,
  FrameAssembler: () => FrameAssembler,
  HIGH_FEE_FACTOR: () => HIGH_FEE_FACTOR,
  KsError: () => KsError,
  MAINNET_ENABLED: () => MAINNET_ENABLED,
  MAINNET_MAX_FEE_SATS: () => MAINNET_MAX_FEE_SATS,
  MAINNET_MAX_SEND_SATS: () => MAINNET_MAX_SEND_SATS,
  MAX_ACCOUNT_INDEX: () => MAX_ACCOUNT_INDEX,
  MAX_DONE: () => MAX_DONE,
  MAX_FRAMES: () => MAX_FRAMES,
  MAX_MESSAGE_BYTES: () => MAX_MESSAGE_BYTES,
  MAX_PENDING: () => MAX_PENDING,
  MAX_PREV_TX_BYTES: () => MAX_PREV_TX_BYTES,
  MAX_QR_INPUTS: () => MAX_QR_INPUTS,
  MAX_QR_TX_BYTES: () => MAX_QR_TX_BYTES,
  MAX_SET_ADDRESSES: () => MAX_SET_ADDRESSES,
  MAX_SIGNERS: () => MAX_SIGNERS,
  MIN_FEE_SATS: () => MIN_FEE_SATS,
  MSG_VERSION: () => MSG_VERSION,
  NORMAL_FEE_SAT_PER_KB: () => NORMAL_FEE_SAT_PER_KB,
  OFFLINE_NETWORKS: () => OFFLINE_NETWORKS,
  ONE_SAT: () => ONE_SAT,
  OfflineController: () => OfflineController,
  POLICY_FEE_MARGIN_PCT: () => POLICY_FEE_MARGIN_PCT,
  POLICY_FEE_SAT_PER_KB: () => POLICY_FEE_SAT_PER_KB,
  REPLAY_WINDOW: () => REPLAY_WINDOW,
  REQUEST_TTL_MS: () => REQUEST_TTL_MS,
  ReplayLog: () => ReplayLog,
  STORE_KEY: () => STORE_KEY,
  TYPE_ACCOUNT_KEY: () => TYPE_ACCOUNT_KEY,
  TYPE_ADDRESS_SET: () => TYPE_ADDRESS_SET,
  TYPE_REQUEST: () => TYPE_REQUEST,
  TYPE_RESPONSE: () => TYPE_RESPONSE,
  WIRE_REQUEST_V2: () => WIRE_REQUEST_V2,
  accountFingerprint: () => accountFingerprint,
  accountPkh: () => accountPkh,
  addressFromPubKeyHash: () => addressFromPubKeyHash,
  applyScriptSigs: () => applyScriptSigs,
  assertNetworkAllowed: () => assertNetworkAllowed,
  assertPublicAccountKey: () => assertPublicAccountKey,
  assertRequestMatchesIntent: () => assertRequestMatchesIntent,
  base45Decode: () => base45Decode,
  base45Encode: () => base45Encode,
  buildOfflineRequest: () => buildOfflineRequest,
  bytesEqual: () => bytesEqual,
  bytesToHex: () => bytesToHex,
  completePayment: () => completePayment,
  computeDeviceId: () => computeDeviceId,
  concat: () => concat,
  crc32: () => crc32,
  decodeMessage: () => decodeMessage,
  describeSet: () => describeSet,
  encodeAccountKey: () => encodeAccountKey,
  encodeAddressSet: () => encodeAddressSet,
  encodeRequest: () => encodeRequest,
  encodeResponse: () => encodeResponse,
  estimateSize: () => estimateSize,
  expandAccount: () => expandAccount,
  fingerprintWords: () => fingerprintWords,
  hash160: () => hash1602,
  hash160Of: () => hash160Of,
  hexToBytes: () => hexToBytes5,
  highFeeWarnSats: () => highFeeWarnSats,
  isOfflineNetwork: () => isOfflineNetwork,
  limitsFor: () => limitsFor,
  maxReasonableFeeSats: () => maxReasonableFeeSats,
  netAddressFromPkh: () => netAddressFromPkh,
  netScriptFromAddress: () => netScriptFromAddress,
  normalFeeSats: () => normalFeeSats,
  ownSetForRequest: () => ownSetForRequest,
  ownSetFrom: () => ownSetFrom,
  p2pkhScript: () => p2pkhScript,
  parseFrame: () => parseFrame,
  parseP2pkh: () => parseP2pkh,
  parseP2pkhScriptSig: () => parseP2pkhScriptSig,
  parsePairing: () => parsePairing,
  parseTx: () => parseTx,
  paymentFingerprint: () => paymentFingerprint,
  pickChangeIndex: () => pickChangeIndex,
  preparePayment: () => preparePayment,
  randomBytes: () => randomBytes5,
  reviewOfflineRequest: () => reviewOfflineRequest,
  serializeTx: () => serializeTx,
  setFingerprint: () => setFingerprint,
  signOfflineRequest: () => signOfflineRequest,
  splitIntoFrames: () => splitIntoFrames,
  txidOf: () => txidOf,
  unreturnedChangeSats: () => unreturnedChangeSats,
  verifyOfflineResponse: () => verifyOfflineResponse,
  verifyPrevout: () => verifyPrevout
});
module.exports = __toCommonJS(index_exports);

// src/errors.ts
var KsError = class extends Error {
  constructor(code, message) {
    super(message);
    __publicField(this, "code");
    this.name = "KsError";
    this.code = code;
  }
};

// src/offline/base45.ts
var ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
var LOOKUP = {};
for (let i = 0; i < ALPHABET.length; i++) LOOKUP[ALPHABET.charAt(i)] = i;
function base45Encode(data) {
  let out = "";
  for (let i = 0; i < data.length; i += 2) {
    if (i + 1 < data.length) {
      const n = data[i] * 256 + data[i + 1];
      out += ALPHABET.charAt(n % 45) + ALPHABET.charAt(Math.floor(n / 45) % 45) + ALPHABET.charAt(Math.floor(n / 2025));
    } else {
      const n = data[i];
      out += ALPHABET.charAt(n % 45) + ALPHABET.charAt(Math.floor(n / 45));
    }
  }
  return out;
}
function base45Decode(text, maxChars = 1e5) {
  if (typeof text !== "string") throw new KsError("BAD_QR", "QR text expected");
  if (text.length > maxChars) throw new KsError("TOO_LARGE", "QR text too large");
  const rem = text.length % 3;
  if (rem === 1) throw new KsError("BAD_QR", "QR text has an invalid length");
  const vals = [];
  for (let i = 0; i < text.length; i++) {
    const v = LOOKUP[text.charAt(i)];
    if (v === void 0) throw new KsError("BAD_QR", "QR text contains a character outside the QR alphabet");
    vals.push(v);
  }
  const out = [];
  for (let i = 0; i < vals.length; i += 3) {
    if (i + 2 < vals.length) {
      const n = vals[i] + vals[i + 1] * 45 + vals[i + 2] * 2025;
      if (n > 65535) throw new KsError("BAD_QR", "QR text is corrupted");
      out.push(n >> 8, n & 255);
    } else {
      const n = vals[i] + vals[i + 1] * 45;
      if (n > 255) throw new KsError("BAD_QR", "QR text is corrupted");
      out.push(n);
    }
  }
  return Uint8Array.from(out);
}

// node_modules/@noble/hashes/_u64.js
var fromNumH = (n) => n / 2 ** 32 | 0;
var fromNumL = (n) => n >>> 0;
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? `"${title}" ` : "";
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function ahash(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new TypeError("expected hash wrapped by utils.createHasher");
  anumber(h.outputLen);
  anumber(h.blockLen);
  if (h.outputLen < 1 || h.blockLen < 1)
    throw new Error("hash blockLen / outputLen must be >= 1");
}
var aobject = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
};
var aopts = (value, label) => {
  aobject(value, label);
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null)
    throw new TypeError(`"${label}" expected plain object`);
  if (Object.hasOwn(value, "__proto__"))
    throw new TypeError(`"${label}.__proto__" is not allowed`);
};
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function rotl(word, shift) {
  return word << shift | word >>> 32 - shift >>> 0;
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += hexes[bytes[i]];
  }
  return hex;
}
function asciiToBase16(ch) {
  return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
}
function hexToBytes(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  if (hasHexBuiltin) {
    try {
      return Uint8Array.fromHex(hex);
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new RangeError(error.message);
      throw error;
    }
  }
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new RangeError("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex.charCodeAt(hi));
    const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex[hi] + hex[hi + 1];
      throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function concatBytes(...arrays) {
  let sum = 0;
  for (let i = 0; i < arrays.length; i++) {
    const a = arrays[i];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0; i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
function checkOpts(defaults, opts, title = "opts") {
  aopts(defaults, "defaults");
  if (opts !== void 0)
    aopts(opts, title);
  const merged = Object.assign(/* @__PURE__ */ Object.create(null), defaults, opts);
  return merged;
}
function createHasher(hashCons, info = {}) {
  if (typeof hashCons !== "function")
    throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
  info = checkOpts({}, info, "info");
  const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function randomBytes(bytesLength = 32) {
  anumber(bytesLength, "bytesLength");
  const cr = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  if (bytesLength > 65536)
    throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
  return cr.getRandomValues(new Uint8Array(bytesLength));
}
var oidNist = (suffix) => ({
  // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
  // Larger suffix values would need base-128 OID encoding and a different length byte.
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/@noble/hashes/_md.js
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class {
  constructor(blockLen, outputLen, padOffset, isLE) {
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "padOffset");
    __publicField(this, "isLE");
    // For partial updates less than block size
    __publicField(this, "buffer");
    __publicField(this, "view");
    __publicField(this, "finished", false);
    __publicField(this, "length", 0);
    __publicField(this, "pos", 0);
    __publicField(this, "destroyed", false);
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const oview = out === buffer ? view : createView(out);
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA2_32B = class extends HashMD {
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    // We cannot use array here since array allows indexing by variable
    // which means optimizer/compiler cannot use registers.
    // Numeric initializers matter: starting the fields as `undefined` changes
    // V8's field representation and makes sha256 3x slower (measured).
    __publicField(this, "A", 0);
    __publicField(this, "B", 0);
    __publicField(this, "C", 0);
    __publicField(this, "D", 0);
    __publicField(this, "E", 0);
    __publicField(this, "F", 0);
    __publicField(this, "G", 0);
    __publicField(this, "H", 0);
    this.A = IV[0] | 0;
    this.B = IV[1] | 0;
    this.C = IV[2] | 0;
    this.D = IV[3] | 0;
    this.E = IV[4] | 0;
    this.F = IV[5] | 0;
    this.G = IV[6] | 0;
    this.H = IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var _SHA256 = class extends SHA2_32B {
  constructor() {
    super(32, SHA256_IV);
  }
};
var sha256 = /* @__PURE__ */ createHasher(
  () => new _SHA256(),
  /* @__PURE__ */ oidNist(1)
);

// src/bytes.ts
var HEX_RE = /^(?:[0-9a-fA-F]{2})*$/;
function hexDecode(value, what, maxBytes = 1e6) {
  if (typeof value !== "string") throw new KsError("BAD_HEX", `${what}: expected a hex string`);
  if (value.length > maxBytes * 2) throw new KsError("TOO_LARGE", `${what}: too large`);
  if (!HEX_RE.test(value)) throw new KsError("BAD_HEX", `${what}: not valid hex`);
  return hexToBytes(value);
}
function hexDecodeFixed(value, what, length) {
  const out = hexDecode(value, what, length);
  if (out.length !== length) throw new KsError("BAD_HEX", `${what}: expected ${length} bytes`);
  return out;
}
function concat(...parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}
function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
function reversed(bytes) {
  return Uint8Array.from(bytes).reverse();
}
var Reader = class {
  constructor(buf) {
    __publicField(this, "buf", buf);
    __publicField(this, "pos", 0);
  }
  get remaining() {
    return this.buf.length - this.pos;
  }
  bytes(n) {
    if (!Number.isSafeInteger(n) || n < 0 || n > this.remaining) {
      throw new KsError("TRUNCATED", "transaction data is truncated or malformed");
    }
    const out = this.buf.slice(this.pos, this.pos + n);
    this.pos += n;
    return out;
  }
  u32() {
    const b = this.bytes(4);
    return ((b[0] ?? 0) | (b[1] ?? 0) << 8 | (b[2] ?? 0) << 16 | (b[3] ?? 0) << 24) >>> 0;
  }
  u64() {
    const b = this.bytes(8);
    let v = 0n;
    for (let i = 7; i >= 0; i--) v = v << 8n | BigInt(b[i] ?? 0);
    return v;
  }
  varint() {
    const first = this.bytes(1)[0] ?? 0;
    if (first < 253) return first;
    if (first === 253) {
      const b = this.bytes(2);
      const v2 = (b[0] ?? 0) | (b[1] ?? 0) << 8;
      if (v2 < 253) throw new KsError("NON_CANONICAL", "non-canonical varint");
      return v2;
    }
    if (first === 254) {
      const v2 = this.u32();
      if (v2 < 65536) throw new KsError("NON_CANONICAL", "non-canonical varint");
      return v2;
    }
    const v = this.u64();
    if (v < 0x100000000n || v > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new KsError("NON_CANONICAL", "non-canonical or oversized varint");
    }
    return Number(v);
  }
};
function u32le(n) {
  const out = new Uint8Array(4);
  out[0] = n & 255;
  out[1] = n >>> 8 & 255;
  out[2] = n >>> 16 & 255;
  out[3] = n >>> 24 & 255;
  return out;
}
function u64le(value) {
  if (value < 0n || value > 0xffffffffffffffffn) throw new KsError("RANGE", "amount out of range");
  const out = new Uint8Array(8);
  let v = value;
  for (let i = 0; i < 8; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}
function varintBytes(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new KsError("RANGE", "invalid length");
  if (n < 253) return Uint8Array.of(n);
  if (n <= 65535) return Uint8Array.of(253, n & 255, n >>> 8);
  if (n <= 4294967295) return concat(Uint8Array.of(254), u32le(n));
  return concat(Uint8Array.of(255), u64le(BigInt(n)));
}

// src/offline/frames.ts
var FRAME_VERSION = 1;
var DEFAULT_CHUNK_BYTES = 140;
var MAX_FRAMES = 400;
var MAX_MESSAGE_BYTES = 64 * 1024;
var HEADER = 11;
var CRC_LEN = 4;
var crcTable = null;
function crc32(data) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 4294967295;
  for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function u32be(n) {
  return Uint8Array.of(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255);
}
function splitIntoFrames(message, chunkBytes = DEFAULT_CHUNK_BYTES) {
  if (message.length < 1 || message.length > MAX_MESSAGE_BYTES) throw new KsError("TOO_LARGE", "message size out of range");
  if (!Number.isInteger(chunkBytes) || chunkBytes < 16 || chunkBytes > 400) throw new KsError("RANGE", "chunk size out of range");
  const total = Math.ceil(message.length / chunkBytes);
  if (total > MAX_FRAMES) throw new KsError("TOO_LARGE", "message needs too many QR frames");
  const session = sha256(message).slice(0, 4);
  const frames = [];
  for (let i = 0; i < total; i++) {
    const payload = message.slice(i * chunkBytes, (i + 1) * chunkBytes);
    const head = concat(Uint8Array.of(75, 70, FRAME_VERSION), session, Uint8Array.of(i >> 8, i & 255, total >> 8, total & 255));
    const body = concat(head, payload);
    frames.push(base45Encode(concat(body, u32be(crc32(body)))));
  }
  return frames;
}
function parseFrame(text) {
  const raw = base45Decode(text, 2 * (HEADER + CRC_LEN + 400) + 8);
  if (raw.length < HEADER + CRC_LEN + 1) throw new KsError("BAD_QR", "QR frame too short");
  const body = raw.slice(0, raw.length - CRC_LEN);
  const want = raw[raw.length - 4] * 16777216 + (raw[raw.length - 3] << 16) + (raw[raw.length - 2] << 8) + raw[raw.length - 1];
  if (crc32(body) !== want >>> 0) throw new KsError("BAD_CHECKSUM", "QR frame checksum failed (misread? scan again)");
  if (body[0] !== 75 || body[1] !== 70) throw new KsError("BAD_QR", "this QR code is not a Kallubi Sign frame");
  if (body[2] !== FRAME_VERSION) throw new KsError("BAD_VERSION", "unsupported QR frame version");
  const index = body[7] << 8 | body[8];
  const total = body[9] << 8 | body[10];
  if (total < 1 || total > MAX_FRAMES || index >= total) throw new KsError("BAD_QR", "QR frame index out of range");
  return { session: bytesToHex(body.slice(3, 7)), index, total, payload: body.slice(HEADER) };
}
var FrameAssembler = class {
  constructor() {
    __publicField(this, "session", null);
    __publicField(this, "total", 0);
    __publicField(this, "chunk", 0);
    __publicField(this, "parts", /* @__PURE__ */ new Map());
    __publicField(this, "done", null);
  }
  reset() {
    this.session = null;
    this.total = 0;
    this.chunk = 0;
    this.parts.clear();
    this.done = null;
  }
  state() {
    const missing = [];
    for (let i = 0; i < this.total; i++) if (!this.parts.has(i)) missing.push(i);
    return { session: this.session, total: this.total, received: this.parts.size, missing, complete: this.done !== null };
  }
  add(text) {
    const f = parseFrame(text);
    if (this.done) {
      if (f.session !== this.session) throw new KsError("WRONG_SESSION", "this QR frame belongs to a different message");
      return this.state();
    }
    if (this.session === null) {
      this.session = f.session;
      this.total = f.total;
    } else if (f.session !== this.session) {
      throw new KsError("WRONG_SESSION", "this QR frame belongs to a different message");
    } else if (f.total !== this.total) {
      throw new KsError("BAD_QR", "QR frames disagree about the message size");
    }
    const isLast = f.index === this.total - 1;
    if (!isLast) {
      if (this.chunk === 0) this.chunk = f.payload.length;
      else if (f.payload.length !== this.chunk) throw new KsError("BAD_QR", "QR frame has an inconsistent size");
    }
    const prev = this.parts.get(f.index);
    if (prev) {
      if (prev.length !== f.payload.length || bytesToHex(prev) !== bytesToHex(f.payload)) {
        throw new KsError("BAD_QR", "conflicting QR frame for the same position");
      }
      return this.state();
    }
    this.parts.set(f.index, f.payload);
    if (this.parts.size === this.total) this.finish();
    return this.state();
  }
  finish() {
    const chunks = [];
    let size = 0;
    for (let i = 0; i < this.total; i++) {
      const p = this.parts.get(i);
      if (!p) throw new KsError("BAD_QR", "internal: missing frame");
      chunks.push(p);
      size += p.length;
    }
    if (size > MAX_MESSAGE_BYTES) throw new KsError("TOO_LARGE", "assembled message too large");
    const first = chunks[0];
    const last = chunks[chunks.length - 1];
    if (this.total > 1 && last.length > first.length) throw new KsError("BAD_QR", "QR frames have inconsistent sizes");
    const message = concat(...chunks);
    if (bytesToHex(sha256(message).slice(0, 4)) !== this.session) {
      this.reset();
      throw new KsError("BAD_CHECKSUM", "assembled message does not match its session id");
    }
    this.done = message;
  }
  message() {
    if (!this.done) throw new KsError("INCOMPLETE", "message is not complete yet");
    return this.done;
  }
};

// node_modules/@noble/hashes/legacy.js
var Rho160 = /* @__PURE__ */ Uint8Array.from([
  7,
  4,
  13,
  1,
  10,
  6,
  15,
  3,
  12,
  0,
  9,
  5,
  2,
  14,
  11,
  8
]);
var Id160 = /* @__PURE__ */ (() => Uint8Array.from(new Array(16).fill(0).map((_, i) => i)))();
var Pi160 = /* @__PURE__ */ (() => Id160.map((i) => (9 * i + 5) % 16))();
var idxLR = /* @__PURE__ */ (() => {
  const L = [Id160];
  const R2 = [Pi160];
  const res = [L, R2];
  for (let i = 0; i < 4; i++)
    for (let j of res)
      j.push(j[i].map((k) => Rho160[k]));
  return res;
})();
var idxL = /* @__PURE__ */ (() => idxLR[0])();
var idxR = /* @__PURE__ */ (() => idxLR[1])();
var shifts160 = /* @__PURE__ */ [
  [11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8],
  [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7],
  [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9],
  [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6],
  [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]
].map((i) => Uint8Array.from(i));
var shiftsL160 = /* @__PURE__ */ idxL.map((idx, i) => idx.map((j) => shifts160[i][j]));
var shiftsR160 = /* @__PURE__ */ idxR.map((idx, i) => idx.map((j) => shifts160[i][j]));
var Kl160 = /* @__PURE__ */ Uint32Array.from([
  0,
  1518500249,
  1859775393,
  2400959708,
  2840853838
]);
var Kr160 = /* @__PURE__ */ Uint32Array.from([
  1352829926,
  1548603684,
  1836072691,
  2053994217,
  0
]);
function ripemd_f(group, x, y, z) {
  if (group === 0)
    return x ^ y ^ z;
  if (group === 1)
    return x & y | ~x & z;
  if (group === 2)
    return (x | ~y) ^ z;
  if (group === 3)
    return x & z | y & ~z;
  return x ^ (y | ~z);
}
var BUF_160 = /* @__PURE__ */ new Uint32Array(16);
var _RIPEMD160 = class extends HashMD {
  constructor() {
    super(64, 20, 8, true);
    __publicField(this, "h0", 1732584193 | 0);
    __publicField(this, "h1", 4023233417 | 0);
    __publicField(this, "h2", 2562383102 | 0);
    __publicField(this, "h3", 271733878 | 0);
    __publicField(this, "h4", 3285377520 | 0);
  }
  get() {
    const { h0, h1, h2, h3, h4 } = this;
    return [h0, h1, h2, h3, h4];
  }
  set(h0, h1, h2, h3, h4) {
    this.h0 = h0 | 0;
    this.h1 = h1 | 0;
    this.h2 = h2 | 0;
    this.h3 = h3 | 0;
    this.h4 = h4 | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      BUF_160[i] = view.getUint32(offset, true);
    let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
    for (let group = 0; group < 5; group++) {
      const rGroup = 4 - group;
      const hbl = Kl160[group], hbr = Kr160[group];
      const rl = idxL[group], rr = idxR[group];
      const sl = shiftsL160[group], sr = shiftsR160[group];
      for (let i = 0; i < 16; i++) {
        const tl = rotl(al + ripemd_f(group, bl, cl, dl) + BUF_160[rl[i]] + hbl, sl[i]) + el | 0;
        al = el, el = dl, dl = rotl(cl, 10) | 0, cl = bl, bl = tl;
      }
      for (let i = 0; i < 16; i++) {
        const tr = rotl(ar + ripemd_f(rGroup, br, cr, dr) + BUF_160[rr[i]] + hbr, sr[i]) + er | 0;
        ar = er, er = dr, dr = rotl(cr, 10) | 0, cr = br, br = tr;
      }
    }
    this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
  }
  roundClean() {
    clean(BUF_160);
  }
  destroy() {
    this.destroyed = true;
    clean(this.buffer);
    this.set(0, 0, 0, 0, 0);
  }
};
var ripemd160 = /* @__PURE__ */ createHasher(() => new _RIPEMD160());

// node_modules/@scure/base/index.js
/*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var freeze = (fn) => Object.freeze(fn());
function isBytes2(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
function abytes2(b) {
  if (!isBytes2(b))
    throw new TypeError("Uint8Array expected");
}
function afn(input) {
  if (typeof input !== "function")
    throw new TypeError("function expected");
  return true;
}
function astr(label, input) {
  if (typeof input !== "string")
    throw new TypeError(`${label}: string expected`);
  return true;
}
function anumber2(n, title = "number") {
  if (typeof n !== "number")
    throw new TypeError(`${title}: expected number, got ${typeof n}`);
  if (!Number.isSafeInteger(n))
    throw new RangeError(`${title}: expected safe integer, got ${n}`);
}
function chain(...args) {
  const id = (a) => a;
  const wrap = (a, b) => (c) => a(b(c));
  const encode = args.map((x) => x.encode).reduceRight(wrap, id);
  const decode = args.map((x) => x.decode).reduce(wrap, id);
  return { encode, decode };
}
var asciiDecoder = /* @__PURE__ */ (() => {
  try {
    const decoder = new TextDecoder();
    return decoder.decode(Uint8Array.of(65, 48, 43, 127)) === "A0+\x7F" ? decoder : void 0;
  } catch (e) {
    return void 0;
  }
})();
var B2S_CHUNK = 8192;
function charcodesToString(codes) {
  const len = codes.length;
  if (asciiDecoder !== void 0 && len >= 12)
    return asciiDecoder.decode(codes);
  if (len <= B2S_CHUNK)
    return String.fromCharCode.apply(null, codes);
  let res = "";
  for (let i = 0; i < len; i += B2S_CHUNK)
    res += String.fromCharCode.apply(null, codes.subarray(i, i + B2S_CHUNK));
  return res;
}
function alphabet(letters, aliases) {
  const len = letters.length;
  if (len > 128)
    throw new Error("alphabet: max 128 letters");
  const encTable = new Uint8Array(len);
  const decTable = new Int8Array(128).fill(-1);
  for (let i = 0; i < len; i++) {
    const code = letters.charCodeAt(i);
    if (letters.codePointAt(i) !== code || code > 127)
      throw new Error("alphabet: single-char ASCII letters only");
    encTable[i] = code;
    decTable[code] = i;
  }
  if (aliases !== void 0) {
    for (const alias of Object.keys(aliases)) {
      const code = alias.charCodeAt(0);
      const target = decTable[aliases[alias].charCodeAt(0)];
      if (alias.length !== 1 || code > 127 || target === void 0 || target === -1)
        throw new Error(`alphabet: invalid alias ${alias}`);
      decTable[code] = target;
    }
  }
  return {
    encode: (digits) => {
      const codes = new Uint8Array(digits.length);
      for (let i = 0; i < digits.length; i++) {
        const d = digits[i];
        const code = encTable[d];
        if (code === void 0)
          throw new Error(`alphabet.encode: invalid digit ${d}`);
        codes[i] = code;
      }
      return charcodesToString(codes);
    },
    decode: (input) => {
      astr("decode", input);
      const slen = input.length;
      const digits = new Uint8Array(slen);
      for (let i = 0; i < slen; i++) {
        const code = input.charCodeAt(i);
        const digit = code < 128 ? decTable[code] : -1;
        if (digit === -1)
          throw new Error(`Unknown letter "${input[i]}". Allowed: ${letters}`);
        digits[i] = digit;
      }
      return digits;
    }
  };
}
function checksum(len, fn) {
  anumber2(len);
  if (len <= 0)
    throw new RangeError(`checksum length must be positive: ${len}`);
  afn(fn);
  const _fn = fn;
  return {
    encode(data) {
      abytes2(data);
      const sum = _fn(data).slice(0, len);
      const res = new Uint8Array(data.length + len);
      res.set(data);
      res.set(sum, data.length);
      return res;
    },
    decode(data) {
      abytes2(data);
      const payload = data.slice(0, -len);
      const oldChecksum = data.slice(-len);
      const newChecksum = _fn(payload).slice(0, len);
      for (let i = 0; i < len; i++)
        if (newChecksum[i] !== oldChecksum[i])
          throw new Error("Invalid checksum");
      return payload;
    }
  };
}
var B58_GROUP = 656356768;
var RADIX_BASE_N_MAX_LENGTH = 65536;
var BASE_N_MAX_BYTES = 2048;
var BASE_N_MAX_CHARS = 4096;
var radixBaseN = (BASE, GROUP) => ({
  encode: (bytes) => {
    abytes2(bytes);
    const blen = bytes.length;
    if (blen === 0)
      return new Uint8Array(0);
    if (blen >= RADIX_BASE_N_MAX_LENGTH)
      throw new Error("invalid length");
    let zeros = 0;
    while (zeros < blen - 1 && bytes[zeros] === 0)
      zeros++;
    const nlimbs = Math.ceil(blen / 2);
    const limbs = new Uint16Array(nlimbs);
    const odd = blen & 1;
    if (odd)
      limbs[0] = bytes[0];
    for (let i = odd, j2 = odd; i < blen; i += 2, j2++)
      limbs[j2] = bytes[i] << 8 | bytes[i + 1];
    const groups = [];
    let pos = 0;
    while (pos < nlimbs) {
      let carry = 0;
      for (let i = pos; i < nlimbs; i++) {
        const cur = carry * 65536 + limbs[i];
        const q = Math.floor(cur / GROUP);
        carry = cur - q * GROUP;
        limbs[i] = q;
        if (q === 0 && i === pos)
          pos++;
      }
      groups.push(carry);
    }
    const top = groups.length - 1;
    let sig = top * 5;
    for (let v = groups[top]; ; v = Math.floor(v / BASE)) {
      sig++;
      if (v < BASE)
        break;
    }
    const res = new Uint8Array(zeros + sig);
    let j = res.length - 1;
    for (let g = 0; g < top; g++) {
      let v = groups[g];
      for (let k = 0; k < 5; k++) {
        res[j--] = v % BASE;
        v = Math.floor(v / BASE);
      }
    }
    for (let v = groups[top]; j >= zeros; v = Math.floor(v / BASE))
      res[j--] = v % BASE;
    return res;
  },
  decode: (digits) => {
    abytes2(digits);
    const dlen = digits.length;
    if (dlen === 0)
      return new Uint8Array(0);
    if (dlen >= RADIX_BASE_N_MAX_LENGTH)
      throw new Error("invalid length");
    let zeros = 0;
    while (zeros < dlen - 1 && digits[zeros] === 0)
      zeros++;
    const limbs = new Uint16Array(Math.ceil(dlen * 6 / 16) + 1);
    let used = 0;
    let i = 0;
    let group = dlen % 5 || 5;
    while (i < dlen) {
      let gval = 0;
      let factor = 1;
      for (const end = i + group; i < end; i++) {
        const d = digits[i];
        if (d >= BASE)
          throw new Error(`invalid integer: ${d}`);
        gval = gval * BASE + d;
        factor *= BASE;
      }
      group = 5;
      let carry = gval;
      for (let k = 0; k < used; k++) {
        const cur = limbs[k] * factor + carry;
        carry = Math.floor(cur / 65536);
        limbs[k] = cur - carry * 65536;
      }
      for (; carry > 0; carry = Math.floor(carry / 65536))
        limbs[used++] = carry % 65536;
    }
    const valueBytes = used === 0 ? 1 : used * 2 - (limbs[used - 1] < 256 ? 1 : 0);
    const res = new Uint8Array(zeros + valueBytes);
    let j = res.length - 1;
    for (let k = 0; k < used; k++) {
      const limb = limbs[k];
      res[j--] = limb & 255;
      if (j >= zeros)
        res[j--] = limb >> 8;
    }
    return res;
  }
});
var genBaseN = (radix, abc) => {
  const letters = alphabet(abc);
  return {
    encode(bytes) {
      abytes2(bytes);
      if (bytes.length > BASE_N_MAX_BYTES)
        throw new Error("invalid length");
      return letters.encode(radix.encode(bytes));
    },
    decode(str) {
      astr("baseN.decode", str);
      if (str.length > BASE_N_MAX_CHARS)
        throw new Error("invalid length");
      return radix.decode(letters.decode(str));
    }
  };
};
var radix58 = /* @__PURE__ */ radixBaseN(58, B58_GROUP);
var genBase58 = (abc) => genBaseN(radix58, abc);
var base58 = /* @__PURE__ */ freeze(() => genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"));
var createBase58check = (sha2563) => {
  afn(sha2563);
  const _sha256 = sha2563;
  return chain(checksum(4, (data) => _sha256(_sha256(data))), base58);
};
var base58check = createBase58check;

// src/script.ts
var OP_FALSE = 0;
var OP_RETURN = 106;
var OP_DUP = 118;
var OP_HASH160 = 169;
var OP_EQUALVERIFY = 136;
var OP_CHECKSIG = 172;
function pushData(data) {
  const n = data.length;
  if (n === 0) return Uint8Array.of(0);
  if (n < 76) return concat(Uint8Array.of(n), data);
  if (n <= 255) return concat(Uint8Array.of(76, n), data);
  if (n <= 65535) return concat(Uint8Array.of(77, n & 255, n >>> 8), data);
  throw new KsError("RANGE", "push too large for this prototype");
}
function p2pkhScript(pubKeyHash) {
  if (pubKeyHash.length !== 20) throw new KsError("RANGE", "pubkey hash must be 20 bytes");
  return concat(
    Uint8Array.of(OP_DUP, OP_HASH160, 20),
    pubKeyHash,
    Uint8Array.of(OP_EQUALVERIFY, OP_CHECKSIG)
  );
}
function parseP2pkh(script) {
  if (script.length === 25 && script[0] === OP_DUP && script[1] === OP_HASH160 && script[2] === 20 && script[23] === OP_EQUALVERIFY && script[24] === OP_CHECKSIG) {
    return script.slice(3, 23);
  }
  return null;
}
function parseDataCarrier(script) {
  if (script.length < 2 || script[0] !== OP_FALSE || script[1] !== OP_RETURN) return null;
  const pushes = [];
  let i = 2;
  while (i < script.length) {
    const op = script[i] ?? 0;
    i += 1;
    let len;
    if (op === 0) {
      len = 0;
    } else if (op < 76) {
      len = op;
    } else if (op === 76) {
      len = script[i] ?? -1;
      i += 1;
    } else if (op === 77) {
      if (i + 2 > script.length) return null;
      len = (script[i] ?? 0) | (script[i + 1] ?? 0) << 8;
      i += 2;
    } else {
      return null;
    }
    if (len < 0 || i + len > script.length) return null;
    pushes.push(script.slice(i, i + len));
    i += len;
  }
  return pushes;
}
var ANCHOR_TAG = new TextEncoder().encode("KSIGN");
var ANCHOR_VERSION = Uint8Array.of(1);
function parseAnchorScript(script) {
  const pushes = parseDataCarrier(script);
  if (pushes?.length !== 3) return null;
  const [tag, version, hash] = pushes;
  if (!tag || !version || !hash) return null;
  if (!bytesEqual(tag, ANCHOR_TAG) || !bytesEqual(version, ANCHOR_VERSION)) return null;
  return hash.length === 32 ? hash : null;
}

// src/offline/policy.ts
var MAINNET_ENABLED = true;
var BETA_MAX_FEE_SATS = 1000000n;
var BETA_MAX_SEND_SATS = 100000000n;
var MAINNET_MAX_FEE_SATS = 100000n;
var MAINNET_MAX_SEND_SATS = 2100000000000000n;
function limitsFor(network) {
  return network === "mainnet" ? { maxFeeSats: MAINNET_MAX_FEE_SATS, maxSendSats: MAINNET_MAX_SEND_SATS } : { maxFeeSats: BETA_MAX_FEE_SATS, maxSendSats: BETA_MAX_SEND_SATS };
}

// src/offline/net.ts
var OFFLINE_NETWORKS = ["mainnet", "testnet", "regtest"];
var VERSION = { mainnet: 0, testnet: 111, regtest: 111 };
var b58c = base58check(sha256);
function isOfflineNetwork(v) {
  return v === "mainnet" || v === "testnet" || v === "regtest";
}
function assertNetworkAllowed(network) {
  if (network === "mainnet" && !MAINNET_ENABLED) throw new KsError("MAINNET_REFUSED", "REFUSED: mainnet is not supported in this beta. Test network only.");
}
function netAddressFromPkh(pkh, network) {
  if (!(pkh instanceof Uint8Array) || pkh.length !== 20) throw new KsError("BAD_FORMAT", "key hash must be 20 bytes");
  return b58c.encode(concat(Uint8Array.of(VERSION[network]), pkh));
}
function netScriptFromAddress(address, network) {
  assertNetworkAllowed(network);
  let decoded;
  try {
    decoded = b58c.decode(address);
  } catch {
    throw new KsError("BAD_ADDRESS", "address is not valid Base58Check");
  }
  if (decoded.length !== 21) throw new KsError("BAD_ADDRESS", "address has the wrong length");
  const version = decoded[0];
  if (version === 0 && network !== "mainnet") throw new KsError("MAINNET_ADDRESS", "REFUSED: this is a MAINNET address but the signer is on a test network.");
  if (version === 111 && network === "mainnet") throw new KsError("WRONG_NETWORK_ADDRESS", "REFUSED: this is a TEST NETWORK address but the signer is on mainnet.");
  if (version !== VERSION[network]) throw new KsError("BAD_ADDRESS", "unsupported address version (P2PKH only)");
  return p2pkhScript(decoded.slice(1));
}
var hash160Of = (b) => ripemd160(sha256(b));
function addressFromPubKeyHash(pkh, network = "testnet") {
  return netAddressFromPkh(pkh, network);
}

// src/tx.ts
var MAX_TX_BYTES = 2e5;
var MAX_INPUTS = 256;
var MAX_OUTPUTS = 256;
var MAX_MONEY = 21000000n * 100000000n;
var SIGHASH_ALL_FORKID = 65;
function sha256d(data) {
  return sha256(sha256(data));
}
function serializeTx(tx) {
  const parts = [u32le(tx.version), varintBytes(tx.inputs.length)];
  for (const i of tx.inputs) {
    parts.push(i.prevTxid, u32le(i.prevVout), varintBytes(i.scriptSig.length), i.scriptSig, u32le(i.sequence));
  }
  parts.push(varintBytes(tx.outputs.length));
  for (const o of tx.outputs) {
    parts.push(u64le(o.satoshis), varintBytes(o.script.length), o.script);
  }
  parts.push(u32le(tx.lockTime));
  return concat(...parts);
}
function parseTx(raw) {
  if (raw.length > MAX_TX_BYTES) throw new KsError("TOO_LARGE", "transaction too large for this prototype");
  const r = new Reader(raw);
  const version = r.u32();
  const nIn = r.varint();
  if (nIn < 1 || nIn > MAX_INPUTS) throw new KsError("BAD_TX", `input count must be 1..${MAX_INPUTS}`);
  const inputs = [];
  for (let i = 0; i < nIn; i++) {
    const prevTxid = r.bytes(32);
    const prevVout = r.u32();
    const scriptSig = r.bytes(r.varint());
    const sequence = r.u32();
    inputs.push({ prevTxid, prevVout, scriptSig, sequence });
  }
  const nOut = r.varint();
  if (nOut < 1 || nOut > MAX_OUTPUTS) throw new KsError("BAD_TX", `output count must be 1..${MAX_OUTPUTS}`);
  const outputs = [];
  for (let i = 0; i < nOut; i++) {
    const satoshis = r.u64();
    if (satoshis > MAX_MONEY) throw new KsError("BAD_TX", "output amount out of range");
    const script = r.bytes(r.varint());
    outputs.push({ satoshis, script });
  }
  const lockTime = r.u32();
  if (r.remaining !== 0) throw new KsError("BAD_TX", "trailing bytes after transaction");
  return { version, inputs, outputs, lockTime };
}
function txidOf(tx) {
  return bytesToHex(reversed(sha256d(serializeTx(tx))));
}
function txidToInternal(txid, what = "txid") {
  return reversed(hexDecodeFixed(txid, what, 32));
}
function txidFromInternal(internal) {
  return bytesToHex(reversed(internal));
}
function sighashForkId(tx, index, scriptCode, satoshis) {
  const input = tx.inputs[index];
  if (!input) throw new KsError("BAD_TX", "input index out of range");
  const prevouts = concat(...tx.inputs.map((i) => concat(i.prevTxid, u32le(i.prevVout))));
  const sequences = concat(...tx.inputs.map((i) => u32le(i.sequence)));
  const outputs = concat(...tx.outputs.map((o) => concat(u64le(o.satoshis), varintBytes(o.script.length), o.script)));
  const preimage = concat(
    u32le(tx.version),
    sha256d(prevouts),
    sha256d(sequences),
    input.prevTxid,
    u32le(input.prevVout),
    varintBytes(scriptCode.length),
    scriptCode,
    u64le(satoshis),
    u32le(input.sequence),
    sha256d(outputs),
    u32le(tx.lockTime),
    u32le(SIGHASH_ALL_FORKID)
  );
  return sha256d(preimage);
}

// src/offline/ascii.ts
function asciiBytes(s) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 126) throw new KsError("BAD_FORMAT", "ASCII text expected");
    out[i] = c;
  }
  return out;
}
function asciiString(b) {
  let s = "";
  for (const c of b) {
    if (c < 32 || c > 126) throw new KsError("BAD_FORMAT", "printable ASCII expected");
    s += String.fromCharCode(c);
  }
  return s;
}

// node_modules/@scure/bip32/node_modules/@noble/hashes/_u64.js
var U32_MASK64 = /* @__PURE__ */ (() => BigInt(2 ** 32 - 1))();
var _32n = /* @__PURE__ */ BigInt(32);
function fromBig(n, le = false) {
  if (le)
    return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
  return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
}
function split(lst, le = false) {
  const len = lst.length;
  let Ah = new Uint32Array(len);
  let Al = new Uint32Array(len);
  for (let i = 0; i < len; i++) {
    const { h, l } = fromBig(lst[i], le);
    [Ah[i], Al[i]] = [h, l];
  }
  return [Ah, Al];
}
var fromNumH2 = (n) => n / 2 ** 32 | 0;
var fromNumL2 = (n) => n >>> 0;
function setU64FromNum2(view, byteOffset, n, isLE) {
  const h = fromNumH2(n);
  const l = fromNumL2(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}
var shrSH = (h, _l, s) => h >>> s;
var shrSL = (h, l, s) => h << 32 - s | l >>> s;
var rotrSH = (h, l, s) => h >>> s | l << 32 - s;
var rotrSL = (h, l, s) => h << 32 - s | l >>> s;
var rotrBH = (h, l, s) => h << 64 - s | l >>> s - 32;
var rotrBL = (h, l, s) => h >>> s - 32 | l << 64 - s;
function add(Ah, Al, Bh, Bl) {
  const l = (Al >>> 0) + (Bl >>> 0);
  return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
}
var add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
var add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
var add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
var add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
var add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
var add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;

// node_modules/@scure/bip32/node_modules/@noble/hashes/utils.js
function isBytes3(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle2 = (title) => title ? `"${title}" ` : "";
function anumber3(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle2(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle2(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes3(value, length, title = "") {
  if (isBytes3(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber3(length, "length");
  const bytes = isBytes3(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle2(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function ahash2(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new TypeError("expected hash wrapped by utils.createHasher");
  anumber3(h.outputLen);
  anumber3(h.blockLen);
  if (h.outputLen < 1 || h.blockLen < 1)
    throw new Error("hash blockLen / outputLen must be >= 1");
}
var aobject2 = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
};
function aexists2(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput2(out, instance) {
  abytes3(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function clean2(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView2(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr2(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function rotl2(word, shift) {
  return word << shift | word >>> 32 - shift >>> 0;
}
var hasHexBuiltin2 = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes2 = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex2(bytes) {
  abytes3(bytes);
  if (hasHexBuiltin2)
    return bytes.toHex();
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += hexes2[bytes[i]];
  }
  return hex;
}
function asciiToBase162(ch) {
  return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
}
function hexToBytes2(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  if (hasHexBuiltin2) {
    try {
      return Uint8Array.fromHex(hex);
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new RangeError(error.message);
      throw error;
    }
  }
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new RangeError("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase162(hex.charCodeAt(hi));
    const n2 = asciiToBase162(hex.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex[hi] + hex[hi + 1];
      throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function concatBytes2(...arrays) {
  let sum = 0;
  for (let i = 0; i < arrays.length; i++) {
    const a = arrays[i];
    abytes3(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0; i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
function checkOpts2(defaults, opts, title = "opts") {
  aobject2(defaults, "defaults");
  if (opts !== void 0)
    aobject2(opts, title);
  const merged = Object.assign(defaults, opts);
  return merged;
}
function createHasher2(hashCons, info = {}) {
  if (typeof hashCons !== "function")
    throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
  info = checkOpts2({}, info, "info");
  const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function randomBytes2(bytesLength = 32) {
  anumber3(bytesLength, "bytesLength");
  const cr = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  if (bytesLength > 65536)
    throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
  return cr.getRandomValues(new Uint8Array(bytesLength));
}
var oidNist2 = (suffix) => ({
  // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
  // Larger suffix values would need base-128 OID encoding and a different length byte.
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/@scure/bip32/node_modules/@noble/hashes/_md.js
function Chi2(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj2(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD2 = class {
  constructor(blockLen, outputLen, padOffset, isLE) {
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "padOffset");
    __publicField(this, "isLE");
    // For partial updates less than block size
    __publicField(this, "buffer");
    __publicField(this, "view");
    __publicField(this, "finished", false);
    __publicField(this, "length", 0);
    __publicField(this, "pos", 0);
    __publicField(this, "destroyed", false);
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView2(this.buffer);
  }
  update(data) {
    aexists2(this);
    abytes3(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView2(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists2(this);
    aoutput2(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum2(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const oview = out === buffer ? view : createView2(out);
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV2 = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);
var SHA512_IV2 = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  4089235720,
  3144134277,
  2227873595,
  1013904242,
  4271175723,
  2773480762,
  1595750129,
  1359893119,
  2917565137,
  2600822924,
  725511199,
  528734635,
  4215389547,
  1541459225,
  327033209
]);

// node_modules/@scure/bip32/node_modules/@noble/hashes/sha2.js
var SHA256_K2 = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W2 = /* @__PURE__ */ new Uint32Array(64);
var SHA2_32B2 = class extends HashMD2 {
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    // We cannot use array here since array allows indexing by variable
    // which means optimizer/compiler cannot use registers.
    // Numeric initializers matter: starting the fields as `undefined` changes
    // V8's field representation and makes sha256 3x slower (measured).
    __publicField(this, "A", 0);
    __publicField(this, "B", 0);
    __publicField(this, "C", 0);
    __publicField(this, "D", 0);
    __publicField(this, "E", 0);
    __publicField(this, "F", 0);
    __publicField(this, "G", 0);
    __publicField(this, "H", 0);
    this.A = IV[0] | 0;
    this.B = IV[1] | 0;
    this.C = IV[2] | 0;
    this.D = IV[3] | 0;
    this.E = IV[4] | 0;
    this.F = IV[5] | 0;
    this.G = IV[6] | 0;
    this.H = IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W2[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W2[i - 15];
      const W2 = SHA256_W2[i - 2];
      const s0 = rotr2(W15, 7) ^ rotr2(W15, 18) ^ W15 >>> 3;
      const s1 = rotr2(W2, 17) ^ rotr2(W2, 19) ^ W2 >>> 10;
      SHA256_W2[i] = s1 + SHA256_W2[i - 7] + s0 + SHA256_W2[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr2(E, 6) ^ rotr2(E, 11) ^ rotr2(E, 25);
      const T1 = H + sigma1 + Chi2(E, F, G) + SHA256_K2[i] + SHA256_W2[i] | 0;
      const sigma0 = rotr2(A, 2) ^ rotr2(A, 13) ^ rotr2(A, 22);
      const T2 = sigma0 + Maj2(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean2(SHA256_W2);
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean2(this.buffer);
  }
};
var _SHA2562 = class extends SHA2_32B2 {
  constructor() {
    super(32, SHA256_IV2);
  }
};
var K512 = /* @__PURE__ */ (() => split([
  "0x428a2f98d728ae22",
  "0x7137449123ef65cd",
  "0xb5c0fbcfec4d3b2f",
  "0xe9b5dba58189dbbc",
  "0x3956c25bf348b538",
  "0x59f111f1b605d019",
  "0x923f82a4af194f9b",
  "0xab1c5ed5da6d8118",
  "0xd807aa98a3030242",
  "0x12835b0145706fbe",
  "0x243185be4ee4b28c",
  "0x550c7dc3d5ffb4e2",
  "0x72be5d74f27b896f",
  "0x80deb1fe3b1696b1",
  "0x9bdc06a725c71235",
  "0xc19bf174cf692694",
  "0xe49b69c19ef14ad2",
  "0xefbe4786384f25e3",
  "0x0fc19dc68b8cd5b5",
  "0x240ca1cc77ac9c65",
  "0x2de92c6f592b0275",
  "0x4a7484aa6ea6e483",
  "0x5cb0a9dcbd41fbd4",
  "0x76f988da831153b5",
  "0x983e5152ee66dfab",
  "0xa831c66d2db43210",
  "0xb00327c898fb213f",
  "0xbf597fc7beef0ee4",
  "0xc6e00bf33da88fc2",
  "0xd5a79147930aa725",
  "0x06ca6351e003826f",
  "0x142929670a0e6e70",
  "0x27b70a8546d22ffc",
  "0x2e1b21385c26c926",
  "0x4d2c6dfc5ac42aed",
  "0x53380d139d95b3df",
  "0x650a73548baf63de",
  "0x766a0abb3c77b2a8",
  "0x81c2c92e47edaee6",
  "0x92722c851482353b",
  "0xa2bfe8a14cf10364",
  "0xa81a664bbc423001",
  "0xc24b8b70d0f89791",
  "0xc76c51a30654be30",
  "0xd192e819d6ef5218",
  "0xd69906245565a910",
  "0xf40e35855771202a",
  "0x106aa07032bbd1b8",
  "0x19a4c116b8d2d0c8",
  "0x1e376c085141ab53",
  "0x2748774cdf8eeb99",
  "0x34b0bcb5e19b48a8",
  "0x391c0cb3c5c95a63",
  "0x4ed8aa4ae3418acb",
  "0x5b9cca4f7763e373",
  "0x682e6ff3d6b2b8a3",
  "0x748f82ee5defb2fc",
  "0x78a5636f43172f60",
  "0x84c87814a1f0ab72",
  "0x8cc702081a6439ec",
  "0x90befffa23631e28",
  "0xa4506cebde82bde9",
  "0xbef9a3f7b2c67915",
  "0xc67178f2e372532b",
  "0xca273eceea26619c",
  "0xd186b8c721c0c207",
  "0xeada7dd6cde0eb1e",
  "0xf57d4f7fee6ed178",
  "0x06f067aa72176fba",
  "0x0a637dc5a2c898a6",
  "0x113f9804bef90dae",
  "0x1b710b35131c471b",
  "0x28db77f523047d84",
  "0x32caab7b40c72493",
  "0x3c9ebe0a15c9bebc",
  "0x431d67c49c100d4c",
  "0x4cc5d4becb3e42b6",
  "0x597f299cfc657e2a",
  "0x5fcb6fab3ad6faec",
  "0x6c44198c4a475817"
].map((n) => BigInt(n))))();
var SHA512_Kh = /* @__PURE__ */ (() => K512[0])();
var SHA512_Kl = /* @__PURE__ */ (() => K512[1])();
var SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
var SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
var SHA2_64B = class extends HashMD2 {
  constructor(outputLen, IV) {
    super(128, outputLen, 16, false);
    // We cannot use array here since array allows indexing by variable
    // which means optimizer/compiler cannot use registers.
    // h -- high 32 bits, l -- low 32 bits
    // Numeric initializers matter: starting the fields as `undefined` changes
    // V8's field representation and slows hashing down (measured on sha256).
    __publicField(this, "Ah", 0);
    __publicField(this, "Al", 0);
    __publicField(this, "Bh", 0);
    __publicField(this, "Bl", 0);
    __publicField(this, "Ch", 0);
    __publicField(this, "Cl", 0);
    __publicField(this, "Dh", 0);
    __publicField(this, "Dl", 0);
    __publicField(this, "Eh", 0);
    __publicField(this, "El", 0);
    __publicField(this, "Fh", 0);
    __publicField(this, "Fl", 0);
    __publicField(this, "Gh", 0);
    __publicField(this, "Gl", 0);
    __publicField(this, "Hh", 0);
    __publicField(this, "Hl", 0);
    this.Ah = IV[0] | 0;
    this.Al = IV[1] | 0;
    this.Bh = IV[2] | 0;
    this.Bl = IV[3] | 0;
    this.Ch = IV[4] | 0;
    this.Cl = IV[5] | 0;
    this.Dh = IV[6] | 0;
    this.Dl = IV[7] | 0;
    this.Eh = IV[8] | 0;
    this.El = IV[9] | 0;
    this.Fh = IV[10] | 0;
    this.Fl = IV[11] | 0;
    this.Gh = IV[12] | 0;
    this.Gl = IV[13] | 0;
    this.Hh = IV[14] | 0;
    this.Hl = IV[15] | 0;
  }
  // prettier-ignore
  get() {
    const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
    return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
  }
  // prettier-ignore
  set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
    this.Ah = Ah | 0;
    this.Al = Al | 0;
    this.Bh = Bh | 0;
    this.Bl = Bl | 0;
    this.Ch = Ch | 0;
    this.Cl = Cl | 0;
    this.Dh = Dh | 0;
    this.Dl = Dl | 0;
    this.Eh = Eh | 0;
    this.El = El | 0;
    this.Fh = Fh | 0;
    this.Fl = Fl | 0;
    this.Gh = Gh | 0;
    this.Gl = Gl | 0;
    this.Hh = Hh | 0;
    this.Hl = Hl | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4) {
      SHA512_W_H[i] = view.getUint32(offset);
      SHA512_W_L[i] = view.getUint32(offset += 4);
    }
    for (let i = 16; i < 80; i++) {
      const W15h = SHA512_W_H[i - 15] | 0;
      const W15l = SHA512_W_L[i - 15] | 0;
      const s0h = rotrSH(W15h, W15l, 1) ^ rotrSH(W15h, W15l, 8) ^ shrSH(W15h, W15l, 7);
      const s0l = rotrSL(W15h, W15l, 1) ^ rotrSL(W15h, W15l, 8) ^ shrSL(W15h, W15l, 7);
      const W2h = SHA512_W_H[i - 2] | 0;
      const W2l = SHA512_W_L[i - 2] | 0;
      const s1h = rotrSH(W2h, W2l, 19) ^ rotrBH(W2h, W2l, 61) ^ shrSH(W2h, W2l, 6);
      const s1l = rotrSL(W2h, W2l, 19) ^ rotrBL(W2h, W2l, 61) ^ shrSL(W2h, W2l, 6);
      const SUMl = add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
      const SUMh = add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
      SHA512_W_H[i] = SUMh | 0;
      SHA512_W_L[i] = SUMl | 0;
    }
    let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
    for (let i = 0; i < 80; i++) {
      const sigma1h = rotrSH(Eh, El, 14) ^ rotrSH(Eh, El, 18) ^ rotrBH(Eh, El, 41);
      const sigma1l = rotrSL(Eh, El, 14) ^ rotrSL(Eh, El, 18) ^ rotrBL(Eh, El, 41);
      const CHIh = Eh & Fh ^ ~Eh & Gh;
      const CHIl = El & Fl ^ ~El & Gl;
      const T1ll = add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
      const T1h = add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
      const T1l = T1ll | 0;
      const sigma0h = rotrSH(Ah, Al, 28) ^ rotrBH(Ah, Al, 34) ^ rotrBH(Ah, Al, 39);
      const sigma0l = rotrSL(Ah, Al, 28) ^ rotrBL(Ah, Al, 34) ^ rotrBL(Ah, Al, 39);
      const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
      const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
      Hh = Gh | 0;
      Hl = Gl | 0;
      Gh = Fh | 0;
      Gl = Fl | 0;
      Fh = Eh | 0;
      Fl = El | 0;
      ({ h: Eh, l: El } = add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
      Dh = Ch | 0;
      Dl = Cl | 0;
      Ch = Bh | 0;
      Cl = Bl | 0;
      Bh = Ah | 0;
      Bl = Al | 0;
      const All = add3L(T1l, sigma0l, MAJl);
      Ah = add3H(All, T1h, sigma0h, MAJh);
      Al = All | 0;
    }
    ({ h: Ah, l: Al } = add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
    ({ h: Bh, l: Bl } = add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
    ({ h: Ch, l: Cl } = add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
    ({ h: Dh, l: Dl } = add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
    ({ h: Eh, l: El } = add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
    ({ h: Fh, l: Fl } = add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
    ({ h: Gh, l: Gl } = add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
    ({ h: Hh, l: Hl } = add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
    this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
  }
  roundClean() {
    clean2(SHA512_W_H, SHA512_W_L);
  }
  destroy() {
    this.destroyed = true;
    clean2(this.buffer);
    this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  }
};
var _SHA512 = class extends SHA2_64B {
  constructor() {
    super(64, SHA512_IV2);
  }
};
var sha2562 = /* @__PURE__ */ createHasher2(
  () => new _SHA2562(),
  /* @__PURE__ */ oidNist2(1)
);
var sha512 = /* @__PURE__ */ createHasher2(
  () => new _SHA512(),
  /* @__PURE__ */ oidNist2(3)
);

// node_modules/@scure/bip32/node_modules/@noble/curves/utils.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function aarray(item, title, inner = () => {
}) {
  if (!Array.isArray(item))
    throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
  for (let i = 0; i < item.length; i++)
    inner(item[i], `${title}[${i}]`);
  return item;
}
var abytes4 = (value, length, title) => abytes3(value, length, title);
var anumber4 = anumber3;
function astring(value, title = "") {
  if (typeof value !== "string") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected string, got type=" + typeof value);
  }
  return value;
}
function aobject3(value, title = "object") {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
  return value;
}
function afunction(value, title) {
  if (typeof value !== "function")
    throw new TypeError(`"${title}" is invalid: expected function, got ${typeof value}`);
  return value;
}
var bytesToHex3 = bytesToHex2;
var concatBytes3 = (...arrays) => concatBytes2(...arrays);
var hexToBytes3 = (hex) => hexToBytes2(hex);
var isBytes4 = isBytes3;
var randomBytes3 = (bytesLength) => randomBytes2(bytesLength);
var _0n = /* @__PURE__ */ BigInt(0);
var _1n = /* @__PURE__ */ BigInt(1);
var atitle3 = (title) => title ? `"${title}" ` : "";
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle3(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abignumber(n) {
  if (typeof n === "bigint") {
    if (!isPosBig(n))
      throw new RangeError("positive bigint expected, got " + n);
  } else
    anumber4(n);
  return n;
}
function asafenumber(value, title = "") {
  if (typeof value !== "number") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected number, got type=" + typeof value);
  }
  if (!Number.isSafeInteger(value)) {
    const prefix = title && `"${title}" `;
    throw new RangeError(prefix + "expected safe integer, got " + value);
  }
}
function numberToHexUnpadded(num) {
  const hex = abignumber(num).toString(16);
  return hex.length & 1 ? "0" + hex : hex;
}
function hexToNumber(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  return hex === "" ? _0n : BigInt("0x" + hex);
}
function bytesToNumberBE(bytes) {
  return hexToNumber(bytesToHex2(bytes));
}
function bytesToNumberLE(bytes) {
  return hexToNumber(bytesToHex2(copyBytes(abytes3(bytes)).reverse()));
}
function numberToBytesBE(n, len) {
  anumber3(len);
  if (len === 0)
    throw new Error("zero output length is invalid");
  n = abignumber(n);
  const expectedLen = len * 2;
  const hex = n.toString(16);
  if (hex.length > expectedLen)
    throw new RangeError("number is too large");
  return hexToBytes2(hex.padStart(expectedLen, "0"));
}
function numberToBytesLE(n, len) {
  return numberToBytesBE(n, len).reverse();
}
function copyBytes(bytes) {
  return Uint8Array.from(abytes4(bytes));
}
function isPosBig(n) {
  return typeof n === "bigint" && _0n <= n;
}
function inRange(n, min, max) {
  return isPosBig(n) && isPosBig(min) && isPosBig(max) && min <= n && n < max;
}
function aInRange(title, n, min, max) {
  if (!inRange(n, min, max))
    throw new RangeError("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
}
function bitLen(n) {
  if (n < _0n)
    throw new Error("expected non-negative bigint, got " + n);
  return n === _0n ? 0 : n.toString(2).length;
}
var bitMask = (n) => {
  asafenumber(n, "n");
  return (_1n << BigInt(n)) - _1n;
};
function createHmacDrbg(hashLen, qByteLen, hmacFn) {
  anumber3(hashLen, "hashLen");
  anumber3(qByteLen, "qByteLen");
  if (typeof hmacFn !== "function")
    throw new TypeError("hmacFn must be a function");
  const u8n = (len) => new Uint8Array(len);
  const NULL = Uint8Array.of();
  const byte0 = Uint8Array.of(0);
  const byte1 = Uint8Array.of(1);
  const _maxDrbgIters = 1e3;
  let v = u8n(hashLen);
  let k = u8n(hashLen);
  let i = 0;
  const reset = () => {
    v.fill(1);
    k.fill(0);
    i = 0;
  };
  const h = (...msgs) => hmacFn(k, concatBytes3(v, ...msgs));
  const reseed = (seed = NULL) => {
    k = h(byte0, seed);
    v = h();
    if (seed.length === 0)
      return;
    k = h(byte1, seed);
    v = h();
  };
  const gen = () => {
    if (i++ >= _maxDrbgIters)
      throw new Error("drbg: tried max amount of iterations");
    let len = 0;
    const out = [];
    while (len < qByteLen) {
      v = h();
      const sl = v.slice();
      out.push(sl);
      len += v.length;
    }
    return concatBytes3(...out);
  };
  const genUntil = (seed, pred) => {
    reset();
    reseed(seed);
    let res = void 0;
    while ((res = pred(gen())) === void 0)
      reseed();
    reset();
    return res;
  };
  return genUntil;
}
function validateObject(object, fields = {}, optFields = {}, title = "object") {
  aobject3(object, title);
  aobject3(fields, "fields");
  aobject3(optFields, "optFields");
  function checkField(fieldName, expectedType, isOpt) {
    const label = title === "object" ? `param "${String(fieldName)}"` : `"${title}.${String(fieldName)}"`;
    const val = object[fieldName];
    if (!Object.hasOwn(object, fieldName) && (isOpt ? val !== void 0 : expectedType !== "function")) {
      throw new TypeError(`${label} is invalid: expected own property`);
    }
    if (isOpt && val === void 0)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
  }
  const iter = (f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
  iter(fields, false);
  iter(optFields, true);
}

// node_modules/@scure/bip32/node_modules/@noble/curves/abstract/modular.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n2 = /* @__PURE__ */ BigInt(0);
var _1n2 = /* @__PURE__ */ BigInt(1);
var _2n = /* @__PURE__ */ BigInt(2);
var _3n = /* @__PURE__ */ BigInt(3);
var _4n = /* @__PURE__ */ BigInt(4);
var _5n = /* @__PURE__ */ BigInt(5);
var _7n = /* @__PURE__ */ BigInt(7);
var _8n = /* @__PURE__ */ BigInt(8);
var _9n = /* @__PURE__ */ BigInt(9);
var _15n = /* @__PURE__ */ BigInt(15);
var _16n = /* @__PURE__ */ BigInt(16);
var POW_WINDOWED_MIN = /* @__PURE__ */ BigInt("0x10000000000000000");
function mod(a, b) {
  if (b <= _0n2)
    throw new Error("mod: expected positive modulus, got " + b);
  const result = a % b;
  return result >= _0n2 ? result : b + result;
}
function pow(num, power, modulo) {
  if (modulo <= _1n2)
    throw new Error("pow: expected modulus > 1, got " + modulo);
  if (typeof power !== "bigint")
    throw new TypeError("invalid exponent: expected bigint, got " + typeof power);
  if (power < _0n2)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n2)
    return _1n2;
  if (power === _1n2)
    return num;
  let d = num % modulo;
  if (d < _0n2)
    d += modulo;
  if (power < POW_WINDOWED_MIN) {
    let p2 = _1n2;
    while (power > _0n2) {
      if (power & _1n2)
        p2 = p2 * d % modulo;
      d = d * d % modulo;
      power >>= _1n2;
    }
    return p2;
  }
  const digits = [];
  while (power > _0n2) {
    digits.push(Number(power & _15n));
    power >>= _4n;
  }
  const table = new Array(16);
  table[0] = _1n2;
  table[1] = d;
  for (let i = 2; i < 16; i++)
    table[i] = table[i - 1] * d % modulo;
  let p = table[digits[digits.length - 1]];
  for (let w = digits.length - 2; w >= 0; w--) {
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    const digit = digits[w];
    if (digit !== 0)
      p = p * table[digit] % modulo;
  }
  return p;
}
function pow2(x, power, modulo) {
  if (modulo <= _1n2)
    throw new Error("pow2: expected modulus > 1, got " + modulo);
  if (power < _0n2)
    throw new Error("pow2: expected non-negative exponent, got " + power);
  let res = x;
  while (power-- > _0n2) {
    res *= res;
    res %= modulo;
  }
  return res;
}
function invert(number, modulo) {
  if (number === _0n2)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _1n2)
    throw new Error("invert: expected modulus > 1, got " + modulo);
  let a = mod(number, modulo);
  let b = modulo;
  let x = _0n2, u = _1n2;
  while (a !== _0n2) {
    const q = b / a;
    const r = b - a * q;
    const m = x - u * q;
    b = a, a = r, x = u, u = m;
  }
  const gcd = b;
  if (gcd !== _1n2)
    throw new Error("invert: does not exist");
  return mod(x, modulo);
}
function invertCt(a, prime) {
  if (prime <= _1n2)
    throw new Error("invertCt: expected prime modulus > 1, got " + prime);
  const an = mod(a, prime);
  if (an === _0n2)
    throw new Error("invertCt: expected non-zero number");
  const inverse = pow(an, prime - _2n, prime);
  if (mod(an * inverse, prime) !== _1n2)
    throw new Error("invertCt: does not exist");
  return inverse;
}
function assertIsSquare(Fp, root, n) {
  const F = Fp;
  if (!F.eql(F.sqr(root), n))
    throw new Error("Cannot find square root");
}
function aoddModulus(order, fnName) {
  if ((order & _1n2) === _0n2)
    throw new Error(fnName + ": expected odd modulus, got " + order);
}
function sqrt3mod4(Fp, n) {
  const F = Fp;
  const p1div4 = (F.ORDER + _1n2) / _4n;
  const root = F.pow(n, p1div4);
  assertIsSquare(F, root, n);
  return root;
}
function sqrt5mod8(Fp, n) {
  const F = Fp;
  const p5div8 = (F.ORDER - _5n) / _8n;
  const n2 = F.mul(n, _2n);
  const v = F.pow(n2, p5div8);
  const nv = F.mul(n, v);
  const i = F.mul(F.mul(nv, _2n), v);
  const root = F.mul(nv, F.sub(i, F.ONE));
  assertIsSquare(F, root, n);
  return root;
}
function sqrt9mod16(P) {
  const Fp_ = Field(P);
  const tn = tonelliShanks(P);
  const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn(Fp_, c1);
  const c3 = tn(Fp_, Fp_.neg(c1));
  const c4 = (P + _7n) / _16n;
  return ((Fp, n) => {
    const F = Fp;
    let tv1 = F.pow(n, c4);
    let tv2 = F.mul(tv1, c1);
    const tv3 = F.mul(tv1, c2);
    const tv4 = F.mul(tv1, c3);
    const e1 = F.eql(F.sqr(tv2), n);
    const e2 = F.eql(F.sqr(tv3), n);
    tv1 = F.cmov(tv1, tv2, e1);
    tv2 = F.cmov(tv4, tv3, e2);
    const e3 = F.eql(F.sqr(tv2), n);
    const root = F.cmov(tv1, tv2, e3);
    assertIsSquare(F, root, n);
    return root;
  });
}
function tonelliShanks(P) {
  if (P < _3n)
    throw new Error("sqrt is not defined for small field");
  aoddModulus(P, "tonelliShanks");
  let Q = P - _1n2;
  let S = 0;
  while (Q % _2n === _0n2) {
    Q /= _2n;
    S++;
  }
  let Z = _2n;
  const _Fp = Field(P);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n2) / _2n;
  return function tonelliSlow(Fp, n) {
    const F = Fp;
    if (F.is0(n))
      return n;
    if (FpLegendre(F, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S;
    let c = F.mul(F.ONE, cc);
    let t = F.pow(n, Q);
    let R2 = F.pow(n, Q1div2);
    while (!F.eql(t, F.ONE)) {
      if (F.is0(t))
        throw new Error("Cannot find square root: probably non-prime P");
      let i = 1;
      let t_tmp = F.sqr(t);
      while (!F.eql(t_tmp, F.ONE)) {
        i++;
        t_tmp = F.sqr(t_tmp);
        if (i === M)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n2 << BigInt(M - i - 1);
      const b = F.pow(c, exponent);
      M = i;
      c = F.sqr(b);
      t = F.mul(t, c);
      R2 = F.mul(R2, b);
    }
    return R2;
  };
}
function FpSqrt(P) {
  aoddModulus(P, "Fp.sqrt");
  if (P % _4n === _3n)
    return sqrt3mod4;
  if (P % _8n === _5n)
    return sqrt5mod8;
  if (P % _16n === _9n)
    return sqrt9mod16(P);
  return tonelliShanks(P);
}
var FIELD_FIELDS = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField(field) {
  aobject3(field, "field");
  if (typeof field.ORDER !== "bigint")
    throw new TypeError('param "ORDER" is invalid: expected bigint, got ' + typeof field.ORDER);
  asafenumber(field.BYTES, "BYTES");
  asafenumber(field.BITS, "BITS");
  for (const name of FIELD_FIELDS)
    afunction(field[name], "field." + name);
  if (field.BYTES < 1 || field.BITS < 1)
    throw new Error("invalid field: expected BYTES/BITS > 0");
  if (field.ORDER <= _1n2)
    throw new Error("invalid field: expected ORDER > 1, got " + field.ORDER);
  return field;
}
function FpInvertBatch(Fp, nums, passZero = false) {
  validateField(Fp);
  aarray(nums, "nums");
  abool(passZero, "passZero");
  const F = Fp;
  const inverted = new Array(nums.length).fill(passZero ? F.ZERO : void 0);
  const multipliedAcc = nums.reduce((acc, num, i) => {
    if (F.is0(num))
      return acc;
    inverted[i] = acc;
    return F.mul(acc, num);
  }, F.ONE);
  const invertedAcc = F.inv(multipliedAcc);
  nums.reduceRight((acc, num, i) => {
    if (F.is0(num))
      return acc;
    inverted[i] = F.mul(acc, inverted[i]);
    return F.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
function FpLegendre(Fp, n) {
  validateField(Fp);
  const F = Fp;
  aoddModulus(F.ORDER, "FpLegendre");
  const p1mod2 = (F.ORDER - _1n2) / _2n;
  const powered = F.pow(n, p1mod2);
  const yes = F.eql(powered, F.ONE);
  const zero = F.eql(powered, F.ZERO);
  const no = F.eql(powered, F.neg(F.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
function nLength(n, nBitLength) {
  if (nBitLength !== void 0)
    anumber4(nBitLength);
  if (n <= _0n2)
    throw new Error("invalid n length: expected positive n, got " + n);
  if (nBitLength !== void 0 && nBitLength < 1)
    throw new Error("invalid n length: expected positive bit length, got " + nBitLength);
  const bits = bitLen(n);
  if (nBitLength !== void 0 && nBitLength < bits)
    throw new Error(`invalid n length: expected nBitLength (${nBitLength}) >= bitLen(n) (${bits})`);
  const _nBitLength = nBitLength !== void 0 ? nBitLength : bits;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}
var FIELD_SQRT = /* @__PURE__ */ new WeakMap();
var _Field = class {
  constructor(ORDER, opts = {}) {
    __publicField(this, "ORDER");
    __publicField(this, "BITS");
    __publicField(this, "BYTES");
    __publicField(this, "isLE");
    __publicField(this, "ZERO", _0n2);
    __publicField(this, "ONE", _1n2);
    __publicField(this, "_lengths");
    __publicField(this, "_mod");
    if (ORDER <= _1n2)
      throw new Error("invalid field: expected ORDER > 1, got " + ORDER);
    let _nbitLength = void 0;
    this.isLE = false;
    if (opts != null && typeof opts === "object") {
      if (typeof opts.BITS === "number")
        _nbitLength = opts.BITS;
      if (typeof opts.sqrt === "function")
        Object.defineProperty(this, "sqrt", { value: opts.sqrt, enumerable: true });
      if (typeof opts.isLE === "boolean")
        this.isLE = opts.isLE;
      if (opts.allowedLengths)
        this._lengths = Object.freeze(opts.allowedLengths.slice());
      if (typeof opts.modFromBytes === "boolean")
        this._mod = opts.modFromBytes;
    }
    const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
    if (nByteLength > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    this.ORDER = ORDER;
    this.BITS = nBitLength;
    this.BYTES = nByteLength;
    Object.freeze(this);
  }
  create(num) {
    return mod(num, this.ORDER);
  }
  isValid(num) {
    if (typeof num !== "bigint")
      throw new TypeError("invalid field element: expected bigint, got " + typeof num);
    return _0n2 <= num && num < this.ORDER;
  }
  is0(num) {
    return num === _0n2;
  }
  // is valid and invertible
  isValidNot0(num) {
    return !this.is0(num) && this.isValid(num);
  }
  isOdd(num) {
    return (num & _1n2) === _1n2;
  }
  neg(num) {
    return mod(-num, this.ORDER);
  }
  eql(lhs, rhs) {
    return lhs === rhs;
  }
  sqr(num) {
    return mod(num * num, this.ORDER);
  }
  add(lhs, rhs) {
    return mod(lhs + rhs, this.ORDER);
  }
  sub(lhs, rhs) {
    return mod(lhs - rhs, this.ORDER);
  }
  mul(lhs, rhs) {
    return mod(lhs * rhs, this.ORDER);
  }
  pow(num, power) {
    return pow(num, power, this.ORDER);
  }
  div(lhs, rhs) {
    return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
  }
  // Same as above, but doesn't normalize
  sqrN(num) {
    return num * num;
  }
  addN(lhs, rhs) {
    return lhs + rhs;
  }
  subN(lhs, rhs) {
    return lhs - rhs;
  }
  mulN(lhs, rhs) {
    return lhs * rhs;
  }
  inv(num) {
    return invert(num, this.ORDER);
  }
  sqrt(num) {
    let sqrt = FIELD_SQRT.get(this);
    if (!sqrt)
      FIELD_SQRT.set(this, sqrt = FpSqrt(this.ORDER));
    return sqrt(this, num);
  }
  toBytes(num) {
    return this.isLE ? numberToBytesLE(num, this.BYTES) : numberToBytesBE(num, this.BYTES);
  }
  fromBytes(bytes, skipValidation = false) {
    abytes4(bytes);
    const { _lengths: allowedLengths, BYTES, isLE, ORDER, _mod: modFromBytes } = this;
    if (allowedLengths) {
      if (bytes.length < 1 || !allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
        throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
      }
      const padded = new Uint8Array(BYTES);
      padded.set(bytes, isLE ? 0 : padded.length - bytes.length);
      bytes = padded;
    }
    if (bytes.length !== BYTES)
      throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
    let scalar = isLE ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
    if (modFromBytes)
      scalar = mod(scalar, ORDER);
    if (!skipValidation) {
      if (!this.isValid(scalar))
        throw new Error("invalid field element: outside of range 0..ORDER");
    }
    return scalar;
  }
  // TODO: we don't need it here, move out to separate fn
  invertBatch(lst) {
    return FpInvertBatch(this, lst, true);
  }
  // We can't move this out because Fp6, Fp12 implement it
  // and it's unclear what to return in there.
  cmov(a, b, condition) {
    abool(condition, "condition");
    return condition ? b : a;
  }
};
function Field(ORDER, opts = {}) {
  Object.freeze(_Field.prototype);
  return new _Field(ORDER, opts);
}
function getFieldBytesLength(fieldOrder) {
  if (typeof fieldOrder !== "bigint")
    throw new Error("field order must be bigint");
  if (fieldOrder <= _1n2)
    throw new Error("field order must be greater than 1");
  const bitLength = bitLen(fieldOrder - _1n2);
  return Math.ceil(bitLength / 8);
}
function getMinHashLength(fieldOrder) {
  const length = getFieldBytesLength(fieldOrder);
  return length + Math.ceil(length / 2);
}
function mapHashToField(key, fieldOrder, isLE = false) {
  abytes4(key);
  const len = key.length;
  const fieldLen = getFieldBytesLength(fieldOrder);
  const minLen = Math.max(getMinHashLength(fieldOrder), 16);
  if (len < minLen || len > 1024)
    throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
  const num = isLE ? bytesToNumberLE(key) : bytesToNumberBE(key);
  const reduced = mod(num, fieldOrder - _1n2) + _1n2;
  return isLE ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
}

// node_modules/@scure/bip32/node_modules/@noble/curves/abstract/curve.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n3 = /* @__PURE__ */ BigInt(0);
var _1n3 = /* @__PURE__ */ BigInt(1);
var _4n2 = /* @__PURE__ */ BigInt(4);
var BLIND_BYTES = 16;
var BLIND_BITS = 128;
var FW_WINDOW = 5;
var TABLE_BYTES_MAX = /* @__PURE__ */ (() => 2 ** 31)();
function validatePointCons(Point2) {
  const pc = Point2;
  if (typeof pc !== "function")
    throw new TypeError('"Point" expected constructor, got type=' + typeof Point2);
  afunction(pc.fromAffine, "Point.fromAffine");
  afunction(pc.fromBytes, "Point.fromBytes");
  afunction(pc.fromHex, "Point.fromHex");
  aobject3(pc.BASE, "Point.BASE");
  aobject3(pc.ZERO, "Point.ZERO");
  validateField(pc.Fp);
  validateField(pc.Fn);
}
function normalizeZ(c, points) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
  return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
function validateW(W, bits, min = 1) {
  if (!Number.isSafeInteger(W) || W < min || W > bits)
    throw new Error("invalid window size, expected [" + min + ".." + bits + "], got W=" + W);
}
function validateTableBytes(numPoints, fpBytes) {
  const bytes = numPoints * (4 * fpBytes + 128);
  if (bytes > TABLE_BYTES_MAX)
    throw new Error("invalid window size: table would need ~" + Math.ceil(bytes / 2 ** 20) + " MiB, max " + TABLE_BYTES_MAX / 2 ** 20 + " MiB");
}
function probeRandomBytes(randomBytes6, length) {
  if (randomBytes6 === void 0)
    return void 0;
  afunction(randomBytes6, "randomBytes");
  try {
    const probe = randomBytes6(length);
    if (!isBytes4(probe) || probe.length !== length)
      return void 0;
  } catch {
    return void 0;
  }
  return randomBytes6;
}
function validateMSMPoints(points, c) {
  aarray(points, "points");
  points.forEach((p, i) => {
    if (!(p instanceof c))
      throw new Error("invalid point at index " + i);
  });
}
function validateMSMScalars(scalars, field, maxScalar) {
  if (!Array.isArray(scalars))
    throw new Error("array of scalars expected");
  scalars.forEach((s, i) => {
    const ok = maxScalar === void 0 ? field.isValid(s) : isPosBig(s) && s < maxScalar;
    if (!ok)
      throw new Error("invalid scalar at index " + i);
  });
}
var pointWindowSizes = /* @__PURE__ */ new WeakMap();
function getWindowSize(P) {
  return pointWindowSizes.get(P) || 1;
}
function oddMultiples(p, size) {
  const dbl = p.double();
  const t = [p];
  for (let j = 1; j < size; j++)
    t.push(t[j - 1].add(dbl));
  return t;
}
function wnafDigits(n, W) {
  const size = 2 ** W;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const d = [];
  while (n > _0n3) {
    let w = 0;
    if (n & _1n3) {
      w = Number(n & mask);
      if (w >= half)
        w -= size;
      n -= BigInt(w);
    }
    d.push(w);
    n >>= _1n3;
  }
  return d;
}
function signedWindowDigits(n, W, windows) {
  const size = 2 ** W;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const shiftBy = BigInt(W);
  const d = [];
  for (let w = 0; w < windows; w++) {
    let v = Number(n & mask);
    n >>= shiftBy;
    if (v > half) {
      v -= size;
      n += _1n3;
    }
    d.push(v);
  }
  if (n !== _0n3)
    throw new Error("invalid wnaf");
  return d;
}
function wnafWalk(zero, tables, digits) {
  let max = 0;
  for (const d of digits)
    max = Math.max(max, d.length);
  let acc = zero;
  for (let bit = max - 1; bit >= 0; bit--) {
    if (bit !== max - 1)
      acc = acc.double();
    for (let i = 0; i < digits.length; i++) {
      const w = digits[i][bit];
      if (w) {
        const item = tables[i][Math.abs(w) - 1 >> 1];
        acc = acc.add(w < 0 ? item.negate() : item);
      }
    }
  }
  return acc;
}
var ScalarMultiplier = class {
  // Parametrized with a given Point class (not individual point)
  constructor(Point2, randomBytes6) {
    __publicField(this, "Point");
    __publicField(this, "BASE");
    __publicField(this, "ZERO");
    __publicField(this, "randomBytes");
    __publicField(this, "wnafPrecomputes", /* @__PURE__ */ new WeakMap());
    __publicField(this, "baseCanBeBlinded");
    __publicField(this, "bits");
    validatePointCons(Point2);
    this.randomBytes = probeRandomBytes(randomBytes6, BLIND_BYTES);
    this.Point = Point2;
    this.BASE = Point2.BASE;
    this.ZERO = Point2.ZERO;
    this.bits = Point2.Fn.BITS;
  }
  /**
   * Creates a signed fixed-window wNAF precomputation table: for every window w, the
   * multiples `[1..2^(W−1)]⋅2^(w⋅W)⋅P`, flattened. All doublings are baked into the table,
   * so cached multiplication is additions-only. `windows = ceil(bits/W) + 1`: the extra
   * window absorbs the final carry of signed-digit recoding.
   * For a 256-bit curve and W=6, the table is 44⋅32 = 1408 points.
   * @param point - Point instance
   * @param W - window size
   * @param bits - scalar bitlength the table must cover
   */
  buildWnafTable(point, W, bits) {
    const windows = Math.ceil(bits / W) + 1;
    const half = 2 ** (W - 1);
    const comp = [];
    let base = point;
    for (let w = 0; w < windows; w++) {
      let acc = base;
      for (let i = 0; i < half; i++) {
        comp.push(acc);
        acc = acc.add(base);
      }
      base = comp[comp.length - 1].double();
    }
    return { W, bits, windows, comp };
  }
  /**
   * Implements ec multiplication using precomputed signed fixed-window wNAF tables.
   * Constant-time: fixed window count with one table addition per window — zero digits feed
   * the fake accumulator — and no doublings; the lookup scans the whole window slice.
   * Scalar bounds are validated by the public entry points ({@link ScalarMultiplier.mulCT},
   * {@link ScalarMultiplier.mulCTBlinded}, {@link ScalarMultiplier.mulUnsafe});
   * signedWindowDigits throws if `n` exceeds the table.
   * @returns real and fake (for const-time) points
   */
  wnafCachedCT(precomputes, n) {
    const { W, windows, comp } = precomputes;
    const half = 2 ** (W - 1);
    const digits = signedWindowDigits(n, W, windows);
    let p = this.ZERO;
    let f = this.BASE;
    for (let w = 0; w < windows; w++) {
      const digit = digits[w];
      const start = w * half;
      const idx = Math.abs(digit) - 1;
      let sel = comp[start];
      for (let i = 1; i < half; i++)
        sel = i === idx ? comp[start + i] : sel;
      const neg = sel.negate();
      if (digit === 0)
        f = f.add(comp[start]);
      else
        p = p.add(digit < 0 ? neg : sel);
    }
    return { p, f };
  }
  // Cache key is point identity plus (W, bits); at most two entries exist per point (public-width
  // `Fn.BITS` and blinded `Fn.BITS + BLIND_BITS`). Callers must not reuse the same point with
  // incompatible `transform(...)` layouts and expect a separate cache entry.
  getWnafPrecomputes(W, point, bits, transform) {
    let entries = this.wnafPrecomputes.get(point);
    let comp = entries?.find((entry) => entry.W === W && entry.bits === bits);
    if (!comp) {
      comp = this.buildWnafTable(point, W, bits);
      if (typeof transform === "function")
        comp = { ...comp, comp: transform(comp.comp) };
      if (!entries) {
        entries = [];
        this.wnafPrecomputes.set(point, entries);
      }
      entries.push(comp);
    }
    return comp;
  }
  assertPoint(point) {
    if (!(point instanceof this.Point))
      throw new TypeError('"point" expected Point instance, got type=' + typeof point);
  }
  // Shared prologue of the constant-time entry points. Rejects scalar 0: in key/signature-style
  // callers a zero scalar means broken upstream plumbing, and concrete Points already reject it.
  // Uses inRange instead of Fn.isValidNot0: validateField() only certifies the arithmetic subset.
  validateMulInput(point, scalar) {
    this.assertPoint(point);
    if (!inRange(scalar, _1n3, this.Point.Fn.ORDER))
      throw new Error("invalid scalar");
  }
  // Constant-time dispatch shared by mulCT / mulCTBlinded. Un-precomputed points (W===1, e.g.
  // ECDH peer keys) skip building a throwaway cached table in favor of a small fixed-window
  // multiply. `n` must be < 2^bits.
  runCT(point, n, bits, transform) {
    const W = getWindowSize(point);
    if (W === 1)
      return this.fixedWindowCT(point, n, bits);
    return this.wnafCachedCT(this.getWnafPrecomputes(W, point, bits, transform), n);
  }
  mulCT(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    return this.runCT(point, scalar, this.bits, transform);
  }
  mulCTBlinded(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    if (this.randomBytes === void 0)
      throw new Error("randomBytes is required for scalar blinding");
    const bits = this.Point.Fn.BITS + BLIND_BITS;
    const blind = this.randomBytes(BLIND_BYTES);
    if (!isBytes4(blind) || blind.length !== BLIND_BYTES)
      throw new Error("randomBytes returned invalid byte array");
    blind[0] = blind[0] & 63 | 128;
    const n = scalar + bytesToNumberBE(blind) * this.Point.Fn.ORDER;
    return this.runCT(point, n, bits, transform);
  }
  /**
   * Constant-time multiplication `n*point` for an un-precomputed point, via a small fixed window.
   * A cached wNAF table only pays off when reused; a flat 2^FW_WINDOW table (`size-1` adds) is
   * far cheaper to build for a single use. The point-operation sequence is independent of `n`:
   * build the table, then per window exactly FW_WINDOW doublings, a data-oblivious scan over
   * every table entry, and one addition (adds the identity when the window digit is 0 — never
   * skipped).
   *
   * `n` must be `< 2^bits`. Assumes complete addition (adding the identity costs the same as any
   * add), which holds for the Weierstrass/Edwards point types used here. The table is left in
   * projective form (no normalizeZ): normalizing this small a table costs more than the
   * mixed-add savings it would buy for a single multiply.
   * @returns real point `p`; `f` duplicates it only to match {@link wnafCachedCT}'s return shape
   * (this path needs no fake accumulator — its op-count is already scalar-independent).
   */
  fixedWindowCT(point, n, bits) {
    const W = FW_WINDOW;
    const size = 1 << W;
    const mask = bitMask(W);
    const table = new Array(size);
    table[0] = this.ZERO;
    for (let i = 1; i < size; i++)
      table[i] = table[i - 1].add(point);
    const windows = Math.ceil(bits / W);
    let acc = this.ZERO;
    for (let window = windows - 1; window >= 0; window--) {
      if (window !== windows - 1)
        for (let d = 0; d < W; d++)
          acc = acc.double();
      const digit = Number(n >> BigInt(window * W) & mask);
      let sel = table[0];
      for (let i = 1; i < size; i++)
        sel = i === digit ? table[i] : sel;
      acc = acc.add(sel);
    }
    return { p: acc, f: acc };
  }
  shouldBlind(point, cofactor) {
    if (this.randomBytes === void 0)
      return false;
    if (cofactor === _1n3)
      return true;
    if (point !== this.BASE)
      return false;
    if (this.baseCanBeBlinded === void 0)
      this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0();
    return this.baseCanBeBlinded;
  }
  mulSecret(point, scalar, cofactor, transform) {
    return this.shouldBlind(point, cofactor) ? this.mulCTBlinded(point, scalar, transform) : this.mulCT(point, scalar, transform);
  }
  mulUnsafe(point, scalar, transform) {
    this.assertPoint(point);
    if (!isPosBig(scalar))
      throw new Error("invalid scalar");
    const W = getWindowSize(point);
    if (W === 1 || scalar >= this.Point.Fn.ORDER)
      return mulAddUnsafe(this.Point, [point], [scalar], true);
    const precomputes = this.getWnafPrecomputes(W, point, this.bits, transform);
    return this.wnafCachedCT(precomputes, scalar).p;
  }
  // Remembers the window size used for precomputed wNAF multiplication of the given point
  // and drops any previously built tables. Usually only the base point is precomputed.
  // W=1 resets the point to the un-precomputed (table-less) paths.
  // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
  setWindowSize(point, W) {
    this.assertPoint(point);
    validateW(W, this.bits);
    const windows = Math.ceil((this.bits + BLIND_BITS) / W) + 1;
    validateTableBytes(windows * 2 ** (W - 1), this.Point.Fp.BYTES);
    pointWindowSizes.set(point, W);
    this.wnafPrecomputes.delete(point);
  }
  // True when a window size is set: tables themselves are built lazily on first multiply.
  hasWindowSize(point) {
    return getWindowSize(point) !== 1;
  }
};
function mulAddUnsafe(c, points, scalars, allowOversized = false) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  abool(allowOversized, "allowOversized");
  validateMSMScalars(scalars, c.Fn, allowOversized ? c.Fn.ORDER ** _4n2 : void 0);
  if (points.length !== scalars.length)
    throw new Error("arrays of points and scalars must have equal length");
  const tables = points.map((p) => oddMultiples(p, 4));
  const digits = scalars.map((n) => wnafDigits(n, 4));
  return wnafWalk(c.ZERO, tables, digits);
}
function createField(order, field, isLE) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField(field);
    return field;
  } else {
    return Field(order, { isLE });
  }
}
function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
  if (type !== "weierstrass" && type !== "edwards")
    throw new Error('expected curve type "weierstrass" or "edwards"');
  if (FpFnLE === void 0)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  validateObject(curveOpts);
  for (const p of ["p", "n", "h"]) {
    const val = CURVE[p];
    if (!(isPosBig(val) && val !== _0n3))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
  const Fn2 = createField(CURVE.n, curveOpts.Fn, FpFnLE);
  const _b = type === "weierstrass" ? "b" : "d";
  const params = ["Gx", "Gy", "a", _b];
  for (const p of params) {
    if (!Fp.isValid(CURVE[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze(Object.assign({}, CURVE));
  return { CURVE, Fp, Fn: Fn2 };
}
function createKeygen(randomSecretKey, getPublicKey) {
  return function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  };
}

// node_modules/@scure/bip32/node_modules/@noble/hashes/hmac.js
var _HMAC = class {
  constructor(hash, key) {
    __publicField(this, "oHash");
    __publicField(this, "iHash");
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "finished", false);
    __publicField(this, "destroyed", false);
    ahash2(hash);
    abytes3(key, void 0, "key");
    this.iHash = hash.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("expected Hash instance");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54;
    this.iHash.update(pad);
    this.oHash = hash.create();
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54 ^ 92;
    this.oHash.update(pad);
    clean2(pad);
  }
  update(buf) {
    aexists2(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists2(this);
    aoutput2(out, this);
    this.finished = true;
    const buf = out.subarray(0, this.outputLen);
    this.iHash.digestInto(buf);
    this.oHash.update(buf);
    this.oHash.digestInto(buf);
    this.destroy();
  }
  digest() {
    const out = new Uint8Array(this.oHash.outputLen);
    this.digestInto(out);
    return out;
  }
  _cloneInto(to) {
    to || (to = Object.create(Object.getPrototypeOf(this), {}));
    const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.canXOF = canXOF;
    to.oHash = oHash._cloneInto(to.oHash);
    to.iHash = iHash._cloneInto(to.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac = /* @__PURE__ */ (() => {
  const hmac_ = ((hash, key, message) => new _HMAC(hash, key).update(message).digest());
  hmac_.create = (hash, key) => new _HMAC(hash, key);
  return hmac_;
})();

// node_modules/@scure/bip32/node_modules/@noble/curves/abstract/der.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n4 = /* @__PURE__ */ BigInt(0);
var DERErr = class extends Error {
  constructor(m = "") {
    super(m);
  }
};
var _DER = {
  // asn.1 DER encoding utils
  Err: DERErr,
  // Basic building block is TLV (Tag-Length-Value)
  _tlv: {
    encode: (tag, data) => {
      const { Err: E } = _DER;
      asafenumber(tag, "tag");
      if (tag < 0 || tag > 255)
        throw new E("tlv.encode: wrong tag");
      astring(data, "data");
      if (data.length & 1)
        throw new E("tlv.encode: unpadded data");
      const dataLen = data.length / 2;
      const len = numberToHexUnpadded(dataLen);
      if (len.length / 2 & 128)
        throw new E("tlv.encode: long form length too big");
      const lenLen = dataLen > 127 ? numberToHexUnpadded(len.length / 2 | 128) : "";
      const t = numberToHexUnpadded(tag);
      return t + lenLen + len + data;
    },
    // v - value, l - left bytes (unparsed)
    decode(tag, data) {
      const { Err: E } = _DER;
      data = abytes4(data, void 0, "DER data");
      let pos = 0;
      if (tag < 0 || tag > 255)
        throw new E("tlv.decode: wrong tag");
      if (data.length < 2 || data[pos++] !== tag)
        throw new E("tlv.decode: wrong tlv");
      const first = data[pos++];
      const isLong = !!(first & 128);
      let length = 0;
      if (!isLong)
        length = first;
      else {
        const lenLen = first & 127;
        if (!lenLen)
          throw new E("tlv.decode(long): indefinite length not supported");
        if (lenLen > 4)
          throw new E("tlv.decode(long): byte length is too big");
        const lengthBytes = data.subarray(pos, pos + lenLen);
        if (lengthBytes.length !== lenLen)
          throw new E("tlv.decode: length bytes not complete");
        if (lengthBytes[0] === 0)
          throw new E("tlv.decode(long): zero leftmost byte");
        for (const b of lengthBytes)
          length = length << 8 | b;
        pos += lenLen;
        if (length < 128)
          throw new E("tlv.decode(long): not minimal encoding");
      }
      const v = data.subarray(pos, pos + length);
      if (v.length !== length)
        throw new E("tlv.decode: wrong value length");
      return { v, l: data.subarray(pos + length) };
    }
  },
  // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
  // since we always use positive integers here. It must always be empty:
  // - add zero byte if exists
  // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
  _int: {
    encode(num) {
      const { Err: E } = _DER;
      abignumber(num);
      if (num < _0n4)
        throw new E("integer: negative integers are not allowed");
      let hex = numberToHexUnpadded(num);
      if (Number.parseInt(hex[0], 16) & 8)
        hex = "00" + hex;
      if (hex.length & 1)
        throw new E("unexpected DER parsing assertion: unpadded hex");
      return hex;
    },
    decode(data) {
      const { Err: E } = _DER;
      if (data.length < 1)
        throw new E("invalid signature integer: empty");
      if (data[0] & 128)
        throw new E("invalid signature integer: negative");
      if (data.length > 1 && data[0] === 0 && !(data[1] & 128))
        throw new E("invalid signature integer: unnecessary leading zero");
      return bytesToNumberBE(data);
    }
  },
  toSig(bytes) {
    const { Err: E, _int: int, _tlv: tlv } = _DER;
    const data = abytes4(bytes, void 0, "signature");
    const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
    if (seqLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
    const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
    if (sLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    return { r: int.decode(rBytes), s: int.decode(sBytes) };
  },
  hexFromSig(sig) {
    const { _tlv: tlv, _int: int } = _DER;
    validateObject(sig, { r: "bigint", s: "bigint" }, {}, "sig");
    const rs = tlv.encode(2, int.encode(sig.r));
    const ss = tlv.encode(2, int.encode(sig.s));
    const seq = rs + ss;
    return tlv.encode(48, seq);
  }
};
var DER = /* @__PURE__ */ (() => {
  Object.freeze(_DER._tlv);
  Object.freeze(_DER._int);
  return Object.freeze(_DER);
})();

// node_modules/@scure/bip32/node_modules/@noble/curves/abstract/weierstrass.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var divNearest = (num, den) => (num + (num >= 0 ? den : -den) / _2n2) / den;
function _splitEndoScalar(k, basis, n) {
  aInRange("scalar", k, _0n5, n);
  const [[a1, b1], [a2, b2]] = basis;
  const c1 = divNearest(b2 * k, n);
  const c2 = divNearest(-b1 * k, n);
  let k1 = k - c1 * a1 - c2 * a2;
  let k2 = -c1 * b1 - c2 * b2;
  const k1neg = k1 < _0n5;
  const k2neg = k2 < _0n5;
  if (k1neg)
    k1 = -k1;
  if (k2neg)
    k2 = -k2;
  const MAX_NUM = bitMask(Math.ceil(bitLen(n) / 2)) + _1n4;
  if (k1 < _0n5 || k1 >= MAX_NUM || k2 < _0n5 || k2 >= MAX_NUM) {
    throw new Error("splitScalar (endomorphism): failed for k");
  }
  return { k1neg, k1, k2neg, k2 };
}
function validateSigFormat(format) {
  if (!["compact", "recovered", "der"].includes(format))
    throw new Error('Signature format must be "compact", "recovered", or "der"');
  return format;
}
function validateSigOpts(opts, def) {
  validateObject(opts);
  const optsn = {};
  for (let optName of Object.keys(def)) {
    optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
  }
  abool(optsn.lowS, "lowS");
  abool(optsn.prehash, "prehash");
  if (optsn.format !== void 0)
    validateSigFormat(optsn.format);
  return optsn;
}
var _0n5 = /* @__PURE__ */ BigInt(0);
var _1n4 = /* @__PURE__ */ BigInt(1);
var _2n2 = /* @__PURE__ */ BigInt(2);
var _3n2 = /* @__PURE__ */ BigInt(3);
var _4n3 = /* @__PURE__ */ BigInt(4);
function weierstrass(params, extraOpts = {}) {
  const validated = createCurveFields("weierstrass", params, extraOpts);
  const Fp = validated.Fp;
  const Fn2 = validated.Fn;
  let CURVE = validated.CURVE;
  const { h: cofactor, n: CURVE_ORDER } = CURVE;
  validateObject(extraOpts, {}, {
    allowInfinityPoint: "boolean",
    clearCofactor: "function",
    isTorsionFree: "function",
    fromBytes: "function",
    toBytes: "function",
    endo: "object",
    randomBytes: "function"
  });
  const { endo, allowInfinityPoint } = extraOpts;
  const randomBytes6 = extraOpts.randomBytes === void 0 ? randomBytes3 : extraOpts.randomBytes;
  if (endo) {
    if (!Fp.is0(CURVE.a) || typeof endo.beta !== "bigint" || !Array.isArray(endo.basises)) {
      throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    }
  }
  const lengths = getWLengths(Fp, Fn2);
  function assertCompressionIsSupported() {
    if (!Fp.isOdd)
      throw new Error("compression is not supported: Field does not have .isOdd()");
  }
  function pointToBytes(_c, point, isCompressed) {
    if (allowInfinityPoint && point.is0())
      return Uint8Array.of(0);
    const { x, y } = point.toAffine();
    const bx = Fp.toBytes(x);
    abool(isCompressed, "isCompressed");
    if (isCompressed) {
      assertCompressionIsSupported();
      const hasEvenY = !Fp.isOdd(y);
      return concatBytes3(pprefix(hasEvenY), bx);
    } else {
      return concatBytes3(Uint8Array.of(4), bx, Fp.toBytes(y));
    }
  }
  function pointFromBytes(bytes) {
    abytes4(bytes, void 0, "Point");
    const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
    const length = bytes.length;
    const head = bytes[0];
    const tail = bytes.subarray(1);
    if (allowInfinityPoint && length === 1 && head === 0)
      return { x: Fp.ZERO, y: Fp.ZERO };
    if (length === comp && (head === 2 || head === 3)) {
      const x = Fp.fromBytes(tail);
      if (!Fp.isValid(x))
        throw new Error("bad point: is not on curve, wrong x");
      const y2 = weierstrassEquation(x);
      let y;
      try {
        y = Fp.sqrt(y2);
      } catch (sqrtError) {
        const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
        throw new Error("bad point: is not on curve, sqrt error" + err);
      }
      assertCompressionIsSupported();
      const evenY = Fp.isOdd(y);
      const evenH = (head & 1) === 1;
      if (evenH !== evenY)
        y = Fp.neg(y);
      return { x, y };
    } else if (length === uncomp && head === 4) {
      const L = Fp.BYTES;
      const x = Fp.fromBytes(tail.subarray(0, L));
      const y = Fp.fromBytes(tail.subarray(L, L * 2));
      if (!isValidXY(x, y))
        throw new Error("bad point: is not on curve");
      return { x, y };
    } else {
      throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
    }
  }
  const encodePoint = extraOpts.toBytes === void 0 ? pointToBytes : extraOpts.toBytes;
  const decodePoint = extraOpts.fromBytes === void 0 ? pointFromBytes : extraOpts.fromBytes;
  const b3 = Fp.mul(CURVE.b, _3n2);
  const mulA = Fp.is0(CURVE.a) ? (_) => Fp.ZERO : (x) => Fp.mul(CURVE.a, x);
  function weierstrassEquation(x) {
    const x2 = Fp.sqr(x);
    const x3 = Fp.mul(x2, x);
    return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
  }
  function isValidXY(x, y) {
    const left = Fp.sqr(y);
    const right = weierstrassEquation(x);
    return Fp.eql(left, right);
  }
  if (!isValidXY(CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n3);
  const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
  if (Fp.is0(Fp.add(_4a3, _27b2)))
    throw new Error("bad curve params: a or b");
  function acoord(title, n, banZero = false) {
    if (!Fp.isValid(n) || banZero && Fp.is0(n))
      throw new Error(`bad point coordinate ${title}`);
    return n;
  }
  function aprjpoint(other) {
    if (!(other instanceof Point2))
      throw new Error("Weierstrass Point expected");
  }
  function splitEndoScalarN(k) {
    if (!endo || !endo.basises)
      throw new Error("no endo");
    return _splitEndoScalar(k, endo.basises, Fn2.ORDER);
  }
  function pushWnafPair(points, scalars, p, k) {
    if (!Fn2.isValid(k))
      throw new RangeError("invalid scalar: out of range");
    if (endo) {
      const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(k);
      const psi = new Point2(Fp.mul(p.X, endo.beta), p.Y, p.Z);
      points.push(k1neg ? p.negate() : p, k2neg ? psi.negate() : psi);
      scalars.push(k1, k2);
    } else {
      points.push(p);
      scalars.push(k);
    }
  }
  const validityCache = /* @__PURE__ */ new WeakSet();
  const _Point = class _Point {
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    constructor(X, Y, Z) {
      __publicField(this, "X");
      __publicField(this, "Y");
      __publicField(this, "Z");
      this.X = acoord("x", X);
      this.Y = acoord("y", Y, true);
      this.Z = acoord("z", Z);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    static fromAffine(p) {
      const { x, y } = p || {};
      if (!p || !Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("invalid affine point");
      if (p instanceof _Point)
        throw new Error("projective point not allowed");
      if (Fp.is0(x) && Fp.is0(y))
        return _Point.ZERO;
      return new _Point(x, y, Fp.ONE);
    }
    static fromBytes(bytes) {
      const P = _Point.fromAffine(decodePoint(abytes4(bytes, void 0, "point")));
      P.assertValidity();
      return P;
    }
    static fromHex(hex) {
      return _Point.fromBytes(hexToBytes3(hex));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    /**
     * @param isLazy - true will defer table computation until the first multiplication
     */
    precompute(windowSize = 6, isLazy = true) {
      wnaf.setWindowSize(this, windowSize);
      if (!isLazy)
        this.multiply(_3n2);
      return this;
    }
    // TODO: return `this`
    /** A point on curve is valid if it conforms to equation. */
    assertValidity() {
      const p = this;
      if (p.is0()) {
        if (extraOpts.allowInfinityPoint && Fp.is0(p.X) && Fp.eql(p.Y, Fp.ONE) && Fp.is0(p.Z))
          return;
        throw new Error("bad point: ZERO");
      }
      if (validityCache.has(p))
        return;
      const { x, y } = p.toAffine();
      if (!Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("bad point: x or y not field elements");
      if (!isValidXY(x, y))
        throw new Error("bad point: equation left != right");
      if (!p.isTorsionFree())
        throw new Error("bad point: not in prime-order subgroup");
      validityCache.add(p);
    }
    hasEvenY() {
      const { y } = this.toAffine();
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
      return !Fp.isOdd(y);
    }
    /** Compare one point to another. */
    equals(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
      const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
      return U1 && U2;
    }
    /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
    negate() {
      return new _Point(this.X, Fp.neg(this.Y), this.Z);
    }
    // Renes-Costello-Batina exception-free doubling formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 3
    // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
    double() {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X1);
      let t1 = Fp.mul(Y1, Y1);
      let t2 = Fp.mul(Z1, Z1);
      let t3 = Fp.mul(X1, Y1);
      t3 = Fp.add(t3, t3);
      Z3 = Fp.mul(X1, Z1);
      Z3 = Fp.add(Z3, Z3);
      X3 = mulA(Z3);
      Y3 = Fp.mul(b3, t2);
      Y3 = Fp.add(X3, Y3);
      X3 = Fp.sub(t1, Y3);
      Y3 = Fp.add(t1, Y3);
      Y3 = Fp.mul(X3, Y3);
      X3 = Fp.mul(t3, X3);
      Z3 = Fp.mul(b3, Z3);
      t2 = mulA(t2);
      t3 = Fp.sub(t0, t2);
      t3 = mulA(t3);
      t3 = Fp.add(t3, Z3);
      Z3 = Fp.add(t0, t0);
      t0 = Fp.add(Z3, t0);
      t0 = Fp.add(t0, t2);
      t0 = Fp.mul(t0, t3);
      Y3 = Fp.add(Y3, t0);
      t2 = Fp.mul(Y1, Z1);
      t2 = Fp.add(t2, t2);
      t0 = Fp.mul(t2, t3);
      X3 = Fp.sub(X3, t0);
      Z3 = Fp.mul(t2, t1);
      Z3 = Fp.add(Z3, Z3);
      Z3 = Fp.add(Z3, Z3);
      return new _Point(X3, Y3, Z3);
    }
    // Renes-Costello-Batina exception-free addition formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 1
    // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
    add(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X2);
      let t1 = Fp.mul(Y1, Y2);
      let t2 = Fp.mul(Z1, Z2);
      let t3 = Fp.add(X1, Y1);
      let t4 = Fp.add(X2, Y2);
      t3 = Fp.mul(t3, t4);
      t4 = Fp.add(t0, t1);
      t3 = Fp.sub(t3, t4);
      t4 = Fp.add(X1, Z1);
      let t5 = Fp.add(X2, Z2);
      t4 = Fp.mul(t4, t5);
      t5 = Fp.add(t0, t2);
      t4 = Fp.sub(t4, t5);
      t5 = Fp.add(Y1, Z1);
      X3 = Fp.add(Y2, Z2);
      t5 = Fp.mul(t5, X3);
      X3 = Fp.add(t1, t2);
      t5 = Fp.sub(t5, X3);
      Z3 = mulA(t4);
      X3 = Fp.mul(b3, t2);
      Z3 = Fp.add(X3, Z3);
      X3 = Fp.sub(t1, Z3);
      Z3 = Fp.add(t1, Z3);
      Y3 = Fp.mul(X3, Z3);
      t1 = Fp.add(t0, t0);
      t1 = Fp.add(t1, t0);
      t2 = mulA(t2);
      t4 = Fp.mul(b3, t4);
      t1 = Fp.add(t1, t2);
      t2 = Fp.sub(t0, t2);
      t2 = mulA(t2);
      t4 = Fp.add(t4, t2);
      t0 = Fp.mul(t1, t4);
      Y3 = Fp.add(Y3, t0);
      t0 = Fp.mul(t5, t4);
      X3 = Fp.mul(t3, X3);
      X3 = Fp.sub(X3, t0);
      t0 = Fp.mul(t3, t1);
      Z3 = Fp.mul(t5, Z3);
      Z3 = Fp.add(Z3, t0);
      return new _Point(X3, Y3, Z3);
    }
    subtract(other) {
      aprjpoint(other);
      return this.add(other.negate());
    }
    is0() {
      return this.equals(_Point.ZERO);
    }
    /**
     * Constant time multiplication.
     * Uses precomputed tables (signed fixed-window wNAF) when available.
     * Uses scalar blinding and avoids endomorphism splitting in the secret-scalar path.
     * @param scalar - by which the point would be multiplied
     * @returns New point
     */
    multiply(scalar) {
      if (!Fn2.isValidNot0(scalar))
        throw new RangeError("invalid scalar: out of range");
      const { p, f } = wnaf.mulSecret(this, scalar, cofactor, normalize);
      return normalize([p, f])[0];
    }
    /**
     * Non-constant-time multiplication. Uses width-4 wNAF with GLV endomorphism splitting
     * when available (two half-width scalars sharing one halved doubling chain).
     * It's faster, but should only be used when you don't care about
     * an exposed secret key e.g. sig verification, which works over *public* keys.
     */
    multiplyUnsafe(scalar) {
      const p = this;
      const sc = scalar;
      if (!Fn2.isValid(sc))
        throw new RangeError("invalid scalar: out of range");
      if (sc === _0n5 || p.is0())
        return _Point.ZERO;
      if (sc === _1n4)
        return p;
      if (wnaf.hasWindowSize(this))
        return wnaf.mulUnsafe(p, sc, normalize);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, p, sc);
      return mulAddUnsafe(_Point, points, scalars);
    }
    /**
     * Non-constant-time double-scalar multiplication `a⋅this + b⋅other` (Strauss–Shamir).
     * Both walks share one doubling chain via {@link mulAddUnsafe}, and GLV endomorphism
     * (when available) halves the chain again by splitting each scalar into two half-width
     * parts. Used by ECDSA verification and public-key recovery for `R = u1⋅G + u2⋅P`.
     * Only for public scalars.
     */
    mulAddUnsafe(a, other, b) {
      aprjpoint(other);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, this, a);
      pushWnafPair(points, scalars, other, b);
      return mulAddUnsafe(_Point, points, scalars);
    }
    /**
     * Converts Projective point to affine (x, y) coordinates.
     * (X, Y, Z) ∋ (x=X/Z, y=Y/Z).
     * @param invertedZ - Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
     */
    toAffine(invertedZ) {
      const p = this;
      let iz = invertedZ;
      if (iz != null && !Fp.isValid(iz))
        throw new RangeError('"invertedZ" expected valid field element');
      const { X, Y, Z } = p;
      if (Fp.eql(Z, Fp.ONE))
        return { x: X, y: Y };
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.ONE : Fp.inv(Z);
      const x = Fp.mul(X, iz);
      const y = Fp.mul(Y, iz);
      const zz = Fp.mul(Z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x, y };
    }
    /**
     * Checks whether Point is free of torsion elements (is in prime subgroup).
     * Always torsion-free for cofactor=1 curves.
     */
    isTorsionFree() {
      const { isTorsionFree } = extraOpts;
      if (cofactor === _1n4)
        return true;
      if (isTorsionFree)
        return isTorsionFree(_Point, this);
      return wnaf.mulUnsafe(this, CURVE_ORDER).is0();
    }
    clearCofactor() {
      const { clearCofactor } = extraOpts;
      if (cofactor === _1n4)
        return this;
      if (clearCofactor)
        return clearCofactor(_Point, this);
      return this.multiplyUnsafe(cofactor);
    }
    isSmallOrder() {
      if (cofactor === _1n4)
        return this.is0();
      return this.clearCofactor().is0();
    }
    toBytes(isCompressed = true) {
      abool(isCompressed, "isCompressed");
      this.assertValidity();
      return encodePoint(_Point, this, isCompressed);
    }
    toHex(isCompressed = true) {
      return bytesToHex3(this.toBytes(isCompressed));
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
  };
  __publicField(_Point, "BASE", new _Point(CURVE.Gx, CURVE.Gy, Fp.ONE));
  __publicField(_Point, "ZERO", new _Point(Fp.ZERO, Fp.ONE, Fp.ZERO));
  __publicField(_Point, "Fp", Fp);
  __publicField(_Point, "Fn", Fn2);
  let Point2 = _Point;
  const normalize = (points) => normalizeZ(Point2, points);
  const wnaf = new ScalarMultiplier(Point2, randomBytes6);
  if (wnaf.bits >= 6)
    Point2.BASE.precompute(6);
  Object.freeze(Point2.prototype);
  Object.freeze(Point2);
  return Point2;
}
function pprefix(hasEvenY) {
  return Uint8Array.of(hasEvenY ? 2 : 3);
}
function getWLengths(Fp, Fn2) {
  return {
    secretKey: Fn2.BYTES,
    publicKey: 1 + Fp.BYTES,
    publicKeyUncompressed: 1 + 2 * Fp.BYTES,
    publicKeyHasPrefix: true,
    // Raw compact `(r || s)` signature width; DER and recovered signatures use
    // different lengths outside this helper.
    signature: 2 * Fn2.BYTES
  };
}
function ecdh(Point2, ecdhOpts = {}) {
  validatePointCons(Point2);
  const { Fn: Fn2 } = Point2;
  const randomBytes_ = ecdhOpts.randomBytes === void 0 ? randomBytes3 : ecdhOpts.randomBytes;
  const lengths = Object.assign(getWLengths(Point2.Fp, Fn2), {
    seed: Math.max(getMinHashLength(Fn2.ORDER), 16)
  });
  function isValidSecretKey(secretKey) {
    try {
      const num = Fn2.fromBytes(secretKey);
      return Fn2.isValidNot0(num);
    } catch (error) {
      return false;
    }
  }
  function isValidPublicKey(publicKey, isCompressed) {
    const { publicKey: comp, publicKeyUncompressed } = lengths;
    try {
      const l = publicKey.length;
      if (isCompressed === true && l !== comp)
        return false;
      if (isCompressed === false && l !== publicKeyUncompressed)
        return false;
      return !!Point2.fromBytes(publicKey);
    } catch (error) {
      return false;
    }
  }
  function randomSecretKey(seed) {
    seed = seed === void 0 ? randomBytes_(lengths.seed) : seed;
    return mapHashToField(abytes4(seed, lengths.seed, "seed"), Fn2.ORDER);
  }
  function getPublicKey(secretKey, isCompressed = true) {
    return Point2.BASE.multiply(Fn2.fromBytes(secretKey)).toBytes(isCompressed);
  }
  function isProbPub(item) {
    const { secretKey, publicKey, publicKeyUncompressed } = lengths;
    const allowedLengths = Fn2._lengths;
    if (!isBytes4(item))
      return void 0;
    const l = abytes4(item, void 0, "key").length;
    const isPub = l === publicKey || l === publicKeyUncompressed;
    const isSec = l === secretKey || !!allowedLengths?.includes(l);
    if (isPub && isSec)
      return void 0;
    return isPub;
  }
  function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
    if (isProbPub(secretKeyA) === true)
      throw new Error("first arg must be private key");
    if (isProbPub(publicKeyB) === false)
      throw new Error("second arg must be public key");
    const s = Fn2.fromBytes(secretKeyA);
    const b = Point2.fromBytes(publicKeyB);
    return b.multiply(s).toBytes(isCompressed);
  }
  const utils = {
    isValidSecretKey,
    isValidPublicKey,
    randomSecretKey
  };
  const keygen = createKeygen(randomSecretKey, getPublicKey);
  Object.freeze(utils);
  Object.freeze(lengths);
  return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point: Point2, utils, lengths });
}
function ecdsa(Point2, hash, ecdsaOpts = {}) {
  validatePointCons(Point2);
  const hash_ = hash;
  ahash2(hash_);
  validateObject(ecdsaOpts, {}, {
    hmac: "function",
    lowS: "boolean",
    randomBytes: "function",
    bits2int: "function",
    bits2int_modN: "function"
  });
  const opts = Object.assign({}, ecdsaOpts);
  const randomBytes6 = opts.randomBytes === void 0 ? randomBytes3 : opts.randomBytes;
  const hmac3 = opts.hmac === void 0 ? (key, msg) => hmac(hash_, key, msg) : opts.hmac;
  const { Fp, Fn: Fn2 } = Point2;
  const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn2;
  const blindLength = getMinHashLength(CURVE_ORDER);
  const csprng = probeRandomBytes(randomBytes6, blindLength);
  const { keygen, getPublicKey, getSharedSecret, utils, lengths } = ecdh(Point2, opts);
  const defaultSigOpts = {
    prehash: true,
    lowS: typeof opts.lowS === "boolean" ? opts.lowS : true,
    format: "compact",
    extraEntropy: false
  };
  const hasLargeRecoveryLifts = CURVE_ORDER * _2n2 + _1n4 < Fp.ORDER;
  function isBiggerThanHalfOrder(number) {
    const HALF = CURVE_ORDER >> _1n4;
    return number > HALF;
  }
  function validateRS(title, num) {
    if (!Fn2.isValidNot0(num))
      throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
    return num;
  }
  function assertFieldSignIsSupported() {
    if (!Fp.isOdd)
      throw new Error("Field doesn't support isOdd");
  }
  function getRecoveryBit(x, y, r) {
    assertFieldSignIsSupported();
    return (x === r ? 0 : 2) | Number(Fp.isOdd(y));
  }
  function assertRecoverableCurve() {
    if (hasLargeRecoveryLifts)
      throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
  }
  function validateSigLength(bytes, format) {
    validateSigFormat(format);
    const size = lengths.signature;
    const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
    return abytes4(bytes, sizer);
  }
  class Signature {
    constructor(r, s, recovery) {
      __publicField(this, "r");
      __publicField(this, "s");
      __publicField(this, "recovery");
      this.r = validateRS("r", r);
      this.s = validateRS("s", s);
      if (recovery != null) {
        assertRecoverableCurve();
        if (![0, 1, 2, 3].includes(recovery))
          throw new Error("invalid recovery id");
        this.recovery = recovery;
      }
      Object.freeze(this);
    }
    static fromBytes(bytes, format = defaultSigOpts.format) {
      validateSigLength(bytes, format);
      let recid;
      if (format === "der") {
        const { r: r2, s: s2 } = DER.toSig(abytes4(bytes));
        return new Signature(r2, s2);
      }
      if (format === "recovered") {
        recid = bytes[0];
        format = "compact";
        bytes = bytes.subarray(1);
      }
      const L = lengths.signature / 2;
      const r = bytes.subarray(0, L);
      const s = bytes.subarray(L, L * 2);
      return new Signature(Fn2.fromBytes(r), Fn2.fromBytes(s), recid);
    }
    static fromHex(hex, format) {
      return this.fromBytes(hexToBytes3(hex), format);
    }
    assertRecovery() {
      const { recovery } = this;
      if (recovery == null)
        throw new Error("invalid recovery id: must be present");
      return recovery;
    }
    addRecoveryBit(recovery) {
      return new Signature(this.r, this.s, recovery);
    }
    // Unlike the top-level helper below, this method expects a digest that has
    // already been hashed to the curve's message representative.
    recoverPublicKey(messageHash) {
      const { r, s } = this;
      const recovery = this.assertRecovery();
      const radj = recovery === 2 || recovery === 3 ? r + CURVE_ORDER : r;
      if (!Fp.isValid(radj))
        throw new Error("invalid recovery id: sig.r+curve.n != R.x");
      const x = Fp.toBytes(radj);
      const R2 = Point2.fromBytes(concatBytes3(pprefix((recovery & 1) === 0), x));
      const ir = Fn2.inv(radj);
      const h = bits2int_modN(abytes4(messageHash, void 0, "msgHash"));
      const u1 = Fn2.create(-h * ir);
      const u2 = Fn2.create(s * ir);
      const Q = Point2.BASE.mulAddUnsafe(u1, R2, u2);
      if (Q.is0())
        throw new Error("invalid recovery: point at infinify");
      Q.assertValidity();
      return Q;
    }
    // Signatures should be low-s, to prevent malleability.
    hasHighS() {
      return isBiggerThanHalfOrder(this.s);
    }
    toBytes(format = defaultSigOpts.format) {
      validateSigFormat(format);
      if (format === "der")
        return hexToBytes3(DER.hexFromSig(this));
      const { r, s } = this;
      const rb = Fn2.toBytes(r);
      const sb = Fn2.toBytes(s);
      if (format === "recovered") {
        assertRecoverableCurve();
        return concatBytes3(Uint8Array.of(this.assertRecovery()), rb, sb);
      }
      return concatBytes3(rb, sb);
    }
    toHex(format) {
      return bytesToHex3(this.toBytes(format));
    }
  }
  Object.freeze(Signature.prototype);
  Object.freeze(Signature);
  const bits2int = opts.bits2int === void 0 ? function bits2int_def(bytes) {
    if (bytes.length > 8192)
      throw new Error("input is too large");
    const num = bytesToNumberBE(bytes);
    const delta = bytes.length * 8 - fnBits;
    return delta > 0 ? num >> BigInt(delta) : num;
  } : opts.bits2int;
  const bits2int_modN = opts.bits2int_modN === void 0 ? function bits2int_modN_def(bytes) {
    return Fn2.create(bits2int(bytes));
  } : opts.bits2int_modN;
  const ORDER_MASK = bitMask(fnBits);
  function int2octets(num) {
    aInRange("num < 2^" + fnBits, num, _0n5, ORDER_MASK);
    return Fn2.toBytes(num);
  }
  function validateMsgAndHash(message, prehash) {
    abytes4(message, void 0, "message");
    return prehash ? abytes4(hash_(message), void 0, "prehashed message") : message;
  }
  function prepSig(message, secretKey, opts2) {
    const { lowS, prehash, extraEntropy } = validateSigOpts(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    const h1int = bits2int_modN(message);
    const d = Fn2.fromBytes(secretKey);
    if (!Fn2.isValidNot0(d))
      throw new Error("invalid private key");
    const seedArgs = [int2octets(d), int2octets(h1int)];
    if (extraEntropy != null && extraEntropy !== false) {
      const e = extraEntropy === true ? randomBytes6(lengths.secretKey) : extraEntropy;
      seedArgs.push(abytes4(e, void 0, "extraEntropy"));
    }
    const seed = concatBytes3(...seedArgs);
    const m = h1int;
    function k2sig(kBytes) {
      const k = bits2int(kBytes);
      if (!Fn2.isValidNot0(k))
        return;
      const q = Point2.BASE.multiply(k).toAffine();
      const r = Fn2.create(q.x);
      if (r === _0n5)
        return;
      let s;
      if (csprng !== void 0) {
        const b = bytesToNumberBE(mapHashToField(csprng(blindLength), CURVE_ORDER));
        const ibk = Fn2.inv(Fn2.mul(b, k));
        const bm = Fn2.mul(b, m);
        const bd = Fn2.mul(b, d);
        s = Fn2.create(ibk * Fn2.create(bm + bd * r));
      } else {
        const ik = invertCt(k, CURVE_ORDER);
        s = Fn2.create(ik * Fn2.create(m + r * d));
      }
      if (s === _0n5)
        return;
      let recovery = getRecoveryBit(q.x, q.y, r);
      let normS = s;
      if (lowS && isBiggerThanHalfOrder(s)) {
        normS = Fn2.neg(s);
        recovery ^= 1;
      }
      return new Signature(r, normS, hasLargeRecoveryLifts ? void 0 : recovery);
    }
    return { seed, k2sig };
  }
  function sign(message, secretKey, opts2 = {}) {
    const { seed, k2sig } = prepSig(message, secretKey, opts2);
    const drbg = createHmacDrbg(hash_.outputLen, Fn2.BYTES, hmac3);
    const sig = drbg(seed, k2sig);
    return sig.toBytes(opts2.format);
  }
  function verify(signature, message, publicKey, opts2 = {}) {
    const { lowS, prehash, format } = validateSigOpts(opts2, defaultSigOpts);
    publicKey = abytes4(publicKey, void 0, "publicKey");
    message = validateMsgAndHash(message, prehash);
    if (!isBytes4(signature)) {
      const end = signature instanceof Signature ? ", use sig.toBytes()" : "";
      throw new Error("verify expects Uint8Array signature" + end);
    }
    validateSigLength(signature, format);
    try {
      const sig = Signature.fromBytes(signature, format);
      const P = Point2.fromBytes(publicKey);
      if (lowS && sig.hasHighS())
        return false;
      const { r, s } = sig;
      const h = bits2int_modN(message);
      const is = Fn2.inv(s);
      const u1 = Fn2.create(h * is);
      const u2 = Fn2.create(r * is);
      const R2 = Point2.BASE.mulAddUnsafe(u1, P, u2);
      if (R2.is0())
        return false;
      const q = R2.toAffine();
      const v = Fn2.create(q.x);
      if (v !== r)
        return false;
      if (format === "recovered" && sig.recovery !== getRecoveryBit(q.x, q.y, r))
        return false;
      return true;
    } catch (e) {
      return false;
    }
  }
  function recoverPublicKey(signature, message, opts2 = {}) {
    const { prehash } = validateSigOpts(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
  }
  return Object.freeze({
    keygen,
    getPublicKey,
    getSharedSecret,
    utils,
    lengths,
    Point: Point2,
    sign,
    verify,
    recoverPublicKey,
    Signature,
    hash: hash_
  });
}

// node_modules/@scure/bip32/node_modules/@noble/curves/secp256k1.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var secp256k1_CURVE = {
  p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
  n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
  h: BigInt(1),
  a: BigInt(0),
  b: BigInt(7),
  Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
  Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
};
var secp256k1_ENDO = {
  beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
  basises: [
    [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
    [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
  ]
};
var _2n3 = /* @__PURE__ */ BigInt(2);
function sqrtMod(y) {
  const P = secp256k1_CURVE.p;
  const _3n5 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
  const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
  const b2 = y * y * y % P;
  const b3 = b2 * b2 * y % P;
  const b6 = pow2(b3, _3n5, P) * b3 % P;
  const b9 = pow2(b6, _3n5, P) * b3 % P;
  const b11 = pow2(b9, _2n3, P) * b2 % P;
  const b22 = pow2(b11, _11n, P) * b11 % P;
  const b44 = pow2(b22, _22n, P) * b22 % P;
  const b88 = pow2(b44, _44n, P) * b44 % P;
  const b176 = pow2(b88, _88n, P) * b88 % P;
  const b220 = pow2(b176, _44n, P) * b44 % P;
  const b223 = pow2(b220, _3n5, P) * b3 % P;
  const t1 = pow2(b223, _23n, P) * b22 % P;
  const t2 = pow2(t1, _6n, P) * b2 % P;
  const root = pow2(t2, _2n3, P);
  if (!Fpk1.eql(Fpk1.sqr(root), y))
    throw new Error("Cannot find square root");
  return root;
}
var Fpk1 = /* @__PURE__ */ Field(secp256k1_CURVE.p, { sqrt: sqrtMod });
var Pointk1 = /* @__PURE__ */ weierstrass(secp256k1_CURVE, {
  Fp: Fpk1,
  endo: secp256k1_ENDO
});
var secp256k1 = /* @__PURE__ */ ecdsa(Pointk1, sha2562);

// node_modules/@scure/bip32/node_modules/@noble/hashes/legacy.js
var Rho1602 = /* @__PURE__ */ Uint8Array.from([
  7,
  4,
  13,
  1,
  10,
  6,
  15,
  3,
  12,
  0,
  9,
  5,
  2,
  14,
  11,
  8
]);
var Id1602 = /* @__PURE__ */ (() => Uint8Array.from(new Array(16).fill(0).map((_, i) => i)))();
var Pi1602 = /* @__PURE__ */ (() => Id1602.map((i) => (9 * i + 5) % 16))();
var idxLR2 = /* @__PURE__ */ (() => {
  const L = [Id1602];
  const R2 = [Pi1602];
  const res = [L, R2];
  for (let i = 0; i < 4; i++)
    for (let j of res)
      j.push(j[i].map((k) => Rho1602[k]));
  return res;
})();
var idxL2 = /* @__PURE__ */ (() => idxLR2[0])();
var idxR2 = /* @__PURE__ */ (() => idxLR2[1])();
var shifts1602 = /* @__PURE__ */ [
  [11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8],
  [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7],
  [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9],
  [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6],
  [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]
].map((i) => Uint8Array.from(i));
var shiftsL1602 = /* @__PURE__ */ idxL2.map((idx, i) => idx.map((j) => shifts1602[i][j]));
var shiftsR1602 = /* @__PURE__ */ idxR2.map((idx, i) => idx.map((j) => shifts1602[i][j]));
var Kl1602 = /* @__PURE__ */ Uint32Array.from([
  0,
  1518500249,
  1859775393,
  2400959708,
  2840853838
]);
var Kr1602 = /* @__PURE__ */ Uint32Array.from([
  1352829926,
  1548603684,
  1836072691,
  2053994217,
  0
]);
function ripemd_f2(group, x, y, z) {
  if (group === 0)
    return x ^ y ^ z;
  if (group === 1)
    return x & y | ~x & z;
  if (group === 2)
    return (x | ~y) ^ z;
  if (group === 3)
    return x & z | y & ~z;
  return x ^ (y | ~z);
}
var BUF_1602 = /* @__PURE__ */ new Uint32Array(16);
var _RIPEMD1602 = class extends HashMD2 {
  constructor() {
    super(64, 20, 8, true);
    __publicField(this, "h0", 1732584193 | 0);
    __publicField(this, "h1", 4023233417 | 0);
    __publicField(this, "h2", 2562383102 | 0);
    __publicField(this, "h3", 271733878 | 0);
    __publicField(this, "h4", 3285377520 | 0);
  }
  get() {
    const { h0, h1, h2, h3, h4 } = this;
    return [h0, h1, h2, h3, h4];
  }
  set(h0, h1, h2, h3, h4) {
    this.h0 = h0 | 0;
    this.h1 = h1 | 0;
    this.h2 = h2 | 0;
    this.h3 = h3 | 0;
    this.h4 = h4 | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      BUF_1602[i] = view.getUint32(offset, true);
    let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
    for (let group = 0; group < 5; group++) {
      const rGroup = 4 - group;
      const hbl = Kl1602[group], hbr = Kr1602[group];
      const rl = idxL2[group], rr = idxR2[group];
      const sl = shiftsL1602[group], sr = shiftsR1602[group];
      for (let i = 0; i < 16; i++) {
        const tl = rotl2(al + ripemd_f2(group, bl, cl, dl) + BUF_1602[rl[i]] + hbl, sl[i]) + el | 0;
        al = el, el = dl, dl = rotl2(cl, 10) | 0, cl = bl, bl = tl;
      }
      for (let i = 0; i < 16; i++) {
        const tr = rotl2(ar + ripemd_f2(rGroup, br, cr, dr) + BUF_1602[rr[i]] + hbr, sr[i]) + er | 0;
        ar = er, er = dr, dr = rotl2(cr, 10) | 0, cr = br, br = tr;
      }
    }
    this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
  }
  roundClean() {
    clean2(BUF_1602);
  }
  destroy() {
    this.destroyed = true;
    clean2(this.buffer);
    this.set(0, 0, 0, 0, 0);
  }
};
var ripemd1602 = /* @__PURE__ */ createHasher2(() => new _RIPEMD1602());

// node_modules/@scure/bip32/node_modules/@scure/base/index.js
/*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var freeze2 = (fn) => Object.freeze(fn());
function isBytes5(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
function abytes5(b) {
  if (!isBytes5(b))
    throw new TypeError("Uint8Array expected");
}
function afn2(input) {
  if (typeof input !== "function")
    throw new TypeError("function expected");
  return true;
}
function astr2(label, input) {
  if (typeof input !== "string")
    throw new TypeError(`${label}: string expected`);
  return true;
}
function anumber5(n, title = "number") {
  if (typeof n !== "number")
    throw new TypeError(`${title}: expected number, got ${typeof n}`);
  if (!Number.isSafeInteger(n))
    throw new RangeError(`${title}: expected safe integer, got ${n}`);
}
function chain2(...args) {
  const id = (a) => a;
  const wrap = (a, b) => (c) => a(b(c));
  const encode = args.map((x) => x.encode).reduceRight(wrap, id);
  const decode = args.map((x) => x.decode).reduce(wrap, id);
  return { encode, decode };
}
var asciiDecoder2 = /* @__PURE__ */ (() => {
  try {
    const decoder = new TextDecoder();
    return decoder.decode(Uint8Array.of(65, 48, 43, 127)) === "A0+\x7F" ? decoder : void 0;
  } catch (e) {
    return void 0;
  }
})();
var B2S_CHUNK2 = 8192;
function charcodesToString2(codes) {
  const len = codes.length;
  if (asciiDecoder2 !== void 0 && len >= 12)
    return asciiDecoder2.decode(codes);
  if (len <= B2S_CHUNK2)
    return String.fromCharCode.apply(null, codes);
  let res = "";
  for (let i = 0; i < len; i += B2S_CHUNK2)
    res += String.fromCharCode.apply(null, codes.subarray(i, i + B2S_CHUNK2));
  return res;
}
function alphabet2(letters, aliases) {
  const len = letters.length;
  if (len > 128)
    throw new Error("alphabet: max 128 letters");
  const encTable = new Uint8Array(len);
  const decTable = new Int8Array(128).fill(-1);
  for (let i = 0; i < len; i++) {
    const code = letters.charCodeAt(i);
    if (letters.codePointAt(i) !== code || code > 127)
      throw new Error("alphabet: single-char ASCII letters only");
    encTable[i] = code;
    decTable[code] = i;
  }
  if (aliases !== void 0) {
    for (const alias of Object.keys(aliases)) {
      const code = alias.charCodeAt(0);
      const target = decTable[aliases[alias].charCodeAt(0)];
      if (alias.length !== 1 || code > 127 || target === void 0 || target === -1)
        throw new Error(`alphabet: invalid alias ${alias}`);
      decTable[code] = target;
    }
  }
  return {
    encode: (digits) => {
      const codes = new Uint8Array(digits.length);
      for (let i = 0; i < digits.length; i++) {
        const d = digits[i];
        const code = encTable[d];
        if (code === void 0)
          throw new Error(`alphabet.encode: invalid digit ${d}`);
        codes[i] = code;
      }
      return charcodesToString2(codes);
    },
    decode: (input) => {
      astr2("decode", input);
      const slen = input.length;
      const digits = new Uint8Array(slen);
      for (let i = 0; i < slen; i++) {
        const code = input.charCodeAt(i);
        const digit = code < 128 ? decTable[code] : -1;
        if (digit === -1)
          throw new Error(`Unknown letter "${input[i]}". Allowed: ${letters}`);
        digits[i] = digit;
      }
      return digits;
    }
  };
}
function checksum2(len, fn) {
  anumber5(len);
  if (len <= 0)
    throw new RangeError(`checksum length must be positive: ${len}`);
  afn2(fn);
  const _fn = fn;
  return {
    encode(data) {
      abytes5(data);
      const sum = _fn(data).slice(0, len);
      const res = new Uint8Array(data.length + len);
      res.set(data);
      res.set(sum, data.length);
      return res;
    },
    decode(data) {
      abytes5(data);
      const payload = data.slice(0, -len);
      const oldChecksum = data.slice(-len);
      const newChecksum = _fn(payload).slice(0, len);
      for (let i = 0; i < len; i++)
        if (newChecksum[i] !== oldChecksum[i])
          throw new Error("Invalid checksum");
      return payload;
    }
  };
}
var B58_GROUP2 = 656356768;
var radix582 = {
  encode: (bytes) => {
    abytes5(bytes);
    const blen = bytes.length;
    if (blen === 0)
      return new Uint8Array(0);
    let zeros = 0;
    while (zeros < blen - 1 && bytes[zeros] === 0)
      zeros++;
    const nlimbs = Math.ceil(blen / 2);
    const limbs = new Uint16Array(nlimbs);
    const odd = blen & 1;
    if (odd)
      limbs[0] = bytes[0];
    for (let i = odd, j2 = odd; i < blen; i += 2, j2++)
      limbs[j2] = bytes[i] << 8 | bytes[i + 1];
    const groups = [];
    let pos = 0;
    while (pos < nlimbs) {
      let carry = 0;
      for (let i = pos; i < nlimbs; i++) {
        const cur = carry * 65536 + limbs[i];
        const q = Math.floor(cur / B58_GROUP2);
        carry = cur - q * B58_GROUP2;
        limbs[i] = q;
        if (q === 0 && i === pos)
          pos++;
      }
      groups.push(carry);
    }
    const top = groups.length - 1;
    let sig = top * 5;
    for (let v = groups[top]; ; v = Math.floor(v / 58)) {
      sig++;
      if (v < 58)
        break;
    }
    const res = new Uint8Array(zeros + sig);
    let j = res.length - 1;
    for (let g = 0; g < top; g++) {
      let v = groups[g];
      for (let k = 0; k < 5; k++) {
        res[j--] = v % 58;
        v = Math.floor(v / 58);
      }
    }
    for (let v = groups[top]; j >= zeros; v = Math.floor(v / 58))
      res[j--] = v % 58;
    return res;
  },
  decode: (digits) => {
    abytes5(digits);
    const dlen = digits.length;
    if (dlen === 0)
      return new Uint8Array(0);
    if (dlen >= 65536)
      throw new Error("invalid length");
    let zeros = 0;
    while (zeros < dlen - 1 && digits[zeros] === 0)
      zeros++;
    const limbs = new Uint16Array(Math.ceil(dlen * 6 / 16) + 1);
    let used = 0;
    let i = 0;
    let group = dlen % 5 || 5;
    while (i < dlen) {
      let gval = 0;
      let factor = 1;
      for (const end = i + group; i < end; i++) {
        const d = digits[i];
        if (d >= 58)
          throw new Error(`invalid integer: ${d}`);
        gval = gval * 58 + d;
        factor *= 58;
      }
      group = 5;
      let carry = gval;
      for (let k = 0; k < used; k++) {
        const cur = limbs[k] * factor + carry;
        carry = Math.floor(cur / 65536);
        limbs[k] = cur - carry * 65536;
      }
      for (; carry > 0; carry = Math.floor(carry / 65536))
        limbs[used++] = carry % 65536;
    }
    const valueBytes = used === 0 ? 1 : used * 2 - (limbs[used - 1] < 256 ? 1 : 0);
    const res = new Uint8Array(zeros + valueBytes);
    let j = res.length - 1;
    for (let k = 0; k < used; k++) {
      const limb = limbs[k];
      res[j--] = limb & 255;
      if (j >= zeros)
        res[j--] = limb >> 8;
    }
    return res;
  }
};
var genBase582 = (abc) => chain2(radix582, alphabet2(abc));
var base582 = /* @__PURE__ */ freeze2(() => genBase582("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"));
var createBase58check2 = (sha2563) => {
  afn2(sha2563);
  const _sha256 = sha2563;
  return chain2(checksum2(4, (data) => _sha256(_sha256(data))), base582);
};

// node_modules/@scure/bip32/index.js
/*! scure-bip32 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) */
var Point = /* @__PURE__ */ (() => secp256k1.Point)();
var Fn = /* @__PURE__ */ (() => Point.Fn)();
var base58check2 = /* @__PURE__ */ createBase58check2(sha2562);
var MASTER_SECRET = /* @__PURE__ */ (() => {
  return Uint8Array.from("Bitcoin seed".split(""), (char) => char.charCodeAt(0));
})();
var BITCOIN_VERSIONS = { private: 76066276, public: 76067358 };
var HARDENED_OFFSET = 2147483648;
var hash160 = (data) => ripemd1602(sha2562(data));
var fromU32 = (data) => createView2(data).getUint32(0, false);
var toU32 = (n, title = "number") => {
  if (typeof n !== "number")
    throw new TypeError(`"${title}" expected number, got type=${typeof n}`);
  if (!Number.isSafeInteger(n) || n < 0 || n > 2 ** 32 - 1)
    throw new RangeError(`"${title}" expected integer in range 0..2**32-1, got ${n}`);
  const buf = new Uint8Array(4);
  createView2(buf).setUint32(0, n, false);
  return buf;
};
var validateVersions = (versions, title = "versions") => {
  if (!(typeof versions === "object" && versions !== null))
    throw new Error("versions must be an object");
  toU32(versions.private, `${title}.private`);
  toU32(versions.public, `${title}.public`);
  return versions;
};
var HDKey = class _HDKey {
  constructor(opt) {
    __publicField(this, "versions");
    __publicField(this, "depth", 0);
    __publicField(this, "index", 0);
    __publicField(this, "chainCode", null);
    __publicField(this, "parentFingerprint", 0);
    __publicField(this, "_privateKey");
    __publicField(this, "_publicKey");
    __publicField(this, "pubHash");
    if (!opt || typeof opt !== "object") {
      throw new Error("HDKey.constructor must not be called directly");
    }
    this.versions = opt.versions ? validateVersions(opt.versions) : BITCOIN_VERSIONS;
    this.depth = opt.depth || 0;
    this.chainCode = opt.chainCode ? Uint8Array.from(opt.chainCode) : null;
    this.index = opt.index || 0;
    this.parentFingerprint = opt.parentFingerprint || 0;
    if (!this.depth) {
      if (this.parentFingerprint || this.index) {
        throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
      }
    }
    if (this.depth > 255) {
      throw new Error("HDKey: depth exceeds the serializable value 255");
    }
    if (opt.publicKey && opt.privateKey) {
      throw new Error("HDKey: publicKey and privateKey at same time.");
    }
    if (opt.privateKey) {
      if (!secp256k1.utils.isValidSecretKey(opt.privateKey))
        throw new Error("Invalid private key");
      this._privateKey = Uint8Array.from(opt.privateKey);
      this._publicKey = secp256k1.getPublicKey(this._privateKey, true);
    } else if (opt.publicKey) {
      this._publicKey = Point.fromBytes(opt.publicKey).toBytes(true);
    } else {
      throw new Error("HDKey: no public or private key provided");
    }
    this.pubHash = hash160(this._publicKey);
  }
  get fingerprint() {
    if (!this.pubHash) {
      throw new Error("No publicKey set!");
    }
    return fromU32(this.pubHash);
  }
  get identifier() {
    return this.pubHash;
  }
  get pubKeyHash() {
    return this.pubHash;
  }
  // Returns the live private key buffer for this instance.
  // Copy it first if you need an immutable snapshot.
  get privateKey() {
    return this._privateKey || null;
  }
  get publicKey() {
    return this._publicKey || null;
  }
  get privateExtendedKey() {
    const priv = this._privateKey;
    if (!priv) {
      throw new Error("No private key");
    }
    return base58check2.encode(this.serialize(this.versions.private, concatBytes2(Uint8Array.of(0), priv)));
  }
  get publicExtendedKey() {
    if (!this._publicKey) {
      throw new Error("No public key");
    }
    return base58check2.encode(this.serialize(this.versions.public, this._publicKey));
  }
  static fromMasterSeed(seed, versions = BITCOIN_VERSIONS) {
    abytes3(seed);
    versions = validateVersions(versions);
    if (8 * seed.length < 128 || 8 * seed.length > 512) {
      throw new RangeError("HDKey: seed length must be between 128 and 512 bits; 256 bits is advised, got " + seed.length);
    }
    const I = hmac(sha512, MASTER_SECRET, seed);
    const privateKey = I.slice(0, 32);
    const chainCode = I.slice(32);
    return new _HDKey({ versions, chainCode, privateKey });
  }
  static fromExtendedKey(base58key, versions = BITCOIN_VERSIONS) {
    versions = validateVersions(versions);
    const keyBuffer = base58check2.decode(base58key);
    const keyView = createView2(keyBuffer);
    const version = keyView.getUint32(0, false);
    const opt = {
      versions,
      depth: keyBuffer[4],
      parentFingerprint: keyView.getUint32(5, false),
      index: keyView.getUint32(9, false),
      chainCode: keyBuffer.slice(13, 45)
    };
    const key = keyBuffer.slice(45);
    const isPriv = key[0] === 0;
    if (version !== versions[isPriv ? "private" : "public"]) {
      throw new Error("Version mismatch");
    }
    if (isPriv) {
      return new _HDKey({ ...opt, privateKey: key.slice(1) });
    } else {
      return new _HDKey({ ...opt, publicKey: key });
    }
  }
  static fromJSON(json) {
    return _HDKey.fromExtendedKey(json.xpriv);
  }
  derive(path) {
    if (!/^[mM]'?/.test(path)) {
      throw new Error('Path must start with "m" or "M"');
    }
    if (/^[mM]'?$/.test(path)) {
      return this;
    }
    const parts = path.replace(/^[mM]'?\//, "").split("/");
    let child = this;
    for (const c of parts) {
      const m = /^(\d+)('?)$/.exec(c);
      const m1 = m && m[1];
      if (!m || m.length !== 3 || typeof m1 !== "string")
        throw new Error("invalid child index: " + c);
      let idx = +m1;
      if (!Number.isSafeInteger(idx) || idx >= HARDENED_OFFSET) {
        throw new Error("Invalid index");
      }
      if (m[2] === "'") {
        idx += HARDENED_OFFSET;
      }
      child = child.deriveChild(idx);
    }
    return child;
  }
  /**
   * @param _I - Test-only override for the 64-byte HMAC-SHA512 output; normal callers must omit it.
   */
  deriveChild(index, _I) {
    if (!this._publicKey || !this.chainCode) {
      throw new Error("No publicKey or chainCode set");
    }
    let data = toU32(index, "index");
    if (index >= HARDENED_OFFSET) {
      const priv = this._privateKey;
      if (!priv) {
        throw new Error("Could not derive hardened child key");
      }
      data = concatBytes2(Uint8Array.of(0), priv, data);
    } else {
      data = concatBytes2(this._publicKey, data);
    }
    const out = _I || hmac(sha512, this.chainCode, data);
    abytes3(out, 64);
    const childTweak = out.slice(0, 32);
    const chainCode = out.slice(32);
    const opt = {
      versions: this.versions,
      chainCode,
      depth: this.depth + 1,
      parentFingerprint: this.fingerprint,
      index
    };
    if (opt.depth > 255) {
      throw new Error("HDKey: depth exceeds the serializable value 255");
    }
    try {
      const ctweak = Fn.fromBytes(childTweak);
      if (this._privateKey) {
        const added = Fn.create(Fn.fromBytes(this._privateKey) + ctweak);
        if (!Fn.isValidNot0(added)) {
          throw new Error("The tweak was out of range or the resulted private key is invalid");
        }
        opt.privateKey = Fn.toBytes(added);
      } else {
        const point = Point.fromBytes(this._publicKey);
        const added = ctweak === 0n ? point : point.add(Point.BASE.multiply(ctweak));
        if (added.equals(Point.ZERO)) {
          throw new Error("The tweak was equal to negative P, which made the result key invalid");
        }
        opt.publicKey = added.toBytes(true);
      }
      return new _HDKey(opt);
    } catch (err) {
      return this.deriveChild(index + 1);
    }
  }
  sign(hash) {
    if (!this._privateKey) {
      throw new Error("No privateKey set!");
    }
    abytes3(hash, 32);
    return secp256k1.sign(hash, this._privateKey, { prehash: false });
  }
  verify(hash, signature) {
    abytes3(hash, 32);
    abytes3(signature, 64);
    if (!this._publicKey) {
      throw new Error("No publicKey set!");
    }
    return secp256k1.verify(signature, hash, this._publicKey, { prehash: false });
  }
  wipePrivateData() {
    if (this._privateKey) {
      this._privateKey.fill(0);
      this._privateKey = void 0;
    }
    return this;
  }
  toJSON() {
    return {
      xpriv: this.privateExtendedKey,
      xpub: this.publicExtendedKey
    };
  }
  serialize(version, key) {
    if (!this.chainCode) {
      throw new Error("No chainCode set");
    }
    abytes3(key, 33);
    return concatBytes2(toU32(version, "version"), new Uint8Array([this.depth]), toU32(this.parentFingerprint, "parentFingerprint"), toU32(this.index, "index"), this.chainCode, key);
  }
};

// node_modules/@noble/curves/utils.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function aarray2(item, title, inner = () => {
}) {
  if (!Array.isArray(item))
    throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
  for (let i = 0; i < item.length; i++)
    inner(item[i], `${title}[${i}]`);
  return item;
}
var abytes6 = (value, length, title) => abytes(value, length, title);
var anumber6 = anumber;
function astring2(value, title = "") {
  if (typeof value !== "string") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected string, got type=" + typeof value);
  }
  return value;
}
function aobject4(value, title = "object") {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
  return value;
}
function afunction2(value, title) {
  if (typeof value !== "function")
    throw new TypeError(`"${title}" is invalid: expected function, got ${typeof value}`);
  return value;
}
var bytesToHex4 = bytesToHex;
var concatBytes4 = (...arrays) => concatBytes(...arrays);
var hexToBytes4 = (hex) => hexToBytes(hex);
var isBytes6 = isBytes;
var randomBytes4 = (bytesLength) => randomBytes(bytesLength);
var _0n6 = /* @__PURE__ */ BigInt(0);
var _1n5 = /* @__PURE__ */ BigInt(1);
var atitle4 = (title) => title ? `"${title}" ` : "";
function abool2(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle4(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abignumber2(n) {
  if (typeof n === "bigint") {
    if (!isPosBig2(n))
      throw new RangeError("positive bigint expected, got " + n);
  } else
    anumber6(n);
  return n;
}
function asafenumber2(value, title = "") {
  if (typeof value !== "number") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected number, got type=" + typeof value);
  }
  if (!Number.isSafeInteger(value)) {
    const prefix = title && `"${title}" `;
    throw new RangeError(prefix + "expected safe integer, got " + value);
  }
}
function numberToHexUnpadded2(num) {
  const hex = abignumber2(num).toString(16);
  return hex.length & 1 ? "0" + hex : hex;
}
function hexToNumber2(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  return hex === "" ? _0n6 : BigInt("0x" + hex);
}
function bytesToNumberBE2(bytes) {
  return hexToNumber2(bytesToHex(bytes));
}
function bytesToNumberLE2(bytes) {
  return hexToNumber2(bytesToHex(copyBytes2(abytes(bytes)).reverse()));
}
function numberToBytesBE2(n, len) {
  anumber(len);
  if (len === 0)
    throw new Error("zero output length is invalid");
  n = abignumber2(n);
  const expectedLen = len * 2;
  const hex = n.toString(16);
  if (hex.length > expectedLen)
    throw new RangeError("number is too large");
  return hexToBytes(hex.padStart(expectedLen, "0"));
}
function numberToBytesLE2(n, len) {
  return numberToBytesBE2(n, len).reverse();
}
function copyBytes2(bytes) {
  return Uint8Array.from(abytes6(bytes));
}
function isPosBig2(n) {
  return typeof n === "bigint" && _0n6 <= n;
}
function inRange2(n, min, max) {
  return isPosBig2(n) && isPosBig2(min) && isPosBig2(max) && min <= n && n < max;
}
function aInRange2(title, n, min, max) {
  if (!inRange2(n, min, max))
    throw new RangeError("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
}
function bitLen2(n) {
  if (n < _0n6)
    throw new Error("expected non-negative bigint, got " + n);
  return n === _0n6 ? 0 : n.toString(2).length;
}
var bitMask2 = (n) => {
  asafenumber2(n, "n");
  return (_1n5 << BigInt(n)) - _1n5;
};
function createHmacDrbg2(hashLen, qByteLen, hmacFn) {
  anumber(hashLen, "hashLen");
  anumber(qByteLen, "qByteLen");
  if (typeof hmacFn !== "function")
    throw new TypeError("hmacFn must be a function");
  const u8n = (len) => new Uint8Array(len);
  const NULL = Uint8Array.of();
  const byte0 = Uint8Array.of(0);
  const byte1 = Uint8Array.of(1);
  const _maxDrbgIters = 1e3;
  let v = u8n(hashLen);
  let k = u8n(hashLen);
  let i = 0;
  const reset = () => {
    v.fill(1);
    k.fill(0);
    i = 0;
  };
  const h = (...msgs) => hmacFn(k, concatBytes4(v, ...msgs));
  const reseed = (seed = NULL) => {
    k = h(byte0, seed);
    v = h();
    if (seed.length === 0)
      return;
    k = h(byte1, seed);
    v = h();
  };
  const gen = () => {
    if (i++ >= _maxDrbgIters)
      throw new Error("drbg: tried max amount of iterations");
    let len = 0;
    const out = [];
    while (len < qByteLen) {
      v = h();
      const sl = v.slice();
      out.push(sl);
      len += v.length;
    }
    return concatBytes4(...out);
  };
  const genUntil = (seed, pred) => {
    reset();
    reseed(seed);
    let res = void 0;
    while ((res = pred(gen())) === void 0)
      reseed();
    reset();
    return res;
  };
  return genUntil;
}
function validateObject2(object, fields = {}, optFields = {}, title = "object") {
  aobject4(object, title);
  aobject4(fields, "fields");
  aobject4(optFields, "optFields");
  function checkField(fieldName, expectedType, isOpt) {
    const label = title === "object" ? `param "${String(fieldName)}"` : `"${title}.${String(fieldName)}"`;
    const val = object[fieldName];
    if (!Object.hasOwn(object, fieldName) && (isOpt ? val !== void 0 : expectedType !== "function")) {
      throw new TypeError(`${label} is invalid: expected own property`);
    }
    if (isOpt && val === void 0)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
  }
  const iter = (f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
  iter(fields, false);
  iter(optFields, true);
}

// node_modules/@noble/curves/abstract/modular.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n7 = /* @__PURE__ */ BigInt(0);
var _1n6 = /* @__PURE__ */ BigInt(1);
var _2n4 = /* @__PURE__ */ BigInt(2);
var _3n3 = /* @__PURE__ */ BigInt(3);
var _4n4 = /* @__PURE__ */ BigInt(4);
var _5n2 = /* @__PURE__ */ BigInt(5);
var _7n2 = /* @__PURE__ */ BigInt(7);
var _8n2 = /* @__PURE__ */ BigInt(8);
var _9n2 = /* @__PURE__ */ BigInt(9);
var _15n2 = /* @__PURE__ */ BigInt(15);
var _16n2 = /* @__PURE__ */ BigInt(16);
var POW_WINDOWED_MIN2 = /* @__PURE__ */ BigInt("0x10000000000000000");
function mod2(a, b) {
  if (b <= _0n7)
    throw new Error("mod: expected positive modulus, got " + b);
  const result = a % b;
  return result >= _0n7 ? result : b + result;
}
function pow3(num, power, modulo) {
  if (modulo <= _1n6)
    throw new Error("pow: expected modulus > 1, got " + modulo);
  if (typeof power !== "bigint")
    throw new TypeError("invalid exponent: expected bigint, got " + typeof power);
  if (power < _0n7)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n7)
    return _1n6;
  if (power === _1n6)
    return num;
  let d = num % modulo;
  if (d < _0n7)
    d += modulo;
  if (power < POW_WINDOWED_MIN2) {
    let p2 = _1n6;
    while (power > _0n7) {
      if (power & _1n6)
        p2 = p2 * d % modulo;
      d = d * d % modulo;
      power >>= _1n6;
    }
    return p2;
  }
  const digits = [];
  while (power > _0n7) {
    digits.push(Number(power & _15n2));
    power >>= _4n4;
  }
  const table = new Array(16);
  table[0] = _1n6;
  table[1] = d;
  for (let i = 2; i < 16; i++)
    table[i] = table[i - 1] * d % modulo;
  let p = table[digits[digits.length - 1]];
  for (let w = digits.length - 2; w >= 0; w--) {
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    const digit = digits[w];
    if (digit !== 0)
      p = p * table[digit] % modulo;
  }
  return p;
}
function pow22(x, power, modulo) {
  if (modulo <= _1n6)
    throw new Error("pow2: expected modulus > 1, got " + modulo);
  if (power < _0n7)
    throw new Error("pow2: expected non-negative exponent, got " + power);
  let res = x;
  while (power-- > _0n7) {
    res *= res;
    res %= modulo;
  }
  return res;
}
function invert2(number, modulo) {
  if (number === _0n7)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _1n6)
    throw new Error("invert: expected modulus > 1, got " + modulo);
  let a = mod2(number, modulo);
  let b = modulo;
  let x = _0n7, u = _1n6;
  while (a !== _0n7) {
    const q = b / a;
    const r = b - a * q;
    const m = x - u * q;
    b = a, a = r, x = u, u = m;
  }
  const gcd = b;
  if (gcd !== _1n6)
    throw new Error("invert: does not exist");
  return mod2(x, modulo);
}
function invertCt2(a, prime) {
  if (prime <= _1n6)
    throw new Error("invertCt: expected prime modulus > 1, got " + prime);
  const an = mod2(a, prime);
  if (an === _0n7)
    throw new Error("invertCt: expected non-zero number");
  const inverse = pow3(an, prime - _2n4, prime);
  if (mod2(an * inverse, prime) !== _1n6)
    throw new Error("invertCt: does not exist");
  return inverse;
}
function assertIsSquare2(Fp, root, n) {
  const F = Fp;
  if (!F.eql(F.sqr(root), n))
    throw new Error("Cannot find square root");
}
function aoddModulus2(order, fnName) {
  if ((order & _1n6) === _0n7)
    throw new Error(fnName + ": expected odd modulus, got " + order);
}
function sqrt3mod42(Fp, n) {
  const F = Fp;
  const p1div4 = (F.ORDER + _1n6) / _4n4;
  const root = F.pow(n, p1div4);
  assertIsSquare2(F, root, n);
  return root;
}
function sqrt5mod82(Fp, n) {
  const F = Fp;
  const p5div8 = (F.ORDER - _5n2) / _8n2;
  const n2 = F.mul(n, _2n4);
  const v = F.pow(n2, p5div8);
  const nv = F.mul(n, v);
  const i = F.mul(F.mul(nv, _2n4), v);
  const root = F.mul(nv, F.sub(i, F.ONE));
  assertIsSquare2(F, root, n);
  return root;
}
function sqrt9mod162(P) {
  const Fp_ = Field2(P);
  const tn = tonelliShanks2(P);
  const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn(Fp_, c1);
  const c3 = tn(Fp_, Fp_.neg(c1));
  const c4 = (P + _7n2) / _16n2;
  return ((Fp, n) => {
    const F = Fp;
    let tv1 = F.pow(n, c4);
    let tv2 = F.mul(tv1, c1);
    const tv3 = F.mul(tv1, c2);
    const tv4 = F.mul(tv1, c3);
    const e1 = F.eql(F.sqr(tv2), n);
    const e2 = F.eql(F.sqr(tv3), n);
    tv1 = F.cmov(tv1, tv2, e1);
    tv2 = F.cmov(tv4, tv3, e2);
    const e3 = F.eql(F.sqr(tv2), n);
    const root = F.cmov(tv1, tv2, e3);
    assertIsSquare2(F, root, n);
    return root;
  });
}
function tonelliShanks2(P) {
  if (P < _3n3)
    throw new Error("sqrt is not defined for small field");
  aoddModulus2(P, "tonelliShanks");
  let Q = P - _1n6;
  let S = 0;
  while (Q % _2n4 === _0n7) {
    Q /= _2n4;
    S++;
  }
  let Z = _2n4;
  const _Fp = Field2(P);
  while (FpLegendre2(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S === 1)
    return sqrt3mod42;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n6) / _2n4;
  return function tonelliSlow(Fp, n) {
    const F = Fp;
    if (F.is0(n))
      return n;
    if (FpLegendre2(F, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S;
    let c = F.mul(F.ONE, cc);
    let t = F.pow(n, Q);
    let R2 = F.pow(n, Q1div2);
    while (!F.eql(t, F.ONE)) {
      if (F.is0(t))
        throw new Error("Cannot find square root: probably non-prime P");
      let i = 1;
      let t_tmp = F.sqr(t);
      while (!F.eql(t_tmp, F.ONE)) {
        i++;
        t_tmp = F.sqr(t_tmp);
        if (i === M)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n6 << BigInt(M - i - 1);
      const b = F.pow(c, exponent);
      M = i;
      c = F.sqr(b);
      t = F.mul(t, c);
      R2 = F.mul(R2, b);
    }
    return R2;
  };
}
function FpSqrt2(P) {
  aoddModulus2(P, "Fp.sqrt");
  if (P % _4n4 === _3n3)
    return sqrt3mod42;
  if (P % _8n2 === _5n2)
    return sqrt5mod82;
  if (P % _16n2 === _9n2)
    return sqrt9mod162(P);
  return tonelliShanks2(P);
}
var FIELD_FIELDS2 = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField2(field) {
  aobject4(field, "field");
  if (typeof field.ORDER !== "bigint")
    throw new TypeError('param "ORDER" is invalid: expected bigint, got ' + typeof field.ORDER);
  asafenumber2(field.BYTES, "BYTES");
  asafenumber2(field.BITS, "BITS");
  for (const name of FIELD_FIELDS2)
    afunction2(field[name], "field." + name);
  if (field.BYTES < 1 || field.BITS < 1)
    throw new Error("invalid field: expected BYTES/BITS > 0");
  if (field.ORDER <= _1n6)
    throw new Error("invalid field: expected ORDER > 1, got " + field.ORDER);
  return field;
}
function FpInvertBatch2(Fp, nums, passZero = false) {
  validateField2(Fp);
  aarray2(nums, "nums");
  abool2(passZero, "passZero");
  const F = Fp;
  const inverted = new Array(nums.length).fill(passZero ? F.ZERO : void 0);
  const multipliedAcc = nums.reduce((acc, num, i) => {
    if (F.is0(num))
      return acc;
    inverted[i] = acc;
    return F.mul(acc, num);
  }, F.ONE);
  const invertedAcc = F.inv(multipliedAcc);
  nums.reduceRight((acc, num, i) => {
    if (F.is0(num))
      return acc;
    inverted[i] = F.mul(acc, inverted[i]);
    return F.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
function FpLegendre2(Fp, n) {
  validateField2(Fp);
  const F = Fp;
  aoddModulus2(F.ORDER, "FpLegendre");
  const p1mod2 = (F.ORDER - _1n6) / _2n4;
  const powered = F.pow(n, p1mod2);
  const yes = F.eql(powered, F.ONE);
  const zero = F.eql(powered, F.ZERO);
  const no = F.eql(powered, F.neg(F.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
function nLength2(n, nBitLength) {
  if (nBitLength !== void 0)
    anumber6(nBitLength);
  if (n <= _0n7)
    throw new Error("invalid n length: expected positive n, got " + n);
  if (nBitLength !== void 0 && nBitLength < 1)
    throw new Error("invalid n length: expected positive bit length, got " + nBitLength);
  const bits = bitLen2(n);
  if (nBitLength !== void 0 && nBitLength < bits)
    throw new Error(`invalid n length: expected nBitLength (${nBitLength}) >= bitLen(n) (${bits})`);
  const _nBitLength = nBitLength !== void 0 ? nBitLength : bits;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}
var FIELD_SQRT2 = /* @__PURE__ */ new WeakMap();
var _Field2 = class {
  constructor(ORDER, opts = {}) {
    __publicField(this, "ORDER");
    __publicField(this, "BITS");
    __publicField(this, "BYTES");
    __publicField(this, "isLE");
    __publicField(this, "ZERO", _0n7);
    __publicField(this, "ONE", _1n6);
    __publicField(this, "_lengths");
    __publicField(this, "_mod");
    if (ORDER <= _1n6)
      throw new Error("invalid field: expected ORDER > 1, got " + ORDER);
    let _nbitLength = void 0;
    this.isLE = false;
    if (opts != null && typeof opts === "object") {
      if (typeof opts.BITS === "number")
        _nbitLength = opts.BITS;
      if (typeof opts.sqrt === "function")
        Object.defineProperty(this, "sqrt", { value: opts.sqrt, enumerable: true });
      if (typeof opts.isLE === "boolean")
        this.isLE = opts.isLE;
      if (opts.allowedLengths)
        this._lengths = Object.freeze(opts.allowedLengths.slice());
      if (typeof opts.modFromBytes === "boolean")
        this._mod = opts.modFromBytes;
    }
    const { nBitLength, nByteLength } = nLength2(ORDER, _nbitLength);
    if (nByteLength > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    this.ORDER = ORDER;
    this.BITS = nBitLength;
    this.BYTES = nByteLength;
    Object.freeze(this);
  }
  create(num) {
    return mod2(num, this.ORDER);
  }
  isValid(num) {
    if (typeof num !== "bigint")
      throw new TypeError("invalid field element: expected bigint, got " + typeof num);
    return _0n7 <= num && num < this.ORDER;
  }
  is0(num) {
    return num === _0n7;
  }
  // is valid and invertible
  isValidNot0(num) {
    return !this.is0(num) && this.isValid(num);
  }
  isOdd(num) {
    return (num & _1n6) === _1n6;
  }
  neg(num) {
    return mod2(-num, this.ORDER);
  }
  eql(lhs, rhs) {
    return lhs === rhs;
  }
  sqr(num) {
    return mod2(num * num, this.ORDER);
  }
  add(lhs, rhs) {
    return mod2(lhs + rhs, this.ORDER);
  }
  sub(lhs, rhs) {
    return mod2(lhs - rhs, this.ORDER);
  }
  mul(lhs, rhs) {
    return mod2(lhs * rhs, this.ORDER);
  }
  pow(num, power) {
    return pow3(num, power, this.ORDER);
  }
  div(lhs, rhs) {
    return mod2(lhs * invert2(rhs, this.ORDER), this.ORDER);
  }
  // Same as above, but doesn't normalize
  sqrN(num) {
    return num * num;
  }
  addN(lhs, rhs) {
    return lhs + rhs;
  }
  subN(lhs, rhs) {
    return lhs - rhs;
  }
  mulN(lhs, rhs) {
    return lhs * rhs;
  }
  inv(num) {
    return invert2(num, this.ORDER);
  }
  sqrt(num) {
    let sqrt = FIELD_SQRT2.get(this);
    if (!sqrt)
      FIELD_SQRT2.set(this, sqrt = FpSqrt2(this.ORDER));
    return sqrt(this, num);
  }
  toBytes(num) {
    return this.isLE ? numberToBytesLE2(num, this.BYTES) : numberToBytesBE2(num, this.BYTES);
  }
  fromBytes(bytes, skipValidation = false) {
    abytes6(bytes);
    const { _lengths: allowedLengths, BYTES, isLE, ORDER, _mod: modFromBytes } = this;
    if (allowedLengths) {
      if (bytes.length < 1 || !allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
        throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
      }
      const padded = new Uint8Array(BYTES);
      padded.set(bytes, isLE ? 0 : padded.length - bytes.length);
      bytes = padded;
    }
    if (bytes.length !== BYTES)
      throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
    let scalar = isLE ? bytesToNumberLE2(bytes) : bytesToNumberBE2(bytes);
    if (modFromBytes)
      scalar = mod2(scalar, ORDER);
    if (!skipValidation) {
      if (!this.isValid(scalar))
        throw new Error("invalid field element: outside of range 0..ORDER");
    }
    return scalar;
  }
  // TODO: we don't need it here, move out to separate fn
  invertBatch(lst) {
    return FpInvertBatch2(this, lst, true);
  }
  // We can't move this out because Fp6, Fp12 implement it
  // and it's unclear what to return in there.
  cmov(a, b, condition) {
    abool2(condition, "condition");
    return condition ? b : a;
  }
};
function Field2(ORDER, opts = {}) {
  Object.freeze(_Field2.prototype);
  return new _Field2(ORDER, opts);
}
function getFieldBytesLength2(fieldOrder) {
  if (typeof fieldOrder !== "bigint")
    throw new Error("field order must be bigint");
  if (fieldOrder <= _1n6)
    throw new Error("field order must be greater than 1");
  const bitLength = bitLen2(fieldOrder - _1n6);
  return Math.ceil(bitLength / 8);
}
function getMinHashLength2(fieldOrder) {
  const length = getFieldBytesLength2(fieldOrder);
  return length + Math.ceil(length / 2);
}
function mapHashToField2(key, fieldOrder, isLE = false) {
  abytes6(key);
  const len = key.length;
  const fieldLen = getFieldBytesLength2(fieldOrder);
  const minLen = Math.max(getMinHashLength2(fieldOrder), 16);
  if (len < minLen || len > 1024)
    throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
  const num = isLE ? bytesToNumberLE2(key) : bytesToNumberBE2(key);
  const reduced = mod2(num, fieldOrder - _1n6) + _1n6;
  return isLE ? numberToBytesLE2(reduced, fieldLen) : numberToBytesBE2(reduced, fieldLen);
}

// node_modules/@noble/curves/abstract/curve.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n8 = /* @__PURE__ */ BigInt(0);
var _1n7 = /* @__PURE__ */ BigInt(1);
var _4n5 = /* @__PURE__ */ BigInt(4);
var BLIND_BYTES2 = 16;
var BLIND_BITS2 = 128;
var FW_WINDOW2 = 5;
var TABLE_BYTES_MAX2 = /* @__PURE__ */ (() => 2 ** 31)();
function validatePointCons2(Point2) {
  const pc = Point2;
  if (typeof pc !== "function")
    throw new TypeError('"Point" expected constructor, got type=' + typeof Point2);
  afunction2(pc.fromAffine, "Point.fromAffine");
  afunction2(pc.fromBytes, "Point.fromBytes");
  afunction2(pc.fromHex, "Point.fromHex");
  aobject4(pc.BASE, "Point.BASE");
  aobject4(pc.ZERO, "Point.ZERO");
  validateField2(pc.Fp);
  validateField2(pc.Fn);
}
function normalizeZ2(c, points) {
  validatePointCons2(c);
  validateMSMPoints2(points, c);
  const invertedZs = FpInvertBatch2(c.Fp, points.map((p) => p.Z));
  return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
function validateW2(W, bits, min = 1) {
  if (!Number.isSafeInteger(W) || W < min || W > bits)
    throw new Error("invalid window size, expected [" + min + ".." + bits + "], got W=" + W);
}
function validateTableBytes2(numPoints, fpBytes) {
  const bytes = numPoints * (4 * fpBytes + 128);
  if (bytes > TABLE_BYTES_MAX2)
    throw new Error("invalid window size: table would need ~" + Math.ceil(bytes / 2 ** 20) + " MiB, max " + TABLE_BYTES_MAX2 / 2 ** 20 + " MiB");
}
function probeRandomBytes2(randomBytes6, length) {
  if (randomBytes6 === void 0)
    return void 0;
  afunction2(randomBytes6, "randomBytes");
  try {
    const probe = randomBytes6(length);
    if (!isBytes6(probe) || probe.length !== length)
      return void 0;
  } catch {
    return void 0;
  }
  return randomBytes6;
}
function validateMSMPoints2(points, c) {
  aarray2(points, "points");
  points.forEach((p, i) => {
    if (!(p instanceof c))
      throw new Error("invalid point at index " + i);
  });
}
function validateMSMScalars2(scalars, field, maxScalar) {
  if (!Array.isArray(scalars))
    throw new Error("array of scalars expected");
  scalars.forEach((s, i) => {
    const ok = maxScalar === void 0 ? field.isValid(s) : isPosBig2(s) && s < maxScalar;
    if (!ok)
      throw new Error("invalid scalar at index " + i);
  });
}
var pointWindowSizes2 = /* @__PURE__ */ new WeakMap();
function getWindowSize2(P) {
  return pointWindowSizes2.get(P) || 1;
}
function oddMultiples2(p, size) {
  const dbl = p.double();
  const t = [p];
  for (let j = 1; j < size; j++)
    t.push(t[j - 1].add(dbl));
  return t;
}
function wnafDigits2(n, W) {
  const size = 2 ** W;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const d = [];
  while (n > _0n8) {
    let w = 0;
    if (n & _1n7) {
      w = Number(n & mask);
      if (w >= half)
        w -= size;
      n -= BigInt(w);
    }
    d.push(w);
    n >>= _1n7;
  }
  return d;
}
function signedWindowDigits2(n, W, windows) {
  const size = 2 ** W;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const shiftBy = BigInt(W);
  const d = [];
  for (let w = 0; w < windows; w++) {
    let v = Number(n & mask);
    n >>= shiftBy;
    if (v > half) {
      v -= size;
      n += _1n7;
    }
    d.push(v);
  }
  if (n !== _0n8)
    throw new Error("invalid wnaf");
  return d;
}
function wnafWalk2(zero, tables, digits) {
  let max = 0;
  for (const d of digits)
    max = Math.max(max, d.length);
  let acc = zero;
  for (let bit = max - 1; bit >= 0; bit--) {
    if (bit !== max - 1)
      acc = acc.double();
    for (let i = 0; i < digits.length; i++) {
      const w = digits[i][bit];
      if (w) {
        const item = tables[i][Math.abs(w) - 1 >> 1];
        acc = acc.add(w < 0 ? item.negate() : item);
      }
    }
  }
  return acc;
}
var ScalarMultiplier2 = class {
  // Parametrized with a given Point class (not individual point)
  constructor(Point2, randomBytes6) {
    __publicField(this, "Point");
    __publicField(this, "BASE");
    __publicField(this, "ZERO");
    __publicField(this, "randomBytes");
    __publicField(this, "wnafPrecomputes", /* @__PURE__ */ new WeakMap());
    __publicField(this, "baseCanBeBlinded");
    __publicField(this, "bits");
    validatePointCons2(Point2);
    this.randomBytes = probeRandomBytes2(randomBytes6, BLIND_BYTES2);
    this.Point = Point2;
    this.BASE = Point2.BASE;
    this.ZERO = Point2.ZERO;
    this.bits = Point2.Fn.BITS;
  }
  /**
   * Creates a signed fixed-window wNAF precomputation table: for every window w, the
   * multiples `[1..2^(W−1)]⋅2^(w⋅W)⋅P`, flattened. All doublings are baked into the table,
   * so cached multiplication is additions-only. `windows = ceil(bits/W) + 1`: the extra
   * window absorbs the final carry of signed-digit recoding.
   * For a 256-bit curve and W=6, the table is 44⋅32 = 1408 points.
   * @param point - Point instance
   * @param W - window size
   * @param bits - scalar bitlength the table must cover
   */
  buildWnafTable(point, W, bits) {
    const windows = Math.ceil(bits / W) + 1;
    const half = 2 ** (W - 1);
    const comp = [];
    let base = point;
    for (let w = 0; w < windows; w++) {
      let acc = base;
      for (let i = 0; i < half; i++) {
        comp.push(acc);
        acc = acc.add(base);
      }
      base = comp[comp.length - 1].double();
    }
    return { W, bits, windows, comp };
  }
  /**
   * Implements ec multiplication using precomputed signed fixed-window wNAF tables.
   * Constant-time: fixed window count with one table addition per window — zero digits feed
   * the fake accumulator — and no doublings; the lookup scans the whole window slice.
   * Scalar bounds are validated by the public entry points ({@link ScalarMultiplier.mulCT},
   * {@link ScalarMultiplier.mulCTBlinded}, {@link ScalarMultiplier.mulUnsafe});
   * signedWindowDigits throws if `n` exceeds the table.
   * @returns real and fake (for const-time) points
   */
  wnafCachedCT(precomputes, n) {
    const { W, windows, comp } = precomputes;
    const half = 2 ** (W - 1);
    const digits = signedWindowDigits2(n, W, windows);
    let p = this.ZERO;
    let f = this.BASE;
    for (let w = 0; w < windows; w++) {
      const digit = digits[w];
      const start = w * half;
      const idx = Math.abs(digit) - 1;
      let sel = comp[start];
      for (let i = 1; i < half; i++)
        sel = i === idx ? comp[start + i] : sel;
      const neg = sel.negate();
      if (digit === 0)
        f = f.add(comp[start]);
      else
        p = p.add(digit < 0 ? neg : sel);
    }
    return { p, f };
  }
  // Cache key is point identity plus (W, bits); at most two entries exist per point (public-width
  // `Fn.BITS` and blinded `Fn.BITS + BLIND_BITS`). Callers must not reuse the same point with
  // incompatible `transform(...)` layouts and expect a separate cache entry.
  getWnafPrecomputes(W, point, bits, transform) {
    let entries = this.wnafPrecomputes.get(point);
    let comp = entries?.find((entry) => entry.W === W && entry.bits === bits);
    if (!comp) {
      comp = this.buildWnafTable(point, W, bits);
      if (typeof transform === "function")
        comp = { ...comp, comp: transform(comp.comp) };
      if (!entries) {
        entries = [];
        this.wnafPrecomputes.set(point, entries);
      }
      entries.push(comp);
    }
    return comp;
  }
  assertPoint(point) {
    if (!(point instanceof this.Point))
      throw new TypeError('"point" expected Point instance, got type=' + typeof point);
  }
  // Shared prologue of the constant-time entry points. Rejects scalar 0: in key/signature-style
  // callers a zero scalar means broken upstream plumbing, and concrete Points already reject it.
  // Uses inRange instead of Fn.isValidNot0: validateField() only certifies the arithmetic subset.
  validateMulInput(point, scalar) {
    this.assertPoint(point);
    if (!inRange2(scalar, _1n7, this.Point.Fn.ORDER))
      throw new Error("invalid scalar");
  }
  // Constant-time dispatch shared by mulCT / mulCTBlinded. Un-precomputed points (W===1, e.g.
  // ECDH peer keys) skip building a throwaway cached table in favor of a small fixed-window
  // multiply. `n` must be < 2^bits.
  runCT(point, n, bits, transform) {
    const W = getWindowSize2(point);
    if (W === 1)
      return this.fixedWindowCT(point, n, bits);
    return this.wnafCachedCT(this.getWnafPrecomputes(W, point, bits, transform), n);
  }
  mulCT(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    return this.runCT(point, scalar, this.bits, transform);
  }
  mulCTBlinded(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    if (this.randomBytes === void 0)
      throw new Error("randomBytes is required for scalar blinding");
    const bits = this.Point.Fn.BITS + BLIND_BITS2;
    const blind = this.randomBytes(BLIND_BYTES2);
    if (!isBytes6(blind) || blind.length !== BLIND_BYTES2)
      throw new Error("randomBytes returned invalid byte array");
    blind[0] = blind[0] & 63 | 128;
    const n = scalar + bytesToNumberBE2(blind) * this.Point.Fn.ORDER;
    return this.runCT(point, n, bits, transform);
  }
  /**
   * Constant-time multiplication `n*point` for an un-precomputed point, via a small fixed window.
   * A cached wNAF table only pays off when reused; a flat 2^FW_WINDOW table (`size-1` adds) is
   * far cheaper to build for a single use. The point-operation sequence is independent of `n`:
   * build the table, then per window exactly FW_WINDOW doublings, a data-oblivious scan over
   * every table entry, and one addition (adds the identity when the window digit is 0 — never
   * skipped).
   *
   * `n` must be `< 2^bits`. Assumes complete addition (adding the identity costs the same as any
   * add), which holds for the Weierstrass/Edwards point types used here. The table is left in
   * projective form (no normalizeZ): normalizing this small a table costs more than the
   * mixed-add savings it would buy for a single multiply.
   * @returns real point `p`; `f` duplicates it only to match {@link wnafCachedCT}'s return shape
   * (this path needs no fake accumulator — its op-count is already scalar-independent).
   */
  fixedWindowCT(point, n, bits) {
    const W = FW_WINDOW2;
    const size = 1 << W;
    const mask = bitMask2(W);
    const table = new Array(size);
    table[0] = this.ZERO;
    for (let i = 1; i < size; i++)
      table[i] = table[i - 1].add(point);
    const windows = Math.ceil(bits / W);
    let acc = this.ZERO;
    for (let window = windows - 1; window >= 0; window--) {
      if (window !== windows - 1)
        for (let d = 0; d < W; d++)
          acc = acc.double();
      const digit = Number(n >> BigInt(window * W) & mask);
      let sel = table[0];
      for (let i = 1; i < size; i++)
        sel = i === digit ? table[i] : sel;
      acc = acc.add(sel);
    }
    return { p: acc, f: acc };
  }
  shouldBlind(point, cofactor) {
    if (this.randomBytes === void 0)
      return false;
    if (cofactor === _1n7)
      return true;
    if (point !== this.BASE)
      return false;
    if (this.baseCanBeBlinded === void 0)
      this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0();
    return this.baseCanBeBlinded;
  }
  mulSecret(point, scalar, cofactor, transform) {
    return this.shouldBlind(point, cofactor) ? this.mulCTBlinded(point, scalar, transform) : this.mulCT(point, scalar, transform);
  }
  mulUnsafe(point, scalar, transform) {
    this.assertPoint(point);
    if (!isPosBig2(scalar))
      throw new Error("invalid scalar");
    const W = getWindowSize2(point);
    if (W === 1 || scalar >= this.Point.Fn.ORDER)
      return mulAddUnsafe2(this.Point, [point], [scalar], true);
    const precomputes = this.getWnafPrecomputes(W, point, this.bits, transform);
    return this.wnafCachedCT(precomputes, scalar).p;
  }
  // Remembers the window size used for precomputed wNAF multiplication of the given point
  // and drops any previously built tables. Usually only the base point is precomputed.
  // W=1 resets the point to the un-precomputed (table-less) paths.
  // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
  setWindowSize(point, W) {
    this.assertPoint(point);
    validateW2(W, this.bits);
    const windows = Math.ceil((this.bits + BLIND_BITS2) / W) + 1;
    validateTableBytes2(windows * 2 ** (W - 1), this.Point.Fp.BYTES);
    pointWindowSizes2.set(point, W);
    this.wnafPrecomputes.delete(point);
  }
  // True when a window size is set: tables themselves are built lazily on first multiply.
  hasWindowSize(point) {
    return getWindowSize2(point) !== 1;
  }
};
function mulAddUnsafe2(c, points, scalars, allowOversized = false) {
  validatePointCons2(c);
  validateMSMPoints2(points, c);
  abool2(allowOversized, "allowOversized");
  validateMSMScalars2(scalars, c.Fn, allowOversized ? c.Fn.ORDER ** _4n5 : void 0);
  if (points.length !== scalars.length)
    throw new Error("arrays of points and scalars must have equal length");
  const tables = points.map((p) => oddMultiples2(p, 4));
  const digits = scalars.map((n) => wnafDigits2(n, 4));
  return wnafWalk2(c.ZERO, tables, digits);
}
function createField2(order, field, isLE) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField2(field);
    return field;
  } else {
    return Field2(order, { isLE });
  }
}
function createCurveFields2(type, CURVE, curveOpts = {}, FpFnLE) {
  if (type !== "weierstrass" && type !== "edwards")
    throw new Error('expected curve type "weierstrass" or "edwards"');
  if (FpFnLE === void 0)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  validateObject2(curveOpts);
  for (const p of ["p", "n", "h"]) {
    const val = CURVE[p];
    if (!(isPosBig2(val) && val !== _0n8))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField2(CURVE.p, curveOpts.Fp, FpFnLE);
  const Fn2 = createField2(CURVE.n, curveOpts.Fn, FpFnLE);
  const _b = type === "weierstrass" ? "b" : "d";
  const params = ["Gx", "Gy", "a", _b];
  for (const p of params) {
    if (!Fp.isValid(CURVE[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze(Object.assign({}, CURVE));
  return { CURVE, Fp, Fn: Fn2 };
}
function createKeygen2(randomSecretKey, getPublicKey) {
  return function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  };
}

// node_modules/@noble/hashes/hmac.js
var _HMAC2 = class {
  constructor(hash, key) {
    __publicField(this, "oHash");
    __publicField(this, "iHash");
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "finished", false);
    __publicField(this, "destroyed", false);
    ahash(hash);
    abytes(key, void 0, "key");
    this.iHash = hash.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("expected Hash instance");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54;
    this.iHash.update(pad);
    this.oHash = hash.create();
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54 ^ 92;
    this.oHash.update(pad);
    clean(pad);
  }
  update(buf) {
    aexists(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const buf = out.subarray(0, this.outputLen);
    this.iHash.digestInto(buf);
    this.oHash.update(buf);
    this.oHash.digestInto(buf);
    this.destroy();
  }
  digest() {
    const out = new Uint8Array(this.oHash.outputLen);
    this.digestInto(out);
    return out;
  }
  _cloneInto(to) {
    to || (to = Object.create(Object.getPrototypeOf(this), {}));
    const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.canXOF = canXOF;
    to.oHash = oHash._cloneInto(to.oHash);
    to.iHash = iHash._cloneInto(to.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac2 = /* @__PURE__ */ (() => {
  const hmac_ = ((hash, key, message) => new _HMAC2(hash, key).update(message).digest());
  hmac_.create = (hash, key) => new _HMAC2(hash, key);
  return hmac_;
})();

// node_modules/@noble/curves/abstract/der.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n9 = /* @__PURE__ */ BigInt(0);
var DERErr2 = class extends Error {
  constructor(m = "") {
    super(m);
  }
};
var _DER2 = {
  // asn.1 DER encoding utils
  Err: DERErr2,
  // Basic building block is TLV (Tag-Length-Value)
  _tlv: {
    encode: (tag, data) => {
      const { Err: E } = _DER2;
      asafenumber2(tag, "tag");
      if (tag < 0 || tag > 255)
        throw new E("tlv.encode: wrong tag");
      astring2(data, "data");
      if (data.length & 1)
        throw new E("tlv.encode: unpadded data");
      const dataLen = data.length / 2;
      const len = numberToHexUnpadded2(dataLen);
      if (len.length / 2 & 128)
        throw new E("tlv.encode: long form length too big");
      const lenLen = dataLen > 127 ? numberToHexUnpadded2(len.length / 2 | 128) : "";
      const t = numberToHexUnpadded2(tag);
      return t + lenLen + len + data;
    },
    // v - value, l - left bytes (unparsed)
    decode(tag, data) {
      const { Err: E } = _DER2;
      data = abytes6(data, void 0, "DER data");
      let pos = 0;
      if (tag < 0 || tag > 255)
        throw new E("tlv.decode: wrong tag");
      if (data.length < 2 || data[pos++] !== tag)
        throw new E("tlv.decode: wrong tlv");
      const first = data[pos++];
      const isLong = !!(first & 128);
      let length = 0;
      if (!isLong)
        length = first;
      else {
        const lenLen = first & 127;
        if (!lenLen)
          throw new E("tlv.decode(long): indefinite length not supported");
        if (lenLen > 4)
          throw new E("tlv.decode(long): byte length is too big");
        const lengthBytes = data.subarray(pos, pos + lenLen);
        if (lengthBytes.length !== lenLen)
          throw new E("tlv.decode: length bytes not complete");
        if (lengthBytes[0] === 0)
          throw new E("tlv.decode(long): zero leftmost byte");
        for (const b of lengthBytes)
          length = length << 8 | b;
        pos += lenLen;
        if (length < 128)
          throw new E("tlv.decode(long): not minimal encoding");
      }
      const v = data.subarray(pos, pos + length);
      if (v.length !== length)
        throw new E("tlv.decode: wrong value length");
      return { v, l: data.subarray(pos + length) };
    }
  },
  // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
  // since we always use positive integers here. It must always be empty:
  // - add zero byte if exists
  // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
  _int: {
    encode(num) {
      const { Err: E } = _DER2;
      abignumber2(num);
      if (num < _0n9)
        throw new E("integer: negative integers are not allowed");
      let hex = numberToHexUnpadded2(num);
      if (Number.parseInt(hex[0], 16) & 8)
        hex = "00" + hex;
      if (hex.length & 1)
        throw new E("unexpected DER parsing assertion: unpadded hex");
      return hex;
    },
    decode(data) {
      const { Err: E } = _DER2;
      if (data.length < 1)
        throw new E("invalid signature integer: empty");
      if (data[0] & 128)
        throw new E("invalid signature integer: negative");
      if (data.length > 1 && data[0] === 0 && !(data[1] & 128))
        throw new E("invalid signature integer: unnecessary leading zero");
      return bytesToNumberBE2(data);
    }
  },
  toSig(bytes, maxScalarBytes) {
    const { Err: E, _int: int, _tlv: tlv } = _DER2;
    if (maxScalarBytes !== void 0) {
      asafenumber2(maxScalarBytes, "maxScalarBytes");
      if (maxScalarBytes < 1)
        throw new E("invalid signature: maxScalarBytes must be positive");
    }
    const data = abytes6(bytes, void 0, "signature");
    const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
    if (seqLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
    const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
    if (sLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    if (maxScalarBytes !== void 0 && (rBytes.length > maxScalarBytes || sBytes.length > maxScalarBytes))
      throw new E("invalid signature: integer too large");
    return { r: int.decode(rBytes), s: int.decode(sBytes) };
  },
  hexFromSig(sig) {
    const { _tlv: tlv, _int: int } = _DER2;
    validateObject2(sig, { r: "bigint", s: "bigint" }, {}, "sig");
    const rs = tlv.encode(2, int.encode(sig.r));
    const ss = tlv.encode(2, int.encode(sig.s));
    const seq = rs + ss;
    return tlv.encode(48, seq);
  }
};
var DER2 = /* @__PURE__ */ (() => {
  Object.freeze(_DER2._tlv);
  Object.freeze(_DER2._int);
  return Object.freeze(_DER2);
})();

// node_modules/@noble/curves/abstract/weierstrass.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var divNearest2 = (num, den) => (num + (num >= 0 ? den : -den) / _2n5) / den;
function _splitEndoScalar2(k, basis, n) {
  aInRange2("scalar", k, _0n10, n);
  const [[a1, b1], [a2, b2]] = basis;
  const c1 = divNearest2(b2 * k, n);
  const c2 = divNearest2(-b1 * k, n);
  let k1 = k - c1 * a1 - c2 * a2;
  let k2 = -c1 * b1 - c2 * b2;
  const k1neg = k1 < _0n10;
  const k2neg = k2 < _0n10;
  if (k1neg)
    k1 = -k1;
  if (k2neg)
    k2 = -k2;
  const MAX_NUM = bitMask2(Math.ceil(bitLen2(n) / 2)) + _1n8;
  if (k1 < _0n10 || k1 >= MAX_NUM || k2 < _0n10 || k2 >= MAX_NUM) {
    throw new Error("splitScalar (endomorphism): failed for k");
  }
  return { k1neg, k1, k2neg, k2 };
}
function validateSigFormat2(format) {
  if (!["compact", "recovered", "der"].includes(format))
    throw new Error('Signature format must be "compact", "recovered", or "der"');
  return format;
}
function validateSigOpts2(opts, def) {
  validateObject2(opts);
  const optsn = {};
  for (let optName of Object.keys(def)) {
    optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
  }
  abool2(optsn.lowS, "lowS");
  abool2(optsn.prehash, "prehash");
  if (optsn.format !== void 0)
    validateSigFormat2(optsn.format);
  return optsn;
}
var _0n10 = /* @__PURE__ */ BigInt(0);
var _1n8 = /* @__PURE__ */ BigInt(1);
var _2n5 = /* @__PURE__ */ BigInt(2);
var _3n4 = /* @__PURE__ */ BigInt(3);
var _4n6 = /* @__PURE__ */ BigInt(4);
function weierstrass2(params, extraOpts = {}) {
  const validated = createCurveFields2("weierstrass", params, extraOpts);
  const Fp = validated.Fp;
  const Fn2 = validated.Fn;
  let CURVE = validated.CURVE;
  const { h: cofactor, n: CURVE_ORDER } = CURVE;
  validateObject2(extraOpts, {}, {
    allowInfinityPoint: "boolean",
    clearCofactor: "function",
    isTorsionFree: "function",
    fromBytes: "function",
    toBytes: "function",
    endo: "object",
    randomBytes: "function"
  });
  const { endo: endoOpts, allowInfinityPoint, clearCofactor, isTorsionFree, fromBytes, toBytes } = extraOpts;
  const randomBytes6 = extraOpts.randomBytes === void 0 ? randomBytes4 : extraOpts.randomBytes;
  if (endoOpts) {
    if (!Fp.is0(CURVE.a) || typeof endoOpts.beta !== "bigint" || !Array.isArray(endoOpts.basises)) {
      throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    }
  }
  const endo = endoOpts ? {
    beta: endoOpts.beta,
    basises: endoOpts.basises.map((basis) => [...basis])
  } : void 0;
  const lengths = getWLengths2(Fp, Fn2);
  function assertCompressionIsSupported() {
    if (!Fp.isOdd)
      throw new Error("compression is not supported: Field does not have .isOdd()");
  }
  function pointToBytes(_c, point, isCompressed) {
    if (point.is0()) {
      if (!allowInfinityPoint)
        throw new Error("bad point: ZERO");
      return Uint8Array.of(0);
    }
    const { x, y } = point.toAffine();
    const bx = Fp.toBytes(x);
    abool2(isCompressed, "isCompressed");
    if (isCompressed) {
      assertCompressionIsSupported();
      const hasEvenY = !Fp.isOdd(y);
      return concatBytes4(pprefix2(hasEvenY), bx);
    } else {
      return concatBytes4(Uint8Array.of(4), bx, Fp.toBytes(y));
    }
  }
  function pointFromBytes(bytes) {
    abytes6(bytes, void 0, "Point");
    const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
    const length = bytes.length;
    const head = bytes[0];
    const tail = bytes.subarray(1);
    if (allowInfinityPoint && length === 1 && head === 0)
      return { x: Fp.ZERO, y: Fp.ZERO };
    if (length === comp && (head === 2 || head === 3)) {
      const x = Fp.fromBytes(tail);
      if (!Fp.isValid(x))
        throw new Error("bad point: is not on curve, wrong x");
      const y2 = weierstrassEquation(x);
      let y;
      try {
        y = Fp.sqrt(y2);
      } catch (sqrtError) {
        const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
        throw new Error("bad point: is not on curve, sqrt error" + err);
      }
      assertCompressionIsSupported();
      const evenY = Fp.isOdd(y);
      const evenH = (head & 1) === 1;
      if (evenH !== evenY)
        y = Fp.neg(y);
      return { x, y };
    } else if (length === uncomp && head === 4) {
      const L = Fp.BYTES;
      const x = Fp.fromBytes(tail.subarray(0, L));
      const y = Fp.fromBytes(tail.subarray(L, L * 2));
      if (!isValidXY(x, y))
        throw new Error("bad point: is not on curve");
      return { x, y };
    } else {
      throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
    }
  }
  const encodePoint = toBytes === void 0 ? pointToBytes : toBytes;
  const decodePoint = fromBytes === void 0 ? pointFromBytes : fromBytes;
  const b3 = Fp.mul(CURVE.b, _3n4);
  const mulA = Fp.is0(CURVE.a) ? (_) => Fp.ZERO : (x) => Fp.mul(CURVE.a, x);
  function weierstrassEquation(x) {
    const x2 = Fp.sqr(x);
    const x3 = Fp.mul(x2, x);
    return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
  }
  function isValidXY(x, y) {
    const left = Fp.sqr(y);
    const right = weierstrassEquation(x);
    return Fp.eql(left, right);
  }
  if (!isValidXY(CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n4), _4n6);
  const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
  if (Fp.is0(Fp.add(_4a3, _27b2)))
    throw new Error("bad curve params: a or b");
  function acoord(title, n, banZero = false) {
    if (!Fp.isValid(n) || banZero && Fp.is0(n))
      throw new Error(`bad point coordinate ${title}`);
    return typeof n === "object" && n !== null ? Fp.create(n) : n;
  }
  function aprjpoint(other) {
    if (!(other instanceof Point2))
      throw new Error("Weierstrass Point expected");
  }
  function splitEndoScalarN(k) {
    if (!endo || !endo.basises)
      throw new Error("no endo");
    return _splitEndoScalar2(k, endo.basises, Fn2.ORDER);
  }
  function pushWnafPair(points, scalars, p, k) {
    if (!Fn2.isValid(k))
      throw new RangeError("invalid scalar: out of range");
    if (endo) {
      const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(k);
      const psi = new Point2(Fp.mul(p.X, endo.beta), p.Y, p.Z);
      points.push(k1neg ? p.negate() : p, k2neg ? psi.negate() : psi);
      scalars.push(k1, k2);
    } else {
      points.push(p);
      scalars.push(k);
    }
  }
  const validityCache = /* @__PURE__ */ new WeakSet();
  const _Point = class _Point {
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    constructor(X, Y, Z) {
      __publicField(this, "X");
      __publicField(this, "Y");
      __publicField(this, "Z");
      this.X = acoord("x", X);
      this.Y = acoord("y", Y, true);
      this.Z = acoord("z", Z);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    static fromAffine(p) {
      const { x, y } = p || {};
      if (!p || !Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("invalid affine point");
      if (p instanceof _Point)
        throw new Error("projective point not allowed");
      if (Fp.is0(x) && Fp.is0(y))
        return _Point.ZERO;
      return new _Point(x, y, Fp.ONE);
    }
    static fromBytes(bytes) {
      const P = _Point.fromAffine(decodePoint(abytes6(bytes, void 0, "point")));
      P.assertValidity();
      return P;
    }
    static fromHex(hex) {
      return _Point.fromBytes(hexToBytes4(hex));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    /**
     * @param isLazy - true will defer table computation until the first multiplication
     */
    precompute(windowSize = 6, isLazy = true) {
      wnaf.setWindowSize(this, windowSize);
      if (!isLazy)
        this.multiply(_3n4);
      return this;
    }
    // TODO: return `this`
    /** A point on curve is valid if it conforms to equation. */
    assertValidity() {
      const p = this;
      if (p.is0()) {
        if (allowInfinityPoint && Fp.is0(p.X) && Fp.eql(p.Y, Fp.ONE) && Fp.is0(p.Z))
          return;
        throw new Error("bad point: ZERO");
      }
      if (validityCache.has(p))
        return;
      const { x, y } = p.toAffine();
      if (!Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("bad point: x or y not field elements");
      if (!isValidXY(x, y))
        throw new Error("bad point: equation left != right");
      if (!p.isTorsionFree())
        throw new Error("bad point: not in prime-order subgroup");
      validityCache.add(p);
    }
    hasEvenY() {
      const { y } = this.toAffine();
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
      return !Fp.isOdd(y);
    }
    /** Compare one point to another. */
    equals(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
      const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
      return U1 && U2;
    }
    /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
    negate() {
      return new _Point(this.X, Fp.neg(this.Y), this.Z);
    }
    // Renes-Costello-Batina exception-free doubling formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 3
    // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
    double() {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X1);
      let t1 = Fp.mul(Y1, Y1);
      let t2 = Fp.mul(Z1, Z1);
      let t3 = Fp.mul(X1, Y1);
      t3 = Fp.add(t3, t3);
      Z3 = Fp.mul(X1, Z1);
      Z3 = Fp.add(Z3, Z3);
      X3 = mulA(Z3);
      Y3 = Fp.mul(b3, t2);
      Y3 = Fp.add(X3, Y3);
      X3 = Fp.sub(t1, Y3);
      Y3 = Fp.add(t1, Y3);
      Y3 = Fp.mul(X3, Y3);
      X3 = Fp.mul(t3, X3);
      Z3 = Fp.mul(b3, Z3);
      t2 = mulA(t2);
      t3 = Fp.sub(t0, t2);
      t3 = mulA(t3);
      t3 = Fp.add(t3, Z3);
      Z3 = Fp.add(t0, t0);
      t0 = Fp.add(Z3, t0);
      t0 = Fp.add(t0, t2);
      t0 = Fp.mul(t0, t3);
      Y3 = Fp.add(Y3, t0);
      t2 = Fp.mul(Y1, Z1);
      t2 = Fp.add(t2, t2);
      t0 = Fp.mul(t2, t3);
      X3 = Fp.sub(X3, t0);
      Z3 = Fp.mul(t2, t1);
      Z3 = Fp.add(Z3, Z3);
      Z3 = Fp.add(Z3, Z3);
      return new _Point(X3, Y3, Z3);
    }
    // Renes-Costello-Batina exception-free addition formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 1
    // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
    add(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X2);
      let t1 = Fp.mul(Y1, Y2);
      let t2 = Fp.mul(Z1, Z2);
      let t3 = Fp.add(X1, Y1);
      let t4 = Fp.add(X2, Y2);
      t3 = Fp.mul(t3, t4);
      t4 = Fp.add(t0, t1);
      t3 = Fp.sub(t3, t4);
      t4 = Fp.add(X1, Z1);
      let t5 = Fp.add(X2, Z2);
      t4 = Fp.mul(t4, t5);
      t5 = Fp.add(t0, t2);
      t4 = Fp.sub(t4, t5);
      t5 = Fp.add(Y1, Z1);
      X3 = Fp.add(Y2, Z2);
      t5 = Fp.mul(t5, X3);
      X3 = Fp.add(t1, t2);
      t5 = Fp.sub(t5, X3);
      Z3 = mulA(t4);
      X3 = Fp.mul(b3, t2);
      Z3 = Fp.add(X3, Z3);
      X3 = Fp.sub(t1, Z3);
      Z3 = Fp.add(t1, Z3);
      Y3 = Fp.mul(X3, Z3);
      t1 = Fp.add(t0, t0);
      t1 = Fp.add(t1, t0);
      t2 = mulA(t2);
      t4 = Fp.mul(b3, t4);
      t1 = Fp.add(t1, t2);
      t2 = Fp.sub(t0, t2);
      t2 = mulA(t2);
      t4 = Fp.add(t4, t2);
      t0 = Fp.mul(t1, t4);
      Y3 = Fp.add(Y3, t0);
      t0 = Fp.mul(t5, t4);
      X3 = Fp.mul(t3, X3);
      X3 = Fp.sub(X3, t0);
      t0 = Fp.mul(t3, t1);
      Z3 = Fp.mul(t5, Z3);
      Z3 = Fp.add(Z3, t0);
      return new _Point(X3, Y3, Z3);
    }
    subtract(other) {
      aprjpoint(other);
      return this.add(other.negate());
    }
    is0() {
      return this.equals(_Point.ZERO);
    }
    /**
     * Constant time multiplication.
     * Uses precomputed tables (signed fixed-window wNAF) when available.
     * Uses scalar blinding and avoids endomorphism splitting in the secret-scalar path.
     * @param scalar - by which the point would be multiplied
     * @returns New point
     */
    multiply(scalar) {
      if (!Fn2.isValidNot0(scalar))
        throw new RangeError("invalid scalar: out of range");
      const { p, f } = wnaf.mulSecret(this, scalar, cofactor, normalize);
      return normalize([p, f])[0];
    }
    /**
     * Non-constant-time multiplication. Uses width-4 wNAF with GLV endomorphism splitting
     * when available (two half-width scalars sharing one halved doubling chain).
     * It's faster, but should only be used when you don't care about
     * an exposed secret key e.g. sig verification, which works over *public* keys.
     */
    multiplyUnsafe(scalar) {
      const p = this;
      const sc = scalar;
      if (!Fn2.isValid(sc))
        throw new RangeError("invalid scalar: out of range");
      if (sc === _0n10 || p.is0())
        return _Point.ZERO;
      if (sc === _1n8)
        return p;
      if (wnaf.hasWindowSize(this))
        return wnaf.mulUnsafe(p, sc, normalize);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, p, sc);
      return mulAddUnsafe2(_Point, points, scalars);
    }
    /**
     * Non-constant-time double-scalar multiplication `a⋅this + b⋅other` (Strauss–Shamir).
     * Both walks share one doubling chain via {@link mulAddUnsafe}, and GLV endomorphism
     * (when available) halves the chain again by splitting each scalar into two half-width
     * parts. Used by ECDSA verification and public-key recovery for `R = u1⋅G + u2⋅P`.
     * Only for public scalars.
     */
    mulAddUnsafe(a, other, b) {
      aprjpoint(other);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, this, a);
      pushWnafPair(points, scalars, other, b);
      return mulAddUnsafe2(_Point, points, scalars);
    }
    /**
     * Converts Projective point to affine (x, y) coordinates.
     * (X, Y, Z) ∋ (x=X/Z, y=Y/Z).
     * @param invertedZ - Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
     */
    toAffine(invertedZ) {
      const p = this;
      let iz = invertedZ;
      if (iz != null && !Fp.isValid(iz))
        throw new RangeError('"invertedZ" expected valid field element');
      const { X, Y, Z } = p;
      if (Fp.eql(Z, Fp.ONE))
        return { x: X, y: Y };
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.ONE : Fp.inv(Z);
      const x = Fp.mul(X, iz);
      const y = Fp.mul(Y, iz);
      const zz = Fp.mul(Z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x, y };
    }
    /**
     * Checks whether Point is free of torsion elements (is in prime subgroup).
     * Always torsion-free for cofactor=1 curves.
     */
    isTorsionFree() {
      if (cofactor === _1n8)
        return true;
      if (isTorsionFree)
        return isTorsionFree(_Point, this);
      return wnaf.mulUnsafe(this, CURVE_ORDER).is0();
    }
    clearCofactor() {
      if (cofactor === _1n8)
        return this;
      if (clearCofactor)
        return clearCofactor(_Point, this);
      return this.multiplyUnsafe(cofactor);
    }
    isSmallOrder() {
      if (cofactor === _1n8)
        return this.is0();
      return this.clearCofactor().is0();
    }
    toBytes(isCompressed = true) {
      abool2(isCompressed, "isCompressed");
      this.assertValidity();
      return encodePoint(_Point, this, isCompressed);
    }
    toHex(isCompressed = true) {
      return bytesToHex4(this.toBytes(isCompressed));
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
  };
  __publicField(_Point, "BASE", new _Point(CURVE.Gx, CURVE.Gy, Fp.ONE));
  __publicField(_Point, "ZERO", new _Point(Fp.ZERO, Fp.ONE, Fp.ZERO));
  __publicField(_Point, "Fp", Fp);
  __publicField(_Point, "Fn", Fn2);
  let Point2 = _Point;
  const normalize = (points) => normalizeZ2(Point2, points);
  const wnaf = new ScalarMultiplier2(Point2, randomBytes6);
  if (wnaf.bits >= 6)
    Point2.BASE.precompute(6);
  Object.freeze(Point2.prototype);
  Object.freeze(Point2);
  return Point2;
}
function pprefix2(hasEvenY) {
  return Uint8Array.of(hasEvenY ? 2 : 3);
}
function getWLengths2(Fp, Fn2) {
  return {
    secretKey: Fn2.BYTES,
    publicKey: 1 + Fp.BYTES,
    publicKeyUncompressed: 1 + 2 * Fp.BYTES,
    publicKeyHasPrefix: true,
    // Raw compact `(r || s)` signature width; DER and recovered signatures use
    // different lengths outside this helper.
    signature: 2 * Fn2.BYTES
  };
}
function ecdh2(Point2, ecdhOpts = {}) {
  validatePointCons2(Point2);
  const { Fn: Fn2 } = Point2;
  const randomBytes_ = ecdhOpts.randomBytes === void 0 ? randomBytes4 : ecdhOpts.randomBytes;
  const lengths = Object.assign(getWLengths2(Point2.Fp, Fn2), {
    seed: Math.max(getMinHashLength2(Fn2.ORDER), 16)
  });
  function isValidSecretKey(secretKey) {
    try {
      const num = Fn2.fromBytes(secretKey);
      return Fn2.isValidNot0(num);
    } catch (error) {
      return false;
    }
  }
  function isValidPublicKey(publicKey, isCompressed) {
    const { publicKey: comp, publicKeyUncompressed } = lengths;
    try {
      const l = publicKey.length;
      if (isCompressed === true && l !== comp)
        return false;
      if (isCompressed === false && l !== publicKeyUncompressed)
        return false;
      return !Point2.fromBytes(publicKey).is0();
    } catch (error) {
      return false;
    }
  }
  function randomSecretKey(seed) {
    seed = seed === void 0 ? randomBytes_(lengths.seed) : seed;
    return mapHashToField2(abytes6(seed, lengths.seed, "seed"), Fn2.ORDER);
  }
  function getPublicKey(secretKey, isCompressed = true) {
    return Point2.BASE.multiply(Fn2.fromBytes(secretKey)).toBytes(isCompressed);
  }
  function isProbPub(item) {
    const { secretKey, publicKey, publicKeyUncompressed } = lengths;
    const allowedLengths = Fn2._lengths;
    if (!isBytes6(item))
      return void 0;
    const l = abytes6(item, void 0, "key").length;
    const isPub = l === publicKey || l === publicKeyUncompressed;
    const isSec = l === secretKey || !!allowedLengths?.includes(l);
    if (isPub && isSec)
      return void 0;
    return isPub;
  }
  function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
    if (isProbPub(secretKeyA) === true)
      throw new Error("first arg must be private key");
    if (isProbPub(publicKeyB) === false)
      throw new Error("second arg must be public key");
    const s = Fn2.fromBytes(secretKeyA);
    const b = Point2.fromBytes(publicKeyB);
    if (b.is0())
      throw new Error("invalid public key: point at infinity");
    return b.multiply(s).toBytes(isCompressed);
  }
  const utils = {
    isValidSecretKey,
    isValidPublicKey,
    randomSecretKey
  };
  const keygen = createKeygen2(randomSecretKey, getPublicKey);
  Object.freeze(utils);
  Object.freeze(lengths);
  return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point: Point2, utils, lengths });
}
function ecdsa2(Point2, hash, ecdsaOpts = {}) {
  validatePointCons2(Point2);
  const hash_ = hash;
  ahash(hash_);
  validateObject2(ecdsaOpts, {}, {
    hmac: "function",
    lowS: "boolean",
    randomBytes: "function",
    bits2int: "function",
    bits2int_modN: "function"
  });
  const opts = Object.assign({}, ecdsaOpts);
  const randomBytes6 = opts.randomBytes === void 0 ? randomBytes4 : opts.randomBytes;
  const hmac3 = opts.hmac === void 0 ? (key, msg) => hmac2(hash_, key, msg) : opts.hmac;
  const { Fp, Fn: Fn2 } = Point2;
  const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn2;
  const blindLength = getMinHashLength2(CURVE_ORDER);
  const csprng = probeRandomBytes2(randomBytes6, blindLength);
  const { keygen, getPublicKey, getSharedSecret, utils, lengths } = ecdh2(Point2, opts);
  const defaultSigOpts = {
    prehash: true,
    lowS: typeof opts.lowS === "boolean" ? opts.lowS : true,
    format: "compact",
    extraEntropy: false
  };
  const hasLargeRecoveryLifts = CURVE_ORDER * _2n5 + _1n8 < Fp.ORDER;
  function isBiggerThanHalfOrder(number) {
    const HALF = CURVE_ORDER >> _1n8;
    return number > HALF;
  }
  function validateRS(title, num) {
    if (!Fn2.isValidNot0(num))
      throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
    return num;
  }
  function assertFieldSignIsSupported() {
    if (!Fp.isOdd)
      throw new Error("Field doesn't support isOdd");
  }
  function getRecoveryBit(x, y, r) {
    assertFieldSignIsSupported();
    return (x === r ? 0 : 2) | Number(Fp.isOdd(y));
  }
  function assertRecoverableCurve() {
    if (hasLargeRecoveryLifts)
      throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
  }
  function validateSigLength(bytes, format) {
    validateSigFormat2(format);
    const size = lengths.signature;
    const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
    return abytes6(bytes, sizer);
  }
  class Signature {
    constructor(r, s, recovery) {
      __publicField(this, "r");
      __publicField(this, "s");
      __publicField(this, "recovery");
      this.r = validateRS("r", r);
      this.s = validateRS("s", s);
      if (recovery != null) {
        assertRecoverableCurve();
        if (![0, 1, 2, 3].includes(recovery))
          throw new Error("invalid recovery id");
        this.recovery = recovery;
      }
      Object.freeze(this);
    }
    static fromBytes(bytes, format = defaultSigOpts.format) {
      validateSigLength(bytes, format);
      let recid;
      if (format === "der") {
        if (bytes.length > 2 * Fn2.BYTES + 16)
          throw new DER2.Err("invalid signature: DER signature too long");
        const { r: r2, s: s2 } = DER2.toSig(abytes6(bytes), Fn2.BYTES + 1);
        return new Signature(r2, s2);
      }
      if (format === "recovered") {
        recid = bytes[0];
        format = "compact";
        bytes = bytes.subarray(1);
      }
      const L = lengths.signature / 2;
      const r = bytes.subarray(0, L);
      const s = bytes.subarray(L, L * 2);
      return new Signature(Fn2.fromBytes(r), Fn2.fromBytes(s), recid);
    }
    static fromHex(hex, format) {
      return this.fromBytes(hexToBytes4(hex), format);
    }
    assertRecovery() {
      const { recovery } = this;
      if (recovery == null)
        throw new Error("invalid recovery id: must be present");
      return recovery;
    }
    addRecoveryBit(recovery) {
      return new Signature(this.r, this.s, recovery);
    }
    // Unlike the top-level helper below, this method expects a digest that has
    // already been hashed to the curve's message representative.
    recoverPublicKey(messageHash) {
      const { r, s } = this;
      const recovery = this.assertRecovery();
      const radj = recovery === 2 || recovery === 3 ? r + CURVE_ORDER : r;
      if (!Fp.isValid(radj))
        throw new Error("invalid recovery id: sig.r+curve.n != R.x");
      const x = Fp.toBytes(radj);
      const R2 = Point2.fromBytes(concatBytes4(pprefix2((recovery & 1) === 0), x));
      const ir = Fn2.inv(radj);
      const h = bits2int_modN(abytes6(messageHash, void 0, "msgHash"));
      const u1 = Fn2.create(-h * ir);
      const u2 = Fn2.create(s * ir);
      const Q = Point2.BASE.mulAddUnsafe(u1, R2, u2);
      if (Q.is0())
        throw new Error("invalid recovery: point at infinify");
      Q.assertValidity();
      return Q;
    }
    // Signatures should be low-s, to prevent malleability.
    hasHighS() {
      return isBiggerThanHalfOrder(this.s);
    }
    toBytes(format = defaultSigOpts.format) {
      validateSigFormat2(format);
      if (format === "der")
        return hexToBytes4(DER2.hexFromSig(this));
      const { r, s } = this;
      const rb = Fn2.toBytes(r);
      const sb = Fn2.toBytes(s);
      if (format === "recovered") {
        assertRecoverableCurve();
        return concatBytes4(Uint8Array.of(this.assertRecovery()), rb, sb);
      }
      return concatBytes4(rb, sb);
    }
    toHex(format) {
      return bytesToHex4(this.toBytes(format));
    }
  }
  Object.freeze(Signature.prototype);
  Object.freeze(Signature);
  const bits2int = opts.bits2int === void 0 ? function bits2int_def(bytes) {
    if (bytes.length > 8192)
      throw new Error("input is too large");
    const num = bytesToNumberBE2(bytes);
    const delta = bytes.length * 8 - fnBits;
    return delta > 0 ? num >> BigInt(delta) : num;
  } : opts.bits2int;
  const bits2int_modN = opts.bits2int_modN === void 0 ? function bits2int_modN_def(bytes) {
    return Fn2.create(bits2int(bytes));
  } : opts.bits2int_modN;
  const ORDER_MASK = bitMask2(fnBits);
  function int2octets(num) {
    aInRange2("num < 2^" + fnBits, num, _0n10, ORDER_MASK);
    return Fn2.toBytes(num);
  }
  function validateMsgAndHash(message, prehash) {
    abytes6(message, void 0, "message");
    return prehash ? abytes6(hash_(message), void 0, "prehashed message") : message;
  }
  function prepSig(message, secretKey, opts2) {
    const { lowS, prehash, extraEntropy } = validateSigOpts2(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    const h1int = bits2int_modN(message);
    const d = Fn2.fromBytes(secretKey);
    if (!Fn2.isValidNot0(d))
      throw new Error("invalid private key");
    const seedArgs = [int2octets(d), int2octets(h1int)];
    if (extraEntropy != null && extraEntropy !== false) {
      const e = extraEntropy === true ? randomBytes6(lengths.secretKey) : extraEntropy;
      seedArgs.push(abytes6(e, void 0, "extraEntropy"));
    }
    const seed = concatBytes4(...seedArgs);
    const m = h1int;
    function k2sig(kBytes) {
      const k = bits2int(kBytes);
      if (!Fn2.isValidNot0(k))
        return;
      const q = Point2.BASE.multiply(k).toAffine();
      const r = Fn2.create(q.x);
      if (r === _0n10)
        return;
      let s;
      if (csprng !== void 0) {
        const b = bytesToNumberBE2(mapHashToField2(csprng(blindLength), CURVE_ORDER));
        const ibk = Fn2.inv(Fn2.mul(b, k));
        const bm = Fn2.mul(b, m);
        const bd = Fn2.mul(b, d);
        s = Fn2.create(ibk * Fn2.create(bm + bd * r));
      } else {
        const ik = invertCt2(k, CURVE_ORDER);
        s = Fn2.create(ik * Fn2.create(m + r * d));
      }
      if (s === _0n10)
        return;
      let recovery = getRecoveryBit(q.x, q.y, r);
      let normS = s;
      if (lowS && isBiggerThanHalfOrder(s)) {
        normS = Fn2.neg(s);
        recovery ^= 1;
      }
      return new Signature(r, normS, hasLargeRecoveryLifts ? void 0 : recovery);
    }
    return { seed, k2sig };
  }
  function sign(message, secretKey, opts2 = {}) {
    const { seed, k2sig } = prepSig(message, secretKey, opts2);
    const drbg = createHmacDrbg2(hash_.outputLen, Fn2.BYTES, hmac3);
    const sig = drbg(seed, k2sig);
    return sig.toBytes(opts2.format);
  }
  function verify(signature, message, publicKey, opts2 = {}) {
    const { lowS, prehash, format } = validateSigOpts2(opts2, defaultSigOpts);
    publicKey = abytes6(publicKey, void 0, "publicKey");
    message = validateMsgAndHash(message, prehash);
    if (!isBytes6(signature)) {
      const end = signature instanceof Signature ? ", use sig.toBytes()" : "";
      throw new Error("verify expects Uint8Array signature" + end);
    }
    validateSigLength(signature, format);
    try {
      const sig = Signature.fromBytes(signature, format);
      const P = Point2.fromBytes(publicKey);
      if (P.is0())
        return false;
      if (lowS && sig.hasHighS())
        return false;
      const { r, s } = sig;
      const h = bits2int_modN(message);
      const is = Fn2.inv(s);
      const u1 = Fn2.create(h * is);
      const u2 = Fn2.create(r * is);
      const R2 = Point2.BASE.mulAddUnsafe(u1, P, u2);
      if (R2.is0())
        return false;
      const q = R2.toAffine();
      const v = Fn2.create(q.x);
      if (v !== r)
        return false;
      if (format === "recovered" && sig.recovery !== getRecoveryBit(q.x, q.y, r))
        return false;
      return true;
    } catch (e) {
      return false;
    }
  }
  function recoverPublicKey(signature, message, opts2 = {}) {
    const { prehash } = validateSigOpts2(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
  }
  return Object.freeze({
    keygen,
    getPublicKey,
    getSharedSecret,
    utils,
    lengths,
    Point: Point2,
    sign,
    verify,
    recoverPublicKey,
    Signature,
    hash: hash_
  });
}

// node_modules/@noble/curves/secp256k1.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var secp256k1_CURVE2 = {
  p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
  n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
  h: BigInt(1),
  a: BigInt(0),
  b: BigInt(7),
  Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
  Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
};
var secp256k1_ENDO2 = {
  beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
  basises: [
    [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
    [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
  ]
};
var _2n6 = /* @__PURE__ */ BigInt(2);
function sqrtMod2(y) {
  const P = secp256k1_CURVE2.p;
  const _3n5 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
  const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
  const b2 = y * y * y % P;
  const b3 = b2 * b2 * y % P;
  const b6 = pow22(b3, _3n5, P) * b3 % P;
  const b9 = pow22(b6, _3n5, P) * b3 % P;
  const b11 = pow22(b9, _2n6, P) * b2 % P;
  const b22 = pow22(b11, _11n, P) * b11 % P;
  const b44 = pow22(b22, _22n, P) * b22 % P;
  const b88 = pow22(b44, _44n, P) * b44 % P;
  const b176 = pow22(b88, _88n, P) * b88 % P;
  const b220 = pow22(b176, _44n, P) * b44 % P;
  const b223 = pow22(b220, _3n5, P) * b3 % P;
  const t1 = pow22(b223, _23n, P) * b22 % P;
  const t2 = pow22(t1, _6n, P) * b2 % P;
  const root = pow22(t2, _2n6, P);
  if (!Fpk12.eql(Fpk12.sqr(root), y))
    throw new Error("Cannot find square root");
  return root;
}
var Fpk12 = /* @__PURE__ */ Field2(secp256k1_CURVE2.p, { sqrt: sqrtMod2 });
var Pointk12 = /* @__PURE__ */ weierstrass2(secp256k1_CURVE2, {
  Fp: Fpk12,
  endo: secp256k1_ENDO2
});
var secp256k12 = /* @__PURE__ */ ecdsa2(Pointk12, sha256);

// src/address.ts
var b58c2 = base58check(sha256);
function hash1602(data) {
  return ripemd160(sha256(data));
}

// src/offline/words.ts
var FP_ADJECTIVES = [
  "AMBER",
  "AZURE",
  "BRAVE",
  "BRIGHT",
  "BRISK",
  "CALM",
  "CEDAR",
  "CLEAR",
  "CLOUDY",
  "COBALT",
  "COOL",
  "COPPER",
  "CORAL",
  "COSMIC",
  "CRISP",
  "CRIMSON",
  "CURIOUS",
  "DAPPER",
  "DARING",
  "DEEP",
  "DENIM",
  "DIZZY",
  "DUSTY",
  "EAGER",
  "EARLY",
  "EBONY",
  "ELFIN",
  "EMERALD",
  "EPIC",
  "FAINT",
  "FANCY",
  "FERN",
  "FIERY",
  "FIRM",
  "FLINT",
  "FLORAL",
  "FOGGY",
  "FOREST",
  "FRESH",
  "FROSTY",
  "GENTLE",
  "GIANT",
  "GILDED",
  "GLAD",
  "GLOSSY",
  "GOLDEN",
  "GRAND",
  "GREEN",
  "HAPPY",
  "HARDY",
  "HAZEL",
  "HEARTY",
  "HIDDEN",
  "HOLLOW",
  "HONEST",
  "HUMBLE",
  "ICY",
  "IDEAL",
  "INDIGO",
  "IRON",
  "IVORY",
  "JADE",
  "JOLLY",
  "JOYFUL",
  "JUMBO",
  "KEEN",
  "KIND",
  "LAPIS",
  "LARGE",
  "LATE",
  "LAVA",
  "LEAFY",
  "LEMON",
  "LIGHT",
  "LILAC",
  "LIME",
  "LIVELY",
  "LONELY",
  "LOUD",
  "LUCKY",
  "LUNAR",
  "MAGIC",
  "MAPLE",
  "MARBLE",
  "MELLOW",
  "MERRY",
  "MIGHTY",
  "MINT",
  "MISTY",
  "MODEST",
  "MOSSY",
  "NATIVE",
  "NEAT",
  "NIMBLE",
  "NOBLE",
  "NORTH",
  "OCEAN",
  "OLIVE",
  "OPAL",
  "ORANGE",
  "PALE",
  "PEARL",
  "PINE",
  "PLAIN",
  "PLUM",
  "POLAR",
  "PROUD",
  "PURE",
  "QUICK",
  "QUIET",
  "RAPID",
  "RARE",
  "RED",
  "ROYAL",
  "RUBY",
  "RUSTIC",
  "SAFE",
  "SANDY",
  "SCARLET",
  "SHARP",
  "SHINY",
  "SILENT",
  "SILK",
  "SILVER",
  "SIMPLE",
  "SKY",
  "SLEEK",
  "SMALL",
  "SMART",
  "SMOOTH",
  "SNOWY",
  "SOFT",
  "SOLAR",
  "SOLID",
  "SONIC",
  "SPARK",
  "SPICY",
  "SPRING",
  "STEADY",
  "STEEL",
  "STONE",
  "STORMY",
  "SUNNY",
  "SWEET",
  "SWIFT",
  "TALL",
  "TAME",
  "TEAL",
  "TIDY",
  "TINY",
  "TOPAZ",
  "TRUE",
  "TWIN",
  "ULTRA",
  "UNITED",
  "UPPER",
  "URBAN",
  "VAST",
  "VELVET",
  "VIVID",
  "WARM",
  "WAVY",
  "WHITE",
  "WILD",
  "WINDY",
  "WISE",
  "WOODEN",
  "YELLOW",
  "YOUNG",
  "ZESTY",
  "ZIPPY",
  "ALPINE",
  "ARCTIC",
  "ASHEN",
  "ATOMIC",
  "AUTUMN",
  "BALMY",
  "BOLD",
  "BRONZE",
  "BUSY",
  "CAMEL",
  "CARBON",
  "CASUAL",
  "CHILLY",
  "CIVIL",
  "CLASSIC",
  "COZY",
  "CUBIC",
  "DAWN",
  "DELTA",
  "DESERT",
  "DIGITAL",
  "DOUBLE",
  "DRY",
  "DUAL",
  "EASY",
  "ELDER",
  "ELECTRIC",
  "ENDLESS",
  "EVEN",
  "EXACT",
  "FAIR",
  "FAITHFUL",
  "FAST",
  "FERTILE",
  "FINE",
  "FIRST",
  "FLAT",
  "FLUENT",
  "FRANK",
  "FREE",
  "FRIENDLY",
  "FULL",
  "FUZZY",
  "GALAXY",
  "GARDEN",
  "GLASS",
  "GLOBAL",
  "GRACEFUL",
  "GRAY",
  "HIGH",
  "HOMELY",
  "IDLE",
  "INNER",
  "JET",
  "JUST",
  "LAZY",
  "LEAN",
  "LEGAL",
  "LEVEL",
  "LOCAL",
  "LOYAL",
  "MAIN",
  "MEEK",
  "MIDDLE",
  "MODERN",
  "NAVY",
  "NICE",
  "NORMAL",
  "AGILE",
  "ANCIENT",
  "BASIC",
  "BEIGE",
  "BLUNT",
  "BREEZY",
  "BROAD",
  "CHEERY",
  "CLEVER",
  "COMPACT",
  "CRUNCHY",
  "DASHING",
  "DIRECT",
  "DREAMY",
  "EARNEST",
  "ELASTIC",
  "ENERGETIC"
];
var FP_NOUNS = [
  "FALCON",
  "TIGER",
  "OTTER",
  "RIVER",
  "COMET",
  "HARBOR",
  "LANTERN",
  "MEADOW",
  "PEBBLE",
  "ROCKET",
  "SPARROW",
  "TULIP",
  "VALLEY",
  "WILLOW",
  "ANCHOR",
  "ARROW",
  "BADGER",
  "BEACON",
  "BISON",
  "BREEZE",
  "BRIDGE",
  "CACTUS",
  "CANYON",
  "CASTLE",
  "CLOVER",
  "COYOTE",
  "CRANE",
  "CRICKET",
  "DAISY",
  "DOLPHIN",
  "DRAGON",
  "EAGLE",
  "ECHO",
  "FERRET",
  "FJORD",
  "FOX",
  "GAZELLE",
  "GECKO",
  "GLACIER",
  "GRANITE",
  "GROVE",
  "HAMMER",
  "HAWK",
  "HERON",
  "HILL",
  "ISLAND",
  "JAGUAR",
  "JUNGLE",
  "KETTLE",
  "KOALA",
  "LAGOON",
  "LARK",
  "LEMUR",
  "LEOPARD",
  "LIZARD",
  "LOTUS",
  "LYNX",
  "MAGNET",
  "MARMOT",
  "MEERKAT",
  "MIRROR",
  "MOON",
  "MOOSE",
  "MOTH",
  "NEBULA",
  "NEEDLE",
  "OAK",
  "OASIS",
  "ORCHID",
  "OSPREY",
  "OWL",
  "PANDA",
  "PANTHER",
  "PARROT",
  "PEACOCK",
  "PELICAN",
  "PENGUIN",
  "PIGEON",
  "PILOT",
  "PLANET",
  "POND",
  "PUMA",
  "QUAIL",
  "RABBIT",
  "RAVEN",
  "REEF",
  "ROBIN",
  "SAILOR",
  "SALMON",
  "SEAL",
  "SHARK",
  "SHEEP",
  "SIGNAL",
  "SKIFF",
  "SPIDER",
  "SPRUCE",
  "SQUIRREL",
  "STAR",
  "STORK",
  "SUMMIT",
  "SWAN",
  "TEMPLE",
  "THISTLE",
  "THUNDER",
  "TOUCAN",
  "TRAIL",
  "TROUT",
  "TURTLE",
  "UNICORN",
  "VIOLET",
  "VULTURE",
  "WALRUS",
  "WEASEL",
  "WHALE",
  "WOLF",
  "WOMBAT",
  "YAK",
  "ZEBRA",
  "ACORN",
  "ANVIL",
  "ATLAS",
  "AURORA",
  "BAMBOO",
  "BANJO",
  "BARREL",
  "BASKET",
  "BEAVER",
  "BELL",
  "BIRCH",
  "BLOSSOM",
  "BOAT",
  "BRANCH",
  "BRUSH",
  "BUCKET",
  "BUTTON",
  "CABIN",
  "CAMERA",
  "CANDLE",
  "CANOE",
  "CARPET",
  "CAVE",
  "CHERRY",
  "CIRCUS",
  "CLOCK",
  "CLOUD",
  "COMPASS",
  "COOKIE",
  "COTTON",
  "CRATER",
  "CRYSTAL",
  "CURTAIN",
  "DIAMOND",
  "DOOR",
  "DRUM",
  "DUNE",
  "EMBER",
  "ENGINE",
  "FEATHER",
  "FIDDLE",
  "FIELD",
  "FLAME",
  "FLOWER",
  "FOUNTAIN",
  "GARLIC",
  "GATE",
  "GLOBE",
  "GUITAR",
  "HAMMOCK",
  "HARP",
  "HELMET",
  "HONEY",
  "HORIZON",
  "JACKET",
  "JIGSAW",
  "KITE",
  "LADDER",
  "LAMP",
  "LEDGER",
  "LIBRARY",
  "LOCKET",
  "MARKET",
  "MELON",
  "MILL",
  "MUFFIN",
  "NEST",
  "NOTEBOOK",
  "ORBIT",
  "PAINT",
  "PALACE",
  "PAPER",
  "PEACH",
  "PEPPER",
  "PIANO",
  "PILLOW",
  "PRISM",
  "PUZZLE",
  "QUARTZ",
  "RADIO",
  "RAINBOW",
  "RIBBON",
  "ROOF",
  "SADDLE",
  "SAND",
  "SCARF",
  "SEED",
  "SHADOW",
  "SHELL",
  "SHIELD",
  "SPONGE",
  "STAIRS",
  "SUNRISE",
  "TABLE",
  "TENT",
  "TOWER",
  "TRAIN",
  "VASE",
  "VILLAGE",
  "WAGON",
  "WINDOW",
  "WINTER",
  "YARN",
  "ALMOND",
  "ANTLER",
  "APRICOT",
  "ARCH",
  "AXLE",
  "BADGE",
  "BAGPIPE",
  "BALLOON",
  "BARN",
  "BEAN",
  "BENCH",
  "BERRY",
  "BISCUIT",
  "BLANKET",
  "BRICK",
  "BROOK",
  "BUBBLE",
  "CAMPFIRE",
  "CANAL",
  "CANVAS",
  "CARAMEL",
  "CARROT",
  "CHAPEL",
  "CHESTNUT",
  "CIDER",
  "CLIFF",
  "COBBLE",
  "COCOA",
  "CRADLE",
  "CUCKOO",
  "CURRANT",
  "DAFFODIL",
  "DOMINO",
  "DUCKLING",
  "EASEL"
];

// src/offline/fingerprint.ts
function fingerprintWords(digest) {
  const a1 = FP_ADJECTIVES[digest[0]];
  const n1 = FP_NOUNS[digest[1]];
  const a2 = FP_ADJECTIVES[digest[2]];
  const n2 = FP_NOUNS[digest[3]];
  const num = 1e3 + (digest[4] << 8 | digest[5]) % 9e3;
  return `${a1} ${n1} ${a2} ${n2} ${num}`;
}
function paymentFingerprint(requestId, unsignedTx) {
  return fingerprintWords(sha256(concat(asciiBytes("kallubi-sign/fp/payment/2"), requestId, unsignedTx)));
}
function setFingerprint(deviceId, pkhs) {
  return fingerprintWords(sha256(concat(asciiBytes("kallubi-sign/fp/set/2"), deviceId, ...pkhs)));
}

// src/offline/account.ts
var MAX_ACCOUNT_INDEX = 1e6;
function assertPublicAccountKey(publicKey, chainCode) {
  if (!(publicKey instanceof Uint8Array) || publicKey.length !== 33) throw new KsError("BAD_KEY", "account key must be a 33-byte compressed public key");
  if (publicKey[0] === 0) throw new KsError("PRIVATE_MATERIAL", "refusing private key material in a pairing");
  if (publicKey[0] !== 2 && publicKey[0] !== 3) throw new KsError("BAD_KEY", "account key is not a compressed public key");
  try {
    secp256k12.Point.fromBytes(publicKey).assertValidity();
  } catch {
    throw new KsError("BAD_KEY", "account key is not a valid curve point");
  }
  if (!(chainCode instanceof Uint8Array) || chainCode.length !== 32) throw new KsError("BAD_KEY", "chain code must be 32 bytes");
}
var nodes = /* @__PURE__ */ new WeakMap();
function chainNode(a, chain3) {
  let n = nodes.get(a);
  if (!n) {
    assertPublicAccountKey(a.publicKey, a.chainCode);
    const root = new HDKey({ publicKey: a.publicKey, chainCode: a.chainCode });
    if (root.privateKey) throw new KsError("PRIVATE_MATERIAL", "refusing private key material in a pairing");
    n = [root.deriveChild(0), root.deriveChild(1)];
    nodes.set(a, n);
  }
  return n[chain3];
}
function accountPkh(a, chain3, index) {
  if (chain3 !== 0 && chain3 !== 1) throw new KsError("BAD_FORMAT", "chain must be 0 or 1");
  if (!Number.isInteger(index) || index < 0 || index > MAX_ACCOUNT_INDEX) throw new KsError("BAD_FORMAT", "index out of range");
  const pub = chainNode(a, chain3).deriveChild(index).publicKey;
  if (!pub) throw new KsError("BAD_KEY", "derivation failed");
  return hash1602(pub);
}
function accountFingerprint(deviceId, publicKey, chainCode) {
  return fingerprintWords(sha256(concat(asciiBytes("kallubi-sign/fp/account/1"), deviceId, publicKey, chainCode)));
}

// src/offline/messages.ts
var MSG_VERSION = 1;
var TYPE_ADDRESS_SET = 1;
var TYPE_REQUEST = 2;
var TYPE_RESPONSE = 3;
var TYPE_ACCOUNT_KEY = 4;
var WIRE_REQUEST_V2 = 5;
var ACCOUNT_KEY_VERSION = 1;
var MAX_SET_ADDRESSES = 100;
var MAX_QR_TX_BYTES = 4e4;
var MAX_QR_INPUTS = MAX_INPUTS;
var NET_BYTE = { mainnet: 0, testnet: 1, regtest: 2 };
function computeDeviceId(network, firstReceivePkh) {
  return sha256(concat(asciiBytes("kallubi-sign/device/1"), Uint8Array.of(NET_BYTE[network]), firstReceivePkh)).slice(0, 8);
}
function envelope(type, network, body) {
  assertNetworkAllowed(network);
  const head = concat(Uint8Array.of(75, 83, MSG_VERSION, type, NET_BYTE[network]), body);
  return concat(head, sha256d(head).slice(0, 4));
}
function fixed(v, n, what) {
  if (!(v instanceof Uint8Array) || v.length !== n) throw new KsError("BAD_FORMAT", `${what}: expected ${n} bytes`);
  return v;
}
function checkLabel(label) {
  if (typeof label !== "string" || label.length > 32 || !/^[\x20-\x7e]*$/.test(label)) {
    throw new KsError("BAD_FORMAT", "label must be printable ASCII, at most 32 characters");
  }
}
function encodeAddressSet(s) {
  checkLabel(s.label);
  if (s.receive.length < 1 || s.receive.length > MAX_SET_ADDRESSES) throw new KsError("BAD_FORMAT", "receive list size out of range");
  if (s.change.length < 1 || s.change.length > MAX_SET_ADDRESSES) throw new KsError("BAD_FORMAT", "change list size out of range");
  const first = s.receive[0];
  if (!bytesEqual(computeDeviceId(s.network, first), fixed(s.deviceId, 8, "deviceId"))) {
    throw new KsError("BAD_FORMAT", "deviceId does not match the first receive address");
  }
  const lab = asciiBytes(s.label);
  const body = concat(
    s.deviceId,
    varintBytes(lab.length),
    lab,
    varintBytes(s.receive.length),
    varintBytes(s.change.length),
    ...s.receive.map((p) => fixed(p, 20, "pkh")),
    ...s.change.map((p) => fixed(p, 20, "pkh"))
  );
  return envelope(TYPE_ADDRESS_SET, s.network, body);
}
function encodeAccountKey(a) {
  checkLabel(a.label);
  assertPublicAccountKey(a.publicKey, a.chainCode);
  if (!bytesEqual(computeDeviceId(a.network, accountPkh(a, 0, 0)), fixed(a.deviceId, 8, "deviceId"))) {
    throw new KsError("BAD_FORMAT", "deviceId does not match the account key");
  }
  const lab = asciiBytes(a.label);
  const body = concat(Uint8Array.of(ACCOUNT_KEY_VERSION), a.deviceId, varintBytes(lab.length), lab, a.publicKey, a.chainCode);
  return envelope(TYPE_ACCOUNT_KEY, a.network, body);
}
function encodeRequest(r) {
  fixed(r.requestId, 16, "requestId");
  fixed(r.deviceId, 8, "deviceId");
  if (r.tx.inputs.length !== r.inputs.length) throw new KsError("BAD_FORMAT", "one input record per transaction input required");
  for (const i of r.tx.inputs) if (i.scriptSig.length !== 0) throw new KsError("BAD_TX", "request transaction must be unsigned");
  const raw = serializeTx(r.tx);
  if (raw.length > MAX_QR_TX_BYTES) throw new KsError("TOO_LARGE", "transaction too large for QR transport");
  const parts = [r.requestId, r.deviceId, varintBytes(raw.length), raw, varintBytes(r.inputs.length)];
  for (const i of r.inputs) {
    if (i.chain !== 0 && i.chain !== 1) throw new KsError("BAD_FORMAT", "chain must be 0 or 1");
    if (!Number.isInteger(i.index) || i.index < 0 || i.index >= 2147483648) throw new KsError("BAD_FORMAT", "index out of range");
    if (i.satoshis < 0n || i.satoshis > MAX_MONEY) throw new KsError("BAD_FORMAT", "amount out of range");
    parts.push(u64le(i.satoshis), varintBytes(i.scriptPubKey.length), i.scriptPubKey, Uint8Array.of(i.chain), u32le(i.index));
  }
  if (r.changeHints === void 0) return envelope(TYPE_REQUEST, r.network, concat(...parts));
  checkHints(r.changeHints, r.tx.outputs.length);
  parts.push(varintBytes(r.changeHints.length));
  for (const h of r.changeHints) parts.push(varintBytes(h.output), u32le(h.index));
  return envelope(WIRE_REQUEST_V2, r.network, concat(...parts));
}
function encodeResponse(r) {
  fixed(r.requestId, 16, "requestId");
  fixed(r.deviceId, 8, "deviceId");
  if (!/^[0-9a-f]{64}$/.test(r.txid)) throw new KsError("BAD_FORMAT", "txid must be 64 lowercase hex characters");
  const parts = [r.requestId, r.deviceId, hexToFixed(r.txid), varintBytes(r.scriptSigs.length)];
  for (const s of r.scriptSigs) parts.push(varintBytes(s.length), s);
  return envelope(TYPE_RESPONSE, r.network, concat(...parts));
}
function checkHints(h, nOut) {
  if (!Array.isArray(h) || h.length > nOut) throw new KsError("BAD_FORMAT", "too many change hints");
  const seen = /* @__PURE__ */ new Set();
  for (const x of h) {
    if (!Number.isInteger(x.output) || x.output < 0 || x.output >= nOut || seen.has(x.output)) throw new KsError("BAD_FORMAT", "change hint output out of range");
    if (!Number.isInteger(x.index) || x.index < 0 || x.index >= 2147483648) throw new KsError("BAD_FORMAT", "change hint index out of range");
    seen.add(x.output);
  }
}
function hexToFixed(hex) {
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function decodeMessage(raw) {
  if (!(raw instanceof Uint8Array)) throw new KsError("BAD_FORMAT", "message bytes expected");
  if (raw.length < 9 + 4 || raw.length > 7e4) throw new KsError("BAD_FORMAT", "message size out of range");
  const head = raw.slice(0, raw.length - 4);
  if (!bytesEqual(sha256d(head).slice(0, 4), raw.slice(raw.length - 4))) {
    throw new KsError("BAD_CHECKSUM", "message checksum failed (corrupted or altered)");
  }
  if (raw[0] !== 75 || raw[1] !== 83) throw new KsError("BAD_FORMAT", "not a Kallubi Sign message");
  if (raw[2] !== MSG_VERSION) throw new KsError("BAD_VERSION", "unsupported message version");
  const type = raw[3];
  const netByte = raw[4];
  const network = netByte === 0 ? "mainnet" : netByte === 1 ? "testnet" : netByte === 2 ? "regtest" : void 0;
  if (!network || !isOfflineNetwork(network)) throw new KsError("BAD_NETWORK", "unknown network");
  assertNetworkAllowed(network);
  const r = new Reader(raw.slice(5, raw.length - 4));
  let out;
  if (type === TYPE_ADDRESS_SET) out = { type, set: readSet(r, network) };
  else if (type === TYPE_REQUEST) out = { type, request: readRequest(r, network) };
  else if (type === WIRE_REQUEST_V2) out = { type: TYPE_REQUEST, request: readRequest(r, network, true) };
  else if (type === TYPE_RESPONSE) out = { type, response: readResponse(r, network) };
  else if (type === TYPE_ACCOUNT_KEY) out = { type, account: readAccount(r, network) };
  else throw new KsError("BAD_FORMAT", "unknown message type");
  if (r.remaining !== 0) throw new KsError("BAD_FORMAT", "trailing bytes in message");
  return out;
}
function readSet(r, network) {
  const deviceId = r.bytes(8);
  const labLen = r.varint();
  if (labLen > 32) throw new KsError("BAD_FORMAT", "label too long");
  const label = asciiString(r.bytes(labLen));
  checkLabel(label);
  const nR = r.varint();
  const nC = r.varint();
  if (nR < 1 || nR > MAX_SET_ADDRESSES || nC < 1 || nC > MAX_SET_ADDRESSES) throw new KsError("BAD_FORMAT", "address count out of range");
  const receive = [];
  const change = [];
  for (let i = 0; i < nR; i++) receive.push(r.bytes(20));
  for (let i = 0; i < nC; i++) change.push(r.bytes(20));
  const seen = /* @__PURE__ */ new Set();
  for (const p of [...receive, ...change]) {
    const k = bytesToHex(p);
    if (seen.has(k)) throw new KsError("BAD_FORMAT", "duplicate address in set");
    seen.add(k);
  }
  if (!bytesEqual(computeDeviceId(network, receive[0]), deviceId)) {
    throw new KsError("BAD_FORMAT", "deviceId does not match the first receive address");
  }
  return { network, deviceId, label, receive, change };
}
function readAccount(r, network) {
  const ver = r.bytes(1)[0];
  if (ver !== ACCOUNT_KEY_VERSION) throw new KsError("BAD_VERSION", "unsupported account key version");
  const deviceId = r.bytes(8);
  const labLen = r.varint();
  if (labLen > 32) throw new KsError("BAD_FORMAT", "label too long");
  const label = asciiString(r.bytes(labLen));
  checkLabel(label);
  if (r.remaining !== 65) {
    throw new KsError(r.remaining === 64 || r.remaining === 78 ? "PRIVATE_MATERIAL" : "BAD_FORMAT", "account key field has the wrong size");
  }
  const publicKey = r.bytes(33);
  const chainCode = r.bytes(32);
  assertPublicAccountKey(publicKey, chainCode);
  const a = { network, deviceId, label, publicKey, chainCode };
  if (!bytesEqual(computeDeviceId(network, accountPkh(a, 0, 0)), deviceId)) throw new KsError("BAD_FORMAT", "deviceId does not match the account key");
  return a;
}
function readRequest(r, network, v2 = false) {
  const requestId = r.bytes(16);
  const deviceId = r.bytes(8);
  const txLen = r.varint();
  if (txLen > MAX_QR_TX_BYTES || txLen > MAX_TX_BYTES) throw new KsError("TOO_LARGE", "transaction too large");
  const rawTx = r.bytes(txLen);
  const tx = parseTx(rawTx);
  if (!bytesEqual(serializeTx(tx), rawTx)) throw new KsError("BAD_TX", "transaction is not in canonical form");
  const seen = /* @__PURE__ */ new Set();
  for (const i of tx.inputs) {
    if (i.scriptSig.length !== 0) throw new KsError("BAD_TX", "request transaction must be unsigned");
    const k = `${bytesToHex(i.prevTxid)}:${i.prevVout}`;
    if (seen.has(k)) throw new KsError("BAD_TX", "duplicate input (same outpoint twice)");
    seen.add(k);
  }
  const n = r.varint();
  if (n !== tx.inputs.length) throw new KsError("BAD_FORMAT", "input record count does not match the transaction");
  const inputs = [];
  for (let i = 0; i < n; i++) {
    const satoshis = r.u64();
    if (satoshis > MAX_MONEY) throw new KsError("BAD_FORMAT", "input amount out of range");
    const slen = r.varint();
    if (slen > 100) throw new KsError("BAD_FORMAT", "input script too long");
    const scriptPubKey = r.bytes(slen);
    const chain3 = r.bytes(1)[0];
    if (chain3 !== 0 && chain3 !== 1) throw new KsError("BAD_FORMAT", "chain must be 0 or 1");
    const index = r.u32();
    if (index >= 2147483648) throw new KsError("BAD_FORMAT", "index out of range");
    inputs.push({ satoshis, scriptPubKey, chain: chain3, index });
  }
  if (!v2) return { network, requestId, deviceId, tx, inputs };
  const nh = r.varint();
  if (nh > tx.outputs.length) throw new KsError("BAD_FORMAT", "too many change hints");
  const changeHints = [];
  for (let i = 0; i < nh; i++) {
    const output = r.varint();
    const index = r.u32();
    changeHints.push({ output, index });
  }
  checkHints(changeHints, tx.outputs.length);
  return { network, requestId, deviceId, tx, inputs, changeHints };
}
function readResponse(r, network) {
  const requestId = r.bytes(16);
  const deviceId = r.bytes(8);
  const txid = bytesToHex(r.bytes(32));
  const n = r.varint();
  if (n < 1 || n > MAX_QR_INPUTS) throw new KsError("BAD_FORMAT", "signature count out of range");
  const scriptSigs = [];
  for (let i = 0; i < n; i++) {
    const len = r.varint();
    if (len < 1 || len > 200) throw new KsError("BAD_FORMAT", "scriptSig size out of range");
    scriptSigs.push(r.bytes(len));
  }
  return { network, requestId, deviceId, txid, scriptSigs };
}

// src/offline/feepolicy.ts
var DUST_LIMIT_SATS = 55n;
var POLICY_FEE_SAT_PER_KB = 100n;
var POLICY_FEE_MARGIN_PCT = 10n;
var NORMAL_FEE_SAT_PER_KB = POLICY_FEE_SAT_PER_KB + (POLICY_FEE_SAT_PER_KB * POLICY_FEE_MARGIN_PCT + 99n) / 100n;
var MIN_FEE_SATS = 50n;
var ABSURD_FEE_FACTOR = 10n;
var HIGH_FEE_FACTOR = 3n;
function sizeOf(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) throw new RangeError("transaction size must be a positive integer");
  return BigInt(bytes);
}
function normalFeeSats(bytes) {
  const f = (sizeOf(bytes) * NORMAL_FEE_SAT_PER_KB + 999n) / 1000n;
  return f > MIN_FEE_SATS ? f : MIN_FEE_SATS;
}
function maxReasonableFeeSats(bytes) {
  return normalFeeSats(bytes) * ABSURD_FEE_FACTOR;
}
function highFeeWarnSats(bytes) {
  return normalFeeSats(bytes) * HIGH_FEE_FACTOR;
}
var CHANGE_OUTPUT_BYTES = 34;
function unreturnedChangeSats(fee, bytesWithoutChange) {
  return fee - normalFeeSats(bytesWithoutChange + CHANGE_OUTPUT_BYTES);
}

// src/offline/prevout.ts
var MAX_PREV_TX_BYTES = 8e6;
function mismatch(why) {
  throw new KsError("UTXO_MISMATCH", `the data server's coin data does not match the raw transaction (${why}); nothing was prepared`);
}
var R = class {
  constructor(b) {
    __publicField(this, "b", b);
    __publicField(this, "o", 0);
  }
  get remaining() {
    return this.b.length - this.o;
  }
  take(n) {
    if (!Number.isSafeInteger(n) || n < 0 || n > this.remaining) mismatch("raw transaction is truncated");
    const s = this.b.subarray(this.o, this.o + n);
    this.o += n;
    return s;
  }
  u8() {
    return this.take(1)[0];
  }
  varint() {
    const f = this.u8();
    if (f < 253) return f;
    const n = f === 253 ? 2 : f === 254 ? 4 : 8;
    const by = this.take(n);
    let v = 0n;
    for (let i = n - 1; i >= 0; i--) v = v << 8n | BigInt(by[i]);
    if (v > BigInt(MAX_PREV_TX_BYTES)) mismatch("raw transaction has an impossible length field");
    return Number(v);
  }
  u64() {
    const by = this.take(8);
    let v = 0n;
    for (let i = 7; i >= 0; i--) v = v << 8n | BigInt(by[i]);
    return v;
  }
};
function hexStrict(hex) {
  if (typeof hex !== "string") mismatch("raw transaction is not text");
  const h = hex.trim();
  if (h.length < 20 || h.length % 2 !== 0 || h.length > MAX_PREV_TX_BYTES * 2 || !/^[0-9a-fA-F]+$/.test(h)) mismatch("raw transaction is not valid hex");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16);
  return out;
}
function verifyPrevout(rawHex, claim) {
  if (!/^[0-9a-f]{64}$/i.test(claim.txid) || !Number.isSafeInteger(claim.vout) || claim.vout < 0) mismatch("invalid coin reference");
  if (!(claim.pkh instanceof Uint8Array) || claim.pkh.length !== 20) mismatch("invalid key hash");
  const raw = hexStrict(rawHex);
  const id = bytesToHex(Uint8Array.from(sha256(sha256(raw))).reverse());
  if (id !== claim.txid.toLowerCase()) mismatch("transaction id does not match its bytes");
  const r = new R(raw);
  r.take(4);
  const nIn = r.varint();
  if (nIn < 1) mismatch("raw transaction has no inputs");
  for (let i = 0; i < nIn; i++) {
    r.take(36);
    r.take(r.varint());
    r.take(4);
  }
  const nOut = r.varint();
  if (nOut < 1) mismatch("raw transaction has no outputs");
  let found = null;
  for (let i = 0; i < nOut; i++) {
    const satoshis = r.u64();
    if (satoshis > MAX_MONEY) mismatch("output amount out of range");
    const script = r.take(r.varint());
    if (i === claim.vout) found = { satoshis, script };
  }
  r.take(4);
  if (r.remaining !== 0) mismatch("trailing bytes after the raw transaction");
  if (!found) mismatch("output index does not exist");
  if (found.satoshis !== claim.satoshis) mismatch("amount differs");
  if (!bytesEqual(found.script, p2pkhScript(claim.pkh))) mismatch("output does not pay the signer's own address");
}

// src/offline/review.ts
function ownSetFrom(receive, change) {
  const m = /* @__PURE__ */ new Map();
  receive.forEach((p, index) => m.set(bytesToHex(p), { chain: 0, index }));
  change.forEach((p, index) => m.set(bytesToHex(p), { chain: 1, index }));
  return m;
}
function ownSetForRequest(req, pkhAt, base) {
  const m = new Map(base ?? []);
  for (const i of req.inputs) m.set(bytesToHex(pkhAt(i.chain, i.index)), { chain: i.chain, index: i.index });
  for (const h of req.changeHints ?? []) m.set(bytesToHex(pkhAt(1, h.index)), { chain: 1, index: h.index });
  return m;
}
var CHANGE_FAR_GAP = 20;
function reviewOfflineRequest(req, own, opts = {}) {
  const findings = [];
  if (opts.deviceId && bytesToHex(opts.deviceId) !== bytesToHex(req.deviceId)) findings.push({ code: "WRONG_DEVICE", block: true });
  if (opts.requireChangeHints && req.changeHints === void 0) findings.push({ code: "MISSING_HINT", block: true });
  const inputs = req.tx.inputs.map((inp, i) => {
    const prev = req.inputs[i];
    const pkh = parseP2pkh(prev.scriptPubKey);
    let isOwn = false;
    if (!pkh) findings.push({ code: "NON_P2PKH_INPUT", block: true, index: i });
    else {
      const loc = own.get(bytesToHex(pkh));
      if (!loc) findings.push({ code: "FOREIGN_INPUT", block: true, index: i });
      else if (loc.chain !== prev.chain || loc.index !== prev.index) findings.push({ code: "HINT_MISMATCH", block: true, index: i });
      else isOwn = true;
    }
    if (prev.satoshis === 1n) findings.push({ code: "ONE_SAT_INPUT", block: true, index: i });
    return {
      ref: `${txidFromInternal(inp.prevTxid)}:${inp.prevVout}`,
      satoshis: prev.satoshis,
      address: pkh ? netAddressFromPkh(pkh, req.network) : null,
      own: isOwn
    };
  });
  let youSend = 0n;
  let change = 0n;
  const outputs = [];
  req.tx.outputs.forEach((o, index) => {
    const pkh = parseP2pkh(o.script);
    if (pkh) {
      const address = netAddressFromPkh(pkh, req.network);
      const loc = own.get(bytesToHex(pkh));
      if (o.satoshis === 0n) findings.push({ code: "ZERO_OUTPUT", block: true, index });
      if (loc && loc.chain === 1) {
        if (o.satoshis > 0n && o.satoshis < DUST_LIMIT_SATS) findings.push({ code: "DUST_CHANGE", block: true, index });
        change += o.satoshis;
        outputs.push({ index, satoshis: o.satoshis, kind: "change", address, detail: null, isNew: false, changeIndex: loc.index });
      } else if (loc) {
        findings.push({ code: "SELF_PAYMENT", block: false, index });
        if (o.satoshis > 0n && o.satoshis < DUST_LIMIT_SATS) findings.push({ code: "DUST_OUTPUT", block: true, index });
        outputs.push({ index, satoshis: o.satoshis, kind: "self", address, detail: null, isNew: false });
      } else {
        youSend += o.satoshis;
        const isNew = !(opts.knownRecipients && opts.knownRecipients.has(address));
        if (isNew) findings.push({ code: "NEW_RECIPIENT", block: false, index });
        if (o.satoshis > 0n && o.satoshis < DUST_LIMIT_SATS) findings.push({ code: "DUST_OUTPUT", block: true, index });
        outputs.push({ index, satoshis: o.satoshis, kind: "payment", address, detail: null, isNew });
      }
      return;
    }
    const anchor = parseAnchorScript(o.script);
    if (anchor && o.satoshis === 0n) {
      findings.push({ code: "ANCHOR", block: false, index });
      outputs.push({ index, satoshis: 0n, kind: "anchor", address: null, detail: bytesToHex(anchor), isNew: false });
      return;
    }
    findings.push({ code: anchor || o.script[0] === 0 ? "DATA_OUTPUT" : "UNKNOWN_OUTPUT", block: true, index });
    outputs.push({ index, satoshis: o.satoshis, kind: "payment", address: null, detail: bytesToHex(o.script.slice(0, 24)), isNew: true });
  });
  for (const h of req.changeHints ?? []) {
    const o = req.tx.outputs[h.output];
    const pkh = o ? parseP2pkh(o.script) : null;
    const loc = pkh ? own.get(bytesToHex(pkh)) : void 0;
    if (!loc || loc.chain !== 1 || loc.index !== h.index) findings.push({ code: "HINT_MISMATCH", block: true, index: h.output });
  }
  let ref = Number.isSafeInteger(opts.lastChangeIndex) ? Math.max(0, opts.lastChangeIndex) : 0;
  for (const i of req.inputs) if (i.chain === 1 && i.index > ref) ref = i.index;
  req.tx.outputs.forEach((o, index) => {
    const pkh = parseP2pkh(o.script);
    const loc = pkh ? own.get(bytesToHex(pkh)) : void 0;
    if (loc && loc.chain === 1 && loc.index > ref + CHANGE_FAR_GAP) findings.push({ code: "CHANGE_FAR", block: false, index });
  });
  const totalIn = req.inputs.reduce((a, i) => a + i.satoshis, 0n);
  const totalOut = req.tx.outputs.reduce((a, o) => a + o.satoshis, 0n);
  const fee = totalIn - totalOut;
  const txBytes = serializeTx(req.tx).length + req.tx.inputs.length * 107;
  if (fee < 0n) findings.push({ code: "NEGATIVE_FEE", block: true });
  if (!outputs.some((o) => o.kind === "change")) {
    findings.push(fee >= 0n && unreturnedChangeSats(fee, txBytes) >= DUST_LIMIT_SATS ? { code: "MISSING_CHANGE", block: true } : { code: "NO_CHANGE", block: false });
  }
  const feeRate = fee >= 0n ? Number(fee) / txBytes : 0;
  const normalFee = normalFeeSats(txBytes);
  const maxFee = maxReasonableFeeSats(txBytes);
  if (fee > maxFee) findings.push({ code: "FEE_RATE", block: true });
  const lim = limitsFor(req.network);
  if (fee > lim.maxFeeSats) findings.push({ code: "FEE_ABSOLUTE", block: true });
  if (youSend > lim.maxSendSats) findings.push({ code: "SEND_LIMIT", block: true });
  if (fee > highFeeWarnSats(txBytes) && fee <= maxFee) findings.push({ code: "FEE_HIGH", block: false });
  if (req.tx.lockTime !== 0) findings.push({ code: "LOCKTIME", block: true });
  if (req.tx.version !== 1) findings.push({ code: "TX_VERSION", block: true });
  req.tx.inputs.forEach((inp, i) => {
    if (inp.sequence !== 4294967295) findings.push({ code: "SEQUENCE", block: true, index: i });
  });
  return {
    network: req.network,
    requestId: bytesToHex(req.requestId),
    fingerprint: paymentFingerprint(req.requestId, serializeTx(req.tx)),
    inputs,
    outputs,
    youSend,
    change,
    totalIn,
    totalOut,
    fee,
    feeRate,
    txBytes,
    normalFee,
    maxFee,
    findings,
    blocked: findings.some((f) => f.block)
  };
}

// src/offline/signing.ts
function signOfflineRequest(req, own, keys, opts = {}) {
  const review = reviewOfflineRequest(req, own, opts);
  if (review.blocked) {
    const first = review.findings.find((f) => f.block);
    throw new KsError("BLOCKED", `refusing to sign: ${first ? first.code : "blocked"}`);
  }
  if (opts.replay && opts.replay.has(review.requestId)) {
    throw new KsError("REPLAY", "this request was already signed on this device");
  }
  const scriptSigs = [];
  req.tx.inputs.forEach((_, i) => {
    const prev = req.inputs[i];
    const pkh = parseP2pkh(prev.scriptPubKey);
    if (!pkh) throw new KsError("NOT_OUR_INPUT", "input is not P2PKH");
    const k = keys.derive(prev.chain, prev.index);
    try {
      if (!secp256k12.utils.isValidSecretKey(k.secret)) throw new KsError("BAD_KEY", "derived key is invalid");
      if (!bytesEqual(hash1602(k.publicKey), pkh)) throw new KsError("NOT_OUR_INPUT", "derived key does not own this input");
      const digest = sighashForkId(req.tx, i, prev.scriptPubKey, prev.satoshis);
      const der = secp256k12.sign(digest, k.secret, { prehash: false, lowS: true, format: "der" });
      if (!secp256k12.verify(der, digest, k.publicKey, { prehash: false, lowS: true, format: "der" })) {
        throw new KsError("SELF_CHECK", "internal signature self-check failed; nothing was output");
      }
      scriptSigs.push(concat(pushData(concat(der, Uint8Array.of(SIGHASH_ALL_FORKID))), pushData(k.publicKey)));
    } finally {
      k.secret.fill(0);
    }
  });
  const signed = applyScriptSigs(req.tx, scriptSigs);
  return {
    review,
    response: {
      network: req.network,
      requestId: req.requestId,
      deviceId: req.deviceId,
      txid: txidOf(signed),
      scriptSigs
    }
  };
}
function applyScriptSigs(tx, scriptSigs) {
  if (scriptSigs.length !== tx.inputs.length) throw new KsError("BAD_RESPONSE", "wrong number of signatures");
  return { ...tx, inputs: tx.inputs.map((inp, i) => ({ ...inp, scriptSig: scriptSigs[i] })) };
}
var REPLAY_WINDOW = 300;
var ReplayLog = class _ReplayLog {
  constructor(initial = [], max = REPLAY_WINDOW) {
    __publicField(this, "max", max);
    __publicField(this, "ids");
    this.ids = initial.filter((x) => /^[0-9a-f]{32}$/.test(x)).slice(-max);
  }
  has(id) {
    return this.ids.includes(id);
  }
  add(id) {
    if (!/^[0-9a-f]{32}$/.test(id)) throw new KsError("BAD_FORMAT", "bad request id");
    if (!this.ids.includes(id)) this.ids.push(id);
    if (this.ids.length > this.max) this.ids = this.ids.slice(-this.max);
  }
  serialize() {
    return this.ids.join(",");
  }
  static parse(text) {
    if (!text) return new _ReplayLog();
    return new _ReplayLog(text.split(","));
  }
};

// src/offline/verify.ts
function parseP2pkhScriptSig(s) {
  const l1 = s[0];
  if (l1 === void 0 || l1 < 9 || l1 > 73) throw new KsError("BAD_SIGNATURE", "malformed scriptSig (signature push)");
  const sig = s.slice(1, 1 + l1);
  if (sig.length !== l1) throw new KsError("BAD_SIGNATURE", "malformed scriptSig (truncated signature)");
  if (s[1 + l1] !== 33) throw new KsError("BAD_SIGNATURE", "malformed scriptSig (public key push)");
  const pubkey = s.slice(2 + l1, 2 + l1 + 33);
  if (pubkey.length !== 33 || s.length !== 2 + l1 + 33) throw new KsError("BAD_SIGNATURE", "malformed scriptSig (length)");
  return { sig, pubkey };
}
function verifyOfflineResponse(request, response) {
  if (response.network !== request.network) throw new KsError("BAD_RESPONSE", "response is for a different network");
  if (!bytesEqual(response.requestId, request.requestId)) throw new KsError("BAD_RESPONSE", "response belongs to another request");
  if (!bytesEqual(response.deviceId, request.deviceId)) throw new KsError("BAD_RESPONSE", "response comes from another signer");
  if (response.scriptSigs.length !== request.tx.inputs.length) throw new KsError("BAD_RESPONSE", "wrong number of signatures");
  request.tx.inputs.forEach((inp, i) => {
    if (inp.scriptSig.length !== 0) throw new KsError("BAD_RESPONSE", "stored request is not unsigned");
    const prev = request.inputs[i];
    const pkh = parseP2pkh(prev.scriptPubKey);
    if (!pkh) throw new KsError("BAD_RESPONSE", "input is not P2PKH");
    const { sig, pubkey } = parseP2pkhScriptSig(response.scriptSigs[i]);
    if (sig[sig.length - 1] !== SIGHASH_ALL_FORKID) throw new KsError("BAD_SIGNATURE", "signature uses an unexpected sighash type");
    if (!bytesEqual(hash1602(pubkey), pkh)) throw new KsError("BAD_SIGNATURE", "signature key does not belong to the input address");
    const digest = sighashForkId(request.tx, i, prev.scriptPubKey, prev.satoshis);
    let ok;
    try {
      ok = secp256k12.verify(sig.slice(0, sig.length - 1), digest, pubkey, { prehash: false, lowS: true, format: "der" });
    } catch {
      ok = false;
    }
    if (!ok) throw new KsError("BAD_SIGNATURE", `signature of input ${i} is invalid`);
  });
  const signed = applyScriptSigs(request.tx, response.scriptSigs);
  const stripped = { ...signed, inputs: signed.inputs.map((x) => ({ ...x, scriptSig: new Uint8Array(0) })) };
  if (!bytesEqual(serializeTx(stripped), serializeTx(request.tx))) throw new KsError("BAD_RESPONSE", "signed transaction differs from the request");
  const txid = txidOf(signed);
  if (txid !== response.txid) throw new KsError("BAD_RESPONSE", "transaction id does not match the signer's answer");
  return { tx: signed, raw: serializeTx(signed), txid };
}

// src/offline/random.ts
function randomBytes5(n) {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== "function") throw new KsError("NO_RANDOM", "no secure random generator available");
  const out = new Uint8Array(n);
  c.getRandomValues(out);
  return out;
}

// src/offline/build.ts
var CHANGE_DUST = DUST_LIMIT_SATS;
var ONE_SAT = 1n;
function estimateSize(nIn, nOut) {
  return 10 + 148 * nIn + 34 * nOut;
}
function buildOfflineRequest(p) {
  if (p.feeRate !== "normal" && (typeof p.feeRate !== "number" || !Number.isFinite(p.feeRate) || p.feeRate < 0.05 || p.feeRate > 100)) throw new KsError("BAD_BUILD", "fee rate out of range");
  if (p.amount < 1n || p.amount > MAX_MONEY) throw new KsError("BAD_BUILD", "amount out of range");
  if (p.amount < DUST_LIMIT_SATS) throw new KsError("DUST_AMOUNT", `amount is below the minimum of ${DUST_LIMIT_SATS} satoshis`);
  if (!Number.isInteger(p.changeIndex) || p.changeIndex < 0 || p.changeIndex >= p.set.change.length) {
    throw new KsError("BAD_BUILD", "change index outside the address set");
  }
  const payScript = netScriptFromAddress(p.payTo, p.set.network);
  const own = ownSetFrom(p.set.receive, p.set.change);
  const pool = p.utxos.map((u) => {
    if (!/^[0-9a-f]{64}$/i.test(u.txid) || !Number.isInteger(u.vout) || u.vout < 0 || u.satoshis < 1n || u.satoshis > MAX_MONEY) {
      throw new KsError("BAD_BUILD", "invalid UTXO");
    }
    const loc = own.get(bytesToHex(u.pkh));
    if (!loc) throw new KsError("BAD_BUILD", "UTXO does not belong to the paired signer");
    return { u, loc };
  }).filter((c) => c.u.satoshis !== ONE_SAT).sort((a, b) => a.u.satoshis === b.u.satoshis ? 0 : a.u.satoshis > b.u.satoshis ? -1 : 1);
  const seen = /* @__PURE__ */ new Set();
  for (const { u } of pool) {
    const k = `${u.txid.toLowerCase()}:${u.vout}`;
    if (seen.has(k)) throw new KsError("BAD_BUILD", "duplicate UTXO");
    seen.add(k);
  }
  const picked = [];
  let total = 0n;
  let fee = 0n;
  let enough = false;
  for (const c of pool) {
    picked.push(c);
    total += c.u.satoshis;
    fee = p.feeRate === "normal" ? normalFeeSats(estimateSize(picked.length, 2)) : BigInt(Math.ceil(estimateSize(picked.length, 2) * p.feeRate));
    if (total >= p.amount + fee) {
      enough = true;
      break;
    }
  }
  if (!enough) throw new KsError("INSUFFICIENT", "not enough funds for amount plus fee");
  let change = total - p.amount - fee;
  const outputs = [{ satoshis: p.amount, script: payScript }];
  if (change >= CHANGE_DUST) {
    outputs.push({ satoshis: change, script: p2pkhScript(p.set.change[p.changeIndex]) });
  } else {
    fee += change;
    change = 0n;
  }
  const tx = {
    version: 1,
    inputs: picked.map(({ u }) => ({ prevTxid: txidToInternal(u.txid.toLowerCase()), prevVout: u.vout, scriptSig: new Uint8Array(0), sequence: 4294967295 })),
    outputs,
    lockTime: 0
  };
  if (serializeTx(tx).length > MAX_QR_TX_BYTES) throw new KsError("TOO_LARGE", "transaction too large for QR transport; send a smaller amount");
  if (fee > maxReasonableFeeSats(serializeTx(tx).length + tx.inputs.length * 107)) {
    throw new KsError("FEE_TOO_HIGH", "the fee would be more than 10 times the normal fee; nothing was prepared");
  }
  if (change === 0n && unreturnedChangeSats(fee, serializeTx(tx).length + tx.inputs.length * 107) >= DUST_LIMIT_SATS) {
    throw new KsError("CHANGE_TOO_SMALL", "the leftover is too small for a change output but too large to add to the fee; choose a slightly smaller amount");
  }
  const inputs = picked.map(({ u, loc }) => ({
    satoshis: u.satoshis,
    scriptPubKey: p2pkhScript(u.pkh),
    chain: loc.chain,
    index: loc.index
  }));
  const requestId = p.requestId ?? randomBytes5(16);
  if (requestId.length !== 16) throw new KsError("BAD_BUILD", "request id must be 16 bytes");
  const request = { network: p.set.network, requestId, deviceId: p.set.deviceId, tx, inputs };
  if (p.set.account) request.changeHints = change > 0n ? [{ output: 1, index: p.changeIndex }] : [];
  return { request, fee, change };
}

// src/offline/wallet.ts
var ACCOUNT_GAP = 20;
function expandAccount(a, nReceive, nChange) {
  const cap = (n) => Math.max(1, Math.min(MAX_ACCOUNT_INDEX, Math.floor(n)));
  const receive = Array.from({ length: cap(nReceive) }, (_, i) => accountPkh(a, 0, i));
  const change = Array.from({ length: cap(nChange) }, (_, i) => accountPkh(a, 1, i));
  return { network: a.network, deviceId: a.deviceId, label: a.label, receive, change, account: a };
}
function parsePairing(raw) {
  const msg = decodeMessage(raw);
  if (msg.type === TYPE_ACCOUNT_KEY) return describeSet(expandAccount(msg.account, ACCOUNT_GAP, ACCOUNT_GAP));
  if (msg.type !== TYPE_ADDRESS_SET) throw new KsError("WRONG_TYPE", "this QR code is not an address set from a signer");
  return describeSet(msg.set);
}
function describeSet(set) {
  return {
    set,
    kind: set.account ? "account" : "list",
    fingerprint: set.account ? accountFingerprint(set.deviceId, set.account.publicKey, set.account.chainCode) : setFingerprint(set.deviceId, [...set.receive, ...set.change]),
    receiveAddresses: set.receive.map((p) => netAddressFromPkh(p, set.network)),
    changeAddresses: set.change.map((p) => netAddressFromPkh(p, set.network))
  };
}
function pickChangeIndex(set, usedChange, cursor) {
  const start = Number.isInteger(cursor) && cursor > 0 ? cursor : 0;
  for (let i = start; i < set.change.length; i++) {
    if (!usedChange.has(netAddressFromPkh(set.change[i], set.network))) return i;
  }
  throw new KsError("NO_CHANGE_ADDRESS", "all change addresses of this signer are used; pair the signer again with a new set");
}
function preparePayment(p) {
  const built = buildOfflineRequest({ set: p.set, utxos: p.utxos, payTo: p.to, amount: p.amount, feeRate: p.feeRate, changeIndex: p.changeIndex, ...p.requestId ? { requestId: p.requestId } : {} });
  const intent = { to: p.to, amount: p.amount, fee: built.fee, change: built.change, changeIndex: p.changeIndex };
  const requestBytes = encodeRequest(built.request);
  const back = decodeMessage(requestBytes);
  if (back.type !== TYPE_REQUEST) throw new KsError("INTERNAL", "request did not round-trip");
  assertRequestMatchesIntent(back.request, p.set, intent);
  return {
    requestBytes,
    requestIdHex: bytesToHex(built.request.requestId),
    frames: splitIntoFrames(requestBytes),
    fingerprint: paymentFingerprint(built.request.requestId, serializeTx(built.request.tx)),
    intent
  };
}
function assertRequestMatchesIntent(req, set, intent) {
  const bad = (m) => {
    throw new KsError("INTENT_MISMATCH", m);
  };
  if (req.network !== set.network) bad("network differs from the paired signer");
  if (!bytesEqual(req.deviceId, set.deviceId)) bad("request is bound to another signer");
  const outs = req.tx.outputs;
  const wantChange = intent.change > 0n;
  if (outs.length !== (wantChange ? 2 : 1)) bad("unexpected number of outputs");
  const o0 = outs[0];
  if (o0.satoshis !== intent.amount) bad("recipient amount differs from what was asked");
  if (!bytesEqual(o0.script, netScriptFromAddress(intent.to, set.network))) bad("recipient differs from what was asked");
  if (wantChange) {
    const o1 = outs[1];
    const cpkh = set.change[intent.changeIndex];
    if (!cpkh) bad("change index outside the set");
    if (o1.satoshis !== intent.change) bad("change amount differs from the plan");
    if (!bytesEqual(o1.script, p2pkhScript(cpkh))) bad("change does not go to the signer's own change address");
  }
  if (set.account) {
    const h = req.changeHints;
    const want = wantChange ? [{ output: 1, index: intent.changeIndex }] : [];
    if (!h || h.length !== want.length || h.some((x, i) => x.output !== want[i]?.output || x.index !== want[i]?.index)) bad("change hint differs from the plan");
  } else if (req.changeHints !== void 0) bad("unexpected change hint for this signer");
  const own = ownSetFrom(set.receive, set.change);
  let sumIn = 0n;
  req.inputs.forEach((i, n) => {
    const pkh = i.scriptPubKey.length === 25 ? i.scriptPubKey.slice(3, 23) : null;
    if (!pkh || !bytesEqual(i.scriptPubKey, p2pkhScript(pkh)) || !own.has(bytesToHex(pkh))) bad(`input ${n} does not belong to the paired signer`);
    sumIn += i.satoshis;
  });
  const sumOut = outs.reduce((a, o) => a + o.satoshis, 0n);
  if (sumIn - sumOut !== intent.fee) bad("fee differs from the plan");
  if (req.tx.lockTime !== 0 || req.tx.version !== 1 || req.tx.inputs.some((x) => x.sequence !== 4294967295)) bad("unexpected transaction fields");
}
function completePayment(set, requestBytes, intent, responseBytes) {
  const reqMsg = decodeMessage(requestBytes);
  if (reqMsg.type !== TYPE_REQUEST) throw new KsError("INTERNAL", "stored request is not a request");
  assertRequestMatchesIntent(reqMsg.request, set, intent);
  const resMsg = decodeMessage(responseBytes);
  if (resMsg.type !== TYPE_RESPONSE) throw new KsError("WRONG_TYPE", "this QR code is not a signed answer");
  return verifyOfflineResponse(reqMsg.request, resMsg.response);
}

// src/offline/hex.ts
function hexToBytes5(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) throw new KsError("BAD_HEX", "invalid hex string");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  return out;
}

// src/offline/controller.ts
var STORE_KEY = "kallubi.offline.v1";
var REQUEST_TTL_MS = 24 * 60 * 60 * 1e3;
var MAX_SIGNERS = 5;
var MAX_PENDING = 5;
var MAX_DONE = 200;
var DEFAULT_FEE_RATE = "normal";
var HEX = /^[0-9a-f]*$/;
var isHex = (s, n) => typeof s === "string" && HEX.test(s) && (n === void 0 ? s.length % 2 === 0 : s.length === n);
var isNum = (s) => typeof s === "string" && /^\d{1,17}$/.test(s);
var isTime = (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
function corrupt(why) {
  throw new KsError("STORE_CORRUPT", `stored offline data is unreadable (${why})`);
}
function parseState(raw) {
  if (raw === null) return { v: 1, signers: [], pending: [], done: [] };
  if (raw.length > 4e5) corrupt("too large");
  let j;
  try {
    j = JSON.parse(raw);
  } catch {
    return corrupt("not JSON");
  }
  const o = j;
  if (!o || typeof o !== "object" || o["v"] !== 1 || !Array.isArray(o["signers"]) || !Array.isArray(o["pending"]) || !Array.isArray(o["done"])) corrupt("shape");
  const signers = o["signers"].map((x) => {
    const s = x;
    if (!s || !isHex(s["id"], 16) || typeof s["name"] !== "string" || s["name"].length > 40 || !isHex(s["setHex"]) || !isTime(s["pairedAt"]) || !Number.isInteger(s["changeCursor"]) || s["changeCursor"] < 0 || s["changeCursor"] > MAX_ACCOUNT_INDEX) corrupt("signer");
    const used = (k) => {
      const v = s[k];
      if (v === void 0) return void 0;
      if (!Number.isInteger(v) || v < -1 || v > MAX_ACCOUNT_INDEX) corrupt("signer");
      return v;
    };
    const out = { id: s["id"], name: s["name"], setHex: s["setHex"], pairedAt: s["pairedAt"], changeCursor: s["changeCursor"] };
    const ru = used("recvUsed");
    const rs = used("recvShown");
    if (rs !== void 0) out.recvShown = rs;
    const cu = used("chgUsed");
    if (ru !== void 0) out.recvUsed = ru;
    if (cu !== void 0) out.chgUsed = cu;
    return out;
  });
  const pending = o["pending"].map((x) => {
    const p = x;
    const i = p?.["intent"] ?? {};
    if (!p || !isHex(p["requestIdHex"], 32) || !isHex(p["signerId"], 16) || !isHex(p["requestHex"]) || !isTime(p["createdAt"]) || typeof p["fingerprint"] !== "string" || p["fingerprint"].length > 40) corrupt("pending");
    if (typeof i["to"] !== "string" || i["to"].length > 40 || !isNum(i["amount"]) || !isNum(i["fee"]) || !isNum(i["change"]) || !Number.isInteger(i["changeIndex"])) corrupt("intent");
    if (p["status"] !== "open" && p["status"] !== "broadcasting") corrupt("status");
    if (p["txid"] !== null && !isHex(p["txid"], 64)) corrupt("txid");
    return {
      requestIdHex: p["requestIdHex"],
      signerId: p["signerId"],
      requestHex: p["requestHex"],
      intent: { to: i["to"], amount: i["amount"], fee: i["fee"], change: i["change"], changeIndex: i["changeIndex"] },
      fingerprint: p["fingerprint"],
      createdAt: p["createdAt"],
      status: p["status"],
      txid: p["txid"]
    };
  });
  const done = o["done"].map((d) => isHex(d, 32) ? d : corrupt("done"));
  if (signers.length > MAX_SIGNERS || pending.length > MAX_PENDING * MAX_SIGNERS || done.length > MAX_DONE) corrupt("limits");
  return { v: 1, signers, pending, done };
}
function toIntent(i) {
  return { to: i.to, amount: BigInt(i.amount), fee: BigInt(i.fee), change: BigInt(i.change), changeIndex: i.changeIndex };
}
var OfflineController = class {
  constructor(d) {
    __publicField(this, "kv");
    __publicField(this, "chain");
    __publicField(this, "now");
    __publicField(this, "lock", Promise.resolve());
    this.kv = d.kv;
    this.chain = d.chain;
    this.now = d.now ?? (() => Date.now());
  }
  /** Serializes every read-modify-write (two quick scans must not overwrite each other). */
  serial(fn) {
    const run = this.lock.then(fn, fn);
    this.lock = run.catch(() => void 0);
    return run;
  }
  async load() {
    return parseState(await this.kv.get(STORE_KEY));
  }
  async save(s) {
    const text = JSON.stringify(s);
    await this.kv.set(STORE_KEY, text);
    if (await this.kv.get(STORE_KEY) !== text) throw new KsError("STORE_FAILED", "could not store offline data");
  }
  accountOf(s) {
    const m = decodeMessage(hexToBytes5(s.setHex));
    if (m.type !== TYPE_ACCOUNT_KEY) return null;
    if (bytesToHex(m.account.deviceId) !== s.id) corrupt("signer id");
    return m.account;
  }
  /** Window of an account pairing: everything up to the last known use plus the gap (receive), and the change cursor. */
  windowOf(s) {
    const ru = Math.max(s.recvUsed ?? -1, s.recvShown ?? -1);
    const cu = Math.max(s.chgUsed ?? -1, s.changeCursor - 1);
    return { nR: ru + 1 + ACCOUNT_GAP, nC: cu + 1 + ACCOUNT_GAP };
  }
  setOf(s) {
    const a = this.accountOf(s);
    if (a) {
      const w = this.windowOf(s);
      return expandAccount(a, w.nR, w.nC);
    }
    const m = decodeMessage(hexToBytes5(s.setHex));
    if (m.type !== TYPE_ADDRESS_SET) corrupt("signer set");
    if (m.type === TYPE_ADDRESS_SET) {
      if (bytesToHex(m.set.deviceId) !== s.id) corrupt("signer id");
      return m.set;
    }
    return corrupt("signer set");
  }
  view(s) {
    const set = this.setOf(s);
    const d = describeSet(set);
    const v = { id: s.id, name: s.name, label: set.label, network: set.network, fingerprint: d.fingerprint, pairedAt: s.pairedAt, receiveAddresses: d.receiveAddresses, changeAddresses: d.changeAddresses, kind: d.kind };
    if (d.kind === "account") v.receiveShown = s.recvShown ?? -1;
    return v;
  }
  /** Account pairings: receive addresses from..from+count-1, derived on demand (public data only). */
  async receiveAt(signerId, from, count) {
    const st = await this.load();
    const s = st.signers.find((x) => x.id === signerId);
    if (!s) throw new KsError("NO_SIGNER", "unknown signer");
    const a = this.accountOf(s);
    if (!a) throw new KsError("WRONG_TYPE", "this signer uses a fixed address set");
    if (!Number.isInteger(from) || !Number.isInteger(count) || from < 0 || count < 1 || count > 100 || from + count > MAX_ACCOUNT_INDEX) throw new KsError("BAD_FORMAT", "range out of bounds");
    return Array.from({ length: count }, (_, i) => netAddressFromPkh(accountPkh(a, 0, from + i), a.network));
  }
  /**
   * Account pairings: remembers the highest receive index the wallet has shown, so balance, coins and sending always
   * include every address up to it (no gap limit). Only grows. Address-set pairings count their whole list anyway.
   */
  noteReceiveShown(signerId, index) {
    return this.serial(async () => {
      if (!Number.isInteger(index) || index < 0) throw new KsError("BAD_FORMAT", "index out of bounds");
      const st = await this.load();
      const s = st.signers.find((x) => x.id === signerId);
      if (!s) throw new KsError("NO_SIGNER", "unknown signer");
      if (!this.accountOf(s)) return -1;
      const v = Math.min(index, MAX_ACCOUNT_INDEX - ACCOUNT_GAP - 1);
      if (v > (s.recvShown ?? -1)) {
        s.recvShown = v;
        await this.save(st);
      }
      return s.recvShown ?? -1;
    });
  }
  async signers() {
    return (await this.load()).signers.map((s) => this.view(s));
  }
  /** Strictly parses a scanned address set WITHOUT storing it (the user compares the words first). */
  preview(raw) {
    const p = parsePairing(raw);
    assertNetworkAllowed(p.set.network);
    if (p.set.network === "regtest") throw new KsError("REGTEST_UNSUPPORTED", "regtest signers are not supported by the wallets");
    return { id: bytesToHex(p.set.deviceId), name: "", label: p.set.label, network: p.set.network, fingerprint: p.fingerprint, pairedAt: 0, receiveAddresses: p.receiveAddresses, changeAddresses: p.changeAddresses, kind: p.kind };
  }
  /** Stores the signer after the user confirmed the fingerprint. Re-pairing the same device updates the set but keeps the cursor. */
  pair(raw, name) {
    return this.serial(async () => {
      this.preview(raw);
      const msg = decodeMessage(raw);
      if (msg.type !== TYPE_ADDRESS_SET && msg.type !== TYPE_ACCOUNT_KEY) throw new KsError("WRONG_TYPE", "not an address set");
      const clean3 = String(name ?? "").replace(/[^\x20-\x7e]/g, "").trim().slice(0, 40) || "Signer";
      const st = await this.load();
      const id = bytesToHex(msg.type === TYPE_ACCOUNT_KEY ? msg.account.deviceId : msg.set.deviceId);
      const setHex = bytesToHex(msg.type === TYPE_ACCOUNT_KEY ? encodeAccountKey(msg.account) : encodeAddressSet(msg.set));
      const i = st.signers.findIndex((x) => x.id === id);
      if (i >= 0) {
        const old = st.signers[i];
        st.signers[i] = { ...old, setHex, name: clean3 };
      } else {
        if (st.signers.length >= MAX_SIGNERS) throw new KsError("TOO_MANY", `at most ${MAX_SIGNERS} signers can be paired`);
        st.signers.push({ id, name: clean3, setHex, pairedAt: this.now(), changeCursor: 0 });
      }
      await this.save(st);
      return this.view(st.signers.find((x) => x.id === id));
    });
  }
  remove(id) {
    return this.serial(async () => {
      const st = await this.load();
      st.signers = st.signers.filter((s) => s.id !== id);
      st.pending = st.pending.filter((p) => p.signerId !== id);
      await this.save(st);
    });
  }
  /** Wipes all stored offline data (watch-only data only; no key, no funds). */
  reset() {
    return this.serial(async () => {
      await this.kv.set(STORE_KEY, JSON.stringify({ v: 1, signers: [], pending: [], done: [] }));
    });
  }
  /**
   * Account pairings: gap scan of both chains with ONE bulk used-query per round (the window grows until the last
   * ACCOUNT_GAP addresses of each chain are unused). Updates the stored "used" marks; returns the final window set.
   */
  async scanAccount(s) {
    const a = this.accountOf(s);
    for (let round = 0; round < 50; round++) {
      const w = this.windowOf(s);
      const set = expandAccount(a, w.nR, w.nC);
      const d = describeSet(set);
      const used = await this.chain.used([...d.receiveAddresses, ...d.changeAddresses], a.network);
      let ru = s.recvUsed ?? -1;
      let cu = s.chgUsed ?? -1;
      d.receiveAddresses.forEach((x, i) => {
        if (used.has(x) && i > ru) ru = i;
      });
      d.changeAddresses.forEach((x, i) => {
        if (used.has(x) && i > cu) cu = i;
      });
      if (ru === (s.recvUsed ?? -1) && cu === (s.chgUsed ?? -1)) return set;
      s.recvUsed = Math.min(ru, MAX_ACCOUNT_INDEX - ACCOUNT_GAP - 1);
      s.chgUsed = Math.min(cu, MAX_ACCOUNT_INDEX - ACCOUNT_GAP - 1);
    }
    throw new KsError("CHAIN_UNCLEAR", "address scan did not settle");
  }
  async fundsOf(set) {
    const d = describeSet(set);
    const all = [...d.receiveAddresses, ...d.changeAddresses];
    const bal = await this.chain.balances(all, set.network);
    const get = (a) => {
      const v = bal.get(a);
      if (v === void 0 || v < 0n) throw new KsError("CHAIN_UNCLEAR", "balance answer incomplete");
      return v;
    };
    const receive = d.receiveAddresses.map((address) => ({ address, sats: get(address) }));
    const change = d.changeAddresses.map((address) => ({ address, sats: get(address) }));
    const utxos = [];
    let total = 0n;
    const rows = [...receive.map((r, i) => ({ ...r, pkh: set.receive[i] })), ...change.map((r, i) => ({ ...r, pkh: set.change[i] }))];
    for (const r of rows) {
      total += r.sats;
      if (r.sats === 0n) continue;
      for (const u of await this.chain.utxos(r.address, set.network)) utxos.push({ txid: u.txid, vout: u.vout, satoshis: u.satoshis, pkh: r.pkh });
    }
    return { total, receive, change, utxos };
  }
  async funds(signerId) {
    return this.serial(async () => {
      const st = await this.load();
      const s = st.signers.find((x) => x.id === signerId);
      if (!s) throw new KsError("NO_SIGNER", "unknown signer");
      if (!this.accountOf(s)) return this.fundsOf(this.setOf(s));
      const before = JSON.stringify(s);
      const set = await this.scanAccount(s);
      if (JSON.stringify(s) !== before) await this.save(st);
      return this.fundsOf(set);
    });
  }
  /** Builds the unsigned request from FRESH chain data and stores it as pending. Nothing is signed or sent. */
  prepare(signerId, to, amount, feeRate = DEFAULT_FEE_RATE) {
    return this.serial(async () => {
      const st = await this.load();
      const s = st.signers.find((x) => x.id === signerId);
      if (!s) throw new KsError("NO_SIGNER", "unknown signer");
      const set = this.accountOf(s) ? await this.scanAccount(s) : this.setOf(s);
      const f = await this.fundsOf(set);
      const d = describeSet(set);
      const used = await this.chain.used(d.changeAddresses, set.network);
      const cursor = set.account ? Math.max(s.changeCursor, (s.chgUsed ?? -1) + 1) : s.changeCursor;
      const changeIndex = pickChangeIndex(set, used, cursor);
      const prep = preparePayment({ set, utxos: f.utxos, to, amount, feeRate, changeIndex });
      const built = decodeMessage(prep.requestBytes);
      if (built.type !== TYPE_REQUEST) throw new KsError("INTERNAL", "request did not round-trip");
      const rawCache = /* @__PURE__ */ new Map();
      for (let i = 0; i < built.request.tx.inputs.length; i++) {
        const inp = built.request.tx.inputs[i];
        const prev = built.request.inputs[i];
        const txid = inpTxid(inp.prevTxid);
        const pkh = parseP2pkh(prev.scriptPubKey);
        if (!pkh) throw new KsError("INTERNAL", "input script");
        let raw = rawCache.get(txid);
        if (raw === void 0) {
          raw = await this.chain.rawTx(txid, set.network);
          rawCache.set(txid, raw);
        }
        verifyPrevout(raw, { txid, vout: inp.prevVout, satoshis: prev.satoshis, pkh });
      }
      const now = this.now();
      st.pending = st.pending.filter((p) => now - p.createdAt < REQUEST_TTL_MS);
      const mine = st.pending.filter((p) => p.signerId === signerId && p.status === "open");
      while (mine.length >= MAX_PENDING) {
        const drop = mine.shift();
        st.pending = st.pending.filter((p) => p.requestIdHex !== drop.requestIdHex);
      }
      st.pending.push({
        requestIdHex: prep.requestIdHex,
        signerId,
        requestHex: bytesToHex(prep.requestBytes),
        intent: { to, amount: String(prep.intent.amount), fee: String(prep.intent.fee), change: String(prep.intent.change), changeIndex: prep.intent.changeIndex },
        fingerprint: prep.fingerprint,
        createdAt: now,
        status: "open",
        txid: null
      });
      await this.save(st);
      return { ...prep, signerName: s.name };
    });
  }
  async pending() {
    const st = await this.load();
    const now = this.now();
    return st.pending.map((p) => ({
      requestIdHex: p.requestIdHex,
      signerId: p.signerId,
      signerName: st.signers.find((s) => s.id === p.signerId)?.name ?? "",
      to: p.intent.to,
      amount: BigInt(p.intent.amount),
      fee: BigInt(p.intent.fee),
      fingerprint: p.fingerprint,
      createdAt: p.createdAt,
      expiresAt: p.createdAt + REQUEST_TTL_MS,
      expired: now - p.createdAt >= REQUEST_TTL_MS,
      status: p.status,
      txid: p.txid
    }));
  }
  /** Removes an open request. A request whose broadcast started needs `force` (the user accepts that it may still confirm). */
  cancel(requestIdHex, force = false) {
    return this.serial(async () => {
      const st = await this.load();
      const p = st.pending.find((x) => x.requestIdHex === requestIdHex);
      if (p && p.status === "broadcasting" && !force) throw new KsError("BROADCASTING", "this payment was already sent to the network; use retry instead");
      st.pending = st.pending.filter((x) => x.requestIdHex !== requestIdHex);
      await this.save(st);
    });
  }
  /**
   * The signed answer arrived (from QR). Finds the OWN stored request by the id in the answer, verifies everything,
   * stores "broadcasting" BEFORE the broadcast, broadcasts, then closes the request. An answer is accepted once.
   */
  finish(responseBytes) {
    return this.serial(async () => {
      const msg = decodeMessage(responseBytes);
      if (msg.type !== TYPE_RESPONSE) throw new KsError("WRONG_TYPE", "this QR code is not a signed answer");
      const rid = bytesToHex(msg.response.requestId);
      const st = await this.load();
      if (st.done.includes(rid)) throw new KsError("ALREADY_DONE", "this answer was already used");
      const p = st.pending.find((x) => x.requestIdHex === rid);
      if (!p) throw new KsError("UNKNOWN_REQUEST", "no open payment belongs to this answer (it may have expired or was cancelled)");
      if (this.now() - p.createdAt >= REQUEST_TTL_MS) throw new KsError("EXPIRED", "this payment request expired; prepare it again");
      const s = st.signers.find((x) => x.id === p.signerId);
      if (!s) throw new KsError("NO_SIGNER", "the signer of this payment is no longer paired");
      const set = this.setOf(s);
      const intent = toIntent(p.intent);
      const verified = completePayment(set, hexToBytes5(p.requestHex), intent, responseBytes);
      p.status = "broadcasting";
      p.txid = verified.txid;
      await this.save(st);
      const reqMsg = decodeMessage(hexToBytes5(p.requestHex));
      if (reqMsg.type !== TYPE_REQUEST) throw new KsError("INTERNAL", "stored request is not a request");
      const info = {
        network: set.network,
        txid: verified.txid,
        spent: verified.tx.inputs.map((inp, i) => {
          const prev = reqMsg.request.inputs[i];
          const pkh = prev ? parseP2pkh(prev.scriptPubKey) : null;
          if (!pkh) throw new KsError("INTERNAL", "input script");
          return { address: netAddressFromPkh(pkh, set.network), txid: inpTxid(inp.prevTxid), vout: inp.prevVout };
        }),
        change: intent.change > 0n ? { address: netAddressFromPkh(set.change[intent.changeIndex], set.network), vout: 1, satoshis: intent.change } : null,
        sentSats: intent.amount,
        feeSats: intent.fee
      };
      const txid = await this.chain.broadcast(bytesToHex(verified.raw), info);
      if (txid.toLowerCase() !== verified.txid) throw new KsError("BROADCAST_MISMATCH", "the network answered with a different transaction id");
      const st2 = await this.load();
      st2.pending = st2.pending.filter((x) => x.requestIdHex !== rid);
      st2.done = [...st2.done, rid].slice(-MAX_DONE);
      const s2 = st2.signers.find((x) => x.id === s.id);
      if (s2) s2.changeCursor = Math.max(s2.changeCursor, intent.change > 0n ? intent.changeIndex + 1 : s2.changeCursor);
      await this.save(st2);
      return { txid: verified.txid, to: intent.to, amount: intent.amount, fee: intent.fee };
    });
  }
};
function inpTxid(internal) {
  return bytesToHex(Uint8Array.from(internal).reverse());
}
