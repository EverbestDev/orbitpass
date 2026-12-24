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

type ChainEvent = Awaited<ReturnType<typeof server.getEvents>>["events"][number];

const PAGE_LIMIT = 40;
let cursor: string | undefined;
let known: Activity[] = [];
let loading: Promise<Activity[]> | null = null;

// The network keeps about a week of history and returns it a slice at a time, so read every slice once and then only what's new.
export function fetchActivity(): Promise<Activity[]> {
  loading ??= readNew().finally(() => {
    loading = null;
  });
  return loading;
}

async function readNew(): Promise<Activity[]> {
  const filters = [{ type: "contract" as const, contractIds: [CONTRACT_ID] }];
  for (let page = 0; page < PAGE_LIMIT; page++) {
    const res = cursor
      ? await server.getEvents({ cursor, filters, limit: 200 })
      : await server.getEvents({ startLedger: (await server.getHealth()).oldestLedger + 50, filters, limit: 200 });
    known = [...toActivities(res.events).reverse(), ...known];
    if (!res.cursor || res.cursor === cursor) break;
    cursor = res.cursor;
    const reached = Number(BigInt(cursor.split("-")[0]) >> 32n);
    if (res.events.length < 200 && reached >= res.latestLedger - 1) break;
  }
  return known;
}

function toActivities(events: ChainEvent[]): Activity[] {
  return events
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
    .filter((a): a is Activity => a !== null);
}

export function eventOf(activity: Activity, ticketEvents: Map<bigint, number>): number | undefined {
  return activity.eventId ?? (activity.ticketId !== undefined ? ticketEvents.get(activity.ticketId) : undefined);
}

export function ticketEventMap(activities: Activity[]): Map<bigint, number> {
  const map = new Map<bigint, number>();
  for (const a of activities) if (a.kind === "bought" && a.ticketId !== undefined && a.eventId) map.set(a.ticketId, a.eventId);
  return map;
}
