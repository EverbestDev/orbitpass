"use client";

import type { Activity } from "@/lib/activity";
import { explorerTx } from "@/lib/config";
import { formatUsdc } from "@/lib/format";
import { useActivity } from "./use-activity";

const LABEL: Record<Activity["kind"], (a: Activity) => string> = {
  event_created: () => "Event created",
  bought: (a) => `Ticket #${a.ticketId} sold`,
  checked_in: (a) => `Ticket #${a.ticketId} checked in`,
  listed: (a) => `Ticket #${a.ticketId} listed for ${formatUsdc(a.amount ?? 0n)}`,
  resold: (a) => `Ticket #${a.ticketId} resold for ${formatUsdc(a.amount ?? 0n)}`,
};

const DOT: Record<Activity["kind"], string> = {
  event_created: "bg-volt",
  bought: "bg-brand",
  checked_in: "bg-ink",
  listed: "bg-[#f59e0b]",
  resold: "bg-[#f59e0b]",
};

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

export function ActivityFeed({
  eventIds,
  names,
  limit = 25,
  title = "Live activity",
  action,
}: {
  eventIds: number[];
  names: Map<number, string>;
  limit?: number;
  title?: string;
  action?: React.ReactNode;
}) {
  const { items: all, now } = useActivity(eventIds);
  const items = all && all.slice(0, limit);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">{title}</h2>
        <span className="flex items-center gap-2 text-xs font-semibold text-muted">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-[#7cc81e]" />
          </span>
          From Stellar
        </span>
      </div>
      {action && <div className="mt-1">{action}</div>}

      {items === null && <div className="mt-4 h-24 animate-pulse rounded-2xl bg-surface" />}
      {items?.length === 0 && <p className="mt-4 text-sm text-muted">Sales, check-ins and resales will appear here as they happen.</p>}

      <ul className="mt-3 divide-y divide-line">
        {items?.map((a) => {
          const eventId = a.eventId;
          return (
            <li key={a.id} className="flex items-center gap-3 py-3">
              <span className={`size-2.5 shrink-0 rounded-full ${DOT[a.kind]}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{LABEL[a.kind](a)}</p>
                <p className="truncate text-xs text-muted">
                  {eventId ? names.get(eventId) : ""} {eventId ? "· " : ""}
                  {ago(a.at, now)}
                </p>
              </div>
              <a href={explorerTx(a.txHash)} className="shrink-0 text-xs font-semibold text-brand-text underline-offset-2 hover:underline">
                View tx
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
