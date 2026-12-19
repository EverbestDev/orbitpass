import { Suspense } from "react";
import { TicketView } from "./ticket-view";

type Props = { params: Promise<{ id: string }> };

export const metadata = { title: "Your ticket · OrbitPass", robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section className="band"><div className="wrap h-96 animate-pulse rounded-3xl bg-surface" /></section>}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: Props) {
  const { id } = await params;
  return /^\d+$/.test(id) ? <TicketView id={id} /> : <TicketView id="0" />;
}
