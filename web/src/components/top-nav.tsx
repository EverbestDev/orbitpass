"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/discover", label: "Discover" },
  { href: "/tickets", label: "My tickets" },
  { href: "/dashboard", label: "For organisers" },
];

export function TopNav() {
  const path = usePathname();

  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex lg:gap-2">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
              active ? "bg-ink text-bg" : "text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
