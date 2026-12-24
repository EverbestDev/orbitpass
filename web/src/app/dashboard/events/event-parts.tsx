"use client";

import Link from "next/link";
import type { contract } from "@stellar/stellar-sdk";
import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { errorMessage } from "@/lib/errors";
import { orbitpass, type OrbitEvent } from "@/lib/orbitpass";
import type { OrgEvent } from "@/components/organiser-data";
import { formatDate, formatUsdc } from "@/lib/format";
import { Naira } from "@/components/naira";
import { EventArt } from "@/components/event-art";
import { CoverPicker } from "@/components/cover-picker";
import { coverSaved, coversOn, coverVersion } from "@/lib/cover";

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
          <EventArt id={id} name={event.name} className="size-14 shrink-0 rounded-2xl sm:size-16" showInitials={false} />
          <div className="min-w-0">
          <span
            className={`mb-1.5 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${event.active ? "bg-brand text-ink" : "bg-surface text-muted"}`}
          >
            {event.active ? "On sale" : "Sales paused"}
          </span>
          <h3 className="text-xl font-bold">{event.name}</h3>
          <p className="text-sm text-muted">
            {event.venue} · {formatDate(event.starts_at)}
          </p>
          <p className="text-sm text-muted">
            {formatUsdc(event.price)} <Naira units={event.price} /> per ticket
          </p>
          </div>
        </div>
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
        <div className="h-3 rounded-full bg-brand" style={{ width: event.sold ? `${Math.max(soldPct, 2)}%` : 0 }} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <a className="btn btn-brand col-span-2 !min-h-[40px] text-sm" href={`https://wa.me/?text=${encodeURIComponent(share)}`}>
          Share on WhatsApp
        </a>
        <Link href={manage ? `/dashboard/events/${id}` : `/e/${id}`} className="btn btn-ghost !min-h-[40px] text-sm">
          {manage ? "Manage" : "Open page"}
        </Link>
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
      <div className="grid gap-3">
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

export function VenueAndDetails({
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
        <input id={`${id}-venue`} className="field" required maxLength={120} placeholder="Landmark Centre, Lagos" value={venue} onChange={(e) => onVenue(e.target.value)} />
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
