import type { Metadata } from "next";
import { Caveat, Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "@/templates/polaroid-doodle/styles/polaroid-doodle.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-ks-display",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-ks-hand",
  weight: ["500", "600", "700"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-ks-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "Polaroid Doodle 3D - Undangan Korean Minimalist Scrapbook | Flower Garden",
  description:
    "Template undangan pernikahan digital bergaya Korean minimalist illustration, scrapbook Polaroid, kalender sketsa, dan latar 3D arsiran pensil GLSL oleh Flower Garden.",
};

export default function PolaroidDoodleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      lang="id"
      className={`${fraunces.variable} ${caveat.variable} ${plusJakartaSans.variable} template-polaroid-doodle antialiased`}
    >
      {children}
    </div>
  );
}
