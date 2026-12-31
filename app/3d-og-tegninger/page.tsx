import type { Metadata } from "next";
import DrawingsClient from "./DrawingsClient";

export const metadata: Metadata = {
  title: "3D-modeller, plantegninger og knudepunkter",
  description:
    "Vis din kunde resultatet, før I bygger. KrydsByg laver 3D-billeder, plantegninger, evakueringsplaner og knudepunkter til firmaer. 3D fra 1.500 kr. ekskl. moms.",
  alternates: { canonical: "https://krydsbyg.com/3d-og-tegninger" },
  openGraph: {
    title: "3D-modeller og tegninger fra KrydsByg",
    description: "Vis din kunde resultatet, før I bygger.",
    url: "https://krydsbyg.com/3d-og-tegninger",
    siteName: "KrydsByg",
    images: [{ url: "/3d/bygning-efter.webp", width: 1800, height: 1529, alt: "3D-model af en bygning med nye karnapper" }],
    type: "website",
    locale: "da_DK",
  },
};

export default function DrawingsPage() {
  return <DrawingsClient />;
}
