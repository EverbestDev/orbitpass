"use client";

import { useOrganiser } from "@/components/organiser-data";
import { ActivityFeed } from "@/components/activity-feed";

export default function ActivityPage() {
  const { events } = useOrganiser();

  return (
    <section className="band">
      <div className="wrap max-w-[760px]">
        <h1 className="font-display text-[clamp(32px,4vw,44px)] leading-[1.05]">Activity</h1>
        <p className="mb-6 mt-1 text-muted">Sales, check-ins and resales across your events, straight from Stellar contract events.</p>
        {events === null && <div className="h-48 animate-pulse rounded-3xl bg-surface" />}
        {events?.length === 0 && <p className="text-muted">Create an event first. Its activity shows up here.</p>}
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
