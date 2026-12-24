import { USDC_DECIMALS } from "./config";

const UNIT = 10n ** BigInt(USDC_DECIMALS);

export function toUnits(amount: string): bigint {
  const [whole, frac = ""] = amount.trim().split(".");
  return BigInt(whole || "0") * UNIT + BigInt(frac.padEnd(USDC_DECIMALS, "0").slice(0, USDC_DECIMALS));
}

export function formatUsdc(units: bigint): string {
  const whole = units / UNIT;
  const cents = (units % UNIT) / 10n ** BigInt(USDC_DECIMALS - 2);
  return cents === 0n ? `$${whole}` : `$${whole}.${cents.toString().padStart(2, "0")}`;
}

export function formatDate(unixSeconds: bigint | number): string {
  const date = new Date(Number(unixSeconds) * 1000);
  const now = new Date();
  // Show the year for old or far-off dates, so a wrong year is easy to spot
  const farAway = Math.abs(date.getTime() - now.getTime()) > 180 * 86_400_000;
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: farAway || date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    hour: "numeric",
    minute: "2-digit",
    // Link previews render on a UTC server, so use Nigerian time there
    timeZone: typeof window === "undefined" ? "Africa/Lagos" : undefined,
  }).format(date);
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
