"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type Tab = { href: string; label: string; icon: ReactNode; exact?: boolean };

function isActive(path: string, tab: Tab) {
  return tab.exact ? path === tab.href : path === tab.href || path.startsWith(`${tab.href}/`);
}

export function AppTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const path = usePathname();

  return (
    <>
      <nav aria-label={label} className="hidden gap-1 border-b border-line md:flex">
        {tabs.map((t) => {
          const active = isActive(path, t);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              <span className="size-[18px]">{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </nav>

      <nav
        aria-label={label}
        className="app-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map((t) => {
            const active = isActive(path, t);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${active ? "text-ink" : "text-muted"}`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full transition ${active ? "bg-brand" : ""}`}>
                  <span className="size-5">{t.icon}</span>
                </span>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
