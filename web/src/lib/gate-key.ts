"use client";

const DB = "orbitpass-gate";
const STORE = "keys";
const ID = "device";
const PREFIX = new TextEncoder().encode("orbitpass-gate:");

type DeviceKey = { privateKey: CryptoKey; publicKey: Uint8Array };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readStored(): Promise<DeviceKey | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(ID);
    req.onsuccess = () => resolve(req.result as DeviceKey | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function store(key: DeviceKey) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(key, ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function gateKeySupported(): boolean {
  return typeof window !== "undefined" && !!window.crypto?.subtle && "indexedDB" in window;
}

// The private key is non-extractable and never leaves this device.
export async function deviceKey(): Promise<DeviceKey> {
  const existing = await readStored();
  if (existing) return existing;
  const pair = (await crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"])) as CryptoKeyPair;
  const publicKey = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const key = { privateKey: pair.privateKey, publicKey };
  await store(key);
  return key;
}

function message(ticketId: bigint, issuedAt: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(PREFIX.length + 16));
  out.set(PREFIX);
  const view = new DataView(out.buffer);
  view.setBigUint64(PREFIX.length, ticketId);
  view.setBigUint64(PREFIX.length + 8, BigInt(issuedAt));
  return out;
}

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function signedGateCode(contractId: string, ticketId: bigint): Promise<string> {
  const { privateKey } = await deviceKey();
  const issuedAt = Math.floor(Date.now() / 1000);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, privateKey, message(ticketId, issuedAt)));
  return `orbitpass:${contractId}:${ticketId}:${issuedAt}:${b64url(sig)}`;
}

export function sameKey(a: Uint8Array | undefined, b: Uint8Array | undefined): boolean {
  return !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);
}
