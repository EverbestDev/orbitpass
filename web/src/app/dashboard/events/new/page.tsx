"use client";

import Link from "next/link";
import { useOrganiser } from "@/components/organiser-data";
import { CreateEvent } from "./create-event";

export default function NewEvent() {
  const { reload } = useOrganiser();

  return (
    <section className="band">
      <div className="wrap">
        <Link href="/dashboard/events" className="text-sm font-semibold text-muted hover:text-ink">
          ← My events
        </Link>
        <h1 className="mt-2 font-display text-[clamp(24px,2.6vw,30px)] leading-[1.05]">New event</h1>
        <p className="mb-6 mt-2 text-sm text-muted">Fill this in, confirm with Face ID or fingerprint, and you get a link to share.</p>
        <CreateEvent onCreated={reload} />
      </div>
    </section>
  );
}
