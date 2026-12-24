"use client";

import { useState } from "react";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon, PasskeyPanel } from "@/components/passkey-panel";
import { DeleteAccount } from "@/components/delete-account";
import { SignOutButton } from "@/components/sign-out-button";
import { CoinIcon, TicketIcon } from "@/components/icons";
import { Naira } from "@/components/naira";
import { explorerContract } from "@/lib/config";
import { formatUsdc, shortAddress } from "@/lib/format";

export default function Account() {
  const { address, name, status, balance, busy, error, topUp } = useAccount();

  if (status !== "ready" || !address) {
    return (
      <section className="band">
        <div className="wrap max-w-[480px]">
          <h1 className="font-display text-5xl">Account</h1>
          <p className="mb-6 mt-2 text-muted">Your OrbitPass pass is a Stellar account unlocked by Face ID or fingerprint.</p>
          <PasskeyPanel returning purpose="Sign in to see your balance and tickets." />
        </div>
      </section>
    );
  }

  const label = name ?? "My pass";

  return (
    <section className="band">
      <div className="wrap flex max-w-[960px] flex-col gap-6">
        <div>
          <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Account</h1>
          <p className="mt-2 text-sm text-muted">Your pass, your balance and your settings.</p>
        </div>

        <div className="relative overflow-hidden rounded-[28px] bg-ink text-white">
          <svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 size-full" fill="none" stroke="var(--brand)" aria-hidden>
            <g transform="rotate(-18 330 120)" strokeOpacity="0.16">
              <ellipse cx="330" cy="120" rx="70" ry="24" strokeWidth="1.5" />
              <ellipse cx="330" cy="120" rx="125" ry="44" />
              <ellipse cx="330" cy="120" rx="185" ry="66" />
              <circle cx="281" cy="103" r="3" fill="var(--brand)" stroke="none" />
            </g>
          </svg>

          <div className="relative flex items-center gap-4 p-6 sm:p-8">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand font-display text-2xl text-ink" aria-hidden>
              {label.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="truncate font-display text-2xl leading-tight">{label}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70">
                <CopyAddress address={address} />
                <a href={explorerContract(address)} className="underline-offset-4 hover:text-white hover:underline">
                  View on Stellar&nbsp;↗
                </a>
              </div>
            </div>
          </div>

          <div className="relative border-t-2 border-dashed border-white/15">
            <span aria-hidden className="absolute -left-3 -top-[13px] size-6 rounded-full bg-bg" />
            <span aria-hidden className="absolute -right-3 -top-[13px] size-6 rounded-full bg-bg" />
          </div>

          <div className="relative flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
            <div>
              <p className="text-sm text-white/70">Balance</p>
              <p className="mt-1 font-display text-[clamp(30px,4vw,40px)] leading-none">{balance === null ? "…" : formatUsdc(balance)}</p>
              {balance !== null && <Naira units={balance} className="mt-2 block text-sm text-white/70" />}
            </div>
            <div className="max-sm:w-full sm:text-end">
              <button className="btn btn-brand max-sm:w-full" disabled={busy} onClick={topUp}>
                {busy ? "Adding…" : "Get 100 test USDC"}
              </button>
              <p className="mt-2 text-xs text-white/60">Free test money, not real dollars</p>
            </div>
          </div>
        </div>
        {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}

        <div>
          <h2 className="font-display text-xl">How your pass works</h2>
          <ul className="mt-3 grid gap-3 lg:grid-cols-3">
            {perks.map((p) => (
              <li key={p.title} className="flex gap-4 rounded-3xl bg-surface p-5 lg:flex-col">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft p-2.5 text-brand-text">{p.icon}</span>
                <div>
                  <p className="text-sm font-semibold">{p.title}</p>
                  <p className="mt-1 text-sm text-muted">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-xl">Settings</h2>
          <div className="mt-3 flex flex-col gap-3">
            <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-semibold">Sign out</p>
                <p className="text-sm text-muted">Your tickets stay safe. Sign back in any time.</p>
              </div>
              <SignOutButton className="btn btn-ghost" />
            </div>
            <DeleteAccount />
          </div>
        </div>
      </div>
    </section>
  );
}

const perks = [
  { icon: <FingerprintIcon className="size-full" />, title: "Opens with you", body: "Face ID or your fingerprint. No password to remember." },
  { icon: <TicketIcon />, title: "Holds your tickets", body: "They're saved to your pass, so you can't lose them." },
  { icon: <CoinIcon />, title: "No fees to pay", body: "You pay the ticket price. OrbitPass covers the rest." },
];

function CopyAddress({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="rounded-lg bg-white/10 px-2 py-1 font-semibold hover:bg-white/20"
      aria-label="Copy your pass address"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
        } catch {
          return;
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : shortAddress(address)}
    </button>
  );
}
