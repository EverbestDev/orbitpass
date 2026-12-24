"use client";

import { useEffect, useState } from "react";
import { TicketStub } from "./ticket-stub";

const PERIOD = 10;

export function LiveTicketDemo() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const round = Math.floor(tick / PERIOD);
  const secondsLeft = PERIOD - (tick % PERIOD);

  return (
    <div className="relative flex justify-center [--notch:#0b0b0c]">
      <div aria-hidden className="absolute inset-x-[8%] top-[10%] bottom-[6%] rounded-full bg-brand/30 blur-3xl" />
      <TicketStub
        title="Ijebu Tech Meetup 2027"
        date="Sat, 16 Jan · 4:00 PM"
        price="$25"
        ticketNo="0042"
        holder="Ada"
        qrValue={`orbitpass:demo:${round}`}
        eventId={7}
        live={{ secondsLeft, period: PERIOD }}
        qrSize={112}
        className="relative"
      />
      <Chip className="-top-5 left-0 sm:-left-4" delay="0ms">
        <span className="grid size-7 place-items-center rounded-full bg-brand text-ink">✓</span>
        Paid with Face ID
      </Chip>
      <Chip className="-bottom-9 right-0 sm:-bottom-5 sm:-right-4" delay="900ms">
        <span className="grid size-7 place-items-center rounded-full bg-volt text-white">₦0</span>
        Network fee sponsored
      </Chip>
      <Chip className="-top-5 right-0 hidden sm:flex sm:-right-4" delay="1800ms">
        <span className="grid size-7 place-items-center rounded-full bg-ink text-brand">★</span>
        Verified on Stellar
      </Chip>
    </div>
  );
}

function Chip({ className, delay, children }: { className: string; delay: string; children: React.ReactNode }) {
  return (
    <div
      className={`float absolute z-10 ${className.includes("hidden") ? "" : "flex"} items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold text-ink shadow-[0_12px_30px_-10px_rgb(0_0_0/0.45)] ${className}`}
      style={{ "--d": delay } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
