"use client";

import { IndexedDBStorage, SmartAccountKit, type TransactionResult } from "smart-account-kit";
import type { contract } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "./config";

const ACCOUNT_WASM_HASH = "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";
const WEBAUTHN_VERIFIER = "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F";
const NATIVE_XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const RELAYER_URL =
  process.env.NEXT_PUBLIC_RELAYER_URL ?? "https://smart-account-relayer-proxy.sdf-ecosystem.workers.dev";

let kit: SmartAccountKit | undefined;

export function getKit(): SmartAccountKit {
  kit ??= new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: RELAYER_URL,
    storage: new IndexedDBStorage(),
    rpName: "OrbitPass",
  });
  return kit;
}

export async function restoreSession(): Promise<string | null> {
  const result = await getKit().connectWallet();
  return result?.contractId ?? null;
}

export async function signIn(): Promise<string> {
  const result = await getKit().connectWallet({ prompt: true });
  if (!result) throw new Error("No passkey found on this device. Create one instead.");
  return result.contractId;
}

export async function createAccount(name: string): Promise<string> {
  const k = getKit();
  const { contractId, submitResult } = await k.createWallet("OrbitPass", name || "OrbitPass fan", {
    autoSubmit: true,
    autoFund: true,
    nativeTokenContract: NATIVE_XLM,
  });
  if (submitResult && !submitResult.success) throw new Error(submitResult.error.message);
  return contractId;
}

export async function signOut() {
  await getKit().disconnect();
}

export function simulationSource(): string {
  return getKit().deployerPublicKey;
}

export async function submit<T>(tx: contract.AssembledTransaction<T>): Promise<string> {
  const result: TransactionResult = await getKit().signAndSubmit(tx);
  if (!result.success) throw new Error(result.error.message);
  return result.hash;
}
