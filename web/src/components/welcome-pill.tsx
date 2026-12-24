"use client";

import { useEffect } from "react";
import { useAccount } from "./account-provider";

const SHOW_MS = 4500;

export function WelcomePill() {
  const { welcome, dismissWelcome } = useAccount();
  const text = welcome && `${welcome.returning ? "Welcome back" : "Welcome to OrbitPass"}${welcome.name ? `, ${welcome.name}` : ""}`;

  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(dismissWelcome, SHOW_MS);
    return () => clearTimeout(timer);
  }, [text, dismissWelcome]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[max(16px,env(safe-area-inset-top))] z-40 flex justify-center px-4">
      {welcome && text && (
        <p className="welcome-pill flex max-w-full items-center gap-2.5 rounded-full bg-ink py-2 pe-5 ps-2 text-sm font-semibold text-white shadow-2xl">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-ink" aria-hidden>
            {welcome.name ? welcome.name.charAt(0).toUpperCase() : "👋"}
          </span>
          <span className="truncate">{text}</span>
        </p>
      )}
    </div>
  );
}
