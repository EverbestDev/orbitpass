"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { explorerTx } from "@/lib/config";
import { FingerprintIcon } from "./passkey-panel";

export type TxStep = "prepare" | "sign" | "chain" | "done" | "error";

export type TxState = {
  step: TxStep;
  title: string;
  prepareLabel: string;
  hash?: string;
  error?: string;
  failedAt?: TxStep;
};

const ORDER: TxStep[] = ["prepare", "sign", "chain", "done"];

export function useTx() {
  const [tx, setTx] = useState<TxState | null>(null);

  const start = useCallback((title: string, prepareLabel = "Preparing the transaction") => {
    setTx({ step: "prepare", title, prepareLabel });
  }, []);
  const step = useCallback((s: TxStep, extra?: Partial<TxState>) => setTx((t) => (t ? { ...t, ...extra, step: s } : t)), []);
  const fail = useCallback((error: string) => setTx((t) => (t ? { ...t, step: "error", error, failedAt: t.step } : t)), []);
  const close = useCallback(() => setTx(null), []);

  return { tx, start, step, fail, close };
}

export function TxSheet({ tx, onClose, success }: { tx: TxState | null; onClose: () => void; success?: ReactNode }) {
  const settled = tx?.step === "done" || tx?.step === "error";

  useEffect(() => {
    if (!settled) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settled, onClose]);

  if (!tx) return null;
  const at = ORDER.indexOf(tx.step === "error" ? (tx.failedAt ?? "sign") : tx.step);
  const rows: [TxStep, string, string][] = [
    ["prepare", tx.prepareLabel, "Checking the contract and your balance"],
    ["sign", "Confirm with Face ID or fingerprint", "Your passkey signs. OrbitPass pays the network fee"],
    ["chain", "Recording on Stellar", "Usually takes about 5 seconds"],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tx.title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => settled && onClose()}
    >
      <div
        className="relative w-full max-w-[460px] overflow-hidden rounded-t-[28px] bg-bg p-6 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]"
        style={{ animation: "sheet-in 0.35s cubic-bezier(0.2,0.8,0.2,1) both" }}
        onClick={(e) => e.stopPropagation()}
      >
        {tx.step === "done" ? (
          <>
            <Confetti />
            <div className="relative flex flex-col items-center gap-3 text-center">
              <span className="pop grid size-16 place-items-center rounded-full bg-brand text-ink">
                <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                  <path d="M5 12l5 5L20 7" />
                </svg>
              </span>
              {success}
              {tx.hash && (
                <a href={explorerTx(tx.hash)} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-text underline underline-offset-4">
                  View the transaction on Stellar Expert&nbsp;↗
                </a>
              )}
              <button type="button" className="text-sm text-muted hover:text-ink" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="font-display text-2xl">{tx.title}</p>
            <ol className="mt-5 flex flex-col gap-1">
              {rows.map(([key, label, hint], i) => {
                const failed = tx.step === "error" && i === at;
                const state = failed ? "failed" : i < at ? "done" : i === at ? "active" : "todo";
                return (
                  <li key={key} className={`flex items-start gap-3 rounded-2xl p-3 transition ${state === "active" ? "bg-brand-soft" : ""}`}>
                    <StepDot state={state} sign={key === "sign"} />
                    <div>
                      <p className={`font-semibold ${state === "todo" ? "text-muted" : ""}`}>{label}</p>
                      {state === "active" && <p className="text-sm text-muted">{hint}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
            {tx.step === "error" && (
              <div className="mt-4 flex flex-col gap-3">
                <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{tx.error}</p>
                <button type="button" className="btn btn-ink" onClick={onClose}>
                  Close
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StepDot({ state, sign }: { state: "done" | "active" | "todo" | "failed"; sign: boolean }) {
  if (state === "done") {
    return (
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-brand">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path d="M5 12l5 5L20 7" />
        </svg>
      </span>
    );
  }
  if (state === "failed") {
    return <span className="grid size-7 shrink-0 place-items-center rounded-full bg-bad font-bold text-white">!</span>;
  }
  if (state === "active") {
    return sign ? (
      <span className="grid size-7 shrink-0 animate-pulse place-items-center rounded-full bg-ink text-brand">
        <FingerprintIcon className="size-4" />
      </span>
    ) : (
      <span className="size-7 shrink-0 animate-spin rounded-full border-[3px] border-line border-t-ink" />
    );
  }
  return <span className="size-7 shrink-0 rounded-full border-2 border-line" />;
}

const PIECES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const dist = 120 + ((i * 37) % 90);
  return {
    x: `${Math.round(Math.cos(angle) * dist)}px`,
    y: `${Math.round(Math.sin(angle) * dist * 0.8 + 60)}px`,
    r: `${(i * 97) % 540}deg`,
    color: ["#b6f04a", "#5b4bff", "#ff8a3d", "#2ee6c5", "#0b0b0c"][i % 5],
    delay: `${(i % 7) * 25}ms`,
  };
});

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-14 z-10">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="absolute block h-3 w-1.5 rounded-sm"
          style={
            {
              background: p.color,
              "--x": p.x,
              "--y": p.y,
              "--r": p.r,
              animation: `confetti 1.1s cubic-bezier(0.1,0.7,0.3,1) ${p.delay} both`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
