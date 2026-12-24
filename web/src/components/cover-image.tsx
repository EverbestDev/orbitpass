"use client";

import { useState, useSyncExternalStore } from "react";
import { coversOn, coverVersion } from "@/lib/cover";

// Fades in over the generated artwork, which stays as the fallback.
export function CoverImage({ id }: { id: number | bigint }) {
  const version = useSyncExternalStore(coverVersion.subscribe, coverVersion.get, () => 0);
  const [loaded, setLoaded] = useState("");
  const src = `/api/cover/${id}?v=${version}`;
  if (!coversOn) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt=""
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0) setLoaded(src);
      }}
      onLoad={() => setLoaded(src)}
      className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${loaded === src ? "opacity-100" : "opacity-0"}`}
    />
  );
}
