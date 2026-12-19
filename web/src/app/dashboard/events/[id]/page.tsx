import { Suspense } from "react";
import { EventDetail } from "./event-detail";

type Props = { params: Promise<{ id: string }> };

export const metadata = { title: "Manage event · OrbitPass", robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section className="band"><div className="wrap h-96 animate-pulse rounded-3xl bg-surface" /></section>}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: Props) {
  const { id } = await params;
  return <EventDetail id={/^\d+$/.test(id) ? Number(id) : 0} />;
}
