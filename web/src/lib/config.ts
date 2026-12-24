export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015";
export const CONTRACT_ID =
  process.env.NEXT_PUBLIC_ORBITPASS_CONTRACT_ID ??
  "CBLYBUF2SYADZHJRLQ27WHXMS2QIWQVZQAIVVW5VBTIXCP4ZANO3PERO";
export const USDC_ID =
  process.env.NEXT_PUBLIC_USDC_CONTRACT_ID ?? "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

export const USDC_DECIMALS = 7;

const EXPLORER = "https://stellar.expert/explorer/testnet";
export const explorerContract = (id: string) => `${EXPLORER}/contract/${id}`;
export const explorerTx = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const explorerAccount = (id: string) => `${EXPLORER}/account/${id}`;
