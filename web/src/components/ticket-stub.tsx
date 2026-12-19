import { QRCodeSVG } from "qrcode.react";

type Props = {
  title: string;
  date: string;
  price: string;
  ticketNo: string;
  holder: string;
  qrValue: string;
  status?: "valid" | "used" | "listed";
  className?: string;
};

const STATUS = {
  valid: { label: "Valid", cls: "bg-ok text-white" },
  used: { label: "Checked in", cls: "bg-[#111827] text-white" },
  listed: { label: "Listed for resale", cls: "bg-volt text-white" },
};

export function TicketStub({ title, date, price, ticketNo, holder, qrValue, status = "valid", className = "" }: Props) {
  const s = STATUS[status];
  return (
    <div
      className={`relative w-full max-w-[420px] rotate-[-2deg] drop-shadow-[0_24px_40px_rgba(17,24,39,0.22)] ${className}`}
    >
      <div className="overflow-hidden rounded-[28px] bg-white text-[#111827]">
        <div className="bg-gradient-to-br from-[#17181a] to-[#0b0b0c] px-6 pb-5 pt-6 text-white">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#b6f04a]">
            <span>OrbitPass</span>
            <span>Admit one</span>
          </div>
          <h3 className="mt-3 font-display text-[clamp(26px,5vw,34px)] leading-[1.08] break-words">{title}</h3>
          <p className="mt-2 text-sm text-white/80">{date}</p>
        </div>

        <div className="grid grid-cols-3 gap-3 px-6 py-4 text-sm">
          <Info label="Price" value={price} />
          <Info label="Ticket" value={`#${ticketNo}`} />
          <Info label="Holder" value={holder} />
        </div>

        <div className="relative mx-6 border-t-2 border-dashed border-[#e5e7eb]" />

        <div className="flex items-center gap-5 px-6 py-5">
          <div className="shrink-0 rounded-2xl bg-white p-2 ring-1 ring-black/10">
            <QRCodeSVG value={qrValue} size={104} level="M" />
          </div>
          <div className="flex flex-col gap-2">
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${s.cls}`}>{s.label}</span>
            <p className="text-xs leading-snug text-[#6b7280]">
              Recorded on Stellar. Resale can never exceed face value.
            </p>
          </div>
        </div>
      </div>
      <span aria-hidden className="absolute left-[-14px] top-[58%] size-7 rounded-full bg-[var(--notch,var(--bg))]" />
      <span aria-hidden className="absolute right-[-14px] top-[58%] size-7 rounded-full bg-[var(--notch,var(--bg))]" />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">{label}</p>
      <p className="truncate font-bold">{value}</p>
    </div>
  );
}
