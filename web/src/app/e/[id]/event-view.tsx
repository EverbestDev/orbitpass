"use client";

import Link from "next/link";
import type { contract } from "@stellar/stellar-sdk";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon, PasskeyPanel } from "@/components/passkey-panel";
import { SignOutButton } from "@/components/sign-out-button";
import { EventArt } from "@/components/event-art";
import { TxSheet, useTx } from "@/components/tx-sheet";
import { PinIcon } from "@/components/icons";
import { errorMessage } from "@/lib/errors";
import { getEvent, listTickets, orbitpass, returnValue, TicketStatus, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc, shortAddress } from "@/lib/format";
import { CONTRACT_ID, explorerContract } from "@/lib/config";
import { nairaFromUnits, useNgnRate } from "@/components/naira";

type Listing = { id: bigint; ask: bigint; owner: string };

const entrySteps = [
  ["Buy with Face ID", "Your passkey creates a Stellar account and pays in USDC. OrbitPass covers the network fee."],
  ["Get a live QR", "Your ticket lives in your account. Its QR changes every 10 seconds and only works on your phone."],
  ["Walk in", "The organiser scans it and the contract checks the signature. Each ticket gets in once."],
];

const mapUrl = (venue: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;

export function EventView({ eventId }: { eventId: number }) {
  const { address, status, balance, refreshBalance } = useAccount();
  const rate = useNgnRate();
  const [event, setEvent] = useState<OrbitEvent | null | undefined>(undefined);
  const [listings, setListings] = useState<Listing[]>([]);
  const { tx, start, step, fail, close } = useTx();
  const [bought, setBought] = useState<{ ticketId: bigint; hash: string } | null>(null);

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

  async function purchase(title: string, amount: bigint, send: (client: Awaited<ReturnType<typeof orbitpass>>) => Promise<{ ticketId?: bigint; tx: contract.AssembledTransaction<unknown> }>) {
    start(title, "Getting your ticket ready");
    setBought(null);
    try {
      await ensureFunds(amount);
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const { ticketId, tx: assembled } = await send(client);
      step("sign");
      const hash = await passkey.submit(assembled, () => step("chain"));
      const id = ticketId ?? (await returnValue<bigint>(hash)) ?? 0n;
      await refreshBalance();
      setBought({ ticketId: id, hash });
      step("done", { hash });
    } catch (err) {
      fail(errorMessage(err));
    }
  }

  const buy = () => purchase("Buying your ticket", event!.price, async (c) => ({ tx: await c.buy({ buyer: address!, event_id: eventId }) }));

  const buyResale = (l: Listing) =>
    purchase("Buying a resale ticket", l.ask, async (c) => ({ ticketId: l.id, tx: await c.buy_resale({ buyer: address!, ticket_id: l.id }) }));

  if (event === undefined) return <Skeleton />;
  if (event === null) return <NotFound />;

  const left = event.capacity - event.sold;
  const started = Number(event.starts_at) * 1000 <= now;
  const soldPct = Math.round((event.sold / event.capacity) * 100);
  const naira = rate ? nairaFromUnits(event.price, rate) : null;
  const badge = started ? "Event started" : left <= 0 ? "Sold out" : !event.active ? "Sales paused" : left <= 20 ? `Only ${left} left` : `${left} tickets left`;
  const canBuy = !started && left > 0 && event.active;

  return (
    <>
      <section className="band !pb-0">
        <div className="wrap">
          <div className="relative overflow-hidden rounded-[32px]">
            <EventArt id={eventId} name={event.name} className="absolute inset-0" />
            <div className="relative flex min-h-[300px] flex-col justify-end gap-3 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-6 text-white sm:min-h-[380px] sm:p-10">
              <span className="rise w-fit rounded-full bg-brand px-3 py-1 text-sm font-bold text-ink">{badge}</span>
              <h1 className="rise max-w-[18ch] font-display text-[clamp(28px,4.6vw,52px)] leading-[1.02] break-words" style={{ "--d": "60ms" } as React.CSSProperties}>
                {event.name}
              </h1>
              <p className="rise flex items-center gap-2 text-lg text-white/85" style={{ "--d": "120ms" } as React.CSSProperties}>
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="4.5" width="18" height="16" rx="3" />
                  <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
                </svg>
                {formatDate(event.starts_at)}
              </p>
              <a
                href={mapUrl(event.venue)}
                target="_blank"
                rel="noreferrer"
                className="rise flex w-fit items-center gap-2 text-lg text-white/85 underline-offset-4 hover:underline"
                style={{ "--d": "160ms" } as React.CSSProperties}
              >
                <span className="size-5 shrink-0">
                  <PinIcon />
                </span>
                {event.venue}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <aside className="order-first flex flex-col gap-4 lg:sticky lg:top-24 lg:order-none lg:col-start-2 lg:row-span-2 lg:self-start">
            <div className="card p-5 sm:p-6">
              <p className="text-sm text-muted">Ticket price</p>
              <div className="flex items-end justify-between gap-3">
                <p className="font-display text-5xl leading-none">{naira ?? formatUsdc(event.price)}</p>
                <p className="pb-1 text-right text-sm text-muted">
                  {naira ? `${formatUsdc(event.price)} USDC` : "USDC"}
                  <br />
                  no extra fees
                </p>
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-xs font-semibold text-muted">
                  <span>{event.sold} sold</span>
                  <span>{event.capacity} capacity</span>
                </div>
                <div className="h-2.5 rounded-full bg-line">
                  <div className="h-2.5 rounded-full bg-brand-deep transition-[width] duration-700" style={{ width: event.sold ? `${Math.max(soldPct, 2)}%` : 0 }} />
                </div>
              </div>
            </div>

            {status !== "ready" ? (
              <PasskeyPanel purpose="Create a pass to buy this ticket. Takes about 10 seconds." />
            ) : (
              <div className="card flex flex-col gap-4 p-5 sm:p-6">
                <div>
                  <p className="font-display text-2xl">Get your ticket</p>
                  <p className="text-sm text-muted">
                    {started ? "Sales closed when this event started." : "One tap, then confirm with Face ID or fingerprint."}
                  </p>
                </div>
                <button className="btn btn-brand !min-h-[56px] text-lg" disabled={!!tx || !canBuy} onClick={buy}>
                  <FingerprintIcon className="size-6" />
                  {canBuy ? `Get ticket · ${naira ?? formatUsdc(event.price)}` : badge}
                </button>
                <div className="text-xs text-muted">
                  Test mode: free test money is added for you automatically.{" "}
                  <SignOutButton className="underline underline-offset-2 hover:text-ink">Not you? Sign out</SignOutButton>
                </div>
              </div>
            )}
          </aside>

          <div className="flex flex-col gap-10">
            {event.details && (
              <div>
                <h2 className="font-display text-3xl">About this event</h2>
                <p className="mt-3 max-w-[65ch] whitespace-pre-line break-words text-muted">{event.details}</p>
              </div>
            )}

            <div>
              <h2 className="font-display text-3xl">How entry works</h2>
              <ol className="mt-5 grid gap-3">
                {entrySteps.map(([t, b], i) => (
                  <li key={t} className="flex gap-4 rounded-3xl bg-surface p-5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-display text-brand">{i + 1}</span>
                    <div>
                      <p className="font-bold">{t}</p>
                      <p className="mt-0.5 text-sm text-muted">{b}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className="font-display text-3xl">Resale tickets</h2>
              <p className="text-sm text-muted">Fans who can&apos;t make it resell here. The contract caps every price at face value.</p>
              {listings.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">No resale tickets right now.</p>
              ) : (
                <div className="mt-4 flex flex-col gap-3">
                  {listings.map((l) => (
                    <div key={l.id.toString()} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4">
                      <div className="flex items-center gap-3">
                        <EventArt id={eventId} name={event.name} showInitials={false} className="size-11 shrink-0 rounded-xl" />
                        <div>
                          <p className="font-bold">
                            Ticket #{l.id.toString()} · {formatUsdc(l.ask)}
                            {l.ask * 100n <= event.price * 99n && (
                              <span className="ms-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand-text">
                                {Math.round((1 - Number(l.ask) / Number(event.price)) * 100)}% off
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-muted">From {shortAddress(l.owner)}</p>
                        </div>
                      </div>
                      {status === "ready" && l.owner !== address && (
                        <button className="btn btn-ink !min-h-[44px] text-sm" disabled={!!tx || started} onClick={() => buyResale(l)}>
                          Buy resale
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-line p-5">
              <p className="font-bold">On Stellar</p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Event</dt>
                  <dd className="font-semibold">#{eventId}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Organiser</dt>
                  <dd>
                    <a href={explorerContract(event.organizer)} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                      {shortAddress(event.organizer)}&nbsp;↗
                    </a>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Paid in</dt>
                  <dd className="font-semibold">USDC, straight to the organiser</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Contract</dt>
                  <dd>
                    <a href={explorerContract(CONTRACT_ID)} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                      {shortAddress(CONTRACT_ID)}&nbsp;↗
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <TxSheet
        tx={tx}
        onClose={close}
        success={
          bought && (
            <>
              <p className="font-display text-3xl">You&apos;re in!</p>
              <p className="text-muted">
                Ticket #{bought.ticketId.toString()} for {event.name} is in your account on Stellar.
              </p>
              <Link href={`/t/${bought.ticketId}?new=1&tx=${bought.hash}`} className="btn btn-brand mt-2 w-full !min-h-[54px] text-lg">
                Show my ticket <span aria-hidden>→</span>
              </Link>
            </>
          )
        }
      />
    </>
  );
}

export function Skeleton() {
  return (
    <section className="band">
      <div className="wrap flex flex-col gap-6">
        <div className="shimmer h-[300px] rounded-[32px] sm:h-[380px]" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="shimmer h-48 rounded-3xl" />
          <div className="shimmer h-64 rounded-3xl" />
        </div>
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
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/discover" className="btn btn-ink">Browse events</Link>
          <Link href="/dashboard/events/new" className="btn btn-ghost">Create an event</Link>
        </div>
      </div>
    </section>
  );
}
