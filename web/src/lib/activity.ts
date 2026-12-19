import { scValToNative } from "@stellar/stellar-sdk";
import { CONTRACT_ID } from "./config";
import { server } from "./orbitpass";

export type Activity = {
  id: string;
  kind: "event_created" | "bought" | "checked_in" | "listed" | "resold";
  eventId?: number;
  ticketId?: bigint;
  amount?: bigint;
  who?: string;
  txHash: string;
  at: string;
};

const LOOKBACK_LEDGERS = 100_000;

export async function fetchActivity(): Promise<Activity[]> {
  const { sequence } = await server.getLatestLedger();
  const res = await server.getEvents({
    startLedger: Math.max(1, sequence - LOOKBACK_LEDGERS),
    filters: [{ type: "contract", contractIds: [CONTRACT_ID] }],
    limit: 200,
  });

  return res.events
    .map((e): Activity | null => {
      const [name, key] = e.topic.map((t) => scValToNative(t));
      const data = (scValToNative(e.value) ?? {}) as Record<string, unknown>;
      const base = { id: e.id, txHash: e.txHash, at: e.ledgerClosedAt };
      switch (name) {
        case "event_created":
          return { ...base, kind: name, eventId: Number(key), who: data.organizer as string };
        case "bought":
          return { ...base, kind: name, eventId: Number(key), ticketId: data.ticket_id as bigint, who: data.buyer as string };
        case "checked_in":
          return { ...base, kind: name, eventId: Number(key), ticketId: data.ticket_id as bigint };
        case "listed":
          return { ...base, kind: name, ticketId: key as bigint, amount: data.ask as bigint };
        case "resold":
          return { ...base, kind: name, ticketId: key as bigint, amount: data.price as bigint, who: data.to as string };
        default:
          return null;
      }
    })
    .filter((a): a is Activity => a !== null)
    .reverse();
}

export function eventOf(activity: Activity, ticketEvents: Map<bigint, number>): number | undefined {
  return activity.eventId ?? (activity.ticketId !== undefined ? ticketEvents.get(activity.ticketId) : undefined);
}

export function ticketEventMap(activities: Activity[]): Map<bigint, number> {
  const map = new Map<bigint, number>();
  for (const a of activities) if (a.kind === "bought" && a.ticketId !== undefined && a.eventId) map.set(a.ticketId, a.eventId);
  return map;
}
