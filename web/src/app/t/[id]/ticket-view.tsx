"use client";

import Link from "next/link";
import type { contract } from "@stellar/stellar-sdk";
import { useCallback, useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon } from "@/components/passkey-panel";
import { Buffer } from "buffer";
import { TicketStub } from "@/components/ticket-stub";
import { devicePublicKey, useLiveQr } from "@/components/use-live-qr";
import { errorMessage, getEvent, getTicket, orbitpass, TicketStatus, type OrbitEvent, type Ticket } from "@/lib/orbitpass";
import { formatDate, formatUsdc, shortAddress, toUnits } from "@/lib/format";

async function fetchTicket(ticketId: bigint): Promise<{ ticket: Ticket; event: OrbitEvent } | null> {
  const ticket = await getTicket(ticketId);
  const event = ticket ? await getEvent(ticket.event_id) : null;
  return ticket && event ? { ticket, event } : null;
}

export function TicketView({ id }: { id: string }) {
  const ticketId = BigInt(id);
  const { address } = useAccount();
  const [data, setData] = useState<{ ticket: Ticket; event: OrbitEvent } | null | undefined>(undefined);
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => fetchTicket(ticketId).then(setData), [ticketId]);
  const canGoLive =
    !!data && address === data.ticket.owner && data.ticket.status === TicketStatus.Valid && data.ticket.resale_ask === undefined;
  const { qr, recheck } = useLiveQr(ticketId, canGoLive);

  async function turnOnLiveQr() {
    const key = Buffer.from(await devicePublicKey());
    await run((c) => c.set_gate_key({ owner: address!, ticket_id: ticketId, key }));
    recheck();
  }

  useEffect(() => {
    let active = true;
    fetchTicket(ticketId).then((d) => {
      if (!active) return;
      setData(d);
      if (d) setAsk((Number(d.ticket.face_price) / 1e7).toString());
    });
    return () => {
      active = false;
    };
  }, [ticketId]);

  async function run(build: (client: Awaited<ReturnType<typeof orbitpass>>) => Promise<contract.AssembledTransaction<unknown>>) {
    setBusy(true);
    setError(null);
    try {
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      await passkey.submit(await build(client));
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (data === undefined) {
    return <section className="band"><div className="wrap h-96 animate-pulse rounded-3xl bg-surface" /></section>;
  }
  if (data === null) {
    return (
      <section className="band">
        <div className="wrap">
          <h1 className="font-display text-5xl">Ticket not found</h1>
          <Link href="/" className="btn btn-ink mt-6">Back home</Link>
        </div>
      </section>
    );
  }

  const { ticket, event } = data;
  const mine = address === ticket.owner;
  const listed = ticket.resale_ask !== undefined;
  const used = ticket.status === TicketStatus.Used;
  const status = used ? "used" : listed ? "listed" : "valid";

  return (
    <section className="band flex-1 bg-cream [--notch:var(--cream)]">
      <div className="wrap grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex justify-center pt-2">
          <TicketStub
            title={event.name}
            date={formatDate(event.starts_at)}
            price={formatUsdc(ticket.face_price)}
            ticketNo={ticketId.toString().padStart(4, "0")}
            holder={mine ? "You" : shortAddress(ticket.owner)}
            qrValue={qr.code}
            status={status}
          />
        </div>

        <div className="flex flex-col gap-5">
          <h1 className="font-display text-[clamp(40px,6vw,64px)] leading-[1.02]">
            {used ? "Enjoy the event." : mine ? "You're in." : "Ticket details"}
          </h1>
          <p className="text-lg">
            {used
              ? "This ticket was checked in at the gate and can't be used again."
              : mine
                ? "Show this QR at the gate."
                : `This ticket belongs to ${shortAddress(ticket.owner)}.`}
          </p>

          {mine && qr.state === "live" && (
            <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
              <span className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#7cc81e]" />
              </span>
              <p>
                <span className="font-semibold">Live QR is on.</span> It refreshes in {qr.secondsLeft}s, so a screenshot
                stops working within a minute. Only this phone can show it.
              </p>
            </div>
          )}
          {mine && (qr.state === "off" || qr.state === "elsewhere") && (
            <div className="card flex flex-col gap-3 p-5">
              <p className="font-bold">
                {qr.state === "off" ? "Protect this ticket from screenshots" : "Your live QR is on another phone"}
              </p>
              <p className="text-sm text-muted">
                {qr.state === "off"
                  ? "Turn on a live QR that changes every 10 seconds and only works from this phone. Takes one Face ID tap."
                  : "Move it to this phone. The old phone's QR stops working straight away."}
              </p>
              <button className="btn btn-brand" disabled={busy} onClick={turnOnLiveQr}>
                <FingerprintIcon />
                {busy ? "Confirm with Face ID or fingerprint…" : qr.state === "off" ? "Turn on live QR" : "Move live QR here"}
              </button>
            </div>
          )}
          <Link href={`/e/${ticket.event_id}`} className="w-fit font-semibold underline underline-offset-4">
            View event page
          </Link>

          {mine && !used && (
            <div className="card flex flex-col gap-3 p-5">
              <p className="font-bold">Can&apos;t make it?</p>
              {listed ? (
                <>
                  <p className="text-sm opacity-90">Listed for {formatUsdc(ticket.resale_ask!)}. You get paid the moment someone buys it.</p>
                  <button className="btn btn-ghost" disabled={busy} onClick={() => run((c) => c.cancel_resale({ owner: address!, ticket_id: ticketId }))}>
                    {busy ? "Confirm…" : "Cancel listing"}
                  </button>
                </>
              ) : (
                <>
                  <label htmlFor="ask" className="text-sm opacity-90">
                    Resale price in USDC (max {formatUsdc(ticket.face_price)})
                  </label>
                  <input id="ask" className="field" inputMode="decimal" value={ask} onChange={(e) => setAsk(e.target.value)} />
                  <button
                    className="btn btn-brand"
                    disabled={busy}
                    onClick={() => run((c) => c.list_resale({ owner: address!, ticket_id: ticketId, ask: toUnits(ask || "0") }))}
                  >
                    <FingerprintIcon />
                    {busy ? "Confirm with Face ID or fingerprint…" : "List for resale"}
                  </button>
                </>
              )}
              {error && <p className="rounded-xl bg-bad px-3 py-2 text-sm font-semibold text-white">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
