import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import DevTemplateShortcut from "@/components/DevTemplateShortcut";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export const metadata: Metadata = {
  title: "Flower Garden - Wedding Invitation",
  description:
    "Flower Garden is a wedding invitation website that offers a variety of beautiful and customizable digital invitation templates for couples to celebrate their special day.",
  keywords: [
    "Wedding Invitation",
    "Digital Invitations",
    "Customizable Templates",
    "React",
    "Next.js",
    "TypeScript",
    "Portfolio",
  ],
  authors: [{ name: "Flower Garden" }],
  creator: "Flower Garden",
  openGraph: {
    title: "Flower Garden - Wedding Invitation",
    description:
      "Flower Garden is a wedding invitation website that offers a variety of beautiful and customizable digital invitation templates for couples to celebrate their special day.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ colorScheme: "dark" }}>
      <body className={inter.className}>
        {children}
        {process.env.NODE_ENV === "development" && <DevTemplateShortcut />}
        <Analytics />
      </body>
    </html>
  );
}
