"use client";

import { useEffect, useState } from "react";
import { TicketStub } from "./ticket-stub";

const PERIOD = 10;
const SCAN_MS = 1200;
const HOLD_MS = 4500;

type Mode = "live" | "shot";

const MODES: { id: Mode; label: string }[] = [
  { id: "live", label: "Scan Ada's ticket" },
  { id: "shot", label: "Scan a screenshot" },
];

const RESULT = {
  live: { title: "Let them in", detail: "Fresh code from Ada's phone", tone: "bg-ok", path: "M5 12l5 5L20 7" },
  shot: { title: "Turned away", detail: "This code is 3 minutes old", tone: "bg-bad", path: "M6 6l12 12M18 6L6 18" },
};

export function GateDemo() {
  const [tick, setTick] = useState(0);
  const [scan, setScan] = useState<{ mode: Mode; run: number; done: boolean }>({ mode: "live", run: 0, done: false });
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Plays both scans once, then waits for the visitor.
  useEffect(() => {
    if (!scan.done) {
      const timer = setTimeout(() => setScan((s) => ({ ...s, done: true })), SCAN_MS);
      return () => clearTimeout(timer);
    }
    if (touched || scan.mode === "shot") return;
    const timer = setTimeout(() => setScan((s) => ({ mode: "shot", run: s.run + 1, done: false })), HOLD_MS);
    return () => clearTimeout(timer);
  }, [scan, touched]);

  const live = scan.mode === "live";
  const result = RESULT[scan.mode];

  function pick(mode: Mode) {
    setTouched(true);
    setScan((s) => ({ mode, run: s.run + 1, done: false }));
  }

  return (
    <div className="rounded-[28px] border border-line bg-surface p-3 shadow-[0_40px_70px_-40px_rgb(17_24_39/0.55)] [--notch:var(--surface)] sm:p-4">
      <div role="group" aria-label="Pick what to scan at the gate" className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={scan.mode === m.id}
            onClick={() => pick(m.id)}
            className={`min-h-11 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold transition ${
              scan.mode === m.id ? "bg-ink text-white" : "text-muted hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div
        role="status"
        className={`mt-3 flex min-h-[64px] items-center gap-3.5 rounded-2xl px-4 py-2.5 transition-colors duration-200 ${scan.done ? `${result.tone} text-white` : "bg-white"}`}
      >
        {scan.done ? (
          <>
            <span className={`pop grid size-9 shrink-0 place-items-center rounded-full bg-white ${live ? "text-ok" : "text-bad"}`}>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={result.path} />
              </svg>
            </span>
            <span>
              <span className="block font-display text-xl leading-tight">{result.title}</span>
              <span className="block text-[13px] text-white/90">{result.detail}</span>
            </span>
          </>
        ) : (
          <>
            <span className="size-9 shrink-0 animate-spin rounded-full border-4 border-line border-t-brand-deep" />
            <span className="font-semibold">Checking the code…</span>
          </>
        )}
      </div>

      <div className="relative mx-auto mt-3 max-w-[420px]">
        <TicketStub
          title="Lagos Stellar Builders Night"
          date="Sat, 16 Jan · 4:00 PM"
          price="₦15,000"
          ticketNo="0042"
          holder="Ada"
          qrValue={`orbitpass:demo:${live ? Math.floor(tick / PERIOD) : "old"}`}
          eventId={1}
          live={live ? { secondsLeft: PERIOD - (tick % PERIOD), period: PERIOD } : undefined}
          status={live ? "valid" : "old"}
          note={live ? undefined : "Taken 3 minutes ago. The code has changed since."}
          tilt={false}
          compact
          qrSize={104}
        />
        {!scan.done && <span key={scan.run} aria-hidden className="scan-line" />}
      </div>
    </div>
  );
}
