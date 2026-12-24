"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useAccount } from "./account-provider";
import { CalendarIcon, CompassIcon, GridIcon, MenuIcon, PulseIcon, ScanIcon, TicketIcon, UserIcon } from "./icons";
import { SignOutButton } from "./sign-out-button";

const groups = [
  {
    title: "Fans",
    links: [
      { href: "/discover", label: "Discover events", icon: <CompassIcon /> },
      { href: "/tickets", label: "My tickets", icon: <TicketIcon /> },
      { href: "/account", label: "Account", icon: <UserIcon /> },
    ],
  },
  {
    title: "Organisers",
    links: [
      { href: "/dashboard", label: "Dashboard", icon: <GridIcon /> },
      { href: "/dashboard/events", label: "My events", icon: <CalendarIcon /> },
      { href: "/dashboard/scan", label: "Gate scanner", icon: <ScanIcon /> },
      { href: "/dashboard/activity", label: "Activity", icon: <PulseIcon /> },
    ],
  },
];

export function SiteMenu() {
  const { status } = useAccount();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="btn btn-ghost !min-h-[44px] !px-3" aria-label="Open menu" onClick={() => dialog.current?.showModal()}>
        <span className="size-5">
          <MenuIcon />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        className="site-menu m-0 ms-auto h-dvh max-h-none w-[min(84vw,320px)] max-w-none bg-bg text-ink shadow-2xl backdrop:bg-ink/60"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="flex min-h-full flex-col gap-6 p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <p className="font-display text-2xl">Menu</p>
            <button type="button" className="btn btn-ghost !min-h-[40px] !px-3 text-sm" onClick={close}>
              Close
            </button>
          </div>
          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="px-3 pb-1 text-xs font-semibold text-muted">{g.title}</p>
              {g.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={path === l.href ? "page" : undefined}
                  onClick={close}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 font-semibold ${path === l.href ? "bg-brand-soft" : "hover:bg-surface"}`}
                >
                  <span className="size-5">{l.icon}</span>
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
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
