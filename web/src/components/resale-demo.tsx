"use client";

import { useState } from "react";

const FACE = 15_000;
const MIN = 5_000;
const MAX = 40_000;

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export function ResaleDemo() {
  const [ask, setAsk] = useState(27_500);
  const ok = ask <= FACE;
  const at = (n: number) => `${((n - MIN) / (MAX - MIN)) * 100}%`;

  return (
    <div className="card p-5 sm:p-7">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor="resale-ask" className="font-semibold">Your resale price</label>
        <span className="text-muted">You paid {naira(FACE)}</span>
      </div>
      <p className={`mt-3 font-display text-[40px] leading-none tabular-nums transition-colors ${ok ? "text-ink" : "text-bad"}`}>{naira(ask)}</p>

      <div className="relative mt-6">
        <input
          id="resale-ask"
          type="range"
          min={MIN}
          max={MAX}
          step={500}
          value={ask}
          onChange={(e) => setAsk(Number(e.target.value))}
          aria-valuetext={`${naira(ask)}, ${ok ? "allowed" : "refused"}`}
          className="range"
          style={{ "--cap": at(FACE), "--at": at(ask), "--fill": ok ? "var(--brand-deep)" : "var(--bad)" } as React.CSSProperties}
        />
        <div className="relative mt-1 h-5 text-xs font-semibold text-muted" aria-hidden>
          <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: at(FACE) }}>Most you can ask</span>
        </div>
      </div>

      <p role="status" className={`mt-5 rounded-2xl px-4 py-3.5 text-sm ${ok ? "bg-brand-soft text-brand-text" : "bg-bad/10 text-bad"}`}>
        <span className="block font-bold">{ok ? "Listed for resale" : "Refused by the contract"}</span>
        {ok ? `The buyer pays ${naira(ask)} straight to you.` : `Bring it down to ${naira(FACE)} or less to list it.`}
      </p>
    </div>
  );
}
