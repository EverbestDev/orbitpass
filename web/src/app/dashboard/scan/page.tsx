"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { errorMessage, getEvent, getTicket, orbitpass, parseTicketQr, TicketStatus, type ScannedTicket } from "@/lib/orbitpass";
import { shortAddress } from "@/lib/format";
import { explorerTx } from "@/lib/config";

const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), { ssr: false });

type Verdict =
  | { kind: "idle" }
  | { kind: "checking"; ticketId: bigint; live: boolean }
  | { kind: "ok"; ticketId: bigint; event: string; owner: string; live: boolean; hash: string }
  | { kind: "bad"; title: string; detail: string };

// Short beep through Web Audio, so the gate hears the result too.
function beep(ok: boolean) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = ok ? 880 : 220;
    osc.type = ok ? "sine" : "square";
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (ok ? 0.25 : 0.5));
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {}
}

function signal(ok: boolean) {
  navigator.vibrate?.(ok ? 120 : [80, 60, 80, 60, 80]);
  beep(ok);
}

export default function ScanPage() {
  const { address } = useAccount();
  const [verdict, setVerdict] = useState<Verdict>({ kind: "idle" });
  const [manual, setManual] = useState("");
  const [count, setCount] = useState(0);

  function bad(title: string, detail: string) {
    signal(false);
    setVerdict({ kind: "bad", title, detail });
  }

  async function checkIn({ ticketId, signed }: ScannedTicket) {
    setVerdict({ kind: "checking", ticketId, live: !!signed });
    try {
      const ticket = await getTicket(ticketId);
      if (!ticket) return bad("Not a ticket", `No ticket #${ticketId} exists.`);
      const event = await getEvent(ticket.event_id);
      if (!event || event.organizer !== address) return bad("Wrong event", "This ticket is for an event you don't run.");
      if (ticket.status === TicketStatus.Used) return bad("Already used", `Ticket #${ticketId} was checked in before.`);
      const passkey = await import("@/lib/passkey");
      const client = await orbitpass(passkey.simulationSource());
      const tx = signed
        ? await client.check_in_signed({
            organizer: address!,
            ticket_id: ticketId,
            issued_at: signed.issuedAt,
            signature: signed.signature,
          })
        : await client.check_in({ organizer: address!, ticket_id: ticketId });
      const hash = await passkey.submit(tx);
      signal(true);
      setCount((c) => c + 1);
      setVerdict({ kind: "ok", ticketId, event: event.name, owner: ticket.owner, live: !!signed, hash });
    } catch (err) {
      bad("Couldn't check in", errorMessage(err));
    }
  }

  function onCode(raw: string) {
    if (verdict.kind !== "idle") return;
    const scanned = parseTicketQr(raw);
    if (!scanned) return bad("Not an OrbitPass QR", "This code isn't a ticket for this contract.");
    checkIn(scanned);
  }

  const reset = () => setVerdict({ kind: "idle" });

  return (
    <section className="band">
      <div className="wrap grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[clamp(32px,4vw,44px)] leading-[1.05]">Gate scanner</h1>
              <p className="mt-1 text-muted">Live QR codes are verified on-chain. Each ticket gets in once.</p>
            </div>
            <div className="shrink-0 rounded-2xl bg-brand-soft px-4 py-2 text-center">
              <p className="font-display text-2xl leading-none">{count}</p>
              <p className="text-[11px] font-semibold text-brand-text">checked in</p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-ink">
            <Scanner onScan={(codes) => codes[0] && onCode(codes[0].rawValue)} paused={verdict.kind !== "idle"} formats={["qr_code"]} components={{ finder: false }} />
            <div aria-hidden className="pointer-events-none absolute inset-[18%]">
              {["left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl"].map((c) => (
                <span key={c} className={`absolute size-10 border-brand ${c}`} />
              ))}
            </div>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^\d+$/.test(manual)) checkIn({ ticketId: BigInt(manual) });
            }}
          >
            <label htmlFor="manual" className="sr-only">Ticket number</label>
            <input id="manual" className="field" inputMode="numeric" placeholder="Or type a ticket number" value={manual} onChange={(e) => setManual(e.target.value)} />
            <button className="btn btn-ink">Check</button>
          </form>
        </div>

        <div className="hidden flex-col justify-center gap-4 rounded-3xl bg-surface p-8 md:flex">
          <p className="font-display text-4xl">Ready</p>
          <p className="text-muted">Point the camera at a ticket QR. The whole screen turns green or red so the gate can see it from a distance.</p>
          <ul className="flex flex-col gap-2 text-sm">
            <li><span className="font-semibold">Live QR:</span> the contract checks the phone&apos;s signature and rejects codes older than 60 seconds.</li>
            <li><span className="font-semibold">Used tickets</span> and tickets for other events are refused.</li>
          </ul>
        </div>
      </div>

      {verdict.kind !== "idle" && <ResultScreen verdict={verdict} onNext={reset} />}
    </section>
  );
}

function ResultScreen({ verdict, onNext }: { verdict: Exclude<Verdict, { kind: "idle" }>; onNext: () => void }) {
  const tone = verdict.kind === "ok" ? "bg-ok" : verdict.kind === "bad" ? "bg-bad" : "bg-ink";
  const settled = verdict.kind !== "checking";

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 p-8 text-center text-white transition-colors ${tone}`}
      onClick={() => settled && onNext()}
    >
      {verdict.kind === "checking" && (
        <>
          <span className="size-20 animate-spin rounded-full border-[6px] border-white/20 border-t-brand" />
          <p className="font-display text-4xl">Verifying on Stellar…</p>
          <p className="text-white/70">
            Ticket #{verdict.ticketId.toString()} · {verdict.live ? "checking the live QR signature" : "checking the ticket"}
          </p>
        </>
      )}
      {verdict.kind === "ok" && (
        <>
          <span className="pop grid size-32 place-items-center rounded-full bg-white text-ok">
            <svg viewBox="0 0 24 24" className="size-20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M5 12l5 5L20 7" />
            </svg>
          </span>
          <p className="font-display text-[clamp(48px,12vw,96px)] leading-none">Let them in</p>
          <p className="text-xl">
            Ticket #{verdict.ticketId.toString()} · {verdict.event}
          </p>
          <p className="text-white/85">
            Holder {shortAddress(verdict.owner)} · {verdict.live ? "live QR verified" : "marked used"} on Stellar
          </p>
          <a
            href={explorerTx(verdict.hash)}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-sm font-semibold underline underline-offset-4"
          >
            View check-in on Stellar Expert ↗
          </a>
        </>
      )}
      {verdict.kind === "bad" && (
        <>
          <span className="pop grid size-32 place-items-center rounded-full bg-white text-bad">
            <svg viewBox="0 0 24 24" className="size-20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </span>
          <p className="font-display text-[clamp(44px,11vw,88px)] leading-none">{verdict.title}</p>
          <p className="max-w-[36ch] text-xl">{verdict.detail}</p>
        </>
      )}
      {settled && (
        <button className="btn mt-4 !min-h-[60px] min-w-[220px] bg-white text-lg text-[#121212]" onClick={onNext}>
          Scan next
        </button>
      )}
    </div>
  );
}
