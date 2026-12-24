import type { ReactNode } from "react";
import { PasskeyPanel } from "./passkey-panel";
import { SalesBit } from "./product-bits";
import { TicketStub } from "./ticket-stub";

type Props = { title: string; body: ReactNode; purpose: string; returning?: boolean; show: "ticket" | "sales" };

// The signed-out view of any page that needs a pass: sign in on the left, what's inside on the right.
export function SignInSplit({ title, body, purpose, returning, show }: Props) {
  return (
    <section className="band">
      <div className="wrap grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="mx-auto w-full max-w-[460px] lg:mx-0 lg:justify-self-end">
          <h1 className="font-display text-[clamp(28px,3.4vw,38px)] leading-[1.08]">{title}</h1>
          <p className="mb-7 mt-3 text-muted">{body}</p>
          <PasskeyPanel returning={returning} purpose={purpose} />
        </div>
        <div aria-hidden className="hidden min-h-[540px] place-items-center rounded-[28px] bg-brand-soft p-8 [--notch:var(--brand-soft)] lg:grid">
          {show === "sales" ? (
            <SalesBit />
          ) : (
            <TicketStub
              title="Lagos Stellar Builders Night"
              date={"Sat, 16 Jan · 4:00 PM\nLandmark Centre, Lagos"}
              price="₦15,000"
              ticketNo="0042"
              holder="You"
              qrValue="orbitpass:demo:signin"
              eventId={1}
              tilt={false}
              qrSize={150}
              className="!max-w-[340px]"
            />
          )}
        </div>
      </div>
    </section>
  );
}
