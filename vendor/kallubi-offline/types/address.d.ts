/**
 * Testnet/regtest only. testnet and regtest share the same Base58 prefixes.
 * Mainnet is deliberately NOT supported in this prototype.
 */
export declare const NETWORKS: readonly ["testnet", "regtest"];
export type Network = (typeof NETWORKS)[number];
export declare function isNetwork(value: unknown): value is Network;
export declare function hash160(data: Uint8Array): Uint8Array;
export declare function addressFromPubKeyHash(pkh: Uint8Array): string;
/** Returns the testnet address for a P2PKH script, or null for any other script. */
export declare function addressFromScript(script: Uint8Array): string | null;
export declare function scriptFromAddress(address: string): Uint8Array;
/** Encodes a 32-byte secret as a compressed testnet WIF. Only used for generated test keys. */
export declare function wifEncodeTest(secret: Uint8Array): string;
/**
 * Decodes a compressed testnet WIF. Mainnet-prefixed keys are refused with a loud message.
 * Error messages never echo the input.
 */
export declare function wifDecodeTest(wif: string): Uint8Array;
