"use client";

import Link from "next/link";
import type { contract } from "@stellar/stellar-sdk";
import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon } from "@/components/passkey-panel";
import { errorMessage, UserError } from "@/lib/errors";
import { orbitpass, returnValue, type OrbitEvent } from "@/lib/orbitpass";
import type { OrgEvent } from "@/components/organiser-data";
import { formatDate, formatUsdc, toUnits } from "@/lib/format";
import { Naira, useNgnRate } from "@/components/naira";
import { EventArt } from "@/components/event-art";
import { CoverPicker } from "@/components/cover-picker";
import { coverSaved, coversOn, coverVersion } from "@/lib/cover";
import { TxSheet, useTx } from "@/components/tx-sheet";

export function EventRow({ row, onChanged, manage = false }: { row: OrgEvent; onChanged: () => void; manage?: boolean }) {
  const { id, event, checkedIn } = row;
  const { address } = useAccount();
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(label: string, build: (c: Awaited<ReturnType<typeof orbitpass>>) => Promise<contract.AssembledTransaction<unknown>>, cover: string | null = null) {
    setBusy(label);
    setError(null);
    try {
      const passkey = await import("@/lib/passkey");
      await passkey.submitWithCover(await build(await orbitpass(passkey.simulationSource())), cover);
      if (cover) coverVersion.bump();
      setEditing(false);
      if (cover && !(await coverSaved(id))) setError("Your event is saved, but the picture wasn't. Try adding it again.");
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }
  const url = typeof window === "undefined" ? `/e/${id}` : `${window.location.origin}/e/${id}`;
  const soldPct = Math.round((event.sold / event.capacity) * 100);
  const share = `🎟️ ${event.name} · tickets on OrbitPass: ${url}`;

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-4">
          <EventArt id={id} name={event.name} className="hidden size-16 shrink-0 rounded-2xl sm:block" showInitials={false} />
          <div className="min-w-0">
          <span
            className={`mb-1.5 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${event.active ? "bg-brand text-ink" : "bg-surface text-muted"}`}
          >
            {event.active ? "On sale" : "Sales paused"}
          </span>
          <h3 className="text-xl font-bold">{event.name}</h3>
          <p className="text-sm text-muted">
            {event.venue} · {formatDate(event.starts_at)} · {formatUsdc(event.price)} <Naira units={event.price} />
          </p>
          </div>
        </div>
        <Link href={manage ? `/dashboard/events/${id}` : `/e/${id}`} className="btn btn-ghost !min-h-[40px] text-sm">
          {manage ? "Manage" : "Open page"}
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Bought" value={`${event.sold}/${event.capacity}`} />
        <div>
          <Stat label="Earned" value={formatUsdc(event.price * BigInt(event.sold))} />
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
        <button
          className="btn btn-ghost !min-h-[40px] text-sm"
          disabled={!!busy}
          onClick={() => send("toggle", (c) => c.set_sales_open({ organizer: address!, event_id: id, open: !event.active }))}
        >
          {busy === "toggle" ? "Confirm…" : event.active ? "Pause sales" : "Resume sales"}
        </button>
        <button className="btn btn-ghost !min-h-[40px] text-sm" onClick={() => setEditing(!editing)}>
          {editing ? "Close" : "Edit"}
        </button>
      </div>

      {editing && (
        <EditEvent
          id={id}
          event={event}
          busy={busy === "edit"}
          onSave={({ cover, ...changes }) =>
            send("edit", (c) => c.update_event({ organizer: address!, event_id: id, ...changes }), cover)
          }
        />
      )}
      {error && <p className="mt-3 rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
    </article>
  );
}

function toLocalInput(unix: bigint) {
  const d = new Date(Number(unix) * 1000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function EditEvent({
  id,
  event,
  busy,
  onSave,
}: {
  id: number;
  event: OrbitEvent;
  busy: boolean;
  onSave: (changes: Pick<OrbitEvent, "name" | "venue" | "details" | "capacity" | "starts_at"> & { cover: string | null }) => void;
}) {
  const [name, setName] = useState(event.name);
  const [venue, setVenue] = useState(event.venue);
  const [details, setDetails] = useState(event.details);
  const [capacity, setCapacity] = useState(String(event.capacity));
  const [date, setDate] = useState(() => toLocalInput(event.starts_at));
  const [dateError, setDateError] = useState("");
  const [cover, setCover] = useState<string | null>(null);

  return (
    <form
      className="mt-5 flex flex-col gap-3 rounded-2xl bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const startsAt = Math.floor(new Date(date).getTime() / 1000);
        const moved = date !== toLocalInput(event.starts_at);
        if (!Number.isFinite(startsAt) || (moved && startsAt * 1000 <= Date.now())) {
          return setDateError("That date has already passed. Check the year.");
        }
        setDateError("");
        onSave({ name: name.trim(), venue: venue.trim(), details: details.trim(), capacity: Number(capacity), starts_at: BigInt(startsAt), cover });
      }}
    >
      <Field id={`edit-name-${event.name}`} label="Event name">
        <input id={`edit-name-${event.name}`} className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <VenueAndDetails id={`edit-${id}`} venue={venue} details={details} onVenue={setVenue} onDetails={setDetails} />
      <div className="grid grid-cols-2 gap-3">
        <Field id={`edit-cap-${event.name}`} label={`Capacity (min ${event.sold})`}>
          <input id={`edit-cap-${event.name}`} className="field" type="number" min={Math.max(event.sold, 1)} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </Field>
        <Field id={`edit-date-${event.name}`} label="Starts">
          <input id={`edit-date-${event.name}`} className="field" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      {coversOn && (
        <CoverPicker id={`edit-cover-${id}`} value={cover} onChange={setCover}>
          <EventArt id={id} name={event.name} showInitials={false} className="absolute inset-0" />
        </CoverPicker>
      )}
      {dateError && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{dateError}</p>}
      <p className="text-xs text-muted">The price can&apos;t change after launch, so early buyers and resale caps stay fair.</p>
      <button className="btn btn-ink" disabled={busy}>
        {busy ? "Confirm on your phone…" : "Save changes"}
      </button>
    </form>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="font-display text-2xl">{value}</p>
    </div>
  );
}

export function CreateEvent({ onCreated }: { onCreated: () => void }) {
  const { address } = useAccount();
  const [form, setForm] = useState(() => ({
    name: new URLSearchParams(window.location.search).get("name") ?? "",
    venue: "",
    details: "",
    price: "15000",
    capacity: "100",
    date: "",
  }));
  const [currency, setCurrency] = useState<"NGN" | "USDC">("NGN");
  const rate = useNgnRate();
  const usdcPrice =
    currency === "USDC" ? form.price : rate && Number(form.price) > 0 ? (Number(form.price) / rate).toFixed(2) : "";
  const { tx, start, step, fail, close } = useTx();
  const [cover, setCover] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: number; name: string; hash: string; coverMissing: boolean } | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!address || tx) return;
    start("Creating your event", "Checking the details");
    try {
      const startsAt = Math.floor(new Date(form.date).getTime() / 1000);
      if (!Number.isFinite(startsAt) || startsAt * 1000 <= Date.now()) throw new UserError("That date has already passed. Pick a later one.");
      if (currency === "NGN" && !rate) throw new UserError("Today's naira rate is still loading. Try again in a moment, or switch the price to dollars.");
      if (!usdcPrice || Number(usdcPrice) <= 0) throw new UserError("Enter a price above zero.");
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const assembled = await client.create_event({
        organizer: address,
        name: form.name.trim(),
        venue: form.venue.trim(),
        details: form.details.trim(),
        price: toUnits(usdcPrice),
        capacity: Number(form.capacity),
        starts_at: BigInt(startsAt),
      });
      step("sign");
      const hash = await passkey.submitWithCover(assembled, cover, () => step("chain"));
      const id = await returnValue<number>(hash);
      const coverMissing = !!cover && !(await coverSaved(Number(id)).catch(() => false));
      coverVersion.bump();
      setCover(null);
      setDone({ id: Number(id), name: form.name.trim(), hash, coverMissing });
      step("done", { hash });
      onCreated();
    } catch (err) {
      fail(errorMessage(err));
    }
  }

  return (
    <form id="new" onSubmit={submit} className="flex flex-col gap-4 card p-5 sm:p-6">
      <h2 className="font-display text-3xl">New event</h2>
      <Field id="ev-name" label="Event name">
        <input id="ev-name" className="field" required maxLength={60} placeholder="Ijebu Tech Meetup" value={form.name} onChange={set("name")} />
      </Field>
      <VenueAndDetails
        id="ev"
        venue={form.venue}
        details={form.details}
        onVenue={(venue) => setForm({ ...form, venue })}
        onDetails={(details) => setForm({ ...form, details })}
      />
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
      {coversOn && <CoverPicker id="ev-cover" value={cover} onChange={setCover} />}
      <button className="btn btn-ink" disabled={!!tx}>
        <FingerprintIcon />
        Create event
      </button>
      <TxSheet
        tx={tx}
        onClose={close}
        success={
          done && (
            <>
              <EventArt id={done.id} name={done.name} className="h-32 w-full rounded-2xl" />
              <p className="font-display text-3xl">Your event is live</p>
              <p className="text-muted">{done.name} is on Stellar. Share the link and sales show up on your dashboard.</p>
              {done.coverMissing && <p className="text-sm font-semibold text-bad">The picture didn&apos;t save. Open Manage and add it with Edit.</p>}
              <div className="mt-2 grid w-full gap-2">
                <a
                  className="btn btn-brand"
                  href={`https://wa.me/?text=${encodeURIComponent(`🎟️ ${done.name} · tickets on OrbitPass: ${window.location.origin}/e/${done.id}`)}`}
                >
                  Share on WhatsApp
                </a>
                <div className="grid grid-cols-2 gap-2">
                  <Link className="btn btn-ghost" href={`/e/${done.id}`}>Event page</Link>
                  <Link className="btn btn-ghost" href={`/dashboard/events/${done.id}`}>Manage</Link>
                </div>
              </div>
            </>
          )
        }
      />
    </form>
  );
}

function VenueAndDetails({
  id,
  venue,
  details,
  onVenue,
  onDetails,
}: {
  id: string;
  venue: string;
  details: string;
  onVenue: (value: string) => void;
  onDetails: (value: string) => void;
}) {
  return (
    <>
      <Field id={`${id}-venue`} label="Venue">
        <input id={`${id}-venue`} className="field" required maxLength={120} placeholder="Town Hall, Ijebu Ode" value={venue} onChange={(e) => onVenue(e.target.value)} />
      </Field>
      <Field id={`${id}-details`} label="About the event">
        <textarea
          id={`${id}-details`}
          className="field min-h-28 resize-y"
          maxLength={1000}
          placeholder="What's happening, who it's for and what to bring"
          value={details}
          onChange={(e) => onDetails(e.target.value)}
        />
      </Field>
    </>
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}
