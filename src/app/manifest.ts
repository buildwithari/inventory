import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inventory",
    short_name: "Inventory",
    description: "Fridge and wardrobe, kept tidy.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf5e9",
    theme_color: "#8fa98a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
