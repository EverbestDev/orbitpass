import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OrbitPass",
    short_name: "OrbitPass",
    description: "Event tickets you buy with Face ID. No wallet app, no fees, no touts.",
    start_url: "/tickets",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b0b0c",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
