"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon, PasskeyPanel } from "@/components/passkey-panel";
import { errorMessage, getEvent, listTickets, orbitpass, returnValue, TicketStatus, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc, shortAddress } from "@/lib/format";
import { nairaFromUnits, useNgnRate } from "@/components/naira";

type Listing = { id: bigint; ask: bigint; owner: string };

export function EventView({ eventId }: { eventId: number }) {
  const router = useRouter();
  const { address, status, balance, refreshBalance, signOut } = useAccount();
  const rate = useNgnRate();
  const [event, setEvent] = useState<OrbitEvent | null | undefined>(undefined);
  const [listings, setListings] = useState<Listing[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [now] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    Promise.all([getEvent(eventId), listTickets()]).then(([ev, tickets]) => {
      if (!active) return;
      setEvent(ev);
      setListings(
        tickets
          .filter((t) => t.ticket.event_id === eventId && t.ticket.resale_ask !== undefined && t.ticket.status === TicketStatus.Valid)
          .map((t) => ({ id: t.id, ask: t.ticket.resale_ask!, owner: t.ticket.owner })),
      );
    });
    return () => {
      active = false;
    };
  }, [eventId]);

  async function act(label: string, build: (client: Awaited<ReturnType<typeof orbitpass>>) => Promise<string | bigint>) {
    setBusy(label);
    setError(null);
    try {
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const ticketId = await build(client);
      await refreshBalance();
      router.push(`/t/${ticketId}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  // Testnet only: quietly add free test USDC so fans never see a top-up step.
  async function ensureFunds(amount: bigint) {
    if (balance !== null && balance >= amount) return;
    const res = await fetch("/api/faucet", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ to: address }),
    });
    if (!res.ok && res.status !== 429) throw new Error((await res.json()).error ?? "Couldn't add test money");
  }

  const buy = () =>
    act("buy", async (client) => {
      await ensureFunds(event!.price);
      const tx = await client.buy({ buyer: address!, event_id: eventId });
      const hash = await (await import("@/lib/passkey")).submit(tx);
      return (await returnValue<bigint>(hash)) ?? 0n;
    });

  const buyResale = (l: Listing) =>
    act(`resale-${l.id}`, async (client) => {
      await ensureFunds(l.ask);
      const tx = await client.buy_resale({ buyer: address!, ticket_id: l.id });
      await (await import("@/lib/passkey")).submit(tx);
      return l.id;
    });

  if (event === undefined) return <Skeleton />;
  if (event === null) return <NotFound />;

  const left = event.capacity - event.sold;
  const started = Number(event.starts_at) * 1000 <= now;
  const soldPct = Math.round((event.sold / event.capacity) * 100);
  const naira = rate ? nairaFromUnits(event.price, rate) : null;

  return (
    <>
      <section className="band bg-cream border-b border-line">
        <div className="wrap grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-brand px-3 py-1 text-sm font-semibold text-ink">
              {started ? "Event started" : left > 0 ? `${left} tickets left` : "Sold out"}
            </p>
            <h1 className="font-display text-[clamp(34px,6vw,64px)] leading-[1.05] break-words">{event.name}</h1>
            <p className="mt-4 text-lg text-muted">{formatDate(event.starts_at)}</p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-sm text-muted">Ticket price</p>
            <p className="font-display text-6xl text-ink">{naira ?? formatUsdc(event.price)}</p>
            <p className="text-sm text-muted">
              {naira ? `${formatUsdc(event.price)} USDC · ` : ""}no extra fees
            </p>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <div className="flex flex-col gap-8">
            <div>
              <div className="mb-2 flex justify-between text-sm font-semibold">
                <span>{event.sold} sold</span>
                <span>{event.capacity} capacity</span>
              </div>
              <div className="h-4 rounded-full bg-line">
                <div className="h-4 rounded-full bg-brand" style={{ width: `${Math.max(soldPct, 2)}%` }} />
              </div>
            </div>

            <ul className="grid gap-4 sm:grid-cols-3">
              {[
                ["No wallet app", "A passkey on your phone is all you need."],
                ["No fake tickets", "Each ticket is checked against the contract at the gate."],
                ["Fair resale", "Can't make it? Resell at face value or less."],
              ].map(([t, b]) => (
                <li key={t} className="rounded-3xl bg-surface p-5">
                  <p className="font-bold">{t}</p>
                  <p className="mt-1 text-sm text-muted">{b}</p>
                </li>
              ))}
            </ul>

            {listings.length > 0 && (
              <div>
                <h2 className="font-display text-3xl">Resale tickets</h2>
                <p className="text-sm text-muted">Capped at face value by the contract.</p>
                <div className="mt-4 flex flex-col gap-3">
                  {listings.map((l) => (
                    <div key={l.id.toString()} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4">
                      <div>
                        <p className="font-bold">Ticket #{l.id.toString()} · {formatUsdc(l.ask)}</p>
                        <p className="text-sm text-muted">From {shortAddress(l.owner)}</p>
                      </div>
                      {status === "ready" && l.owner !== address && (
                        <button className="btn btn-ink !min-h-[44px] text-sm" disabled={!!busy || started} onClick={() => buyResale(l)}>
                          {busy === `resale-${l.id}` ? "Confirm…" : "Buy resale"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="order-first flex flex-col gap-4 lg:order-none">
            {status !== "ready" ? (
              <PasskeyPanel purpose="Create a pass to buy this ticket. Takes about 10 seconds." />
            ) : (
              <div className="flex flex-col gap-4 card p-5 sm:p-6">
                <div>
                  <p className="font-display text-2xl">Get your ticket</p>
                  <p className="text-sm text-muted">One tap, then confirm with Face ID or fingerprint.</p>
                </div>
                <button className="btn btn-brand !min-h-[56px] text-lg" disabled={!!busy || started || left <= 0} onClick={buy}>
                  <FingerprintIcon className="size-6" />
                  {busy === "buy" ? "Confirm on your phone…" : `Get ticket · ${naira ?? formatUsdc(event.price)}`}
                </button>
                {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
                <p className="text-xs text-muted">
                  Test mode: free test money is added for you automatically.{" "}
                  <button className="underline underline-offset-2 hover:text-ink" onClick={signOut}>
                    Not you? Sign out
                  </button>
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}

export function Skeleton() {
  return (
    <section className="band">
      <div className="wrap flex flex-col gap-4">
        <div className="h-24 w-2/3 animate-pulse rounded-3xl bg-surface" />
        <div className="h-64 animate-pulse rounded-3xl bg-surface" />
      </div>
    </section>
  );
}

function NotFound() {
  return (
    <section className="band">
      <div className="wrap">
        <h1 className="font-display text-5xl">Event not found</h1>
        <p className="mt-3 text-muted">This link may be wrong, or the event hasn&apos;t been created yet.</p>
        <Link href="/dashboard/events#new" className="btn btn-ink mt-6">Create an event</Link>
      </div>
    </section>
  );
}
