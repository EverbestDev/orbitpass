"use client";

import { useState } from "react";
import { useAccount } from "./account-provider";
import { SignOutButton } from "./sign-out-button";
import { formatUsdc, shortAddress } from "@/lib/format";
import { explorerContract } from "@/lib/config";
import { InAppBrowserNotice } from "./in-app-browser-notice";

export function FingerprintIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden>
      <path d="M12 11v3c0 2-.5 4-1.5 5.5" />
      <path d="M8.5 9.5A3.5 3.5 0 0 1 15.5 11v2c0 2.5-.6 4.8-1.8 6.8" />
      <path d="M5.5 15c.3-1 .5-2.2.5-3.5a6 6 0 0 1 11.5-2.4" />
      <path d="M18 12.5v.5c0 1.6-.2 3.2-.7 4.7" />
      <path d="M4.2 9A8 8 0 0 1 19.5 7" />
    </svg>
  );
}

export function PasskeyPanel({ purpose, returning = false }: { purpose: string; returning?: boolean }) {
  const { status, busy, error, signIn, create } = useAccount();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(!returning);

  if (status === "loading") {
    return <div className="shimmer h-72 rounded-3xl" />;
  }

  return (
    <div className="card flex flex-col gap-4 overflow-hidden p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-brand">
          <FingerprintIcon className="size-7" />
          <span className="absolute -right-1 -top-1 size-3.5 rounded-full border-2 border-bg bg-brand" />
        </span>
        <div>
          <p className="text-lg font-bold leading-snug">{creating ? "Create your pass" : "Welcome back"}</p>
          <p className="text-sm text-muted">{purpose}</p>
        </div>
      </div>

      <ul className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {["No app", "No password", "No fees"].map((t) => (
          <li key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-brand-text">
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
              <path d="M5 12l5 5L20 7" />
            </svg>
            {t}
          </li>
        ))}
      </ul>

      <InAppBrowserNotice />

      {creating ? (
        <>
          <label htmlFor="passkey-name" className="text-sm font-semibold">
            Your name
          </label>
          <input
            id="passkey-name"
            className="field"
            placeholder="e.g. Ada"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={40}
            required
          />
          <button className="btn btn-brand" disabled={busy || !name.trim()} onClick={() => create(name.trim())}>
            <FingerprintIcon />
            {busy ? "Confirm on your phone…" : "Continue"}
          </button>
          <button className="btn btn-ghost" disabled={busy} onClick={signIn}>
            I&apos;ve used OrbitPass before
          </button>
        </>
      ) : (
        <>
          <button className="btn btn-brand" disabled={busy} onClick={signIn}>
            <FingerprintIcon />
            {busy ? "Confirm on your phone…" : "Sign in with Face ID"}
          </button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => setCreating(true)}>
            New here? Create a pass
          </button>
        </>
      )}

      {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
      <p className="text-xs text-muted">Your pass stays on this device, secured by Face ID, fingerprint or your screen lock.</p>
    </div>
  );
}

export function AccountChip() {
  const { address, balance, busy, topUp } = useAccount();
  if (!address) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface p-3 text-sm">
      <a href={explorerContract(address)} className="font-semibold underline-offset-4 hover:underline">
        {shortAddress(address)}
      </a>
      <span className="rounded-full bg-bg px-2.5 py-1 font-bold">
        {balance === null ? "…" : `${formatUsdc(balance)} USDC`}
      </span>
      <button className="rounded-full px-2.5 py-1 font-semibold text-volt hover:underline" disabled={busy} onClick={topUp}>
        {busy ? "Working…" : "+ Get 100 test USDC"}
      </button>
      <SignOutButton className="ms-auto rounded-full px-2.5 py-1 text-muted hover:text-ink md:hidden" />
    </div>
  );
}
