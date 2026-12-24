"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listEvents, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc } from "@/lib/format";
import { Naira } from "@/components/naira";
import { EventArt } from "@/components/event-art";
import { ShareBit } from "@/components/product-bits";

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
        <h1 className="font-display text-[clamp(28px,3.4vw,38px)] leading-[1.08]">Discover</h1>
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
          <div className="card mt-8 grid items-center gap-8 overflow-hidden md:grid-cols-2">
            <div className="p-6 sm:p-10">
              <h2 className="font-display text-3xl">Be the first on sale</h2>
              <p className="mt-2 max-w-[44ch] text-muted">There are no events right now. Create yours in a minute and share the link on WhatsApp.</p>
              <Link href="/dashboard/events/new" className="btn btn-brand mt-6">Create an event</Link>
            </div>
            <div aria-hidden className="grid h-full min-h-[280px] place-items-center bg-surface p-6">
              <ShareBit />
            </div>
          </div>
        )}

        {items && items.length > 0 && <NextUp {...items[0]} />}

        {items && items.length > 1 && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(1).map((item) => (
              <EventCard key={item.id} {...item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Left({ event }: { event: OrbitEvent }) {
  const left = event.capacity - event.sold;
  return (
    <span className={`absolute right-4 top-4 rounded-full px-2.5 py-0.5 text-xs font-bold text-ink ${left <= 10 ? "bg-[#ff8a3d]" : "bg-brand"}`}>
      {left <= 10 ? `Only ${left} left` : `${left} left`}
    </span>
  );
}

function NextUp({ id, event }: Item) {
  return (
    <Link href={`/e/${id}`} className="card lift group mt-8 grid overflow-hidden md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative h-52 overflow-hidden md:h-auto md:min-h-[320px]">
        <EventArt id={id} name={event.name} className="absolute inset-0 transition duration-500 group-hover:scale-105" />
        <Left event={event} />
      </div>
      <div className="flex flex-col p-6 lg:p-8">
        <p className="text-sm font-semibold text-brand-text">Next up</p>
        <h2 className="mt-1 break-words font-display text-[clamp(24px,2.8vw,34px)] leading-[1.08]">{event.name}</h2>
        <p className="mt-3 text-muted">
          {formatDate(event.starts_at)}
          <span className="block">{event.venue}</span>
        </p>
        {event.details && <p className="mt-3 line-clamp-2 text-sm text-muted">{event.details}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
          <div className="flex min-h-[52px] flex-col justify-end">
            <Naira units={event.price} className="font-display text-3xl" />
            <p className="text-xs text-muted">{formatUsdc(event.price)} USDC, no extra fees</p>
          </div>
          <span className="btn btn-brand">Get ticket</span>
        </div>
      </div>
    </Link>
  );
}

function EventCard({ id, event }: Item) {
  return (
    <Link href={`/e/${id}`} className="card lift group flex flex-col overflow-hidden">
      <div className="relative h-40 overflow-hidden">
        <EventArt id={id} name={event.name} className="absolute inset-0 transition duration-500 group-hover:scale-105" />
        <Left event={event} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="break-words font-display text-2xl leading-tight">{event.name}</p>
        <p className="text-sm text-muted">
          {formatDate(event.starts_at)}
          <span className="block truncate">{event.venue}</span>
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div>
            <Naira units={event.price} className="font-display text-xl" />
            <p className="text-xs text-muted">{formatUsdc(event.price)} USDC</p>
          </div>
          <span className="btn btn-ghost !min-h-[40px]">Get ticket</span>
        </div>
      </div>
    </Link>
  );
}
