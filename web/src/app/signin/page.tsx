"use client";

import Link from "next/link";
import { useAccount } from "@/components/account-provider";
import { PasskeyPanel } from "@/components/passkey-panel";

const roles = [
  {
    href: "/tickets",
    title: "I'm going to an event",
    body: "See your tickets, show the QR at the gate, or resell a ticket you can't use.",
    cta: "Go to my tickets",
  },
  {
    href: "/dashboard",
    title: "I'm an organiser",
    body: "Create events, share links on WhatsApp, track sales and check people in.",
    cta: "Go to my dashboard",
  },
];

export default function SignIn() {
  const { status } = useAccount();

  return (
    <section className="glow band">
      <div className="wrap max-w-[960px]">
        <h1 className="text-center font-display text-[clamp(36px,6vw,56px)] leading-[1.05]">Sign in to OrbitPass</h1>
        <p className="mx-auto mt-3 max-w-[32rem] text-center text-muted">
          One pass for everything. Fans and organisers both sign in with Face ID or a fingerprint, with no password to remember.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {roles.map((r) => (
              <Link key={r.href} href={r.href} className="card group flex flex-col gap-2 p-6 transition hover:-translate-y-0.5">
                <p className="font-display text-2xl">{r.title}</p>
                <p className="text-sm text-muted">{r.body}</p>
                <span className="mt-2 font-semibold text-brand-text">
                  {r.cta} <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
          {status === "ready" ? (
            <div className="card flex flex-col justify-center gap-2 p-6">
              <p className="font-display text-2xl">You&apos;re signed in</p>
              <p className="text-sm text-muted">Pick where you want to go on the left.</p>
            </div>
          ) : (
            <PasskeyPanel purpose="New here? Continue creates your pass in seconds." />
          )}
        </div>
      </div>
    </section>
  );
}
