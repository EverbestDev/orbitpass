"use client";

import Link from "next/link";
import { Suspense, useState, type ReactNode, type SyntheticEvent } from "react";
import { useAccount } from "./account-provider";
import { PanelIcon, PlusIcon, SignOutIcon } from "./icons";
import { OrbitMark, Wordmark } from "./logo";
import { NavLinks } from "./nav-links";
import { PassIdentity } from "./pass-identity";
import { SignOutButton } from "./sign-out-button";

const KEY = "orbitpass:sidebar";

// Signed in on md and up: the sidebar replaces the top header.
export function AppShell({ header, children }: { header: ReactNode; children: ReactNode }) {
  const signedIn = useAccount().status === "ready";

  return (
    <div className="flex flex-1">
      {signedIn && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={signedIn ? "contents md:hidden" : "contents"}>{header}</div>
        {children}
      </div>
    </div>
  );
}

function Sidebar() {
  // Only rendered after sign-in resolves in the browser, so window is safe here.
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem(KEY);
    return saved ? saved === "collapsed" : window.innerWidth < 1024;
  });
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);

  function toggle() {
    localStorage.setItem(KEY, collapsed ? "expanded" : "collapsed");
    setCollapsed(!collapsed);
    setTip(null);
  }

  function showTip(e: SyntheticEvent) {
    const el = (e.target as Element).closest<HTMLElement>("[data-tip]");
    const box = el?.getBoundingClientRect();
    setTip(collapsed && el && box ? { label: el.dataset.tip!, top: box.top + box.height / 2 } : null);
  }

  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const action = `flex h-11 items-center gap-3 rounded-xl text-sm font-semibold transition ${collapsed ? "w-11 justify-center" : "w-full px-3"}`;

  return (
    <aside
      className={`sticky top-0 hidden h-dvh shrink-0 border-e border-line bg-cream transition-[width] duration-200 md:block ${collapsed ? "w-[76px]" : "w-[256px]"}`}
      onMouseOver={showTip}
      onMouseLeave={() => setTip(null)}
      onFocus={showTip}
      onBlur={() => setTip(null)}
    >
      <div className={`flex h-full flex-col gap-6 overflow-y-auto overflow-x-hidden py-4 [scrollbar-width:none] ${collapsed ? "items-center px-4" : "px-3"}`}>
        <div className={`flex shrink-0 items-center ${collapsed ? "flex-col gap-3" : "justify-between ps-3"}`}>
          <Link href="/" aria-label="OrbitPass home">
            {collapsed ? <OrbitMark className="size-9" /> : <Wordmark />}
          </Link>
          <button
            type="button"
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            data-tip={toggleLabel}
            onClick={toggle}
            className="grid size-10 place-items-center rounded-xl text-muted transition hover:bg-line/60 hover:text-ink"
          >
            <span className={`size-5 ${collapsed ? "-scale-x-100" : ""}`}>
              <PanelIcon />
            </span>
          </button>
        </div>

        <Suspense>
          <NavLinks collapsed={collapsed} />
        </Suspense>

        <div className="mt-auto flex shrink-0 flex-col gap-2">
          <Link
            href="/dashboard/events#new"
            aria-label="Create event"
            data-tip="Create event"
            className={`btn btn-brand !min-h-[44px] text-sm ${collapsed ? "w-11 !px-0" : ""}`}
          >
            <span className="size-5">
              <PlusIcon />
            </span>
            {!collapsed && "Create event"}
          </Link>
          <div className="my-2 border-t border-line" />
          <PassIdentity collapsed={collapsed} />
          <SignOutButton label="Sign out" className={`${action} text-muted hover:bg-bad/10 hover:text-bad`}>
            <span className="size-5 shrink-0">
              <SignOutIcon />
            </span>
            {!collapsed && "Sign out"}
          </SignOutButton>
        </div>
      </div>

      {tip && (
        <span
          role="tooltip"
          style={{ top: tip.top }}
          className="pointer-events-none fixed left-[84px] z-40 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-bg shadow-lg"
        >
          {tip.label}
        </span>
      )}
    </aside>
  );
}
