"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listEvents, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc } from "@/lib/format";
import { Naira } from "@/components/naira";

type Item = { id: number; event: OrbitEvent };

async function fetchUpcoming(): Promise<Item[]> {
  const now = BigInt(Math.floor(Date.now() / 1000));
  return (await listEvents())
    .filter(({ event }) => event.active && event.starts_at > now && event.sold < event.capacity)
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
        <h1 className="font-display text-[clamp(36px,5vw,52px)] leading-[1.05]">Discover</h1>
        <p className="mt-1 text-muted">Events on sale now. Buy with Face ID or fingerprint, no wallet app needed.</p>

        {failed && <p className="mt-8 text-muted">Couldn&apos;t reach Stellar just now. Try again in a moment.</p>}
        {!failed && items === null && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-3xl bg-surface" />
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
              <Link key={id} href={`/e/${id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5">
                <div className="flex items-center justify-between bg-gradient-to-br from-[#0b0b0c] to-[#1d2a12] px-5 py-4 text-[#b6f04a]">
                  <span className="text-xs font-bold uppercase tracking-[0.2em]">OrbitPass</span>
                  <span className="rounded-full bg-[#b6f04a] px-2.5 py-0.5 text-xs font-bold text-[#0b0b0c]">
                    {left <= 10 ? `Only ${left} left` : `${left} left`}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <p className="font-display text-2xl leading-tight">{event.name}</p>
                  <p className="text-sm text-muted">{formatDate(event.starts_at)}</p>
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
