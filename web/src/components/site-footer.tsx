import Link from "next/link";
import { CONTRACT_ID, explorerContract } from "@/lib/config";
import { shortAddress } from "@/lib/format";
import { Wordmark } from "./logo";

const groups = [
  {
    title: "Fans",
    links: [
      { href: "/discover", label: "Discover events" },
      { href: "/tickets", label: "My tickets" },
      { href: "/account", label: "Account" },
    ],
  },
  {
    title: "Organisers",
    links: [
      { href: "/dashboard/events#new", label: "Create an event" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/dashboard/scan", label: "Gate scanner" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="band border-t border-line bg-cream text-sm text-muted">
      <div className="wrap grid gap-10 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div className="flex flex-col gap-3">
          <Wordmark className="text-ink" />
          <p className="max-w-[30ch]">Event tickets fans buy with Face ID. No wallet app, no fees, no touts.</p>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-ink">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-[#7cc81e]" />
            </span>
            Live on Stellar testnet
          </p>
        </div>
        {groups.map((g) => (
          <div key={g.title}>
            <p className="font-semibold text-ink">{g.title}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="font-semibold text-ink">On-chain</p>
          <ul className="mt-3 flex flex-col gap-2">
            <li>
              <a href={explorerContract(CONTRACT_ID)} className="hover:text-ink">
                Contract {shortAddress(CONTRACT_ID)} ↗
              </a>
            </li>
            <li>
              <a href="https://github.com/EverbestDev/orbitpass" className="hover:text-ink">
                Source on GitHub ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap mt-10 border-t border-line pt-6 text-xs">
        Built for Stellar Hacks: Full Orbit · Payments settle in test USDC
      </div>
    </footer>
  );
}
