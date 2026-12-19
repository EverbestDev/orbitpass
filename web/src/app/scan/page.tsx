"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { AccountChip, PasskeyPanel } from "@/components/passkey-panel";
import { errorMessage, getEvent, getTicket, orbitpass, parseTicketQr, TicketStatus, type ScannedTicket } from "@/lib/orbitpass";
import { shortAddress } from "@/lib/format";

const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), { ssr: false });

type Verdict =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "ok"; ticketId: bigint; event: string; owner: string; live: boolean }
  | { kind: "bad"; title: string; detail: string };

export default function ScanPage() {
  const { address, status } = useAccount();
  const [verdict, setVerdict] = useState<Verdict>({ kind: "idle" });
  const [manual, setManual] = useState("");

  async function checkIn({ ticketId, signed }: ScannedTicket) {
    setVerdict({ kind: "checking" });
    try {
      const ticket = await getTicket(ticketId);
      if (!ticket) return setVerdict({ kind: "bad", title: "Not a ticket", detail: `No ticket #${ticketId} exists.` });
      const event = await getEvent(ticket.event_id);
      if (!event || event.organizer !== address) {
        return setVerdict({ kind: "bad", title: "Wrong event", detail: "This ticket is for an event you don't run." });
      }
      if (ticket.status === TicketStatus.Used) {
        return setVerdict({ kind: "bad", title: "Already used", detail: `Ticket #${ticketId} was checked in before.` });
      }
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
      await passkey.submit(tx);
      setVerdict({ kind: "ok", ticketId, event: event.name, owner: ticket.owner, live: !!signed });
    } catch (err) {
      setVerdict({ kind: "bad", title: "Couldn't check in", detail: errorMessage(err) });
    }
  }

  function onCode(raw: string) {
    if (verdict.kind === "checking") return;
    const scanned = parseTicketQr(raw);
    if (!scanned) return setVerdict({ kind: "bad", title: "Not an OrbitPass QR", detail: "This code isn't a ticket for this contract." });
    checkIn(scanned);
  }

  if (status !== "ready") {
    return (
      <section className="band">
        <div className="wrap max-w-[480px]">
          <h1 className="mb-6 font-display text-5xl">Gate scanner</h1>
          <PasskeyPanel returning purpose="Sign in with the organiser account that created the event." />
        </div>
      </section>
    );
  }

  const tone =
    verdict.kind === "ok" ? "bg-ok text-white" : verdict.kind === "bad" ? "bg-bad text-white" : "bg-surface";

  return (
    <section className="band">
      <div className="wrap grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-5xl">Gate scanner</h1>
          <AccountChip />
          <div className="overflow-hidden rounded-3xl bg-ink">
            <Scanner
              onScan={(codes) => codes[0] && onCode(codes[0].rawValue)}
              paused={verdict.kind === "checking"}
              formats={["qr_code"]}
            />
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

        <div className={`flex min-h-[320px] flex-col justify-center gap-3 rounded-3xl p-8 ${tone}`} aria-live="polite">
          {verdict.kind === "idle" && (
            <>
              <p className="font-display text-4xl">Ready</p>
              <p className="text-muted">Point the camera at a ticket QR.</p>
            </>
          )}
          {verdict.kind === "checking" && <p className="font-display text-4xl">Checking on-chain…</p>}
          {verdict.kind === "ok" && (
            <>
              <p className="font-display text-6xl">Let them in</p>
              <p className="text-lg">Ticket #{verdict.ticketId.toString()} · {verdict.event}</p>
              <p className="text-sm opacity-90">
                Holder {shortAddress(verdict.owner)} · {verdict.live ? "live QR verified" : "marked used"} on Stellar
              </p>
            </>
          )}
          {verdict.kind === "bad" && (
            <>
              <p className="font-display text-6xl">{verdict.title}</p>
              <p className="text-lg">{verdict.detail}</p>
            </>
          )}
          {(verdict.kind === "ok" || verdict.kind === "bad") && (
            <button className="btn mt-4 w-fit bg-white text-[#121212]" onClick={() => setVerdict({ kind: "idle" })}>
              Scan next
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
