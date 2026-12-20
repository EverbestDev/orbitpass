import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0c" }}>
        <svg width="150" height="150" viewBox="0 0 32 32">
          <ellipse cx="16" cy="16" rx="11.5" ry="5.2" fill="none" stroke="#b6f04a" strokeWidth="2" transform="rotate(-28 16 16)" />
          <circle cx="16" cy="16" r="4.6" fill="#b6f04a" />
          <circle cx="25.2" cy="10.4" r="2" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
