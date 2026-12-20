// Every event gets its own artwork, derived from its id and name so it never changes.
export type Palette = { base: string; deep: string; a: string; b: string; ink: string };

const PALETTES: Palette[] = [
  { base: "#0f1a08", deep: "#0b0b0c", a: "#b6f04a", b: "#3d6b0a", ink: "#b6f04a" },
  { base: "#14103a", deep: "#0b0b14", a: "#7b6dff", b: "#ff6bcb", ink: "#c9c3ff" },
  { base: "#2a1206", deep: "#120804", a: "#ff8a3d", b: "#ffd166", ink: "#ffc58f" },
  { base: "#05232a", deep: "#04121a", a: "#2ee6c5", b: "#3d8bff", ink: "#9ff5e6" },
  { base: "#2a0717", deep: "#14040b", a: "#ff4d8d", b: "#ffb86b", ink: "#ffb3cf" },
  { base: "#0d1b33", deep: "#060c18", a: "#4da3ff", b: "#b6f04a", ink: "#a8d1ff" },
];

export function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function eventArt(id: number | bigint, name: string) {
  const h = hashOf(`${id}:${name}`);
  const palette = PALETTES[h % PALETTES.length];
  return {
    palette,
    tilt: (h >> 3) % 50 - 25,
    x: 55 + ((h >> 8) % 35),
    y: 20 + ((h >> 13) % 50),
    rings: 3 + ((h >> 18) % 3),
    initials: name
      .split(/\s+/)
      .filter((w) => /^[a-z0-9]/i.test(w))
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join(""),
  };
}
