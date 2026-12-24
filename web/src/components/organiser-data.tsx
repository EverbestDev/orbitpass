"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useAccount } from "./account-provider";
import { listEvents, listTickets, TicketStatus, type OrbitEvent, type Ticket } from "@/lib/orbitpass";

export type OrgEvent = { id: number; event: OrbitEvent; checkedIn: number; listed: number };
export type OrgTicket = { id: bigint; ticket: Ticket };

type OrganiserState = { events: OrgEvent[] | null; tickets: OrgTicket[]; reload: () => void };

const OrganiserContext = createContext<OrganiserState | null>(null);

async function fetchOrganiser(address: string) {
  const [events, tickets] = await Promise.all([listEvents(), listTickets()]);
  const mine = events.filter((e) => e.event.organizer === address);
  const ids = new Set(mine.map((e) => e.id));
  const myTickets = tickets.filter((t) => ids.has(t.ticket.event_id));
  return {
    tickets: myTickets,
    events: mine
      .map((e) => {
        const own = myTickets.filter((t) => t.ticket.event_id === e.id);
        return {
          ...e,
          checkedIn: own.filter((t) => t.ticket.status === TicketStatus.Used).length,
          listed: own.filter((t) => t.ticket.resale_ask !== undefined).length,
        };
      })
      .reverse(),
  };
}

export function OrganiserProvider({ address, children }: { address: string; children: ReactNode }) {
  const [state, setState] = useState<{ events: OrgEvent[] | null; tickets: OrgTicket[] }>({ events: null, tickets: [] });
  const { setRunsEvents } = useAccount();
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    fetchOrganiser(address).then((s) => {
      if (!active) return;
      setState(s);
      setRunsEvents(address, s.events.length > 0);
    });
    return () => {
      active = false;
    };
  }, [address, version, setRunsEvents]);

  return <OrganiserContext.Provider value={{ ...state, reload }}>{children}</OrganiserContext.Provider>;
}

export function useOrganiser() {
  const ctx = useContext(OrganiserContext);
  if (!ctx) throw new Error("useOrganiser must be used inside OrganiserProvider");
  return ctx;
}
