import { ImageResponse } from "next/og";
import { getEventForMeta } from "@/lib/event-meta";
import { formatDate, formatUsdc } from "@/lib/format";
import { getNgnRate } from "@/lib/rate";
import { eventArt } from "@/lib/event-art";
import { readCover } from "@/lib/cover-store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "OrbitPass event ticket";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const event = await getEventForMeta(id);
  const rate = await getNgnRate();
  const name = event?.name ?? "Event not found";
  const price = event ? formatUsdc(event.price) : "";
  const naira = event && rate ? `about NGN ${Math.round((Number(event.price) / 1e7) * rate.ngnPerUsd).toLocaleString("en-NG")}` : "";
  const left = event ? event.capacity - event.sold : 0;
  const p = eventArt(id, name).palette;
  const picture = await readCover(id);
  const background = picture
    ? `linear-gradient(90deg, rgba(0,0,0,0.75), rgba(0,0,0,0.35)), url(data:image/jpeg;base64,${picture.toString("base64")})`
    : `linear-gradient(135deg, ${p.a}66 0%, ${p.base} 45%, ${p.deep} 100%)`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg,#f2fde4,#ffffff)", padding: 64, fontFamily: "sans-serif" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderRadius: 40,
            overflow: "hidden",
            background: "#ffffff",
            boxShadow: "0 30px 60px -20px rgba(17,24,39,0.35)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", padding: "44px 56px", background, backgroundSize: picture ? "1072px 643px" : "100% 100%", backgroundPosition: picture ? "0px -180px" : "0px 0px", color: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#b6f04a", letterSpacing: 3 }}>
              <span>ORBITPASS</span>
              <span>ADMIT ONE</span>
            </div>
            <div style={{ fontSize: name.length > 28 ? 64 : 80, fontWeight: 800, lineHeight: 1.05, marginTop: 18 }}>{name}</div>
            <div style={{ fontSize: 30, marginTop: 14, opacity: 0.85 }}>{event ? `${formatDate(event.starts_at)} · ${event.venue.length > 40 ? `${event.venue.slice(0, 40)}…` : event.venue}` : ""}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "36px 56px", flex: 1 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 72, fontWeight: 800, color: "#0b0b0c" }}>{`${price} USDC`}</div>
              <div style={{ fontSize: 30, color: "#6b7280" }}>{naira}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 28, color: "#111827" }}>
              <div style={{ fontWeight: 700 }}>{left > 0 ? `${left} tickets left` : "Sold out"}</div>
              <div style={{ color: "#6b7280" }}>Buy with Face ID or fingerprint</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
