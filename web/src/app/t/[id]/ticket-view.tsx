"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { contract } from "@stellar/stellar-sdk";
import { useCallback, useEffect, useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon } from "@/components/passkey-panel";
import { Buffer } from "buffer";
import { TicketStub } from "@/components/ticket-stub";
import { Confetti, TxSheet, useTx } from "@/components/tx-sheet";
import { devicePublicKey, QR_PERIOD, useLiveQr } from "@/components/use-live-qr";
import { errorMessage } from "@/lib/errors";
import { getEvent, getTicket, orbitpass, TicketStatus, type OrbitEvent, type Ticket } from "@/lib/orbitpass";
import { formatDate, formatUsdc, shortAddress, toUnits } from "@/lib/format";
import { CONTRACT_ID, explorerContract, explorerTx } from "@/lib/config";

async function fetchTicket(ticketId: bigint): Promise<{ ticket: Ticket; event: OrbitEvent } | null> {
  const ticket = await getTicket(ticketId);
  const event = ticket ? await getEvent(ticket.event_id) : null;
  return ticket && event ? { ticket, event } : null;
}

export function TicketView({ id }: { id: string }) {
  const ticketId = BigInt(id);
  const params = useSearchParams();
  const fresh = params.get("new") === "1";
  const freshTx = params.get("tx");
  const { address } = useAccount();
  const [data, setData] = useState<{ ticket: Ticket; event: OrbitEvent } | null | undefined>(undefined);
  const [ask, setAsk] = useState("");
  const { tx, start, step, fail, close } = useTx();
  const [successText, setSuccessText] = useState("");

  const load = useCallback(() => fetchTicket(ticketId).then(setData), [ticketId]);
  const canGoLive =
    !!data && address === data.ticket.owner && data.ticket.status === TicketStatus.Valid && data.ticket.resale_ask === undefined;
  const { qr, recheck } = useLiveQr(ticketId, canGoLive);

  useEffect(() => {
    let active = true;
    fetchTicket(ticketId).then((d) => {
      if (!active) return;
      setData(d);
      if (d) setAsk(formatUsdc(d.ticket.face_price).slice(1));
    });
    return () => {
      active = false;
    };
  }, [ticketId]);

  async function run(
    title: string,
    done: string,
    build: (client: Awaited<ReturnType<typeof orbitpass>>) => Promise<contract.AssembledTransaction<unknown>>,
  ) {
    start(title);
    setSuccessText(done);
    try {
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const assembled = await build(client);
      step("sign");
      const hash = await passkey.submit(assembled, () => step("chain"));
      await load();
      step("done", { hash });
      return true;
    } catch (err) {
      fail(errorMessage(err));
      return false;
    }
  }

  async function turnOnLiveQr() {
    const key = Buffer.from(await devicePublicKey());
    if (await run("Turning on live QR", "Live QR is on. Only this phone can show your ticket now.", (c) => c.set_gate_key({ owner: address!, ticket_id: ticketId, key }))) {
      recheck();
    }
  }

  if (data === undefined) {
    return (
      <section className="dark-band band flex-1">
        <div className="wrap flex justify-center">
          <div className="h-[520px] w-full max-w-[420px] animate-pulse rounded-[28px] bg-white/10" />
        </div>
      </section>
    );
  }
  if (data === null) {
    return (
      <section className="band">
        <div className="wrap">
          <h1 className="font-display text-5xl">Ticket not found</h1>
          <p className="mt-3 text-muted">Check the link, or find your tickets with Face ID.</p>
          <Link href="/tickets" className="btn btn-ink mt-6">My tickets</Link>
        </div>
      </section>
    );
  }

  const { ticket, event } = data;
  const mine = address === ticket.owner;
  const listed = ticket.resale_ask !== undefined;
  const used = ticket.status === TicketStatus.Used;
  const status = used ? "used" : listed ? "listed" : "valid";
  const isLive = mine && qr.state === "live";
  const showBig = mine && !used && !listed;

  return (
    <>
      <section className="dark-band grid-lines band relative flex-1 overflow-hidden [--notch:#0b0b0c]">
        {fresh && <Confetti />}
        <div className="wrap flex flex-col items-center gap-8">
          {mine && (
            <Link href="/tickets" className="self-start text-sm font-semibold text-white/70 hover:text-white">
              ← My tickets
            </Link>
          )}

          <div className="text-center rise">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">
              {fresh ? "Ticket bought" : used ? "Checked in" : mine ? "Your ticket" : `Ticket #${id}`}
            </p>
            <h1 className="mt-2 font-display text-[clamp(26px,4vw,40px)] leading-[1.02]">
              {used ? "Enjoy the event." : mine ? "You're in." : "Ticket details"}
            </h1>
            <p className="mx-auto mt-2 max-w-[34ch] text-white/70">
              {used
                ? "This ticket was checked in at the gate and can't be used again."
                : listed && mine
                  ? "Listed for resale. You get paid the moment someone buys it."
                  : mine
                    ? "Turn your brightness up and show this QR at the gate."
                    : `Owned by ${shortAddress(ticket.owner)}, recorded on Stellar.`}
            </p>
          </div>

          <div className="rise flex w-full justify-center" style={{ "--d": "120ms" } as React.CSSProperties}>
            <TicketStub
              title={event.name}
              date={`${formatDate(event.starts_at)}\n${event.venue}`}
              price={formatUsdc(ticket.face_price)}
              ticketNo={ticketId.toString().padStart(4, "0")}
              holder={mine ? "You" : shortAddress(ticket.owner)}
              qrValue={qr.code}
              status={status}
              eventId={ticket.event_id}
              live={isLive && qr.state === "live" ? { secondsLeft: qr.secondsLeft, period: QR_PERIOD } : undefined}
              tilt={false}
              qrSize={showBig ? 200 : 104}
            />
          </div>

          {fresh && freshTx && (
            <a href={explorerTx(freshTx)} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand underline underline-offset-4">
              See your purchase on Stellar Expert&nbsp;↗
            </a>
          )}
        </div>
      </section>

      <section className="band">
        <div className={`wrap grid gap-4 ${mine && !used ? "md:grid-cols-2 lg:grid-cols-3" : "max-w-[480px]"}`}>
          {mine && !used && !listed && (
            <div className={`card flex flex-col gap-3 p-5 ${isLive ? "bg-brand-soft" : ""}`}>
              <div className="flex items-center gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-brand">
                  <FingerprintIcon className="size-5" />
                </span>
                <p className="font-bold">
                  {isLive
                    ? "Live QR is on"
                    : qr.state === "elsewhere"
                      ? "Your live QR is on another phone"
                      : qr.state === "unsupported"
                        ? "Live QR isn't available here"
                        : "Protect it from screenshots"}
                </p>
              </div>
              <p className="text-sm text-muted">
                {isLive
                  ? "The code changes every 10 seconds and is signed by this phone. The contract rejects screenshots and copies at the gate."
                  : qr.state === "elsewhere"
                    ? "Move it to this phone. The old phone's QR stops working straight away."
                    : qr.state === "unsupported"
                      ? "This browser can't keep a device key. Open the ticket in Chrome or Safari."
                      : "Turn on a QR that changes every 10 seconds and only works from this phone. One Face ID tap."}
              </p>
              {(qr.state === "off" || qr.state === "elsewhere") && (
                <button className="btn btn-brand mt-auto" disabled={!!tx} onClick={turnOnLiveQr}>
                  <FingerprintIcon />
                  {qr.state === "off" ? "Turn on live QR" : "Move live QR here"}
                </button>
              )}
            </div>
          )}

          {mine && !used && (
            <div className="card flex flex-col gap-3 p-5">
              <p className="font-bold">Can&apos;t make it?</p>
              {listed ? (
                <>
                  <p className="text-sm text-muted">
                    Listed for <span className="font-semibold text-ink">{formatUsdc(ticket.resale_ask!)}</span>. The buyer pays you directly.
                  </p>
                  <button
                    className="btn btn-ghost mt-auto"
                    disabled={!!tx}
                    onClick={() => run("Cancelling your listing", "Listing cancelled. The ticket is yours again.", (c) => c.cancel_resale({ owner: address!, ticket_id: ticketId }))}
                  >
                    Cancel listing
                  </button>
                </>
              ) : (
                <>
                  <label htmlFor="ask" className="text-sm text-muted">
                    Resell it at up to {formatUsdc(ticket.face_price)}. The contract refuses anything higher.
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">$</span>
                    <input id="ask" className="field !pl-8" inputMode="decimal" value={ask} onChange={(e) => setAsk(e.target.value)} />
                  </div>
                  <button
                    className="btn btn-ink"
                    disabled={!!tx}
                    onClick={() =>
                      run("Listing for resale", `Listed for $${ask}. You get paid the moment it sells.`, (c) =>
                        c.list_resale({ owner: address!, ticket_id: ticketId, ask: toUnits(ask || "0") }),
                      )
                    }
                  >
                    <FingerprintIcon />
                    List for resale
                  </button>
                </>
              )}
            </div>
          )}

          <div className={`card flex flex-col gap-3 p-5 ${mine && !used && !listed ? "md:max-lg:col-span-2" : ""}`}>
            <p className="font-bold">On-chain record</p>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">Ticket</dt>
              <dd className="text-right font-semibold">#{id}</dd>
              <dt className="text-muted">Event</dt>
              <dd className="truncate text-right font-semibold">{event.name}</dd>
              <dt className="text-muted">Face value</dt>
              <dd className="text-right font-semibold">{formatUsdc(ticket.face_price)} USDC</dd>
              <dt className="text-muted">Owner</dt>
              <dd className="text-right">
                <a href={explorerContract(ticket.owner)} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                  {shortAddress(ticket.owner)}&nbsp;↗
                </a>
              </dd>
              <dt className="text-muted">Contract</dt>
              <dd className="text-right">
                <a href={explorerContract(CONTRACT_ID)} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                  {shortAddress(CONTRACT_ID)}&nbsp;↗
                </a>
              </dd>
            </dl>
            <Link href={`/e/${ticket.event_id}`} className="btn btn-ghost mt-auto !min-h-[44px] text-sm">
              View event page
            </Link>
          </div>
        </div>
      </section>

      <TxSheet tx={tx} onClose={close} success={<p className="font-display text-2xl">{successText}</p>} />
    </>
  );
}
