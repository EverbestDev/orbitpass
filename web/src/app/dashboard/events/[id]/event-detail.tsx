"use client";

import Link from "next/link";
import { useOrganiser } from "@/components/organiser-data";
import { ActivityFeed } from "@/components/activity-feed";
import { TicketStatus } from "@/lib/orbitpass";
import { formatUsdc, shortAddress } from "@/lib/format";
import { explorerContract } from "@/lib/config";
import { EventRow } from "../event-parts";

export function EventDetail({ id }: { id: number }) {
  const { events, tickets, reload } = useOrganiser();
  const row = events?.find((e) => e.id === id);

  if (events === null) {
    return (
      <section className="band">
        <div className="wrap h-96 animate-pulse rounded-3xl bg-surface" />
      </section>
    );
  }

  if (!row) {
    return (
      <section className="band">
        <div className="wrap max-w-[520px] text-center">
          <h1 className="font-display text-4xl">Event not found</h1>
          <p className="mt-2 text-muted">It doesn&apos;t exist, or it was created by a different organiser account.</p>
          <Link href="/dashboard/events" className="btn btn-ink mt-6">Back to your events</Link>
        </div>
      </section>
    );
  }

  const own = tickets.filter((t) => t.ticket.event_id === id).reverse();

  return (
    <section className="band">
      <div className="wrap flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard/events" className="text-sm font-semibold text-muted hover:text-ink">
            ← All events
          </Link>
          <Link href="/dashboard/scan" className="btn btn-ink !min-h-[44px] text-sm">Scan tickets</Link>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <EventRow row={row} onChanged={reload} />

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Tickets</h2>
              <span className="text-sm text-muted">{own.length} issued</span>
            </div>
            {own.length === 0 && <p className="mt-3 text-sm text-muted">No tickets sold yet. Share the link to get the first sale.</p>}
            <ul className="mt-3 max-h-[420px] divide-y divide-line overflow-y-auto">
              {own.map(({ id: ticketId, ticket }) => {
                const used = ticket.status === TicketStatus.Used;
                const listed = ticket.resale_ask !== undefined;
                return (
                  <li key={ticketId.toString()} className="flex items-center gap-3 py-3">
                    <span className="w-16 shrink-0 text-sm font-bold">#{ticketId.toString().padStart(4, "0")}</span>
                    <a href={explorerContract(ticket.owner)} className="min-w-0 flex-1 truncate text-sm text-muted underline-offset-4 hover:underline">
                      {shortAddress(ticket.owner)}
                    </a>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        used ? "bg-ink text-bg" : listed ? "bg-volt text-white" : "bg-brand text-ink"
                      }`}
                    >
                      {used ? "Checked in" : listed ? `Resale ${formatUsdc(ticket.resale_ask!)}` : "Valid"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <ActivityFeed eventIds={[id]} names={new Map([[id, row.event.name]])} limit={15} title="Event activity" />
      </div>
    </section>
  );
}
