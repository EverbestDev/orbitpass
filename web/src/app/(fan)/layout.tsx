import { Suspense, type ReactNode } from "react";
import { AppTabs, type Tab } from "@/components/app-tabs";
import { CompassIcon, TicketIcon, UserIcon } from "@/components/icons";

const tabs: Tab[] = [
  { href: "/discover", label: "Discover", icon: <CompassIcon /> },
  { href: "/tickets", label: "My tickets", icon: <TicketIcon /> },
  { href: "/account", label: "Account", icon: <UserIcon /> },
];

export default function FanLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense>
        <AppTabs tabs={tabs} label="Fan menu" />
      </Suspense>
      {children}
    </>
  );
}
