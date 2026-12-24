"use client";

import { useState } from "react";
import { prepareCover } from "@/lib/cover";
import { errorMessage } from "@/lib/errors";

export function CoverPicker({ id, value, onChange, children }: { id: string; value: string | null; onChange: (dataUrl: string | null) => void; children?: React.ReactNode }) {
  const [error, setError] = useState("");

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      onChange(await prepareCover(file));
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold">
        Event picture <span className="font-normal text-muted">(optional)</span>
      </p>
      <div className="flex items-center gap-3">
        <div className="relative aspect-[5/3] w-28 shrink-0 overflow-hidden rounded-xl bg-surface">
          {children}
          {value && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Chosen event picture" className="absolute inset-0 size-full object-cover" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className="btn btn-ghost !min-h-[40px] cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
            {value ? "Change" : "Choose picture"}
            <input id={id} type="file" accept="image/*" className="sr-only" onChange={pick} />
          </label>
          {value && (
            <button type="button" className="btn !min-h-[40px] text-muted hover:text-ink" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-sm font-semibold text-bad">{error}</p>}
    </div>
  );
}
