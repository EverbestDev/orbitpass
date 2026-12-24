import { QRCodeSVG } from "qrcode.react";
import { EventArt } from "./event-art";

type Props = {
  title: string;
  date: string;
  price: string;
  ticketNo: string;
  holder: string;
  qrValue: string;
  status?: "valid" | "used" | "listed" | "old";
  note?: string;
  eventId?: number | bigint;
  live?: { secondsLeft: number; period: number };
  tilt?: boolean;
  compact?: boolean;
  qrSize?: number;
  className?: string;
};

const STATUS = {
  valid: { label: "Valid", cls: "bg-ok text-white" },
  used: { label: "Checked in", cls: "bg-[#111827] text-white" },
  listed: { label: "Listed for resale", cls: "bg-volt text-white" },
  old: { label: "Screenshot", cls: "bg-[#e5e7eb] text-[#111827]" },
};

export function TicketStub({
  title,
  date,
  price,
  ticketNo,
  holder,
  qrValue,
  status = "valid",
  note,
  eventId,
  live,
  tilt = true,
  compact = false,
  qrSize = 104,
  className = "",
}: Props) {
  const s = STATUS[status];
  const big = qrSize > 140;
  return (
    <div
      className={`@container relative w-full max-w-[420px] drop-shadow-[0_24px_40px_rgba(17,24,39,0.22)] ${tilt ? "rotate-[-2deg]" : ""} ${className}`}
    >
      <div className="overflow-hidden rounded-[28px] bg-white text-[#111827]">
        <div className={`relative px-6 text-white ${compact ? "py-4" : "pb-5 pt-6"}`}>
          {eventId !== undefined ? (
            <EventArt id={eventId} name={title} showInitials={false} className="absolute inset-0" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#17181a] to-[#0b0b0c]" />
          )}
          <div className="relative">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#b6f04a]">
              <span>OrbitPass</span>
              {live ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2 py-0.5 text-white backdrop-blur">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#b6f04a] opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-[#b6f04a]" />
                  </span>
                  Live
                </span>
              ) : (
                <span className="text-white">Admit one</span>
              )}
            </div>
            <h3 className={`${compact ? "mt-2" : "mt-3"} font-display text-[clamp(20px,3vw,26px)] leading-[1.08] break-words [text-shadow:0_2px_12px_rgb(0_0_0/0.35)]`}>
              {title}
            </h3>
            <p className={`${compact ? "mt-1" : "mt-2"} whitespace-pre-line text-sm text-white/85 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]`}>{date}</p>
          </div>
        </div>

        {!compact && (
          <div className="grid grid-cols-3 gap-3 px-6 py-4 text-sm">
            <Info label="Price" value={price} />
            <Info label="Ticket" value={`#${ticketNo}`} />
            <Info label="Holder" value={holder} />
          </div>
        )}

        <div className={`relative mx-6 ${compact ? "" : "border-t-2 border-dashed border-[#e5e7eb]"}`}>
          <span aria-hidden className="absolute -left-[38px] -top-[15px] size-7 rounded-full bg-[var(--notch,var(--bg))]" />
          <span aria-hidden className="absolute -right-[38px] -top-[15px] size-7 rounded-full bg-[var(--notch,var(--bg))]" />
        </div>

        <div className={`flex gap-5 px-6 ${compact ? "py-3" : "py-5"} ${big ? "flex-col items-center text-center" : "items-center @max-[340px]:flex-col @max-[340px]:text-center"}`}>
          <div className="relative shrink-0">
            {live && <CountdownRing size={qrSize + 28} fraction={live.secondsLeft / live.period} />}
            <div className={`rounded-2xl bg-white p-2 ring-1 ring-black/10 ${live || status === "old" ? "m-[14px] transition-opacity" : ""} ${status === "used" ? "opacity-30" : status === "old" ? "opacity-60" : ""}`}>
              <QRCodeSVG value={qrValue} size={qrSize} level="M" />
            </div>
          </div>
          <div className={`flex flex-col gap-2 ${big ? "items-center" : "@max-[340px]:items-center"}`}>
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${s.cls}`}>{s.label}</span>
            <p className="text-xs leading-snug text-[#6b7280]">
              {note ? note : live
                ? `New code in ${live.secondsLeft}s. Screenshots stop working within a minute.`
                : "Recorded on Stellar. Resale can never exceed face value."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CountdownRing({ size, fraction }: { size: number; fraction: number }) {
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <rect x="1.5" y="1.5" width={size - 3} height={size - 3} rx="26" fill="none" stroke="#eefbd8" strokeWidth="3" />
      <rect
        x="1.5"
        y="1.5"
        width={size - 3}
        height={size - 3}
        rx="26"
        fill="none"
        stroke="#7cc81e"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 * (1 - fraction)}
        style={{ transition: "stroke-dashoffset 1s linear" }}
      />
    </svg>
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
