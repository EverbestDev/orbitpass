"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { PasskeyPanel } from "@/components/passkey-panel";
import { getEvent, listTickets, TicketStatus, type OrbitEvent, type Ticket } from "@/lib/orbitpass";
import { formatDate, formatUsdc } from "@/lib/format";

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

        {rows === null && <div className="mt-8 h-32 animate-pulse rounded-3xl bg-surface" />}
        {rows?.length === 0 && (
          <div className="card mt-8 p-8 text-center">
            <p className="font-display text-2xl">No tickets yet</p>
            <p className="mt-1 text-muted">Tickets you buy with this pass show up here.</p>
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows?.map(({ id, ticket, event }) => {
            const used = ticket.status === TicketStatus.Used;
            const listed = ticket.resale_ask !== undefined;
            return (
              <Link key={id.toString()} href={`/t/${id}`} className="card flex flex-col gap-3 p-5 transition hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">Ticket #{id.toString().padStart(4, "0")}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      used ? "bg-ink text-bg" : listed ? "bg-volt text-white" : "bg-brand text-ink"
                    }`}
                  >
                    {used ? "Used" : listed ? "On resale" : "Valid"}
                  </span>
                </div>
                <p className="font-display text-2xl leading-tight">{event?.name ?? "Event"}</p>
                <p className="text-sm text-muted">
                  {event ? formatDate(event.starts_at) : ""} · {formatUsdc(ticket.face_price)}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
