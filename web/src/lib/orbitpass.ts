import { Buffer } from "buffer";
import { contract, rpc, scValToNative } from "@stellar/stellar-sdk";
import { CONTRACT_ID, NETWORK_PASSPHRASE, RPC_URL, USDC_ID } from "./config";

type Tx<T> = Promise<contract.AssembledTransaction<T>>;
type R<T> = contract.Result<T>;

export type OrbitEvent = {
  organizer: string;
  name: string;
  price: bigint;
  capacity: number;
  sold: number;
  starts_at: bigint;
  active: boolean;
};

export type Ticket = {
  event_id: number;
  owner: string;
  face_price: bigint;
  status: number;
  resale_ask: bigint | undefined;
};

export const TicketStatus = { Valid: 0, Used: 1 } as const;

interface OrbitPassMethods {
  create_event(a: { organizer: string; name: string; price: bigint; capacity: number; starts_at: bigint }): Tx<R<number>>;
  buy(a: { buyer: string; event_id: number }): Tx<R<bigint>>;
  check_in(a: { organizer: string; ticket_id: bigint }): Tx<R<void>>;
  check_in_signed(a: { organizer: string; ticket_id: bigint; issued_at: bigint; signature: Buffer }): Tx<R<void>>;
  set_gate_key(a: { owner: string; ticket_id: bigint; key: Buffer }): Tx<R<void>>;
  get_gate_key(a: { ticket_id: bigint }): Tx<Buffer | undefined>;
  set_sales_open(a: { organizer: string; event_id: number; open: boolean }): Tx<R<void>>;
  update_event(a: { organizer: string; event_id: number; name: string; capacity: number; starts_at: bigint }): Tx<R<void>>;
  list_resale(a: { owner: string; ticket_id: bigint; ask: bigint }): Tx<R<void>>;
  cancel_resale(a: { owner: string; ticket_id: bigint }): Tx<R<void>>;
  buy_resale(a: { buyer: string; ticket_id: bigint }): Tx<R<void>>;
  get_event(a: { event_id: number }): Tx<R<OrbitEvent>>;
  get_ticket(a: { ticket_id: bigint }): Tx<R<Ticket>>;
  event_count(): Tx<number>;
  ticket_count(): Tx<bigint>;
}

interface TokenMethods {
  balance(a: { id: string }): Tx<bigint>;
}

export const ERRORS: Record<number, string> = {
  1: "Event not found",
  2: "Ticket not found",
  3: "Sold out",
  4: "This event has already started",
  5: "Sales are closed for this event",
  6: "Only the organiser can check tickets in",
  7: "Only the ticket owner can do that",
  8: "This ticket has already been used",
  9: "Resale price can't be above face value",
  10: "This ticket isn't listed for resale",
  11: "Enter a valid price",
  12: "Capacity must be at least 1",
  13: "This ticket is screenshot-protected. Ask the holder to open their live QR",
  14: "This QR has expired. Ask the holder to show the live one on their phone",
};

const opts = (publicKey?: string): contract.ClientOptions => ({
  contractId: CONTRACT_ID,
  rpcUrl: RPC_URL,
  networkPassphrase: NETWORK_PASSPHRASE,
  publicKey,
});

const clients = new Map<string, Promise<contract.Client & OrbitPassMethods>>();

export function orbitpass(publicKey?: string) {
  const key = publicKey ?? "";
  if (!clients.has(key)) {
    const created = contract.Client.from<OrbitPassMethods>(opts(publicKey));
    created.catch(() => clients.delete(key));
    clients.set(key, created);
  }
  return clients.get(key)!;
}

let usdcClient: Promise<contract.Client & TokenMethods> | undefined;
function usdc() {
  if (!usdcClient) {
    usdcClient = contract.Client.from<TokenMethods>({ ...opts(), contractId: USDC_ID });
    usdcClient.catch(() => (usdcClient = undefined));
  }
  return usdcClient;
}

export const server = new rpc.Server(RPC_URL);

export async function getEvent(eventId: number): Promise<OrbitEvent | null> {
  const tx = await (await orbitpass()).get_event({ event_id: eventId });
  return tx.result.isOk() ? tx.result.unwrap() : null;
}

export async function getTicket(ticketId: bigint): Promise<Ticket | null> {
  const tx = await (await orbitpass()).get_ticket({ ticket_id: ticketId });
  if (!tx.result.isOk()) return null;
  const ticket = tx.result.unwrap();
  // Option::None comes back as null; normalise so "not listed" is always undefined.
  return { ...ticket, resale_ask: ticket.resale_ask ?? undefined };
}

export async function getUsdcBalance(address: string): Promise<bigint> {
  try {
    return (await (await usdc()).balance({ id: address })).result;
  } catch {
    return 0n;
  }
}

export async function listEvents(): Promise<{ id: number; event: OrbitEvent }[]> {
  const count = (await (await orbitpass()).event_count()).result;
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  const events = await Promise.all(ids.map(getEvent));
  return ids.flatMap((id, i) => (events[i] ? [{ id, event: events[i]! }] : []));
}

export async function listTickets(): Promise<{ id: bigint; ticket: Ticket }[]> {
  const count = (await (await orbitpass()).ticket_count()).result;
  const ids = Array.from({ length: Number(count) }, (_, i) => BigInt(i + 1));
  const tickets = await Promise.all(ids.map(getTicket));
  return ids.flatMap((id, i) => (tickets[i] ? [{ id, ticket: tickets[i]! }] : []));
}

export async function returnValue<T>(hash: string): Promise<T | undefined> {
  const res = await server.pollTransaction(hash, { attempts: 20 });
  if (res.status !== rpc.Api.GetTransactionStatus.SUCCESS || !res.returnValue) return undefined;
  const value = scValToNative(res.returnValue);
  // Result<T, Error> comes back as the plain value on success.
  return value as T;
}

export function errorMessage(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const code = text.match(/Error\(Contract, #(\d+)\)/)?.[1];
  if (code && ERRORS[Number(code)]) return ERRORS[Number(code)];
  if (/NotAllowedError|AbortError|cancel/i.test(text)) return "Face ID or fingerprint prompt was cancelled";
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
}

export const ticketQr = (ticketId: bigint | number) => `orbitpass:${CONTRACT_ID}:${ticketId}`;

export type ScannedTicket = { ticketId: bigint; signed?: { issuedAt: bigint; signature: Buffer } };

export function parseTicketQr(value: string): ScannedTicket | null {
  const [scheme, contractId, id, issuedAt, sig] = value.trim().split(":");
  if (scheme !== "orbitpass" || contractId !== CONTRACT_ID || !/^\d+$/.test(id ?? "")) return null;
  const ticketId = BigInt(id);
  if (!issuedAt || !sig) return { ticketId };
  if (!/^\d+$/.test(issuedAt)) return null;
  const signature = Buffer.from(sig.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  return signature.length === 64 ? { ticketId, signed: { issuedAt: BigInt(issuedAt), signature } } : null;
}

export async function getGateKey(ticketId: bigint): Promise<Uint8Array | undefined> {
  const key = (await (await orbitpass()).get_gate_key({ ticket_id: ticketId })).result;
  return key ? new Uint8Array(key) : undefined;
}
