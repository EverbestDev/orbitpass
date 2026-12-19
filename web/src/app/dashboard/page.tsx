"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { AccountChip, FingerprintIcon, PasskeyPanel } from "@/components/passkey-panel";
import { errorMessage, listEvents, listTickets, orbitpass, returnValue, TicketStatus, type OrbitEvent } from "@/lib/orbitpass";
import { formatDate, formatUsdc, toUnits } from "@/lib/format";
import { explorerTx } from "@/lib/config";
import { Naira, useNgnRate } from "@/components/naira";

type Row = { id: number; event: OrbitEvent; checkedIn: number };

export default function Dashboard() {
  const { address, status } = useAccount();
  const [rows, setRows] = useState<Row[] | null>(null);

  const load = useCallback(() => {
    if (address) fetchRows(address).then(setRows);
  }, [address]);

  useEffect(() => {
    if (!address) return;
    let active = true;
    fetchRows(address).then((r) => active && setRows(r));
    return () => {
      active = false;
    };
  }, [address]);

  return (
    <>
      <section className="band bg-cream">
        <div className="wrap">
          <h1 className="font-display text-[clamp(40px,6vw,64px)] leading-[1.02]">Sell tickets in USDC.</h1>
          <p className="mt-3 max-w-[38rem] text-lg">
            Create an event, share the link, get paid instantly on Stellar. Fans buy with Face ID or a fingerprint, and resale is
            capped at your price.
          </p>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {status === "ready" ? (
              <>
                <AccountChip />
                <CreateEvent onCreated={load} />
              </>
            ) : (
              <PasskeyPanel purpose="Organisers sign in with a passkey too. Your sales land in this account." />
            )}
          </div>

          <div>
            <h2 className="font-display text-3xl">Your events</h2>
            {!address && <p className="mt-3 text-muted">Sign in to see your events.</p>}
            {address && rows === null && <div className="mt-4 h-32 animate-pulse rounded-3xl bg-surface" />}
            {address && rows?.length === 0 && (
              <p className="mt-3 text-muted">No events yet. Create your first one and share the link.</p>
            )}
            <div className="mt-4 flex flex-col gap-4">
              {rows?.map((r) => <EventRow key={r.id} row={r} />)}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

async function fetchRows(address: string): Promise<Row[]> {
  const [events, tickets] = await Promise.all([listEvents(), listTickets()]);
  return events
    .filter((e) => e.event.organizer === address)
    .map((e) => ({
      ...e,
      checkedIn: tickets.filter((t) => t.ticket.event_id === e.id && t.ticket.status === TicketStatus.Used).length,
    }));
}

function EventRow({ row }: { row: Row }) {
  const { id, event, checkedIn } = row;
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? `/e/${id}` : `${window.location.origin}/e/${id}`;
  const soldPct = Math.round((event.sold / event.capacity) * 100);
  const share = `🎟️ ${event.name} · tickets on OrbitPass: ${url}`;

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">{event.name}</h3>
          <p className="text-sm text-muted">
            {formatDate(event.starts_at)} · {formatUsdc(event.price)} <Naira units={event.price} />
          </p>
        </div>
        <Link href={`/e/${id}`} className="btn btn-ghost !min-h-[40px] text-sm">
          Open page
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Sold" value={`${event.sold}/${event.capacity}`} />
        <div>
          <Stat label="Revenue" value={formatUsdc(event.price * BigInt(event.sold))} />
          <Naira units={event.price * BigInt(event.sold)} className="text-xs text-muted" />
        </div>
        <Stat label="Checked in" value={`${checkedIn}`} />
      </div>
      <div className="mt-4 h-3 rounded-full bg-line" aria-label={`${soldPct}% sold`}>
        <div className="h-3 rounded-full bg-brand" style={{ width: `${Math.max(soldPct, 2)}%` }} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <a className="btn btn-brand !min-h-[40px] text-sm" href={`https://wa.me/?text=${encodeURIComponent(share)}`}>
          Share on WhatsApp
        </a>
        <button
          className="btn btn-ghost !min-h-[40px] text-sm"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="font-display text-2xl">{value}</p>
    </div>
  );
}

function CreateEvent({ onCreated }: { onCreated: () => void }) {
  const { address } = useAccount();
  const [form, setForm] = useState(() => ({
    name: new URLSearchParams(window.location.search).get("name") ?? "",
    price: "15000",
    capacity: "100",
    date: "",
  }));
  const [currency, setCurrency] = useState<"NGN" | "USDC">("NGN");
  const rate = useNgnRate();
  const usdcPrice =
    currency === "USDC" ? form.price : rate && Number(form.price) > 0 ? (Number(form.price) / rate).toFixed(2) : "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: number; hash: string } | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;
    setBusy(true);
    setError(null);
    try {
      const startsAt = Math.floor(new Date(form.date).getTime() / 1000);
      if (!Number.isFinite(startsAt) || startsAt * 1000 <= Date.now()) throw new Error("Pick a date in the future");
      if (!usdcPrice || Number(usdcPrice) <= 0) throw new Error("Enter a price");
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const tx = await client.create_event({
        organizer: address,
        name: form.name.trim(),
        price: toUnits(usdcPrice),
        capacity: Number(form.capacity),
        starts_at: BigInt(startsAt),
      });
      const hash = await passkey.submit(tx);
      const id = await returnValue<number>(hash);
      setDone({ id: Number(id), hash });
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 card p-5 sm:p-6">
      <h2 className="font-display text-3xl">New event</h2>
      <Field id="ev-name" label="Event name">
        <input id="ev-name" className="field" required maxLength={60} placeholder="Ijebu Tech Meetup" value={form.name} onChange={set("name")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="ev-price" label={currency === "NGN" ? "Price (₦)" : "Price (USDC)"}>
          <div className="relative">
            <input id="ev-price" className="field !pe-24" required inputMode="decimal" pattern="\d+(\.\d{1,2})?" value={form.price} onChange={set("price")} />
            <div className="absolute inset-y-1.5 end-1.5 flex rounded-xl bg-surface p-0.5 text-xs font-semibold" role="group" aria-label="Currency">
              {(["NGN", "USDC"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={currency === c}
                  onClick={() => {
                    if (c === currency) return;
                    const converted = c === "USDC" ? usdcPrice : rate ? String(Math.round(Number(form.price) * rate)) : form.price;
                    setCurrency(c);
                    setForm({ ...form, price: converted || form.price });
                  }}
                  className={`rounded-lg px-2 ${currency === c ? "bg-bg shadow-sm" : "text-muted"}`}
                >
                  {c === "NGN" ? "₦" : "$"}
                </button>
              ))}
            </div>
          </div>
        </Field>
        <Field id="ev-cap" label="Capacity">
          <input id="ev-cap" className="field" required type="number" min={1} max={100000} value={form.capacity} onChange={set("capacity")} />
        </Field>
      </div>
      {currency === "NGN" && (
        <p className="-mt-2 text-sm text-muted">
          {usdcPrice ? `Fans pay $${usdcPrice} USDC at today's rate` : "Loading today's naira rate…"}
        </p>
      )}
      <Field id="ev-date" label="Starts">
        <input id="ev-date" className="field" required type="datetime-local" value={form.date} onChange={set("date")} />
      </Field>
      <button className="btn btn-ink" disabled={busy}>
        <FingerprintIcon />
        {busy ? "Confirm with Face ID or fingerprint…" : "Create event"}
      </button>
      {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
      {done && (
        <p className="rounded-xl bg-ok/10 px-3 py-2 text-sm font-semibold text-ok">
          Event created on-chain.{" "}
          <Link className="underline" href={`/e/${done.id}`}>Open the event page</Link> ·{" "}
          <a className="underline" href={explorerTx(done.hash)}>View transaction</a>
        </p>
      )}
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}
