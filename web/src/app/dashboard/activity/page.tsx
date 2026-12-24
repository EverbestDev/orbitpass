"use client";

import { useOrganiser } from "@/components/organiser-data";
import { OrganiserOnly } from "@/components/organiser-only";
import { ActivityFeed } from "@/components/activity-feed";
import { Kpis } from "@/components/kpis";
import { Naira } from "@/components/naira";
import { useActivity } from "@/components/use-activity";
import { formatUsdc } from "@/lib/format";

export default function ActivityPage() {
  return (
    <OrganiserOnly>
      <Activity />
    </OrganiserOnly>
  );
}

function Activity() {
  const { events } = useOrganiser();
  const { items } = useActivity((events ?? []).map((e) => e.id));
  const price = new Map((events ?? []).map((e) => [e.id, e.event.price]));
  const count = (kind: string) => (items ?? []).filter((a) => a.kind === kind).length;
  const earned = (items ?? []).reduce((sum, a) => (a.kind === "bought" ? sum + (price.get(a.eventId!) ?? 0n) : sum), 0n);

  return (
    <section className="band">
      <div className="wrap">
        <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Activity</h1>
        <p className="mb-6 mt-1 text-muted">Sales, check-ins and resales across your events, straight from Stellar contract events.</p>
        <p className="mb-3 text-sm font-semibold">Last 7 days</p>
        <Kpis
          className="mb-6"
          items={
            items && [
              { label: "Earned", value: formatUsdc(earned), note: <Naira units={earned} /> },
              { label: "Tickets bought", value: `${count("bought")}` },
              { label: "Check-ins", value: `${count("checked_in")}` },
              { label: "Resold", value: `${count("resold")}`, note: `${count("listed")} put up for resale` },
            ]
          }
        />
        {events && events.length > 0 && (
          <ActivityFeed
            eventIds={events.map((e) => e.id)}
            names={new Map(events.map((e) => [e.id, e.event.name]))}
            limit={60}
            title="All activity"
          />
        )}
      </div>
    </section>
  );
}
