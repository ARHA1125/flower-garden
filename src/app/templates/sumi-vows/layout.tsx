import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "@/templates/sumi-vows/styles/sumi-vows.css";

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-sumi-display",
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sumi-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sumi Vows 3D - Undangan Pernikahan Islami Modern | Flower Garden",
  description:
    "Template undangan pernikahan digital 3D bergaya lukis tinta sumi-e dan ukiran modern bernuansa Islami oleh Flower Garden.",
};

export default function SumiVowsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      lang="id"
      className={`${cormorantGaramond.variable} ${dmSans.variable} template-sumi-vows antialiased`}
    >
      {children}
    </div>
  );
}
