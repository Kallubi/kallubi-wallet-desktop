import { type OfflineRequest } from "./messages.js";
/** Where an own key hash lives: chain 0 = receive, 1 = change. */
export interface OwnLocation {
    chain: 0 | 1;
    index: number;
}
/** The signer's own public-key hashes (public data only), keyed by hex. */
export type OwnSet = Map<string, OwnLocation>;
export declare function ownSetFrom(receive: Uint8Array[], change: Uint8Array[]): OwnSet;
/**
 * Signer side of an account pairing: the own key hashes for THIS request, derived from the signer's own seed at the
 * paths the request names (inputs and change hints). A hint that names a path whose key does not match is simply
 * absent from the set, so the review blocks it (FOREIGN_INPUT / HINT_MISMATCH).
 */
export declare function ownSetForRequest(req: OfflineRequest, pkhAt: (chain: 0 | 1, index: number) => Uint8Array, base?: OwnSet): OwnSet;
/** Machine-readable problem. `block` problems make signing impossible. */
export interface Finding {
    code: "FOREIGN_INPUT" | "HINT_MISMATCH" | "NON_P2PKH_INPUT" | "UNKNOWN_OUTPUT" | "DATA_OUTPUT" | "ZERO_OUTPUT" | "NEGATIVE_FEE" | "FEE_RATE" | "FEE_HIGH" | "FEE_ABSOLUTE" | "SEND_LIMIT" | "LOCKTIME" | "SEQUENCE" | "TX_VERSION" | "ANCHOR" | "NEW_RECIPIENT" | "SELF_PAYMENT" | "NO_CHANGE" | "MISSING_CHANGE" | "DUST_OUTPUT" | "DUST_CHANGE" | "WRONG_DEVICE" | "MISSING_HINT" | "ONE_SAT_INPUT" | "CHANGE_FAR";
    block: boolean;
    /** For output/input-specific findings. */
    index?: number;
}
export interface ReviewedOutput {
    index: number;
    satoshis: bigint;
    kind: "payment" | "change" | "self" | "anchor";
    address: string | null;
    /** Hex of the anchored hash for anchor outputs. */
    detail: string | null;
    isNew: boolean;
    /** Change outputs: index on the signer's change chain (shown so the user can see where the change goes). */
    changeIndex?: number;
}
export interface OfflineReview {
    network: string;
    requestId: string;
    fingerprint: string;
    inputs: {
        ref: string;
        satoshis: bigint;
        address: string | null;
        own: boolean;
    }[];
    outputs: ReviewedOutput[];
    /** Sum of payment outputs (value leaving the wallet's own key set). */
    youSend: bigint;
    /** Sum of change outputs. */
    change: bigint;
    totalIn: bigint;
    totalOut: bigint;
    fee: bigint;
    feeRate: number;
    txBytes: number;
    /** What the Kallubi wallets would pay for this size (max(50, 110 sat/kB)). */
    normalFee: bigint;
    /** Largest fee the signer accepts for this size (10 × normalFee); above it the finding FEE_RATE blocks. */
    maxFee: bigint;
    findings: Finding[];
    /** true if at least one finding blocks signing. */
    blocked: boolean;
}
export interface ReviewOptions {
    /** Addresses the user has paid before (shown without the "new address" badge). */
    knownRecipients?: ReadonlySet<string>;
    /** Device id of the signer; if given, a request for another device is blocked. */
    deviceId?: Uint8Array;
    /**
     * Account-key pairing: the wallet always names its change outputs (request with change hints). A request without
     * them is foreign or broken and is blocked (MISSING_HINT).
     */
    requireChangeHints?: boolean;
    /**
     * Highest change-chain index this signer has signed before (-1 or absent = none known). A change output more than
     * CHANGE_FAR_GAP past max(this, the highest change-chain input of the request, 0) gets the warning CHANGE_FAR: the
     * coins stay the user's own, but wallets that restore with a gap of 20 would not find them.
     */
    lastChangeIndex?: number;
}
/** Warn (never block) when change lands more than this many indexes past the last known change use. */
export declare const CHANGE_FAR_GAP = 20;
/**
 * Clear signing: EVERYTHING is derived from the raw transaction bytes and the own key set.
 * The wallet's descriptions do not exist in the protocol, so they cannot lie.
 */
export declare function reviewOfflineRequest(req: OfflineRequest, own: OwnSet, opts?: ReviewOptions): OfflineReview;
