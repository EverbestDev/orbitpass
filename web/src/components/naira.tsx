"use client";

import { useEffect, useState } from "react";
import { USDC_DECIMALS } from "@/lib/config";

let ratePromise: Promise<number | null> | undefined;

function loadRate() {
  ratePromise ??= fetch("/api/rate")
    .then((r) => (r.ok ? r.json() : null))
    .then((b) => (b?.ngnPerUsd as number) ?? null)
    .catch(() => null);
  return ratePromise;
}

export function useNgnRate() {
  const [rate, setRate] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    loadRate().then((r) => active && setRate(r));
    return () => {
      active = false;
    };
  }, []);
  return rate;
}

export function nairaFromUnits(units: bigint, rate: number): string {
  const usd = Number(units) / 10 ** USDC_DECIMALS;
  return `₦${Math.round(usd * rate).toLocaleString("en-NG")}`;
}

export function Naira({ units, className = "" }: { units: bigint; className?: string }) {
  const rate = useNgnRate();
  if (!rate) return null;
  return <span className={`whitespace-nowrap ${className}`}>≈ {nairaFromUnits(units, rate)}</span>;
}
