import { type OfflineNetwork as Network } from "./net.js";
import { type Tx } from "../tx.js";
import { type AccountKey } from "./account.js";
/**
 * Kallubi Sign QR messages, version 1. Everything is public data (addresses, unsigned and signed
 * transactions). Never a key, seed or password.
 *
 *   message = "KS" | version(1) | type(1) | network(1) | body | check(4)
 *   check   = first 4 bytes of SHA-256d(everything before it)
 *
 * type 1 = address set (signer → wallet), 2 = signing request (wallet → signer),
 * type 3 = signing response (signer → wallet). Network: 0 mainnet (REFUSED everywhere while MAINNET_ENABLED
 * is false), 1 testnet, 2 regtest.
 */
export declare const MSG_VERSION = 1;
export declare const TYPE_ADDRESS_SET = 1;
export declare const TYPE_REQUEST = 2;
export declare const TYPE_RESPONSE = 3;
/** Account pairing (signer → wallet): public account key, unlimited derived addresses. */
export declare const TYPE_ACCOUNT_KEY = 4;
/** Wire byte of a signing request that also names the change outputs (account pairings). Decodes as TYPE_REQUEST. */
export declare const WIRE_REQUEST_V2 = 5;
/** Version of the account-key body. */
export declare const ACCOUNT_KEY_VERSION = 1;
export declare const MAX_SET_ADDRESSES = 100;
export declare const MAX_QR_TX_BYTES = 40000;
export declare const MAX_QR_INPUTS = 256;
export interface AddressSet {
    network: Network;
    /** 8 bytes, identifies the signer's key family; derived from the first receive hash. */
    deviceId: Uint8Array;
    /** Short ASCII description, e.g. the derivation path. Display only. */
    label: string;
    /** 20-byte public-key hashes, external chain. */
    receive: Uint8Array[];
    /** 20-byte public-key hashes, internal (change) chain. */
    change: Uint8Array[];
    /** Present when the set was derived (as a window) from an account pairing. Never serialised as an address set. */
    account?: AccountKey;
}
/** Change output named in a request: output number and its index on the signer's change chain (1). UNTRUSTED hint. */
export interface ChangeHint {
    output: number;
    index: number;
}
export interface OfflineInput {
    satoshis: bigint;
    scriptPubKey: Uint8Array;
    /** Derivation hint 0 = receive chain, 1 = change chain. UNTRUSTED: the signer verifies the key hash. */
    chain: 0 | 1;
    index: number;
}
export interface OfflineRequest {
    network: Network;
    requestId: Uint8Array;
    deviceId: Uint8Array;
    tx: Tx;
    inputs: OfflineInput[];
    /** Only in requests for account pairings (wire type 5): which outputs are change, and at which change index. */
    changeHints?: ChangeHint[];
}
export interface OfflineResponse {
    network: Network;
    requestId: Uint8Array;
    deviceId: Uint8Array;
    /** Displayed txid (big-endian hex) of the signed transaction, to be recomputed by the wallet. */
    txid: string;
    scriptSigs: Uint8Array[];
}
export type DecodedMessage = {
    type: typeof TYPE_ADDRESS_SET;
    set: AddressSet;
} | {
    type: typeof TYPE_REQUEST;
    request: OfflineRequest;
} | {
    type: typeof TYPE_RESPONSE;
    response: OfflineResponse;
} | {
    type: typeof TYPE_ACCOUNT_KEY;
    account: AccountKey;
};
export declare function computeDeviceId(network: Network, firstReceivePkh: Uint8Array): Uint8Array;
export declare function encodeAddressSet(s: AddressSet): Uint8Array;
export declare function encodeAccountKey(a: AccountKey): Uint8Array;
export declare function encodeRequest(r: OfflineRequest): Uint8Array;
export declare function encodeResponse(r: OfflineResponse): Uint8Array;
/** Strict decoder. Anything unexpected is a KsError; nothing else can come out. */
export declare function decodeMessage(raw: unknown): DecodedMessage;
