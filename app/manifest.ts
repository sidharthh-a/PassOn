import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PassOn KTR — spare passes around Kattankulathur",
    short_name: "PassOn KTR",
    description:
      "Pass on spare train, bus, movie and event tickets between students around Kattankulathur, Chennai.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
