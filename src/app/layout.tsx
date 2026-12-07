import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

function resolveMetadataBase(): URL {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    "http://localhost:8441",
  ];

  for (const raw of candidates) {
    if (!raw?.trim()) continue;
    try {
      return new URL(raw.trim());
    } catch {
      continue;
    }
  }

  return new URL("http://localhost:8441");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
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
  icons: {
    icon: "/images/FLOWER GARDEN1(1).ico",
    shortcut: "/images/FLOWER GARDEN1(1).ico",
  },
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
    <html lang="en" style={{ colorScheme: "dark" }} suppressHydrationWarning>
      <body className={inter.className}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
