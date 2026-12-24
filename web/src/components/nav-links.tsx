"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount } from "./account-provider";
import { CalendarIcon, CompassIcon, GridIcon, PulseIcon, ScanIcon, TicketIcon, UserIcon } from "./icons";

const fanLinks = [
  { href: "/discover", label: "Discover", icon: <CompassIcon /> },
  { href: "/tickets", label: "My tickets", icon: <TicketIcon /> },
];
const accountLink = { href: "/account", label: "Account", icon: <UserIcon /> };
const organiserLinks = [
  { href: "/dashboard", label: "Dashboard", icon: <GridIcon /> },
  { href: "/dashboard/events", label: "My events", icon: <CalendarIcon /> },
  { href: "/dashboard/scan", label: "Scanner", icon: <ScanIcon /> },
  { href: "/dashboard/activity", label: "Activity", icon: <PulseIcon /> },
];
const startLink = { href: "/dashboard", label: "For organisers", icon: <GridIcon /> };

export function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { status, runsEvents } = useAccount();
  const path = usePathname();
  const signedIn = status === "ready";

  const groups = [
    { title: "Tickets", links: signedIn ? [...fanLinks, accountLink] : fanLinks },
    ...(signedIn && !runsEvents ? [] : [{ title: "Organiser", links: signedIn ? organiserLinks : [startLink] }]),
  ];

  return groups.map((g, i) => (
    <nav key={g.title} aria-label={g.title} className={`flex shrink-0 flex-col gap-1 ${collapsed && i > 0 ? "border-t border-line pt-6" : ""}`}>
      {!collapsed && <p className="px-3 pb-1.5 text-xs font-semibold text-muted">{g.title}</p>}
      {g.links.map((l) => {
        const active = path === l.href || (l.href !== "/dashboard" && path.startsWith(`${l.href}/`));
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-label={l.label}
            aria-current={active ? "page" : undefined}
            data-tip={l.label}
            onClick={onNavigate}
            className={`flex h-11 items-center gap-3 rounded-xl text-sm font-semibold transition ${collapsed ? "w-11 justify-center" : "px-3"} ${
              active ? "bg-ink text-bg" : "text-muted hover:bg-line/60 hover:text-ink"
            }`}
          >
            <span className={`size-5 shrink-0 ${active ? "text-brand" : ""}`}>{l.icon}</span>
            {!collapsed && <span className="truncate">{l.label}</span>}
          </Link>
        );
      })}
    </nav>
  ));
}
