/**
 * Fee and dust rules of the offline-signing stack, aligned with the Kallubi wallets (Desktop wallet-config.cjs,
 * Android src/config/wallet.ts):
 *   normal fee  = max(50 sats, ceil(size × 110 / 1000))   (mining policy 100 sat/kB + 10 % safety margin)
 *   dust limit  = 55 sats                                  (BSV, not BTC's 546)
 * The signer REFUSES a fee above 10 × the normal fee and WARNS above 3 × the normal fee.
 * Integer arithmetic only (bigint), no floating point in any decision.
 */
/** Smallest payment or change output the wallets create (satoshis). */
export declare const DUST_LIMIT_SATS = 55n;
/** Mining policy rate (sat per 1000 bytes). */
export declare const POLICY_FEE_SAT_PER_KB = 100n;
/** Safety margin of the wallets' "auto" fee (percent). */
export declare const POLICY_FEE_MARGIN_PCT = 10n;
/** Effective normal rate: 110 sat/kB. */
export declare const NORMAL_FEE_SAT_PER_KB: bigint;
/** Minimum fee of every wallet transaction (satoshis). */
export declare const MIN_FEE_SATS = 50n;
/** Above this multiple of the normal fee, signing is refused. */
export declare const ABSURD_FEE_FACTOR = 10n;
/** Above this multiple of the normal fee, the review shows a prominent (non-blocking) warning. */
export declare const HIGH_FEE_FACTOR = 3n;
/** The fee the Kallubi wallets would pay for a transaction of this (signed) size. */
export declare function normalFeeSats(bytes: number): bigint;
/** Largest fee the signer accepts for this size (10 × normal). */
export declare function maxReasonableFeeSats(bytes: number): bigint;
/** Fee above which the review warns (3 × normal). */
export declare function highFeeWarnSats(bytes: number): bigint;
/** Size of one P2PKH change output (bytes). */
export declare const CHANGE_OUTPUT_BYTES = 34;
/**
 * Value of a transaction WITHOUT a change output that is not accounted for by the normal fee of the same transaction
 * plus the change output it would have had. A leftover below the dust limit legitimately joins the fee (the wallets
 * build exactly that); a leftover of 55 sats or more is change that went missing.
 */
export declare function unreturnedChangeSats(fee: bigint, bytesWithoutChange: number): bigint;
