"use client";

import Link from "next/link";
import { useOrganiser } from "@/components/organiser-data";
import { OrganiserOnly } from "@/components/organiser-only";
import { DeleteAccount } from "@/components/delete-account";
import { ActivityFeed } from "@/components/activity-feed";
import { Naira } from "@/components/naira";
import { EventArt } from "@/components/event-art";
import { formatDate, formatUsdc } from "@/lib/format";

export default function OverviewPage() {
  return (
    <OrganiserOnly>
      <Overview />
    </OrganiserOnly>
  );
}

function Overview() {
  const { events } = useOrganiser();
  const list = events ?? [];

  const revenue = list.reduce((sum, e) => sum + e.event.price * BigInt(e.event.sold), 0n);
  const sold = list.reduce((sum, e) => sum + e.event.sold, 0);
  const capacity = list.reduce((sum, e) => sum + e.event.capacity, 0);
  const checkedIn = list.reduce((sum, e) => sum + e.checkedIn, 0);
  const listed = list.reduce((sum, e) => sum + e.listed, 0);
  const onSale = list.filter((e) => e.event.active).length;

  return (
    <section className="band">
      <div className="wrap flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Overview</h1>
            <p className="mt-1 text-muted">Every number here is read live from the OrbitPass contract on Stellar.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard/events#new" className="btn btn-brand">New event</Link>
            <Link href="/dashboard/scan" className="btn btn-ink">Open scanner</Link>
          </div>
        </div>

        {events === null ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="shimmer h-32 rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Revenue" value={formatUsdc(revenue)} note={<Naira units={revenue} />} tone="bg-ink text-bg" />
            <Tile label="Tickets sold" value={`${sold}`} note={capacity ? `of ${capacity} across ${list.length} events` : "No events yet"} tone="bg-brand-soft" />
            <Tile label="Checked in" value={`${checkedIn}`} note={sold ? `${Math.round((checkedIn / sold) * 100)}% of tickets sold` : "Scan tickets at the gate"} tone="bg-surface" />
            <Tile label="On resale" value={`${listed}`} note="Capped at face value" tone="bg-surface" />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Your events</h2>
              {list.length > 0 && (
                <Link href="/dashboard/events" className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline">
                  All events
                </Link>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">{events ? `${onSale} on sale now` : "Loading…"}</p>

            {events?.length === 0 && (
              <div className="mt-5 rounded-2xl bg-surface p-6 text-center">
                <p className="font-display text-xl">No events yet</p>
                <p className="mt-1 text-sm text-muted">Create one, share the link on WhatsApp, and sales show up here.</p>
                <Link href="/dashboard/events#new" className="btn btn-ink mt-4">Create your first event</Link>
              </div>
            )}

            <ul className="mt-3 divide-y divide-line">
              {list.slice(0, 4).map(({ id, event }) => {
                const pct = Math.round((event.sold / event.capacity) * 100);
                return (
                  <li key={id}>
                    <Link href={`/dashboard/events/${id}`} className="flex items-center gap-4 py-3.5 hover:opacity-80">
                      <EventArt id={id} name={event.name} showInitials={false} className="size-12 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{event.name}</p>
                        <p className="truncate text-xs text-muted">
                          {formatDate(event.starts_at)} · {event.active ? "On sale" : "Paused"}
                        </p>
                        <div className="mt-2 h-1.5 rounded-full bg-line">
                          <div className="h-1.5 rounded-full bg-brand-deep" style={{ width: `${Math.max(pct, 2)}%` }} />
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-bold">
                        {event.sold}/{event.capacity}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {list.length > 0 && (
            <ActivityFeed
              eventIds={list.map((e) => e.id)}
              names={new Map(list.map((e) => [e.id, e.event.name]))}
              limit={6}
              title="Latest activity"
              action={
                <Link href="/dashboard/activity" className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline">
                  See all activity
                </Link>
              }
            />
          )}
        </div>

        <DeleteAccount />
      </div>
    </section>
  );
}

function Tile({ label, value, note, tone }: { label: string; value: string; note: React.ReactNode; tone: string }) {
  return (
    <div className={`flex min-h-32 flex-col justify-between gap-3 rounded-3xl p-5 ${tone}`}>
      <p className="text-sm font-semibold opacity-75">{label}</p>
      <div>
        <p className="font-display text-[clamp(22px,2.4vw,28px)] leading-none">{value}</p>
        <p className="mt-1.5 text-xs opacity-75">{note}</p>
      </div>
    </div>
  );
}
