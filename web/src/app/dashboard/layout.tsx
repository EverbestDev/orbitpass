"use client";

import { Suspense, type ReactNode } from "react";
import { useAccount } from "@/components/account-provider";
import { AccountChip } from "@/components/passkey-panel";
import { SignInSplit } from "@/components/sign-in-split";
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
      <SignInSplit
        returning
        show="sales"
        title="Sell tickets and get paid as they sell"
        body="Create an event, share the link on WhatsApp and watch sales come in. Each payment lands in your account straight away, in USDC."
        purpose="Sign in with the pass you use for your events."
      />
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
