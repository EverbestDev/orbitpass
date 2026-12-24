"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { OrganiserOnly } from "@/components/organiser-only";
import { useOrganiser } from "@/components/organiser-data";
import { errorMessage } from "@/lib/errors";
import { getEvent, getTicket, orbitpass, parseTicketQr, TicketStatus, type ScannedTicket } from "@/lib/orbitpass";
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
  return (
    <OrganiserOnly>
      <GateScanner />
    </OrganiserOnly>
  );
}

function GateScanner() {
  const { address } = useAccount();
  const [verdict, setVerdict] = useState<Verdict>({ kind: "idle" });
  const [manual, setManual] = useState("");
  const [count, setCount] = useState(0);
  const { events, reload } = useOrganiser();
  const [openedAt] = useState(() => Date.now() / 1000);
  // Tonight's event, or the next one coming up.
  const next = (events ?? [])
    .filter((e) => Number(e.event.starts_at) > openedAt - 12 * 3600)
    .sort((a, b) => Number(a.event.starts_at - b.event.starts_at))[0];
  const [cameraOff, setCameraOff] = useState(false);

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
      if (!event || event.organizer !== address) return bad("Wrong event", `This ticket is for ${event?.name ?? "another event"}. Sign in with the pass that created that event to scan it.`);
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
      reload();
      setVerdict({ kind: "ok", ticketId, event: event.name, owner: ticket.owner, live: !!signed, hash });
    } catch (err) {
      bad("Couldn't check in", errorMessage(err));
    }
  }

  function onCode(raw: string) {
    if (verdict.kind !== "idle") return;
    const scanned = parseTicketQr(raw);
    if (!scanned) return bad("Not an OrbitPass QR", "This code isn't an OrbitPass ticket.");
    checkIn(scanned);
  }

  const reset = () => setVerdict({ kind: "idle" });

  return (
    <section className="band">
      <div className="wrap flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Gate scanner</h1>
          <p className="mt-1 text-muted">Point the camera at a ticket. Each one gets in once.</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-ink sm:aspect-[4/3] sm:max-h-[62dvh] sm:w-full lg:max-h-none lg:h-[min(62dvh,560px)] lg:aspect-auto">
            <Scanner
              onScan={(codes) => codes[0] && onCode(codes[0].rawValue)}
              onError={() => setCameraOff(true)}
              paused={verdict.kind !== "idle"}
              formats={["qr_code"]}
              components={{ finder: false }}
              styles={{ container: { width: "100%", height: "100%", aspectRatio: "auto" }, video: { objectFit: "cover" } }}
            />
            {cameraOff ? (
              <div className="absolute inset-0 grid place-items-center bg-ink p-6 text-center text-bg">
                <div>
                  <p className="font-display text-2xl">Camera is off</p>
                  <p className="mx-auto mt-2 max-w-[34ch] text-sm text-white/70">
                    Allow the camera for this site in your browser, then reload. You can still type a ticket number.
                  </p>
                  <button type="button" className="btn btn-brand mt-5" onClick={() => window.location.reload()}>
                    Reload
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div aria-hidden className="pointer-events-none absolute inset-0 m-auto aspect-square h-[62%]">
                  {["left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl"].map((c) => (
                    <span key={c} className={`absolute size-10 border-brand ${c}`} />
                  ))}
                </div>
                <p className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-ink/70 px-3.5 py-1.5 text-sm font-semibold text-bg">
                  Ready to scan
                </p>
              </>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-3xl bg-brand-soft p-5">
              <p className="truncate text-sm font-semibold text-brand-text">{next ? next.event.name : "No upcoming event"}</p>
              <p className="mt-2 font-display text-4xl leading-none">
                {next ? `${next.checkedIn} of ${next.event.sold}` : "0"}
              </p>
              <p className="mt-1 text-xs text-brand-text">checked in</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-brand-text/15 pt-4">
                <div>
                  <dt className="text-xs text-brand-text">Still to come</dt>
                  <dd className="font-display text-2xl">{next ? next.event.sold - next.checkedIn : 0}</dd>
                </div>
                <div>
                  <dt className="text-xs text-brand-text">Scanned by you</dt>
                  <dd className="font-display text-2xl">{count}</dd>
                </div>
              </dl>
            </div>
            <form
              className="card flex flex-col gap-3 p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (/^\d+$/.test(manual)) checkIn({ ticketId: BigInt(manual) });
              }}
            >
              <label htmlFor="manual" className="font-semibold">
                Can&apos;t scan it?
              </label>
              <input id="manual" className="field" inputMode="numeric" placeholder="Ticket number" value={manual} onChange={(e) => setManual(e.target.value)} />
              <button className="btn btn-ink" disabled={!/^\d+$/.test(manual)}>
                Check in
              </button>
            </form>
            <p className="px-1 text-sm text-muted">Live QR codes change every 10 seconds, so a screenshot is refused after a minute.</p>
          </div>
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
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-sm"
      onClick={() => settled && onNext()}
    >
      <div
        className={`pop flex w-full max-w-[420px] flex-col items-center gap-4 rounded-[28px] p-7 text-center text-white shadow-2xl transition-colors ${tone}`}
        onClick={(e) => e.stopPropagation()}
      >
      {verdict.kind === "checking" && (
        <>
          <span className="size-16 animate-spin rounded-full border-[6px] border-white/20 border-t-brand" />
          <p className="font-display text-3xl">Verifying on Stellar…</p>
          <p className="text-white/70">
            Ticket #{verdict.ticketId.toString()} · {verdict.live ? "checking the live QR signature" : "checking the ticket"}
          </p>
        </>
      )}
      {verdict.kind === "ok" && (
        <>
          <span className="grid size-20 place-items-center rounded-full bg-white text-ok">
            <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M5 12l5 5L20 7" />
            </svg>
          </span>
          <p className="font-display text-[clamp(26px,7vw,32px)] leading-none">Let them in</p>
          <p className="text-lg">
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
            View check-in on Stellar Expert&nbsp;↗
          </a>
        </>
      )}
      {verdict.kind === "bad" && (
        <>
          <span className="grid size-20 place-items-center rounded-full bg-white text-bad">
            <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </span>
          <p className="font-display text-[clamp(26px,7vw,32px)] leading-none">{verdict.title}</p>
          <p className="max-w-[36ch]">{verdict.detail}</p>
        </>
      )}
      {settled && (
        <button className="btn mt-2 !min-h-[52px] w-full bg-white text-[#121212]" onClick={onNext}>
          Scan next
        </button>
      )}
      </div>
    </div>
  );
}
