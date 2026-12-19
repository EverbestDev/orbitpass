import Link from "next/link";
import { TicketStub } from "@/components/ticket-stub";

const steps = [
  {
    title: "Organiser shares a link",
    body: "Create an event in a minute: name, price in USDC, capacity. Drop the link in your WhatsApp groups.",
  },
  {
    title: "Fan pays with a fingerprint",
    body: "No wallet app, no seed phrase, no gas. A passkey creates the account and the organiser covers the network fee.",
  },
  {
    title: "Scan at the gate",
    body: "The QR is checked against the contract. A ticket can be used once, so screenshots and fakes don't get in.",
  },
];

const resale = [
  { label: "Face value", amount: 25, width: 34, tone: "bg-ink" },
  { label: "Typical tout price", amount: 75, width: 100, tone: "bg-bad" },
  { label: "Most you can pay on OrbitPass", amount: 25, width: 34, tone: "bg-volt" },
];

export default function Home() {
  return (
    <>
      <section className="band bg-sun text-sun-ink [--notch:var(--sun)]">
        <div className="wrap grid items-center gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-sun-ink px-3 py-1 text-sm font-semibold text-sun">
              Live on Stellar testnet
            </p>
            <h1 className="font-display text-[clamp(44px,8vw,88px)] leading-[0.98]">
              Tickets you buy with your fingerprint.
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed">
              OrbitPass sells event tickets in USDC with a passkey. Fans don&apos;t need a crypto wallet or a single
              naira of gas, and every resale is capped at face value by the smart contract.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/dashboard" className="btn bg-sun-ink text-sun">
                Create an event
              </Link>
              <Link href="/e/1" className="btn btn-ghost">
                See a live event
              </Link>
            </div>
          </div>
          <div className="flex justify-center py-4 md:justify-end">
            <TicketStub
              title="Ijebu Tech Meetup 2027"
              date="Sat, 16 Jan · 4:00 PM · Ijebu Ode"
              price="$25"
              ticketNo="0042"
              holder="Passkey"
              qrValue="orbitpass:demo"
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2 className="font-display text-[clamp(32px,5vw,52px)] leading-[1.05]">
            Three taps from link to gate.
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-sun font-display text-2xl text-sun-ink">
                  {i + 1}
                </span>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-surface">
        <div className="wrap grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-[clamp(32px,5vw,52px)] leading-[1.05]">
              Touts can&apos;t mark it up. The contract won&apos;t let them.
            </h2>
            <p className="mt-4 max-w-[32rem] text-lg text-muted">
              A ticket can be resold if plans change, but only at or below what it cost. Any listing above face value is
              rejected on-chain with <code className="rounded bg-bg px-1.5 py-0.5 text-[0.9em]">AboveFaceValue</code>.
            </p>
          </div>
          <div className="flex flex-col gap-5">
            {resale.map((r) => (
              <div key={r.label}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm font-semibold">
                  <span>{r.label}</span>
                  <span>${r.amount}</span>
                </div>
                <div className="h-4 rounded-full bg-line">
                  <div className={`h-4 rounded-full ${r.tone}`} style={{ width: `${r.width}%` }} />
                </div>
              </div>
            ))}
            <p className="text-xs text-muted">Example ticket at $25. The tout price is illustrative.</p>
          </div>
        </div>
      </section>

      <section className="band bg-ink text-bg">
        <div className="wrap flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <h2 className="max-w-[36rem] font-display text-[clamp(30px,4.5vw,46px)] leading-[1.05]">
            Selling tickets for your next event?
          </h2>
          <Link href="/dashboard" className="btn btn-sun">
            Start selling in USDC
          </Link>
        </div>
      </section>
    </>
  );
}
