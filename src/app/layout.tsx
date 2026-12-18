import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pinwise-ai.vercel.app"),
  title: {
    default: "PinWise — Design, Wire, and Test Hardware in 3D",
    template: "%s | PinWise",
  },
  description:
    "Design, wire, and test electronics and robotics projects in 3D before turning on power. Clear wiring diagrams, plain-English safety checks, USB serial debugging, and printable lab reports.",
  applicationName: "PinWise",
  openGraph: {
    type: "website",
    url: "https://pinwise-ai.vercel.app",
    siteName: "PinWise",
    title: "PinWise — Design, Wire, and Test Hardware in 3D",
    description:
      "Design circuits, inspect 3D exploded wiring layers, catch voltage mistakes before power-on, and debug live boards over USB serial.",
    images: [
      {
        url: "/og-banner.jpg",
        secureUrl: "https://pinwise-ai.vercel.app/og-banner.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "PinWise — Design, Wire, and Test Hardware in 3D",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PinWise — Design, Wire, and Test Hardware in 3D",
    description:
      "Design circuits, inspect 3D exploded wiring layers, catch voltage mistakes before power-on, and debug live boards over USB serial.",
    images: [
      {
        url: "/og-banner.jpg",
        alt: "PinWise — Design, Wire, and Test Hardware in 3D",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${jetBrainsMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#050608] text-[#F4F6FA] selection:bg-[#C4D5F2]/25 selection:text-[#F4F6FA]">
        {children}
      </body>
    </html>
  );
}
