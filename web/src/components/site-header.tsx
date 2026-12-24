import Link from "next/link";
import { Suspense } from "react";
import { HeaderAccount } from "./header-account";
import { Wordmark } from "./logo";
import { SiteMenu } from "./site-menu";

const links = [
  { href: "/discover", label: "Discover" },
  { href: "/tickets", label: "My tickets" },
  { href: "/dashboard", label: "For organisers" },
];

export function SiteHeader() {
  return (
    <header className="band sticky top-0 z-20 !py-3.5 border-b border-line bg-bg/85 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-4">
        <Link href="/" aria-label="OrbitPass home">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hidden whitespace-nowrap rounded-full px-3 py-2 font-semibold text-muted hover:text-ink lg:inline-flex"
            >
              {l.label}
            </Link>
          ))}
          <HeaderAccount />
          <Link href="/dashboard/events#new" className="btn btn-brand hidden !min-h-[44px] !px-4 text-sm sm:inline-flex">
            Create event <span aria-hidden>→</span>
          </Link>
          <Suspense fallback={<span className="w-[46px]" />}>
            <SiteMenu />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
