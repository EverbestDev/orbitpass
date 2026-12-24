"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { CoverPicker } from "@/components/cover-picker";
import { EventArt } from "@/components/event-art";
import { CalendarIcon, PinIcon } from "@/components/icons";
import { useNgnRate } from "@/components/naira";
import { FingerprintIcon } from "@/components/passkey-panel";
import { TxSheet, useTx } from "@/components/tx-sheet";
import { coverSaved, coversOn, coverVersion } from "@/lib/cover";
import { errorMessage, UserError } from "@/lib/errors";
import { formatDate, toUnits } from "@/lib/format";
import { listEvents, orbitpass, returnValue } from "@/lib/orbitpass";
import { Field, VenueAndDetails } from "../event-parts";

export function CreateEvent({ onCreated }: { onCreated: () => void }) {
  const { address } = useAccount();
  const router = useRouter();
  const [nextId, setNextId] = useState(1);

  // The artwork is drawn from the event number, so the preview needs the next one.
  useEffect(() => {
    let active = true;
    listEvents()
      .then((all) => active && setNextId(Math.max(0, ...all.map((e) => e.id)) + 1))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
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
    currency === "USDC" ? form.price : rate && Number(form.price) > 0 ? (Number(form.price) / rate).toFixed(4) : "";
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

  const startsAt = new Date(form.date).getTime() / 1000;
  const naira = currency === "NGN" ? Number(form.price) : rate ? Number(form.price) * rate : 0;

  return (
    <form id="new" onSubmit={submit} className="grid items-start gap-6 min-[1080px]:grid-cols-[minmax(0,1fr)_300px]">
      <div className="card flex flex-col gap-8 p-5 sm:p-7">
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 font-display text-xl">About your event</legend>
          <Field id="ev-name" label="Event name">
            <input id="ev-name" className="field" required maxLength={60} placeholder="Lagos Stellar Builders Night" value={form.name} onChange={set("name")} />
          </Field>
          <VenueAndDetails
            id="ev"
            venue={form.venue}
            details={form.details}
            onVenue={(venue) => setForm({ ...form, venue })}
            onDetails={(details) => setForm({ ...form, details })}
          />
          {coversOn && <CoverPicker id="ev-cover" value={cover} onChange={setCover} />}
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 w-full border-t border-line pt-7 font-display text-xl">Date and tickets</legend>
          <Field id="ev-date" label="Starts">
            <input id="ev-date" className="field" required type="datetime-local" value={form.date} onChange={set("date")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ev-price" className="text-sm font-semibold">Price</label>
                <div className="flex rounded-lg bg-surface p-0.5 text-xs font-semibold" role="group" aria-label="Currency">
                  {(["NGN", "USDC"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={currency === c}
                      onClick={() => {
                        if (c === currency) return;
                        const converted = c === "USDC" ? usdcPrice && Number(usdcPrice).toFixed(2) : rate ? String(Math.round(Number(form.price) * rate)) : form.price;
                        setCurrency(c);
                        setForm({ ...form, price: converted || form.price });
                      }}
                      className={`rounded-md px-2 py-0.5 ${currency === c ? "bg-bg shadow-sm" : "text-muted"}`}
                    >
                      {c === "NGN" ? "Naira" : "Dollars"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 start-4 grid place-items-center font-semibold text-muted">
                  {currency === "NGN" ? "₦" : "$"}
                </span>
                <input id="ev-price" className="field !ps-9" required inputMode="decimal" pattern="\d+(\.\d{1,2})?" value={form.price} onChange={set("price")} />
              </div>
              {currency === "NGN" && (
                <p className="text-xs text-muted">{usdcPrice ? `Fans pay $${Number(usdcPrice).toFixed(2)} USDC at today's rate` : "Loading today's naira rate…"}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ev-cap" className="flex min-h-6 items-center text-sm font-semibold">Number of tickets</label>
              <input id="ev-cap" className="field" required type="number" min={1} max={100000} value={form.capacity} onChange={set("capacity")} />
            </div>
          </div>
          <p className="rounded-xl bg-surface px-3 py-2 text-xs text-muted">You can edit everything later except the price.</p>
        </fieldset>

        <button className="btn btn-brand sm:self-end" disabled={!!tx}>
          <FingerprintIcon />
          Create event
        </button>
      </div>

      <aside className="hidden min-[1080px]:sticky min-[1080px]:top-6 min-[1080px]:block" aria-label="Preview">
        <p className="mb-3 text-sm font-semibold text-muted">Preview</p>
        <div className="card overflow-hidden">
          <div className="relative aspect-[5/3]">
            <EventArt id={nextId} name={form.name || "Your event"} className="absolute inset-0" />
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />
            )}
          </div>
          <div className="flex flex-col gap-2 p-5">
            <p className="line-clamp-2 break-words font-display text-xl leading-tight">{form.name || "Your event name"}</p>
            <p className="flex gap-2 text-sm text-muted">
              <span className="mt-0.5 size-4 shrink-0"><CalendarIcon /></span>
              {Number.isFinite(startsAt) ? formatDate(startsAt) : "Date and time"}
            </p>
            <p className="flex gap-2 text-sm text-muted">
              <span className="mt-0.5 size-4 shrink-0"><PinIcon /></span>
              <span className="line-clamp-2 break-words">{form.venue || "Venue"}</span>
            </p>
            <div className="mt-2 flex items-end justify-between gap-3 border-t border-line pt-4">
              <p className="font-display text-xl leading-none">{naira > 0 ? `₦${Math.round(naira).toLocaleString("en-NG")}` : "₦0"}</p>
              <p className="text-xs text-muted">{Number(form.capacity) > 0 ? `${Number(form.capacity).toLocaleString("en-NG")} tickets` : ""}</p>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">This is how fans will see it on Discover.</p>
      </aside>
      <TxSheet
        tx={tx}
        onClose={() => {
          close();
          if (done) router.push("/dashboard/events");
        }}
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
