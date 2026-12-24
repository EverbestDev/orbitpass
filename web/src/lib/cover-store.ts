import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONTRACT_ID } from "./config";

// Pictures sit in a folder beside the app, so this only works where the disk is kept between requests.
const dir = path.join(process.cwd(), ".data", "covers", CONTRACT_ID);
const MAX_BYTES = 600_000;

export const COVERS_ON = process.env.NEXT_PUBLIC_COVERS === "local";

export function decodeCover(base64: unknown): Buffer | null {
  if (typeof base64 !== "string" || base64.length > MAX_BYTES * 1.4) return null;
  const bytes = Buffer.from(base64, "base64");
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return isJpeg && bytes.length <= MAX_BYTES ? bytes : null;
}

export async function saveCover(eventId: number, bytes: Buffer) {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${eventId}.jpg`), bytes);
}

export async function readCover(eventId: number): Promise<Buffer | null> {
  if (!COVERS_ON || !Number.isInteger(eventId) || eventId < 1) return null;
  return readFile(path.join(dir, `${eventId}.jpg`)).catch(() => null);
}
