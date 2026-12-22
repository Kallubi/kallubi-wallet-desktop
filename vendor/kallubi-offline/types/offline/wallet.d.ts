import { type WatchUtxo } from "./build.js";
import { type AddressSet, type OfflineRequest } from "./messages.js";
import { type AccountKey } from "./account.js";
/** Gap limit for account pairings: this many unused addresses after the last used one end a scan. */
export declare const ACCOUNT_GAP = 20;
/** Address window of an account pairing: receive 0..nReceive-1 and change 0..nChange-1, derived from public data. */
export declare function expandAccount(a: AccountKey, nReceive: number, nChange: number): AddressSet;
import { type VerifiedResponse } from "./verify.js";
/**
 * Wallet-side ("online, watch-only") half of the protocol. Both wallets (Android + Desktop) use exactly this
 * code, so the security-relevant checks cannot drift apart. It never sees a key and never touches the network:
 * the wallet injects UTXOs and does the broadcast itself.
 */
/** What the user asked for. Stored together with the unsigned request and re-checked against the signed answer. */
export interface PaymentIntent {
    to: string;
    amount: bigint;
    fee: bigint;
    change: bigint;
    changeIndex: number;
}
export interface PreparedPayment {
    requestBytes: Uint8Array;
    requestIdHex: string;
    frames: string[];
    /** Words the user compares with the signer's screen ("AMBER FALCON 47"). */
    fingerprint: string;
    intent: PaymentIntent;
}
export interface PairedSigner {
    set: AddressSet;
    /** "account" = public account key (unlimited addresses); "list" = old fixed address set. */
    kind: "account" | "list";
    /** Words to compare with the signer's pairing screen. */
    fingerprint: string;
    receiveAddresses: string[];
    changeAddresses: string[];
}
/** Strictly parses a scanned/pasted address-set message. Refuses anything else, including mainnet sets. */
export declare function parsePairing(raw: Uint8Array): PairedSigner;
export declare function describeSet(set: AddressSet): PairedSigner;
/**
 * Picks the change index: the first change address that is neither used (has history/funds) nor is at or below the
 * persisted cursor. `usedChange` are the change addresses the chain shows as used.
 */
export declare function pickChangeIndex(set: AddressSet, usedChange: ReadonlySet<string>, cursor: number): number;
export interface PrepareParams {
    set: AddressSet;
    utxos: WatchUtxo[];
    to: string;
    amount: bigint;
    feeRate: number | "normal";
    changeIndex: number;
    requestId?: Uint8Array;
}
export declare function preparePayment(p: PrepareParams): PreparedPayment;
/**
 * The request must pay EXACTLY what the user asked: output 0 = recipient/amount, optional output 1 = change to the
 * signer's own change address at the chosen index, nothing else, and the implied fee must equal the planned fee.
 */
export declare function assertRequestMatchesIntent(req: OfflineRequest, set: AddressSet, intent: PaymentIntent): void;
/**
 * Final gate before a broadcast. `requestBytes` + `intent` are the wallet's OWN stored copies. The signed answer is
 * parsed strictly, matched to the request (id, signer, every signature, only scriptSigs differ) and the request is
 * re-checked against the intent (storage tampering). Returns the raw signed tx; the caller broadcasts it.
 */
export declare function completePayment(set: AddressSet, requestBytes: Uint8Array, intent: PaymentIntent, responseBytes: Uint8Array): VerifiedResponse;
