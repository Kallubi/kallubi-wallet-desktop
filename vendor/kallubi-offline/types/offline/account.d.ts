import { type OfflineNetwork as Network } from "./net.js";
/**
 * Account pairing (message type 4): the signer hands over ONLY the public account key (compressed public key +
 * chain code of m/44'/coin'/0'). The watch-only wallet derives receive /0/i and change /1/i itself, without limit.
 * A private key, xprv or seed can never be represented: the key field must be a valid compressed public point.
 */
export interface AccountKey {
    network: Network;
    deviceId: Uint8Array;
    label: string;
    /** 33-byte compressed secp256k1 public key of the account node. */
    publicKey: Uint8Array;
    /** 32-byte BIP32 chain code of the account node. */
    chainCode: Uint8Array;
}
/** Highest child index the wallets derive (non-hardened range, far beyond any real use). */
export declare const MAX_ACCOUNT_INDEX = 1000000;
export declare function assertPublicAccountKey(publicKey: Uint8Array, chainCode: Uint8Array): void;
/** 20-byte key hash of receive (chain 0) or change (chain 1) address number index, derived from public data only. */
export declare function accountPkh(a: AccountKey, chain: 0 | 1, index: number): Uint8Array;
/** Fingerprint of an account pairing (both screens show it before the wallet stores the pairing). */
export declare function accountFingerprint(deviceId: Uint8Array, publicKey: Uint8Array, chainCode: Uint8Array): string;
