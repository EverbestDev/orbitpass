"use client";

import { useEffect, useState } from "react";
import { TicketStub } from "./ticket-stub";

const PERIOD = 10;
const SCAN_MS = 1200;
const HOLD_MS = 4500;

type Mode = "live" | "shot";

const MODES: { id: Mode; label: string }[] = [
  { id: "live", label: "Ada's live ticket" },
  { id: "shot", label: "A screenshot of it" },
];

const RESULT = {
  live: { title: "Let them in", detail: "Signed by Ada's phone seconds ago", tone: "bg-ok", path: "M5 12l5 5L20 7" },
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
    <div className="stage @container rounded-[28px] p-3 [--notch:#101112] sm:p-4">
      <p className="px-2 pb-3 pt-1 text-sm font-semibold text-white">
        You&apos;re at the gate. <span className="font-normal text-white/65">Pick what to scan.</span>
      </p>
      <div role="group" aria-label="What to scan" className="grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={scan.mode === m.id}
            onClick={() => pick(m.id)}
            className={`min-h-11 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold transition ${
              scan.mode === m.id ? "bg-white text-ink" : "text-white/75 hover:text-white"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative mx-auto mt-4 max-w-[420px]">
        <TicketStub
          title="Ijebu Tech Meetup 2027"
          date="Sat, 16 Jan · 4:00 PM"
          price="₦15,000"
          ticketNo="0042"
          holder="Ada"
          qrValue={`orbitpass:demo:${live ? Math.floor(tick / PERIOD) : "old"}`}
          eventId={7}
          live={live ? { secondsLeft: PERIOD - (tick % PERIOD), period: PERIOD } : undefined}
          status={live ? "valid" : "old"}
          note={live ? undefined : "Taken 3 minutes ago. The real code has changed 18 times since."}
          tilt={false}
          qrSize={112}
        />
        {!scan.done && <span key={scan.run} aria-hidden className="scan-line" />}
      </div>

      <div
        role="status"
        className={`mt-4 flex min-h-[72px] items-center gap-3.5 rounded-2xl px-4 py-3 text-white transition-colors duration-200 ${scan.done ? result.tone : "bg-white/10"}`}
      >
        {scan.done ? (
          <>
            <span className={`pop grid size-10 shrink-0 place-items-center rounded-full bg-white ${live ? "text-ok" : "text-bad"}`}>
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
            <span className="size-10 shrink-0 animate-spin rounded-full border-4 border-white/20 border-t-brand" />
            <span className="font-semibold">Checking the code…</span>
          </>
        )}
      </div>
    </div>
  );
}
