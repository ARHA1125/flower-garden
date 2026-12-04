import type { Metadata } from "next";
import { Bodoni_Moda, Lora } from "next/font/google";
import "@/templates/royal-heirloom/styles/template.css";

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Royal Heirloom 3D - Flower Garden Premium Template",
  description:
    "Premium 3D storybook digital wedding invitation template by Flower Garden.",
};

export default function RoyalHeirloomLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      lang="id"
      className={`${bodoniModa.variable} ${lora.variable} template-royal-heirloom antialiased`}
    >
      {children}
    </div>
  );
}
