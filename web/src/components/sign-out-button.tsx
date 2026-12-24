"use client";

import { useRef, type ReactNode } from "react";
import { useAccount } from "./account-provider";

export function SignOutButton({ className, children = "Sign out", label, onDone }: { className?: string; label?: string; children?: ReactNode; onDone?: () => void }) {
  const { signOut, busy } = useAccount();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className={className} aria-label={label} data-tip={label} onClick={() => dialog.current?.showModal()}>
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-label="Sign out"
        className="m-auto w-[min(92vw,400px)] rounded-[24px] bg-bg p-6 text-start text-ink shadow-2xl backdrop:bg-ink/60"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <p className="font-display text-2xl">Sign out?</p>
        <p className="mt-2 text-sm font-normal text-muted">
          Your tickets stay safe in your account. Sign in again with Face ID or fingerprint to see them.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-ghost" onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-ink"
            disabled={busy}
            onClick={async () => {
              await signOut();
              close();
              onDone?.();
            }}
          >
            Sign out
          </button>
        </div>
      </dialog>
    </>
  );
}
