import { connection } from "next/server";
import { getNgnRate } from "@/lib/rate";

export async function GET() {
  await connection();
  const rate = await getNgnRate();
  if (!rate) return Response.json({ error: "Rate unavailable" }, { status: 503 });
  return Response.json({ ngnPerUsd: rate.ngnPerUsd, updatedAt: rate.updatedAt });
}
