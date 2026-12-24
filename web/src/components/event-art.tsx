import { useId } from "react";
import { eventArt } from "@/lib/event-art";
import { CoverImage } from "./cover-image";

type Props = {
  id: number | bigint;
  name: string;
  className?: string;
  showInitials?: boolean;
};

export function EventArt({ id, name, className = "", showInitials = true }: Props) {
  const art = eventArt(id, name);
  const { palette: p } = art;
  const gid = `ea${useId().replace(/\W/g, "")}`;

  return (
    <div className={`@container overflow-hidden ${/\babsolute\b/.test(className) ? "" : "relative"} ${className}`} style={{ background: `linear-gradient(135deg, ${p.base}, ${p.deep})` }}>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <radialGradient id={`${gid}-a`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.a} stopOpacity="0.95" />
            <stop offset="100%" stopColor={p.a} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${gid}-b`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.b} stopOpacity="0.75" />
            <stop offset="100%" stopColor={p.b} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={art.x * 4} cy={120 + (art.y - 45) * 0.8} r="190" fill={`url(#${gid}-a)`} />
        <circle cx={400 - art.x * 3.5} cy={150 - (art.y - 45) * 0.6} r="150" fill={`url(#${gid}-b)`} />
        <g transform={`rotate(${art.tilt} ${art.x * 4} 120)`} fill="none" stroke={p.ink} strokeOpacity="0.45">
          {Array.from({ length: art.rings }, (_, i) => (
            <ellipse key={i} cx={art.x * 4} cy={120} rx={70 + i * 46} ry={24 + i * 16} strokeWidth={i === 0 ? 2 : 1} />
          ))}
          <circle cx={art.x * 4 + 70} cy={120} r="5" fill={p.ink} fillOpacity="0.9" stroke="none" />
        </g>
      </svg>
      {showInitials && art.initials && (
        <span
          aria-hidden
          className="absolute -bottom-[0.18em] right-3 font-display text-[28cqw] leading-none opacity-[0.14]"
          style={{ color: p.ink }}
        >
          {art.initials}
        </span>
      )}
      <CoverImage id={id} />
    </div>
  );
}
