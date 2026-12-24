const KEY = "orbitpass:name:";

export function saveName(address: string, name: string) {
  localStorage.setItem(KEY + address, name);
}

export function forgetName(address: string) {
  localStorage.removeItem(KEY + address);
}

export function savedName(address: string): string | null {
  return localStorage.getItem(KEY + address);
}

// The kit builds the passkey's user id as "name:time:random", so the name comes back with every signature.
export function nameFromHandle(handle: ArrayBuffer | null | undefined): string | null {
  if (!handle) return null;
  const match = new TextDecoder().decode(handle).match(/^(.+):\d{13}:[\d.e-]+$/);
  return match?.[1].trim() || null;
}

// Stored on the device that made the pass as "name - date".
export function nameFromNickname(nickname?: string): string | null {
  return nickname?.replace(/ - [\d./-]+$/, "").trim() || null;
}
