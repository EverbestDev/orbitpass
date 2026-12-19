import { TicketStub } from "@/components/ticket-stub";
import { QuickCreate } from "@/components/quick-create";

const pays = ["USDC", "Face ID", "Touch ID", "Fingerprint"];

const features = [
  {
    big: "0",
    label: "wallet apps to install",
    body: "Fans sign in with Face ID or a fingerprint. A passkey creates their Stellar account in seconds.",
    tint: "from-[#eefbd8] to-[#f8fdf0]",
  },
  {
    big: "₦0",
    label: "network fees for fans",
    body: "The organiser covers the fee, so fans only ever pay the ticket price in USDC.",
    tint: "from-[#efeefe] to-[#f8f8ff]",
  },
  {
    big: "1×",
    label: "scan per ticket",
    body: "Each QR is checked against the contract at the gate. Screenshots and fakes don't get in twice.",
    tint: "from-[#fff3e4] to-[#fffaf3]",
  },
  {
    big: "≤ 100%",
    label: "of face value on resale",
    body: "Can't make it? Resell your ticket, but never above what you paid. Touts can't mark it up.",
    tint: "from-[#e7f6ff] to-[#f5fbff]",
  },
];

const steps = [
  ["Create", "Name your event, set a price in naira or USDC, pick a date."],
  ["Share", "Drop the link in WhatsApp. It previews as a ticket with the price."],
  ["Sell", "Fans buy with Face ID or fingerprint. USDC lands in your account instantly."],
  ["Scan", "Check people in at the gate with your phone camera."],
];

export default function Home() {
  return (
    <>
      <section className="glow band text-center">
        <div className="wrap flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
            <span>Pay with</span>
            {pays.map((p) => (
              <span key={p} className="rounded-full border border-line bg-bg px-2.5 py-1 font-medium text-ink">
                {p}
              </span>
            ))}
          </div>

          <h1 className="mt-6 max-w-[14ch] font-display text-[clamp(40px,7.5vw,80px)] leading-[1.02]">
            Sell tickets fans buy with a glance
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg text-muted">
            Event tickets in USDC on Stellar. No wallet app, no fees for fans, and resale capped at face value.
          </p>

          <QuickCreate />

          <p className="mt-4 text-sm text-muted">
            <svg viewBox="0 0 24 24" className="me-1.5 -mt-0.5 inline size-4 text-brand-text" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Free on Stellar testnet. No card, no wallet, ready in a minute.
          </p>
        </div>
      </section>

      <section className="band !pt-0">
        <div className="wrap flex snap-x gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-[minmax(0,1.3fr)_repeat(2,minmax(0,1fr))] md:overflow-visible">
          <div className="card flex min-w-[85%] snap-start flex-col justify-between gap-6 overflow-hidden bg-gradient-to-b from-[#eefbd8] to-[#fbfef6] p-6 [--notch:#f5fce8] md:row-span-2 md:min-w-0">
            <div className="flex justify-center pt-4">
              <TicketStub
                title="Ijebu Tech Meetup 2027"
                date="Sat, 16 Jan · 4:00 PM · Ijebu Ode"
                price="$25"
                ticketNo="0042"
                holder="Face ID"
                qrValue="orbitpass:demo"
              />
            </div>
            <div>
              <p className="font-display text-4xl">A real ticket</p>
              <p className="text-muted">owned by the fan, recorded on Stellar</p>
            </div>
          </div>
          {features.map((f) => (
            <div key={f.label} className={`card flex min-w-[70%] snap-start flex-col gap-2 bg-gradient-to-b ${f.tint} p-6 md:min-w-0`}>
              <p className="font-display text-5xl">{f.big}</p>
              <p className="font-semibold">{f.label}</p>
              <p className="text-sm text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band bg-surface">
        <div className="wrap">
          <h2 className="max-w-[18ch] font-display text-[clamp(30px,5vw,48px)] leading-[1.05]">
            From WhatsApp link to the gate in four steps
          </h2>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, body], i) => (
              <li key={title} className="card flex flex-col gap-3 p-6">
                <span className="grid size-10 place-items-center rounded-full bg-brand font-display text-lg text-ink">{i + 1}</span>
                <h3 className="font-display text-2xl">{title}</h3>
                <p className="text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band">
        <div className="wrap flex flex-col items-center gap-6 rounded-[32px] bg-ink px-6 py-14 text-center text-bg">
          <h2 className="max-w-[20ch] font-display text-[clamp(30px,5vw,52px)] leading-[1.05]">
            Your next event, sold out without the touts
          </h2>
          <a href="/dashboard" className="btn btn-brand">
            Start for free <span aria-hidden>→</span>
          </a>
        </div>
      </section>
    </>
  );
}
