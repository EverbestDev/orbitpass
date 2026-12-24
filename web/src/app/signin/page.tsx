"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAccount } from "@/components/account-provider";
import { SignInSplit } from "@/components/sign-in-split";

const MAX_WAIT_MS = 4000;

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
    <SignInSplit
      show="ticket"
      title="Sign in to OrbitPass"
      body="One pass for buying tickets and running events. Use Face ID or a fingerprint, with no password to remember."
      purpose="New here? Continue creates your pass in seconds."
    />
  );
}
