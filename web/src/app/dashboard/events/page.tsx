"use client";

import Link from "next/link";
import { CalendarIcon } from "@/components/icons";
import { useOrganiser } from "@/components/organiser-data";
import { Kpis } from "@/components/kpis";
import { Naira } from "@/components/naira";
import { formatUsdc } from "@/lib/format";
import { EventRow } from "./event-parts";

export default function Events() {
  const { events, reload } = useOrganiser();
  const list = events ?? [];
  const sold = list.reduce((sum, e) => sum + e.event.sold, 0);
  const left = list.filter((e) => e.event.active).reduce((sum, e) => sum + e.event.capacity - e.event.sold, 0);
  const earned = list.reduce((sum, e) => sum + e.event.price * BigInt(e.event.sold), 0n);
  const best = [...list].sort((a, b) => b.event.sold - a.event.sold)[0];

  return (
    <section className="band">
      <div className="wrap flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">My events</h1>
            <p className="mt-2 text-sm text-muted">Share links, track sales and make changes.</p>
          </div>
          {list.length > 0 && <Link href="/dashboard/events/new" className="btn btn-brand">New event</Link>}
        </div>

        {events === null && <div className="shimmer h-40 rounded-3xl" />}

        {events?.length === 0 && (
          <div className="flex flex-col items-center rounded-3xl bg-surface px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-ink p-4 text-brand"><CalendarIcon /></span>
            <p className="mt-5 font-display text-2xl">Create your first event</p>
            <p className="mt-2 max-w-[24rem] text-sm text-muted">Add a name, venue and price. You&apos;ll get a link to share on WhatsApp, and sales show up here.</p>
            <Link href="/dashboard/events/new" className="btn btn-brand mt-6">Create an event</Link>
          </div>
        )}

        {list.length > 0 && (
          <>
            <Kpis
              items={[
                { label: "Earned", value: formatUsdc(earned), note: <Naira units={earned} /> },
                { label: "Tickets bought", value: `${sold}`, note: best.event.sold > 0 ? `Most from ${best.event.name}` : "Share your link to get the first" },
                { label: "Tickets left", value: `${left}`, note: "On events still on sale" },
                { label: "On sale", value: `${list.filter((e) => e.event.active).length}`, note: `of ${list.length} ${list.length === 1 ? "event" : "events"}` },
              ]}
            />
            <div className="flex flex-col gap-4">
              {list.map((r) => <EventRow key={r.id} row={r} onChanged={reload} manage />)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
