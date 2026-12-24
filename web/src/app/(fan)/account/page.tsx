"use client";

import Link from "next/link";
import { useAccount } from "@/components/account-provider";
import { FingerprintIcon, PasskeyPanel } from "@/components/passkey-panel";
import { DeleteAccount } from "@/components/delete-account";
import { SignOutButton } from "@/components/sign-out-button";
import { Naira } from "@/components/naira";
import { explorerContract } from "@/lib/config";
import { formatUsdc, shortAddress } from "@/lib/format";

export default function Account() {
  const { address, name, status, balance, busy, topUp } = useAccount();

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

  return (
    <section className="band">
      <div className="wrap grid max-w-[920px] gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">Account</h1>

          <div className="rounded-3xl bg-ink p-6 text-bg">
            <div className="flex items-center gap-2 text-sm text-[#b6f04a]">
              <FingerprintIcon className="size-4" />
              Passkey pass
            </div>
            <p className="mt-2 break-words font-display text-3xl">{name ?? "My pass"}</p>
            <p className="mt-6 text-sm opacity-70">Balance</p>
            <p className="font-display text-5xl leading-none">{balance === null ? "…" : formatUsdc(balance)}</p>
            {balance !== null && <Naira units={balance} className="mt-1 block text-sm opacity-70" />}
            <a href={explorerContract(address)} className="mt-6 inline-block text-sm underline underline-offset-4 opacity-80">
              {shortAddress(address)} on Stellar
            </a>
          </div>

          <button className="btn btn-brand" disabled={busy} onClick={topUp}>
            {busy ? "Adding…" : "Get 100 test USDC"}
          </button>
          <p className="-mt-2 text-xs text-muted">Testnet only: free test money so you can try buying a ticket.</p>
        </div>

        <div className="flex flex-col gap-4 md:pt-[76px]">
          <div className="card divide-y divide-line">
            <Row href="/tickets" title="My tickets" detail="Show a ticket's live QR at the gate" />
            <Row href="/discover" title="Discover events" detail="Events on sale right now" />
            <Row href="/dashboard" title="Organiser dashboard" detail="Run your own events with this pass" />
          </div>

          <div className="card p-5 text-sm">
            <p className="font-semibold">How your pass works</p>
            <p className="mt-1 text-muted">
              There&apos;s no password or seed phrase. Your phone&apos;s Face ID or fingerprint unlocks a smart account that holds your
              tickets on Stellar. OrbitPass pays the network fees.
            </p>
          </div>

          <SignOutButton className="btn btn-ghost" />
          <DeleteAccount />
        </div>
      </div>
    </section>
  );
}

function Row({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 p-4 hover:bg-surface">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
      <span aria-hidden className="text-muted">→</span>
    </Link>
  );
}
