"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount } from "./account-provider";
import { FingerprintIcon } from "./passkey-panel";

export function HeaderAccount() {
  const { status, signOut } = useAccount();
  const [open, setOpen] = useState(false);

  if (status === "loading") {
    return (
      <span aria-hidden className="btn btn-ghost invisible !min-h-[44px] !px-4 text-sm">
        Sign in
      </span>
    );
  }

  if (status !== "ready") {
    return (
      <Link href="/signin" className="btn btn-ghost !min-h-[44px] !px-4 text-sm">
        Sign in
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        className="btn btn-ghost !min-h-[44px] !px-3 text-sm"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(!open)}
      >
        <FingerprintIcon className="size-4 text-brand-text" />
        Signed in
      </button>
      {open && (
        <div role="menu" className="card absolute end-0 top-12 z-30 flex w-52 flex-col p-1.5 text-sm">
          <Link role="menuitem" href="/tickets" className="rounded-xl px-3 py-2.5 hover:bg-surface" onClick={() => setOpen(false)}>
            My tickets
          </Link>
          <Link role="menuitem" href="/account" className="rounded-xl px-3 py-2.5 hover:bg-surface" onClick={() => setOpen(false)}>
            Account
          </Link>
          <Link role="menuitem" href="/dashboard" className="rounded-xl px-3 py-2.5 hover:bg-surface" onClick={() => setOpen(false)}>
            Organiser dashboard
          </Link>
          <Link role="menuitem" href="/dashboard/scan" className="rounded-xl px-3 py-2.5 hover:bg-surface" onClick={() => setOpen(false)}>
            Gate scanner
          </Link>
          <button
            role="menuitem"
            className="rounded-xl px-3 py-2.5 text-start text-bad hover:bg-surface"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
