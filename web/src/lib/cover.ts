import { UserError } from "./errors";

export const coversOn = process.env.NEXT_PUBLIC_COVERS === "local";

const WIDTH = 1200;
const HEIGHT = 720;

// Crops to the card shape and re-encodes, which also strips location data from phone photos.
export async function prepareCover(file: File): Promise<string> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new UserError("That file isn't a picture we can read. Try a JPG or PNG.");
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

let version = 0;
const listeners = new Set<() => void>();

export const coverVersion = {
  get: () => version,
  bump() {
    version = Date.now();
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

export async function coverSaved(eventId: number): Promise<boolean> {
  const res = await fetch(`/api/cover/${eventId}`, { cache: "no-store" });
  return res.status === 200;
}
