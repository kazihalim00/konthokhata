import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "বাকিবন্ধু: ভয়েস হালখাতা",
    short_name: "বাকিবন্ধু",
    description: "মুখে বলুন, খাতায় লিখুন। ছোট দোকানের ডিজিটাল বাকির খাতা।",
    start_url: "/app",
    display: "standalone",
    background_color: "#fbf7ef",
    theme_color: "#9f1239",
    lang: "bn",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
