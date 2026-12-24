"use client";

import { useOrganiser } from "@/components/organiser-data";
import { Kpis } from "@/components/kpis";
import { Naira } from "@/components/naira";
import { formatUsdc } from "@/lib/format";
import { CreateEvent, EventRow } from "./event-parts";

export default function Events() {
  const { events, reload } = useOrganiser();
  const list = events ?? [];
  const sold = list.reduce((sum, e) => sum + e.event.sold, 0);
  const left = list.filter((e) => e.event.active).reduce((sum, e) => sum + e.event.capacity - e.event.sold, 0);
  const earned = list.reduce((sum, e) => sum + e.event.price * BigInt(e.event.sold), 0n);
  const best = [...list].sort((a, b) => b.event.sold - a.event.sold)[0];

  return (
    <section className="band">
      {list.length > 0 && (
        <div className="wrap mb-8">
          <Kpis
            items={[
              { label: "Earned", value: formatUsdc(earned), note: <Naira units={earned} /> },
              { label: "Tickets bought", value: `${sold}`, note: best.event.sold > 0 ? `Most from ${best.event.name}` : "Share your link to get the first" },
              { label: "Tickets left", value: `${left}`, note: "On events still on sale" },
              { label: "On sale", value: `${list.filter((e) => e.event.active).length}`, note: `of ${list.length} ${list.length === 1 ? "event" : "events"}` },
            ]}
          />
        </div>
      )}
      <div className="wrap grid gap-10 min-[1160px]:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div className="min-[1160px]:sticky min-[1160px]:top-6 min-[1160px]:self-start">
          <CreateEvent onCreated={reload} />
        </div>

        <div>
          <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Your events</h1>
          {events === null && <div className="mt-4 h-32 animate-pulse rounded-3xl bg-surface" />}
          {events?.length === 0 && <p className="mt-3 text-muted">No events yet. Create your first one and share the link.</p>}
          <div className="mt-4 flex flex-col gap-4">
            {events?.map((r) => <EventRow key={r.id} row={r} onChanged={reload} manage />)}
          </div>
        </div>
      </div>
    </section>
  );
}
