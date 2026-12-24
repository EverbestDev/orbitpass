"use client";

import Link from "next/link";
import { shortAddress } from "@/lib/format";
import { useAccount } from "./account-provider";

export function PassIdentity({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { address, name } = useAccount();
  if (!address) return null;
  const label = name ?? "My pass";

  return (
    <Link
      href="/account"
      aria-label={`${label}, account`}
      data-tip={label}
      onClick={onNavigate}
      className={`flex items-center gap-3 rounded-xl transition hover:bg-line/60 ${collapsed ? "size-11 justify-center" : "px-2 py-2"}`}
    >
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-bold uppercase text-brand">
        {[...label][0]}
      </span>
      {!collapsed && (
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold leading-tight">{label}</span>
          <span className="block truncate text-xs text-muted">{shortAddress(address)}</span>
        </span>
      )}
    </Link>
  );
}
