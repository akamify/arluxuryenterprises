import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "AR CLEAN", short_name: "AR CLEAN", description: "Four home cleaning essentials. One ₹299 combo pack.", start_url: "/", display: "standalone", background_color: "#FFFFFF", theme_color: "#0B234B", icons: [{ src: "/brand-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] };
}
