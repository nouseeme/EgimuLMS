import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EgimuLMS — Mentoring Beasiswa Turki",
    short_name: "EgimuLMS",
    description:
      "Portal mentoring cohort persiapan beasiswa Turki YTB & TDV.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
