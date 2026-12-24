"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { PasskeyPanel } from "@/components/passkey-panel";
import { getEvent, listTickets, TicketStatus, type OrbitEvent, type Ticket } from "@/lib/orbitpass";
import { formatDate, formatUsdc } from "@/lib/format";
import { EventArt } from "@/components/event-art";
import { Kpis } from "@/components/kpis";

type Row = { id: bigint; ticket: Ticket; event: OrbitEvent | null };

async function fetchMine(owner: string): Promise<Row[]> {
  const mine = (await listTickets()).filter((t) => t.ticket.owner === owner);
  const ids = [...new Set(mine.map((t) => t.ticket.event_id))];
  const events = new Map(await Promise.all(ids.map(async (id) => [id, await getEvent(id)] as const)));
  return mine.map((t) => ({ ...t, event: events.get(t.ticket.event_id) ?? null })).reverse();
}

export default function MyTickets() {
  const { address, status } = useAccount();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    if (!address) return;
    let active = true;
    fetchMine(address).then((r) => active && setRows(r));
    return () => {
      active = false;
    };
  }, [address]);

  if (status !== "ready") {
    return (
      <section className="band">
        <div className="wrap max-w-[480px]">
          <h1 className="font-display text-5xl">My tickets</h1>
          <p className="mb-6 mt-2 text-muted">
            Lost the page or forgot to screenshot? Your tickets are saved to your pass. Sign in to see them.
          </p>
          <PasskeyPanel returning purpose="Use the same Face ID or fingerprint you bought with." />
        </div>
      </section>
    );
  }

  return (
    <section className="band">
      <div className="wrap">
        <h1 className="font-display text-5xl">My tickets</h1>
        <p className="mt-2 text-muted">Tap a ticket to show its QR at the gate.</p>
        {rows && rows.length > 0 && (
          <Kpis
            className="mt-6"
            items={[
              { label: "Tickets", value: `${rows.length}`, note: `for ${new Set(rows.map((r) => r.ticket.event_id)).size} ${new Set(rows.map((r) => r.ticket.event_id)).size === 1 ? "event" : "events"}` },
              { label: "Ready to use", value: `${rows.filter((r) => r.ticket.status === TicketStatus.Valid && r.ticket.resale_ask === undefined).length}` },
              { label: "Used", value: `${rows.filter((r) => r.ticket.status === TicketStatus.Used).length}` },
              { label: "On resale", value: `${rows.filter((r) => r.ticket.resale_ask !== undefined).length}` },
            ]}
          />
        )}

        {rows === null && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="shimmer h-56 rounded-3xl" />
            ))}
          </div>
        )}
        {rows?.length === 0 && (
          <div className="card mt-8 p-8 text-center">
            <p className="font-display text-2xl">No tickets yet</p>
            <p className="mt-1 text-muted">Tickets you buy with this pass show up here.</p>
            <Link href="/discover" className="btn btn-brand mt-5">Find an event</Link>
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows?.map(({ id, ticket, event }) => {
            const used = ticket.status === TicketStatus.Used;
            const listed = ticket.resale_ask !== undefined;
            return (
              <Link key={id.toString()} href={`/t/${id}`} className={`card lift group relative flex flex-col overflow-hidden ${used ? "opacity-70" : ""}`}>
                <div className="relative h-28">
                  <EventArt id={ticket.event_id} name={event?.name ?? "Event"} className="absolute inset-0" />
                  <div className="relative flex items-center justify-between gap-3 p-4">
                    <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur">
                      #{id.toString().padStart(4, "0")}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        used ? "bg-white text-ink" : listed ? "bg-volt text-white" : "bg-brand text-ink"
                      }`}
                    >
                      {used ? "Used" : listed ? "On resale" : "Valid"}
                    </span>
                  </div>
                </div>
                <div className="relative border-t-2 border-dashed border-line" />
                <span aria-hidden className="absolute left-[-10px] top-[102px] size-5 rounded-full bg-bg" />
                <span aria-hidden className="absolute right-[-10px] top-[102px] size-5 rounded-full bg-bg" />
                <div className="flex flex-1 flex-col gap-1 p-5">
                  <p className="font-display text-xl leading-tight">{event?.name ?? "Event"}</p>
                  <div className="mt-auto flex items-end justify-between gap-3">
                    <p className="text-sm text-muted">
                      {event && <span className="block">{formatDate(event.starts_at)}</span>}
                      {event && <span className="block truncate">{event.venue}</span>}
                      {formatUsdc(ticket.face_price)}
                    </p>
                  {!used && (
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-brand transition group-hover:scale-110" aria-hidden>
                      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
                      </svg>
                    </span>
                  )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
