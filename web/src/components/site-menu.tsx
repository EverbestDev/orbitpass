"use client";

import Link from "next/link";
import { useRef } from "react";
import { useAccount } from "./account-provider";
import { MenuIcon } from "./icons";
import { NavLinks } from "./nav-links";
import { PassIdentity } from "./pass-identity";
import { SignOutButton } from "./sign-out-button";

export function SiteMenu() {
  const { status } = useAccount();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="btn btn-ghost !min-h-[44px] !px-3 md:hidden" aria-label="Open menu" onClick={() => dialog.current?.showModal()}>
        <span className="size-5">
          <MenuIcon />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        className="site-menu m-0 me-auto h-dvh max-h-none w-[min(84vw,320px)] max-w-none bg-bg text-ink shadow-2xl backdrop:bg-ink/60"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="flex min-h-full flex-col gap-6 p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <p className="font-display text-2xl">Menu</p>
            <button type="button" className="btn btn-ghost !min-h-[40px] !px-3 text-sm" onClick={close}>
              Close
            </button>
          </div>
          <PassIdentity onNavigate={close} />
          <NavLinks onNavigate={close} />
          <div className="mt-auto flex flex-col gap-3">
            <Link href="/dashboard/events#new" className="btn btn-brand" onClick={close}>
              Create event
            </Link>
            {status === "ready" ? (
              <SignOutButton className="btn btn-ghost text-bad" onDone={close} />
            ) : (
              <Link href="/signin" className="btn btn-ghost" onClick={close}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
