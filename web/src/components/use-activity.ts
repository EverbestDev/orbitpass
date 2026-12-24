"use client";

import { useEffect, useState } from "react";
import { eventOf, fetchActivity, ticketEventMap, type Activity } from "@/lib/activity";

const POLL_MS = 8000;

export function useActivity(eventIds: number[]) {
  const [items, setItems] = useState<Activity[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const key = eventIds.join(",");

  useEffect(() => {
    let active = true;
    const ids = new Set(key.split(",").filter(Boolean).map(Number));
    const tick = () =>
      fetchActivity()
        .then((all) => {
          if (!active) return;
          const tickets = ticketEventMap(all);
          setItems(all.flatMap((a) => {
            const eventId = eventOf(a, tickets);
            return eventId !== undefined && ids.has(eventId) ? [{ ...a, eventId }] : [];
          }));
          setNow(Date.now());
        })
        .catch(() => active && setItems((prev) => prev ?? []));
    tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [key]);

  return { items, now };
}
