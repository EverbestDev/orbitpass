import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { QuickCreate } from "@/components/quick-create";
import { LiveTicketDemo } from "@/components/live-ticket-demo";

const pays = ["USDC", "Face ID", "Touch ID", "Fingerprint"];

const stellar = [
  ["Passkey smart accounts", "Smart Account Kit"],
  ["Sponsored fees", "Self-hosted relay"],
  ["USDC payments", "Stellar Asset Contract"],
  ["On-chain signature checks", "Soroban ed25519_verify"],
];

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
    body: "OrbitPass sponsors every network fee, so fans only ever pay the ticket price in USDC.",
    tint: "from-[#efeefe] to-[#f8f8ff]",
  },
  {
    big: "1×",
    label: "scan per ticket",
    body: "The contract marks each ticket used at the gate. The same ticket can't get in twice.",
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

const compare: [string, string, string, string][] = [
  ["Wallet app or seed phrase", "Not needed", "Required", "Not needed"],
  ["Network fees for fans", "None, sponsored", "Fan pays gas", "Card and FX fees"],
  ["Screenshot-proof entry", "Live QR checked on-chain", "Usually a static QR", "Varies by platform"],
  ["Resale capped at face value", "Enforced by the contract", "Sometimes", "Rarely enforced"],
  ["Organiser paid", "Instantly, in USDC", "Instantly", "Often days later"],
];

export default function Home() {
  return (
    <>
      <section className="dark-band grid-lines band overflow-hidden">
        <div className="wrap grid items-center gap-12 py-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-10">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="rise flex flex-wrap items-center justify-center gap-2 text-sm text-white/60 lg:justify-start">
              <span>Pay with</span>
              {pays.map((p) => (
                <span
                  key={p}
                  className={`${p === "Touch ID" ? "hidden sm:inline" : ""} rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-medium text-white`}
                >
                  {p}
                </span>
              ))}
            </div>

            <h1
              className="rise mt-6 max-w-[14ch] font-display text-[clamp(34px,5vw,58px)] leading-[1.02]"
              style={{ "--d": "80ms" } as React.CSSProperties}
            >
              Tickets fans buy with a <span className="text-brand">glance</span>
            </h1>
            <p className="rise mt-5 max-w-[34rem] text-lg text-white/70" style={{ "--d": "160ms" } as React.CSSProperties}>
              Event ticketing on Stellar. No wallet app, no fees for fans, a QR that screenshots can&apos;t copy, and resale capped at face value by the contract.
            </p>

            <div className="rise w-full max-w-[560px]" style={{ "--d": "240ms" } as React.CSSProperties}>
              <QuickCreate />
            </div>

            <div className="rise mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-white/60 lg:justify-start" style={{ "--d": "320ms" } as React.CSSProperties}>
              <span className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" className="size-4 text-brand" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                Free on Stellar testnet
              </span>
              <Link href="/discover" className="font-semibold text-white underline-offset-4 hover:underline">
                Or browse events as a fan →
              </Link>
            </div>
          </div>

          <div className="rise px-6 pb-4 sm:px-12" style={{ "--d": "200ms" } as React.CSSProperties}>
            <LiveTicketDemo />
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-cream px-[max(5vw,16px)] py-6">
        <div className="wrap flex flex-col items-center gap-4 md:flex-row md:justify-between">
          <p className="text-sm font-semibold text-muted">Built on Stellar</p>
          <ul className="grid w-full grid-cols-2 gap-3 md:flex md:w-auto md:gap-8">
            {stellar.map(([title, via]) => (
              <li key={title} className="text-sm">
                <p className="font-semibold">{title}</p>
                <p className="text-xs text-muted">{via}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-4 md:grid-cols-[minmax(0,1.3fr)_repeat(2,minmax(0,1fr))]">
          <div className="dark-band flex flex-col justify-between gap-8 overflow-hidden rounded-[24px] p-6 sm:p-8 md:row-span-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Screenshot-proof</p>
              <p className="mt-3 font-display text-[clamp(24px,3vw,34px)] leading-[1.05]">Screenshots don&apos;t get in.</p>
              <p className="mt-3 max-w-[40ch] text-white/70">
                Each ticket QR is signed by the fan&apos;s own phone and changes every 10 seconds. At the gate, the Stellar contract checks the
                signature and refuses codes over a minute old or from any other device.
              </p>
            </div>
            <div className="flex items-end gap-3 sm:gap-4">
              {[
                ["16:00:00", "Live code", true],
                ["16:00:10", "Next code", true],
                ["Screenshot", "Expired", false],
              ].map(([time, label, ok], i) => (
                <div key={i} className={`flex flex-1 flex-col items-center gap-2 ${ok ? "" : "opacity-60"}`}>
                  <div className={`relative rounded-xl bg-white p-1.5 sm:p-2 ${i === 0 ? "ring-4 ring-brand" : ""}`}>
                    <QRCodeSVG value={`orbitpass:landing:${i}`} size={84} className="h-auto w-full max-w-[84px]" />
                    {!ok && (
                      <span className="absolute inset-0 grid place-items-center rounded-xl bg-bad/80 text-3xl font-bold text-white">✕</span>
                    )}
                  </div>
                  <p className="text-xs font-semibold">{time}</p>
                  <p className={`text-[11px] ${ok ? "text-brand" : "text-[#ff8a8a]"}`}>{label as string}</p>
                </div>
              ))}
            </div>
          </div>
          {features.map((f) => (
            <div key={f.label} className={`card lift flex flex-col gap-2 bg-gradient-to-b ${f.tint} p-6`}>
              <p className="font-display text-5xl">{f.big}</p>
              <p className="font-semibold">{f.label}</p>
              <p className="text-sm text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band bg-surface">
        <div className="wrap">
          <h2 className="max-w-[18ch] font-display text-[clamp(24px,3.4vw,36px)] leading-[1.05]">
            From WhatsApp link to the gate in four steps
          </h2>
          <ol className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <span aria-hidden className="absolute left-[12%] right-[12%] top-11 hidden h-0.5 bg-[repeating-linear-gradient(90deg,var(--line)_0_8px,transparent_8px_14px)] lg:block" />
            {steps.map(([title, body], i) => (
              <li key={title} className="card lift relative flex flex-col gap-3 p-6">
                <span className="grid size-10 place-items-center rounded-full bg-brand font-display text-lg text-ink">{i + 1}</span>
                <h3 className="font-display text-2xl">{title}</h3>
                <p className="text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2 className="max-w-[20ch] font-display text-[clamp(24px,3.4vw,36px)] leading-[1.05]">Why fans and organisers switch</h2>
          <div className="mt-8 overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="p-4 font-semibold text-muted" />
                  <th className="bg-ink p-4 font-display text-base text-brand">OrbitPass</th>
                  <th className="p-4 font-semibold">Wallet-based crypto tickets</th>
                  <th className="p-4 font-semibold">Card ticketing</th>
                </tr>
              </thead>
              <tbody>
                {compare.map(([row, ours, crypto, card]) => (
                  <tr key={row} className="border-b border-line last:border-0">
                    <td className="p-4 font-semibold">{row}</td>
                    <td className="bg-brand-soft p-4 font-semibold text-brand-text">✓ {ours}</td>
                    <td className="p-4 text-muted">{crypto}</td>
                    <td className="p-4 text-muted">{card}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="band !pt-0">
        <div className="wrap dark-band grid-lines flex flex-col items-center gap-6 rounded-[32px] px-6 py-16 text-center">
          <h2 className="max-w-[20ch] font-display text-[clamp(24px,3.4vw,38px)] leading-[1.05]">
            Your next event, sold out without the touts
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/events/new" className="btn btn-brand">
              Create an event <span aria-hidden>→</span>
            </Link>
            <Link href="/e/1" className="btn border border-white/20 text-white hover:bg-white/10">
              See a live event
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
