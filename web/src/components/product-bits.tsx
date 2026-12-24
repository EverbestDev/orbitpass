import { QRCodeSVG } from "qrcode.react";
import { EventArt } from "./event-art";
import { FingerprintIcon } from "./passkey-panel";

// Small, non-interactive pieces of the real product, used as illustrations.
const EVENT = "Lagos Stellar Builders Night";

export function CreateBit() {
  return (
    <div className="w-full max-w-[270px] rounded-2xl bg-bg p-3.5 text-xs shadow-[0_14px_30px_-18px_rgb(17_24_39/0.45)]">
      <p className="font-semibold">Event name</p>
      <p className="mt-1 truncate rounded-lg border border-line px-2.5 py-2">{EVENT}</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div>
          <p className="font-semibold">Price</p>
          <p className="mt-1 rounded-lg border border-line px-2.5 py-2">₦15,000</p>
        </div>
        <div>
          <p className="font-semibold">Tickets</p>
          <p className="mt-1 rounded-lg border border-line px-2.5 py-2">200</p>
        </div>
      </div>
      <p className="mt-3 rounded-lg bg-brand py-2 text-center font-bold">Create event</p>
    </div>
  );
}

export function ShareBit() {
  return (
    <div className="w-full max-w-[250px] rounded-2xl rounded-tr-md bg-[#d9fdd3] p-1.5 text-xs shadow-[0_14px_30px_-18px_rgb(17_24_39/0.45)]">
      <div className="overflow-hidden rounded-xl bg-[#c9f2c2]">
        <EventArt id={1} name={EVENT} showInitials={false} className="h-[84px]" />
        <div className="px-2.5 py-2">
          <p className="truncate font-bold">{EVENT}</p>
          <p className="text-[#41603d]">₦15,000 · Sat, 16 Jan</p>
        </div>
      </div>
      <p className="px-1.5 pt-2">Tickets are out! Who&apos;s coming?</p>
      <p className="px-1.5 pb-0.5 text-right text-[10px] text-[#41603d]">09:41 ✓✓</p>
    </div>
  );
}

export function PayBit() {
  return (
    <div className="w-full max-w-[250px] rounded-2xl bg-bg p-4 text-xs shadow-[0_14px_30px_-18px_rgb(17_24_39/0.45)]">
      <dl className="grid gap-1.5">
        <div className="flex justify-between gap-3"><dt className="text-muted">Ticket</dt><dd className="font-semibold">₦15,000</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Network fee</dt><dd className="font-semibold text-brand-text">₦0</dd></div>
        <div className="mt-1 flex justify-between gap-3 border-t border-line pt-2 text-sm"><dt className="font-semibold">Total</dt><dd className="font-bold">₦15,000</dd></div>
      </dl>
      <div className="mt-3.5 flex items-center justify-center gap-2 rounded-xl bg-ink py-2.5 font-semibold text-white">
        <FingerprintIcon className="size-5 text-brand" /> Confirm with Face ID
      </div>
    </div>
  );
}

export function ScanBit() {
  return (
    <div className="relative grid h-[172px] w-full max-w-[210px] place-items-center rounded-2xl bg-ink">
      <div className="relative -mt-7 p-3">
        {["left-0 top-0 rounded-tl-xl border-l-[3px] border-t-[3px]", "right-0 top-0 rounded-tr-xl border-r-[3px] border-t-[3px]", "bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]", "bottom-0 right-0 rounded-br-xl border-b-[3px] border-r-[3px]"].map((c) => (
          <span key={c} className={`absolute size-5 border-brand ${c}`} />
        ))}
        <div className="rounded-lg bg-white p-1.5">
          <QRCodeSVG value="orbitpass:demo:gate" size={72} />
        </div>
      </div>
      <p className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-xl bg-ok py-2 text-xs font-bold text-white">
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M5 12l5 5L20 7" /></svg>
        Let them in
      </p>
    </div>
  );
}

export function SalesBit() {
  const sales = [["Ada", "just now"], ["Tunde", "4 min ago"], ["Bisi", "11 min ago"]];
  return (
    <div className="w-full max-w-[360px] rounded-[24px] bg-bg p-5 text-ink shadow-[0_24px_40px_-24px_rgb(17_24_39/0.4)]">
      <div className="flex items-center gap-3">
        <EventArt id={1} name={EVENT} showInitials={false} className="size-12 shrink-0 rounded-xl" />
        <div>
          <p className="truncate font-bold">{EVENT}</p>
          <p className="text-xs text-muted">Sat, 16 Jan · 4:00 PM</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div><p className="text-xs text-muted">Earned</p><p className="font-display text-3xl">₦930,000</p></div>
        <div><p className="text-xs text-muted">Sold</p><p className="font-display text-3xl">62 of 200</p></div>
      </div>
      <div className="mt-3 h-2 rounded-full bg-line"><div className="h-2 w-[31%] rounded-full bg-brand-deep" /></div>
      <ul className="mt-4 divide-y divide-line text-sm">
        {sales.map(([name, when]) => (
          <li key={name} className="flex items-center justify-between gap-3 py-2.5">
            <span><span className="font-semibold">{name}</span> <span className="text-xs text-muted">{when}</span></span>
            <span className="font-semibold text-brand-text">+₦15,000</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
