import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
    default: "PinWise — Hardware Intelligence Platform",
    template: "%s | PinWise",
  },
  description:
    "Engineer, wire, and verify embedded electronics and robotics before power-on. Pre-build safety auditing, 32-part interactive 3D studio, Web Serial diagnostics, and instructor sign-off.",
  applicationName: "PinWise",
  openGraph: {
    type: "website",
    url: "https://pinwise-ai.vercel.app",
    siteName: "PinWise",
    title: "PinWise — Engineer Hardware Before Power-On",
    description:
      "Pre-build safety auditing, 32-part interactive 3D studio, Web Serial live debugging, and instructor sign-off for robotics and embedded labs.",
    images: [
      {
        url: "/og-banner.jpg",
        secureUrl: "https://pinwise-ai.vercel.app/og-banner.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "PinWise — Hardware Intelligence Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PinWise — Engineer Hardware Before Power-On",
    description:
      "Pre-build safety auditing, 32-part interactive 3D studio, Web Serial live debugging, and instructor sign-off.",
    images: [
      {
        url: "/og-banner.jpg",
        alt: "PinWise — Hardware Intelligence Platform",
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
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#060709] text-[#F5F6F8] selection:bg-[#E2A15F]/25 selection:text-[#F5F6F8]">
        {children}
      </body>
    </html>
  );
}
