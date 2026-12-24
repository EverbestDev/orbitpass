"use client";

import { useOrganiser } from "@/components/organiser-data";
import { OrganiserOnly } from "@/components/organiser-only";
import { ActivityFeed } from "@/components/activity-feed";

export default function ActivityPage() {
  return (
    <OrganiserOnly>
      <Activity />
    </OrganiserOnly>
  );
}

function Activity() {
  const { events } = useOrganiser();

  return (
    <section className="band">
      <div className="wrap max-w-[760px]">
        <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Activity</h1>
        <p className="mb-6 mt-1 text-muted">Sales, check-ins and resales across your events, straight from Stellar contract events.</p>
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
