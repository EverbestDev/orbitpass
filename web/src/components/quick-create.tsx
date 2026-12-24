"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function QuickCreate() {
  const router = useRouter();
  const [name, setName] = useState("");

  return (
    <form
      className="quick-create mx-auto w-full max-w-[500px]"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/dashboard/events/new${name.trim() ? `?name=${encodeURIComponent(name.trim())}` : ""}`);
      }}
    >
      <label htmlFor="quick-name" className="sr-only">Event name</label>
      <input
        id="quick-name"
        className="min-h-[52px] flex-1 rounded-[12px] bg-transparent px-4 text-[16px] text-ink outline-none placeholder:text-muted"
        placeholder="Name your event"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={60}
      />
      <button className="btn btn-brand !min-h-[52px] !px-5">
        Create event <span aria-hidden>→</span>
      </button>
    </form>
  );
}
