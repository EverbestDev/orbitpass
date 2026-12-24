"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useOrganiser } from "./organiser-data";

export function OrganiserOnly({ children }: { children: ReactNode }) {
  const { events } = useOrganiser();

  if (events === null) {
    return (
      <section className="band">
        <div className="wrap shimmer h-64 rounded-3xl" />
      </section>
    );
  }

  if (events.length === 0) {
    return (
      <section className="band">
        <div className="wrap max-w-[520px] text-center">
          <h1 className="font-display text-4xl">Create an event first</h1>
          <p className="mb-6 mt-2 text-muted">
            The dashboard, scanner and activity open once this pass has an event. Already made one? Sign out, then sign in with the pass you used to create it.
          </p>
          <Link href="/dashboard/events#new" className="btn btn-brand">
            Create an event
          </Link>
        </div>
      </section>
    );
  }

  return children;
}
