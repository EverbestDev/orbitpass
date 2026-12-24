"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listEvents, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc } from "@/lib/format";
import { Naira } from "@/components/naira";
import { EventArt } from "@/components/event-art";

type Item = { id: number; event: OrbitEvent };

// Leftover test event whose passkey is gone, so its sales can't be paused.
const HIDDEN = new Set([5]);

async function fetchUpcoming(): Promise<Item[]> {
  const now = BigInt(Math.floor(Date.now() / 1000));
  return (await listEvents())
    .filter(({ id, event }) => !HIDDEN.has(id) && event.active && event.starts_at > now && event.sold < event.capacity)
    .sort((a, b) => Number(a.event.starts_at - b.event.starts_at));
}

export default function Discover() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchUpcoming()
      .then((r) => active && setItems(r))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="band">
      <div className="wrap">
        <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Discover</h1>
        <p className="mt-1 text-muted">Events on sale now. Buy with Face ID or fingerprint, no wallet app needed.</p>

        {failed && <p className="mt-8 text-muted">We couldn&apos;t load events. Check your internet and try again.</p>}
        {!failed && items === null && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="shimmer h-72 rounded-3xl" />
            ))}
          </div>
        )}
        {items?.length === 0 && (
          <div className="card mt-8 p-8 text-center">
            <p className="font-display text-2xl">Nothing on sale right now</p>
            <p className="mt-1 text-muted">Organisers share their event links on WhatsApp. Running an event yourself?</p>
            <Link href="/dashboard/events#new" className="btn btn-ink mt-5">Create an event</Link>
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items?.map(({ id, event }) => {
            const left = event.capacity - event.sold;
            return (
              <Link key={id} href={`/e/${id}`} className="card lift group flex flex-col overflow-hidden">
                <div className="relative h-36">
                  <EventArt id={id} name={event.name} className="absolute inset-0 transition duration-500 group-hover:scale-105" />
                  <span className="absolute left-4 top-4 rounded-full bg-black/40 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.15em] text-white backdrop-blur">
                    OrbitPass
                  </span>
                  <span className={`absolute right-4 top-4 rounded-full px-2.5 py-0.5 text-xs font-bold ${left <= 10 ? "bg-[#ff8a3d] text-ink" : "bg-brand text-ink"}`}>
                    {left <= 10 ? `Only ${left} left` : `${left} left`}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <p className="font-display text-2xl leading-tight">{event.name}</p>
                  <p className="text-sm text-muted">
                    {formatDate(event.starts_at)}
                    <span className="block truncate">{event.venue}</span>
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                    <div>
                      <Naira units={event.price} className="font-display text-xl" />
                      <p className="text-xs text-muted">{formatUsdc(event.price)} USDC</p>
                    </div>
                    <span className="btn btn-brand !min-h-[40px] text-sm">Get ticket</span>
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
