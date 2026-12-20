"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function QuickCreate() {
  const router = useRouter();
  const [name, setName] = useState("");

  return (
    <form
      className="glow-field mt-8 w-full max-w-[560px] text-left"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/dashboard/events${name.trim() ? `?name=${encodeURIComponent(name.trim())}` : ""}`);
      }}
    >
      <label htmlFor="quick-name" className="sr-only">Event name</label>
      <input
        id="quick-name"
        className="w-full rounded-[12px] border border-[#dfe3d6] bg-bg px-5 py-4 text-[17px] text-ink placeholder:text-muted outline-none focus:border-brand-text"
        placeholder="Name your event, e.g. Lagos Tech Fest"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={60}
      />
      <button className="btn btn-brand mt-2.5 w-full !min-h-[54px] !rounded-[12px] text-[17px]">
        Create event <span aria-hidden>→</span>
      </button>
    </form>
  );
}
