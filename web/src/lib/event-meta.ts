import { connection } from "next/server";
import { getEvent, type OrbitEvent } from "./orbitpass";

export async function getEventForMeta(eventId: number): Promise<OrbitEvent | null> {
  await connection();
  if (!Number.isInteger(eventId) || eventId < 1) return null;
  return getEvent(eventId).catch(() => null);
}
