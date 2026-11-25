import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Jeevan Wellness",
        short_name: "Jeevan Wellness",
        description:
            "Jeevan Wellness brings thoughtful wellness products and everyday care for every life.",
        start_url: "/",
        display: "standalone",
        background_color: "#f7f5ef",
        theme_color: "#0d746c",
        icons: [
            {
                src: "/icon.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/favicon-32x32.png",
                sizes: "32x32",
                type: "image/png",
                purpose: "any",
            },
        ],
    };
}
