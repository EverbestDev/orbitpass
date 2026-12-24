"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/errors";
import { getUsdcBalance, listEvents } from "@/lib/orbitpass";

type Status = "loading" | "signed-out" | "ready";

type AccountState = {
  address: string | null;
  name: string | null;
  status: Status;
  balance: bigint | null;
  runsEvents: boolean;
  home: string | null;
  welcome: { name: string | null; returning: boolean } | null;
  dismissWelcome: () => void;
  setRunsEvents: (owner: string, value: boolean) => void;
  busy: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  create: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  topUp: () => Promise<void>;
};

const AccountContext = createContext<AccountState | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [balance, setBalance] = useState<bigint | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [organiser, setOrganiser] = useState<{ owner: string; value: boolean } | null>(null);
  const setRunsEvents = useCallback((owner: string, value: boolean) => setOrganiser({ owner, value }), []);

  const [pass, setPass] = useState<{ owner: string; name: string | null } | null>(null);

  const [justIn, setJustIn] = useState<{ owner: string; returning: boolean } | null>(null);
  const dismissWelcome = useCallback(() => setJustIn(null), []);

  const refreshBalance = useCallback(async () => {
    if (address) setBalance(await getUsdcBalance(address));
  }, [address]);

  useEffect(() => {
    let cancelled = false;
    import("@/lib/passkey")
      .then((p) => p.restoreSession())
      .then((id) => {
        if (cancelled) return;
        setAddress(id);
        setStatus(id ? "ready" : "signed-out");
      })
      .catch(() => !cancelled && setStatus("signed-out"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!address) return;
    let active = true;
    getUsdcBalance(address).then((b) => active && setBalance(b));
    import("@/lib/passkey")
      .then((p) => p.passName(address))
      .catch(() => null)
      .then((name) => active && setPass({ owner: address, name }));
    listEvents()
      .then((all) => active && setRunsEvents(address, all.some((e) => e.event.organizer === address)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [address, setRunsEvents]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const value: AccountState = {
    address,
    name: pass?.owner === address ? pass.name : null,
    status,
    balance,
    runsEvents: organiser?.owner === address && organiser.value,
    // Where to land after sign-in; null until we know if they run events.
    home: address && organiser?.owner === address ? (organiser.value ? "/dashboard" : "/discover") : null,
    // Waits for the name, so the greeting never changes while it shows.
    welcome: justIn && justIn.owner === address && pass?.owner === address ? { name: pass.name, returning: justIn.returning } : null,
    dismissWelcome,
    setRunsEvents,
    busy,
    error,
    refreshBalance,
    signIn: () =>
      run(async () => {
        const id = await (await import("@/lib/passkey")).signIn();
        setAddress(id);
        setJustIn({ owner: id, returning: true });
        setStatus("ready");
      }),
    create: (name) =>
      run(async () => {
        const id = await (await import("@/lib/passkey")).createAccount(name);
        setAddress(id);
        setJustIn({ owner: id, returning: false });
        setStatus("ready");
      }),
    signOut: () =>
      run(async () => {
        await (await import("@/lib/passkey")).signOut();
        setAddress(null);
        setBalance(null);
        setStatus("signed-out");
      }),
    deleteAccount: async () => {
      await (await import("@/lib/passkey")).deleteAccount(address!);
      setAddress(null);
      setBalance(null);
      setStatus("signed-out");
    },
    topUp: () =>
      run(async () => {
        const res = await fetch("/api/faucet", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ to: address }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Top-up failed");
        setBalance(await getUsdcBalance(address!));
      }),
  };

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside AccountProvider");
  return ctx;
}
