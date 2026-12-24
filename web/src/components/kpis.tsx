import type { ReactNode } from "react";

export type Kpi = { label: string; value: string; note?: ReactNode };

const TONES = ["bg-ink text-bg", "bg-brand-soft", "bg-surface", "bg-surface"];

// Pass null while the numbers load.
export function Kpis({ items, className = "" }: { items: Kpi[] | null; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${className}`}>
      {items === null
        ? TONES.map((_, i) => <div key={i} className="shimmer h-28 rounded-3xl" />)
        : items.map((k, i) => (
            <div key={k.label} className={`flex min-h-28 flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5 ${TONES[i]}`}>
              <p className="text-sm font-semibold opacity-75">{k.label}</p>
              <div>
                <p className="font-display text-[clamp(22px,2.4vw,28px)] leading-none">{k.value}</p>
                {k.note && <p className="mt-1.5 text-xs opacity-75">{k.note}</p>}
              </div>
            </div>
          ))}
    </div>
  );
}
