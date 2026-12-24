"use client";

import { IndexedDBStorage, RelayerClient, SmartAccountKit, type TransactionResult } from "smart-account-kit";
import type { contract } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "./config";
import { UserError } from "./errors";
import { forgetName, nameFromHandle, nameFromNickname, savedName, saveName } from "./pass-name";

const ACCOUNT_WASM_HASH = "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";
const WEBAUTHN_VERIFIER = "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F";

const storage = new IndexedDBStorage();
let kit: SmartAccountKit | undefined;
let pendingCover: string | null = null;

const relayerUrl = () => process.env.NEXT_PUBLIC_RELAYER_URL ?? `${window.location.origin}/api/relay`;

// Same request as the kit's relayer client, plus the event picture.
class CoverRelayer extends RelayerClient {
  async send(func: string, auth: string[]) {
    const res = await fetch(relayerUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ func, auth, cover: pendingCover }),
    });
    const body = await res.json().catch(() => null);
    return { success: !!body?.success, hash: body?.data?.hash, status: body?.data?.status, error: body?.error ?? "Couldn't reach OrbitPass" };
  }
}

export function getKit(): SmartAccountKit {
  kit ??= new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: relayerUrl(),
    // Our route falls back to chain data when the hosted Mercury indexer is down.
    indexerUrl: `${window.location.origin}/api/indexer`,
    storage,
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
  if (!result) throw new UserError("We couldn't find a pass on this device. Create a new one instead.");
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

// The Stellar account can't be erased, so this removes every way back into it from this device.
export async function deleteAccount(address: string) {
  const own = await storage.getByContract(address);
  const passkeys = window.PublicKeyCredential as unknown as
    | { signalUnknownCredential?: (o: { rpId: string; credentialId: string }) => Promise<void> }
    | undefined;
  for (const { credentialId } of own) {
    await passkeys?.signalUnknownCredential?.({ rpId: window.location.hostname, credentialId }).catch(() => {});
    await storage.delete(credentialId);
  }
  forgetName(address);
  await getKit().disconnect();
}

export function simulationSource(): string {
  return getKit().deployerPublicKey;
}

export async function submitWithCover<T>(tx: contract.AssembledTransaction<T>, cover: string | null, onSigned?: () => void): Promise<string> {
  if (!cover) return submit(tx, onSigned);
  const k = getKit() as { relayer: RelayerClient | null };
  const original = k.relayer;
  pendingCover = cover.slice(cover.indexOf(",") + 1);
  k.relayer = new CoverRelayer(relayerUrl());
  try {
    return await submit(tx, onSigned);
  } finally {
    k.relayer = original;
    pendingCover = null;
  }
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
