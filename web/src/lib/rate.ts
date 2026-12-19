const SOURCE = "https://open.er-api.com/v6/latest/USD";
const TTL_MS = 60 * 60 * 1000;

let cached: { ngnPerUsd: number; updatedAt: string; fetchedAt: number } | null = null;

export async function getNgnRate(): Promise<{ ngnPerUsd: number; updatedAt: string } | null> {
  if (cached && Date.now() - cached.fetchedAt < TTL_MS) return cached;
  try {
    const res = await fetch(SOURCE, { cache: "no-store" });
    const body = (await res.json()) as { result: string; rates: Record<string, number>; time_last_update_utc: string };
    if (body.result !== "success" || !body.rates.NGN) return cached;
    cached = { ngnPerUsd: body.rates.NGN, updatedAt: body.time_last_update_utc, fetchedAt: Date.now() };
    return cached;
  } catch {
    return cached;
  }
}
