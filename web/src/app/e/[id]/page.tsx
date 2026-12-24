import type { Metadata } from "next";
import { Suspense } from "react";
import { getEventForMeta } from "@/lib/event-meta";
import { formatDate, formatUsdc } from "@/lib/format";
import { EventView, Skeleton } from "./event-view";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventForMeta(Number((await params).id));
  if (!event) return { title: "Event not found · OrbitPass" };
  const description = `${formatDate(event.starts_at)} · ${event.venue} · ${formatUsdc(event.price)} USDC. Buy with Face ID or fingerprint on OrbitPass, no wallet app needed.`;
  return {
    title: `${event.name} · OrbitPass`,
    description,
    openGraph: { title: `🎟️ ${event.name}`, description, type: "website" },
    twitter: { card: "summary_large_image", title: event.name, description },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: Props) {
  return <EventView eventId={Number((await params).id)} />;
}
