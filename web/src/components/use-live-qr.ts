"use client";

import { useCallback, useEffect, useState } from "react";
import { CONTRACT_ID } from "@/lib/config";
import { deviceKey, gateKeySupported, sameKey, signedGateCode } from "@/lib/gate-key";
import { getGateKey, ticketQr } from "@/lib/orbitpass";

export const QR_PERIOD = 10;
const ROTATE_MS = QR_PERIOD * 1000;

export type LiveQr =
  | { state: "loading"; code: string }
  | { state: "off"; code: string }
  | { state: "elsewhere"; code: string }
  | { state: "live"; code: string; secondsLeft: number }
  | { state: "unsupported"; code: string };

export function useLiveQr(ticketId: bigint, enabled: boolean) {
  const plain = ticketQr(ticketId);
  const [qr, setQr] = useState<LiveQr>({ state: "loading", code: plain });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;

    (async () => {
      if (!enabled) return setQr({ state: "off", code: plain });
      if (!gateKeySupported()) return setQr({ state: "unsupported", code: plain });
      const [onChain, mine] = await Promise.all([getGateKey(ticketId), deviceKey()]);
      if (!active) return;
      if (!onChain) return setQr({ state: "off", code: plain });
      if (!sameKey(onChain, mine.publicKey)) return setQr({ state: "elsewhere", code: plain });

      let next = Date.now() + ROTATE_MS;
      const refresh = async () => {
        const code = await signedGateCode(CONTRACT_ID, ticketId);
        next = Date.now() + ROTATE_MS;
        if (active) setQr({ state: "live", code, secondsLeft: ROTATE_MS / 1000 });
      };
      await refresh();
      timer = setInterval(() => {
        const left = Math.max(0, Math.ceil((next - Date.now()) / 1000));
        if (left === 0) refresh();
        else if (active) setQr((q) => (q.state === "live" ? { ...q, secondsLeft: left } : q));
      }, 1000);
    })().catch(() => active && setQr({ state: "unsupported", code: plain }));

    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, [ticketId, enabled, plain, version]);

  const recheck = useCallback(() => setVersion((v) => v + 1), []);
  return { qr, recheck };
}

export async function devicePublicKey(): Promise<Uint8Array> {
  return (await deviceKey()).publicKey;
}
