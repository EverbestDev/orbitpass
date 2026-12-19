import Link from "next/link";
import { HeaderAccount } from "./header-account";

const links = [
  { href: "/discover", label: "Discover" },
  { href: "/tickets", label: "My tickets" },
  { href: "/dashboard", label: "For organisers" },
];

export function SiteHeader() {
  return (
    <header className="band sticky top-0 z-20 !py-3.5 border-b border-line bg-bg/85 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="OrbitPass home">
          <span className="grid size-8 place-items-center rounded-[10px] bg-ink font-display text-base text-[#b6f04a]">
            O
          </span>
          <span className="font-display text-xl">orbitpass</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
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
        </nav>
      </div>
    </header>
  );
}
