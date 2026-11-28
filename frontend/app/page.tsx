import type { Metadata } from "next";
import CleanHomepage from "./home/components/CleanHomepage";
export const metadata: Metadata = {
  title: { absolute: "AR CLEAN | Home Cleaning Combo Pack" },
  description: "Four everyday cleaning essentials in one convenient combo: cleaning concentrate, glass cleaner, dish wash liquid and toilet cleaner.",
  openGraph: { title: "AR CLEAN | Home Cleaning Combo Pack", description: "A cleaner home, made simple. Four everyday essentials together." },
  twitter: { title: "AR CLEAN | Home Cleaning Combo Pack", description: "Four everyday cleaning essentials. One convenient pack." },
};
export default function Home() { return <CleanHomepage />; }
