import { type AddressSet, type OfflineRequest } from "./messages.js";
export interface WatchUtxo {
    txid: string;
    vout: number;
    satoshis: bigint;
    /** 20-byte key hash of the address that owns this output (must be in the address set). */
    pkh: Uint8Array;
}
export interface BuildOfflineParams {
    set: AddressSet;
    utxos: WatchUtxo[];
    /** Address to pay (must belong to the signer's network). */
    payTo: string;
    amount: bigint;
    /**
     * "normal" (default for the wallets): the same rule as Kallubi Desktop/Android –
     * max(50 sats, ceil(size × 110 / 1000)), i.e. 100 sat/kB mining policy + 10 %, at least 50 sats.
     * A number is a fixed rate in satoshis per byte (may be fractional; CLI/tests).
     */
    feeRate: number | "normal";
    /** Index in the change chain that receives the change. */
    changeIndex: number;
    /** Test hook; production uses secure random. */
    requestId?: Uint8Array;
}
/** Leftover below this is added to the fee instead of creating a change output (same 55-sat dust limit as the wallets). */
export declare const CHANGE_DUST = 55n;
/** Coins of exactly this value are never spent by an offline request (possible inscriptions). */
export declare const ONE_SAT = 1n;
export declare function estimateSize(nIn: number, nOut: number): number;
export declare function buildOfflineRequest(p: BuildOfflineParams): {
    request: OfflineRequest;
    fee: bigint;
    change: bigint;
};
