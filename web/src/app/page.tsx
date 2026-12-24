import Link from "next/link";
import { EventArt } from "@/components/event-art";
import { GateDemo } from "@/components/gate-demo";
import { CreateBit, PayBit, ScanBit, ShareBit } from "@/components/product-bits";
import { QuickCreate } from "@/components/quick-create";
import { ResaleDemo } from "@/components/resale-demo";

const posters = [
  { id: 1, name: "Onchain Abuja Meetup", when: "Fri, 22 Jan · 5:00 PM", price: "₦8,000" },
  { id: 10, name: "Web3 Founders Mixer", when: "Sat, 30 Jan · 6:00 PM", price: "₦25,000" },
];

const stellar = [
  ["Passkey smart accounts", "Smart Account Kit"],
  ["Sponsored fees", "Self-hosted relay"],
  ["USDC payments", "Stellar Asset Contract"],
  ["On-chain signature checks", "Soroban ed25519_verify"],
];

const steps = [
  { title: "Create", body: "Name it, set a price in naira or dollars, pick a date.", bit: <CreateBit /> },
  { title: "Share", body: "Send the link on WhatsApp. It shows up as a ticket with the price.", bit: <ShareBit /> },
  { title: "Sell", body: "Fans confirm with Face ID or a fingerprint. You're paid at once, in USDC.", bit: <PayBit /> },
  { title: "Scan", body: "Check people in with your phone camera. Each ticket gets in once.", bit: <ScanBit /> },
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
      <section className="hero overflow-clip px-[max(5vw,16px)] pb-[clamp(36px,5vw,72px)] pt-[clamp(28px,3.4vw,48px)]">
        <div className="wrap text-center">
          <h1 className="rise font-display text-[clamp(33px,4.7vw,58px)] leading-[1.08]">
            Event tickets
            <span className="block text-[#4f8c0d]">a screenshot can&apos;t fake</span>
          </h1>
          <p className="rise mx-auto mb-6 mt-4 max-w-[58ch] text-muted" style={{ "--d": "80ms" } as React.CSSProperties}>
            Fans buy with Face ID, with no wallet app and no network fees. Every ticket&apos;s code keeps changing, so only the real one gets in.
          </p>
          <div className="rise" style={{ "--d": "140ms" } as React.CSSProperties}>
            <QuickCreate />
          </div>
        </div>

        <div className="relative mx-auto mt-9 max-w-[430px]">
          {posters.map((p, i) => (
            <div
              key={p.name}
              aria-hidden
              className={`rise absolute top-10 hidden h-[340px] w-[290px] sm:block ${i === 0 ? "right-[calc(100%-26px)]" : "left-[calc(100%-26px)]"}`}
              style={{ "--d": "260ms" } as React.CSSProperties}
            >
              <div className={`relative h-full overflow-hidden rounded-[26px] text-white shadow-[0_30px_50px_-30px_rgb(17_24_39/0.6)] ${i === 0 ? "-rotate-3" : "rotate-3"}`}>
                <EventArt id={p.id} name={p.name} showInitials={false} className="absolute inset-0" />
                <div className={`relative flex h-full flex-col justify-end bg-gradient-to-t from-black/70 to-transparent p-6 ${i === 0 ? "items-end pr-10 text-right" : "items-start pl-10 text-left"}`}>
                  <p className="max-w-[150px] font-display text-2xl leading-tight">{p.name}</p>
                  <p className="mt-1.5 text-sm text-white/85">{p.when}</p>
                  <p className="mt-3 w-fit rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">{p.price}</p>
                </div>
              </div>
            </div>
          ))}
          <div className="rise relative" style={{ "--d": "180ms" } as React.CSSProperties}>
            <GateDemo />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Free to try on Stellar testnet.{" "}
          <Link href="/discover" className="font-semibold text-ink underline decoration-brand-deep decoration-2 underline-offset-4 hover:decoration-ink">
            Browse events
          </Link>
        </p>
      </section>

      <section className="border-y border-line bg-cream px-[max(5vw,16px)] py-6">
        <div className="wrap @container">
          <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <p className="text-sm font-semibold text-muted">Built on Stellar</p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-4 @3xl:flex @3xl:gap-8">
            {stellar.map(([title, via]) => (
              <li key={title} className="text-sm">
                <p className="font-semibold">{title}</p>
                <p className="text-xs text-muted">{via}</p>
              </li>
            ))}
          </ul>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap @container">
          <h2 className="max-w-[20ch] font-display text-[clamp(26px,3.4vw,40px)] leading-[1.08]">
            From a WhatsApp link to the gate
          </h2>
          <ol className="mt-9 grid gap-x-5 gap-y-9 @2xl:grid-cols-2 @6xl:grid-cols-4">
            {steps.map(({ title, body, bit }, i) => (
              <li key={title}>
                <div aria-hidden className="grid h-[250px] place-items-center rounded-[24px] bg-surface p-5">{bit}</div>
                <h3 className="mt-4 font-display text-xl">
                  <span className="text-brand-text">{i + 1}.</span> {title}
                </h3>
                <p className="mt-1 max-w-[40ch] text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-surface">
        <div className="wrap @container">
          <div className="grid items-center gap-10 @3xl:grid-cols-2 @5xl:gap-16">
            <div>
              <h2 className="max-w-[16ch] font-display text-[clamp(26px,3.4vw,40px)] leading-[1.08]">Touts can&apos;t add a kobo</h2>
              <p className="mt-4 max-w-[48ch] text-muted">
                Can&apos;t make it? Sell your ticket to another fan for what you paid or less. The limit is written into the contract, so a
                higher price is refused. Drag the price and try.
              </p>
            </div>
            <ResaleDemo />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap @container">
          <h2 className="max-w-[20ch] font-display text-[clamp(26px,3.4vw,40px)] leading-[1.08]">How it compares</h2>
          <div className="mt-8 hidden overflow-hidden rounded-3xl border border-line @2xl:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <td className="p-4" />
                  <th scope="col" className="bg-ink p-4 font-display text-base text-brand">OrbitPass</th>
                  <th scope="col" className="p-4 font-semibold">Wallet-based crypto tickets</th>
                  <th scope="col" className="p-4 font-semibold">Card ticketing</th>
                </tr>
              </thead>
              <tbody>
                {compare.map(([row, ours, crypto, card]) => (
                  <tr key={row} className="border-b border-line last:border-0">
                    <th scope="row" className="p-4 font-semibold">{row}</th>
                    <td className="bg-brand-soft p-4 font-semibold text-brand-text">{ours}</td>
                    <td className="p-4 text-muted">{crypto}</td>
                    <td className="p-4 text-muted">{card}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 grid gap-3 @2xl:hidden">
            {compare.map(([row, ours, crypto, card]) => (
              <li key={row} className="overflow-hidden rounded-2xl border border-line text-sm">
                <p className="px-4 pt-3.5 font-bold">{row}</p>
                <dl className="mt-2.5">
                  {[["OrbitPass", ours], ["Crypto tickets", crypto], ["Card ticketing", card]].map(([who, what], i) => (
                    <div key={who} className={`flex justify-between gap-4 px-4 py-2 ${i === 0 ? "bg-brand-soft font-semibold text-brand-text" : "text-muted"}`}>
                      <dt>{who}</dt>
                      <dd className="text-right">{what}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band !pt-0">
        <div className="wrap stage flex flex-col items-center gap-6 rounded-[28px] text-white px-6 py-16 text-center">
          <h2 className="max-w-[20ch] font-display text-[clamp(24px,3.4vw,38px)] leading-[1.05]">
            Your next event, sold out without the touts
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/events/new" className="btn btn-brand">
              Create an event <span aria-hidden>→</span>
            </Link>
            <Link href="/discover" className="btn border border-white/20 text-white hover:bg-white/10">
              Browse events
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
