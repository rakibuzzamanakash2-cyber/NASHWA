import type { MetadataRoute } from "next";

// Lets phones add Nashwa to the home screen with its own icon and colour
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nashwa",
    short_name: "Nashwa",
    description: "Buy from student shops on your campus. Pay cash when it arrives.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f3f2",
    theme_color: "#b3504a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
