"use client";

import { Suspense, type ReactNode } from "react";
import { useAccount } from "@/components/account-provider";
import { AccountChip, PasskeyPanel } from "@/components/passkey-panel";
import { AppTabs, type Tab } from "@/components/app-tabs";
import { OrganiserProvider } from "@/components/organiser-data";
import { CalendarIcon, GridIcon, PulseIcon, ScanIcon } from "@/components/icons";

const tabs: Tab[] = [
  { href: "/dashboard", label: "Overview", icon: <GridIcon />, exact: true },
  { href: "/dashboard/events", label: "Events", icon: <CalendarIcon /> },
  { href: "/dashboard/scan", label: "Scanner", icon: <ScanIcon /> },
  { href: "/dashboard/activity", label: "Activity", icon: <PulseIcon /> },
];

export default function OrganiserLayout({ children }: { children: ReactNode }) {
  const { address, status, runsEvents } = useAccount();

  if (status === "loading") {
    return (
      <section className="band">
        <div className="wrap h-64 animate-pulse rounded-3xl bg-surface" />
      </section>
    );
  }

  if (status !== "ready" || !address) {
    return (
      <section className="band">
        <div className="wrap max-w-[480px]">
          <p className="text-sm font-bold uppercase tracking-wider text-brand-text">For organisers</p>
          <h1 className="mt-1 font-display text-5xl">Sell tickets in USDC.</h1>
          <p className="mb-6 mt-2 text-muted">
            Create an event, share the link on WhatsApp, and get paid instantly on Stellar. Sign in with a passkey to start.
          </p>
          <PasskeyPanel returning purpose="Organisers sign in with a passkey too. Your sales land in this account." />
        </div>
      </section>
    );
  }

  return (
    <OrganiserProvider address={address}>
      <div className="band !pb-0 !pt-5">
        <div className="wrap flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold uppercase tracking-wider text-brand-text">Organiser</p>
            <div className="w-full sm:w-auto">
              <AccountChip />
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col [&>section]:!pt-6">{children}</div>
      {runsEvents && (
        <Suspense>
          <AppTabs tabs={tabs} label="Organiser menu" />
        </Suspense>
      )}
    </OrganiserProvider>
  );
}
