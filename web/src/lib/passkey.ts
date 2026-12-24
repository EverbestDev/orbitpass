"use client";

import { IndexedDBStorage, SmartAccountKit, type TransactionResult } from "smart-account-kit";
import type { contract } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "./config";
import { nameFromHandle, nameFromNickname, savedName, saveName } from "./pass-name";

const ACCOUNT_WASM_HASH = "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";
const WEBAUTHN_VERIFIER = "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F";

let kit: SmartAccountKit | undefined;

export function getKit(): SmartAccountKit {
  kit ??= new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: process.env.NEXT_PUBLIC_RELAYER_URL ?? `${window.location.origin}/api/relay`,
    // Our route falls back to chain data when the hosted Mercury indexer is down.
    indexerUrl: `${window.location.origin}/api/indexer`,
    storage: new IndexedDBStorage(),
    rpName: "OrbitPass",
  });
  return kit;
}

// Runs a kit call and reports each passkey the browser returns, since the kit has no callback for it.
async function watchPasskey<T>(run: () => Promise<T>, onPasskey: (name: string | null) => void): Promise<T> {
  const creds = navigator.credentials;
  const original = creds.get;
  creds.get = async (...args: Parameters<CredentialsContainer["get"]>) => {
    const credential = await original.apply(creds, args);
    const response = (credential as PublicKeyCredential | null)?.response as AuthenticatorAssertionResponse | undefined;
    onPasskey(nameFromHandle(response?.userHandle));
    return credential;
  };
  try {
    return await run();
  } finally {
    creds.get = original;
  }
}

export async function passName(address: string): Promise<string | null> {
  const saved = savedName(address);
  if (saved) return saved;
  const own = (await getKit().credentials.getAll()).find((c) => c.contractId === address);
  const name = nameFromNickname(own?.nickname);
  if (name) saveName(address, name);
  return name;
}

export async function restoreSession(): Promise<string | null> {
  const result = await getKit().connectWallet();
  return result?.contractId ?? null;
}

export async function signIn(): Promise<string> {
  let name: string | null = null;
  const result = await watchPasskey(
    () => getKit().connectWallet({ prompt: true }),
    (n) => (name = n ?? name),
  );
  if (!result) throw new Error("No passkey found on this device. Create one instead.");
  if (name) saveName(result.contractId, name);
  return result.contractId;
}

export async function createAccount(name: string): Promise<string> {
  const k = getKit();
  const { contractId, submitResult } = await k.createWallet("OrbitPass", name, {
    autoSubmit: true,
  });
  if (submitResult && !submitResult.success) throw new Error(submitResult.error.message);
  saveName(contractId, name);
  return contractId;
}

export async function signOut() {
  await getKit().disconnect();
}

export function simulationSource(): string {
  return getKit().deployerPublicKey;
}

export async function submit<T>(tx: contract.AssembledTransaction<T>, onSigned?: () => void): Promise<string> {
  const result: TransactionResult = await watchPasskey(
    () => getKit().signAndSubmit(tx),
    (name) => {
      const address = getKit().contractId;
      if (name && address) saveName(address, name);
      onSigned?.();
    },
  );
  if (!result.success) throw new Error(result.error.message);
  return result.hash;
}
