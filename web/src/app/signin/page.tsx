"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAccount } from "@/components/account-provider";
import { PasskeyPanel } from "@/components/passkey-panel";

const MAX_WAIT_MS = 4000;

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
  const { status, home } = useAccount();
  const router = useRouter();

  useEffect(() => {
    if (status !== "ready") return;
    if (home) {
      router.replace(home);
      return;
    }
    const timer = setTimeout(() => router.replace("/discover"), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [status, home, router]);

  if (status === "ready") {
    return (
      <section className="band" role="status">
        <span className="sr-only">Signing you in…</span>
        <div className="wrap">
          <div className="shimmer h-10 w-48 rounded-xl" />
          <div className="shimmer mt-6 h-64 rounded-3xl" />
        </div>
      </section>
    );
  }

  return (
    <section className="glow band">
      <div className="wrap max-w-[960px]">
        <h1 className="text-center font-display text-[clamp(26px,4vw,38px)] leading-[1.05]">Sign in to OrbitPass</h1>
        <p className="mx-auto mt-3 max-w-[32rem] text-center text-muted">
          One pass for everything. Fans and organisers both sign in with Face ID or a fingerprint, with no password to remember.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 max-md:order-last">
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
          <PasskeyPanel purpose="New here? Continue creates your pass in seconds." />
        </div>
      </div>
    </section>
  );
}
