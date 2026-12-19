"use client";

import { useOrganiser } from "@/components/organiser-data";
import { CreateEvent, EventRow } from "./event-parts";

export default function Events() {
  const { events, reload } = useOrganiser();

  return (
    <section className="band">
      <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <CreateEvent onCreated={reload} />
        </div>

        <div>
          <h1 className="font-display text-[clamp(32px,4vw,44px)] leading-[1.05]">Your events</h1>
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
