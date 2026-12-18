import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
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
    "Design, wire, and debug embedded electronics and robotics before power-on. Pre-build safety auditing, 32-part interactive 3D bench, Chrome Web Serial live debugging, and instructor sign-off.",
  applicationName: "PinWise",
  openGraph: {
    type: "website",
    url: "https://pinwise-ai.vercel.app",
    siteName: "PinWise",
    title: "PinWise — Design, Wire & Debug Hardware Before Power-On",
    description:
      "Pre-build Magic Smoke safety auditing, 32-part interactive 3D workbench, Web Serial live debugging, and instructor sign-off for robotics & embedded labs.",
    images: [
      {
        url: "/og-banner.jpg",
        secureUrl: "https://pinwise-ai.vercel.app/og-banner.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "PinWise — Hardware Intelligence Platform: Design, Wire & Debug Hardware Before Power-On",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PinWise — Design, Wire & Debug Hardware Before Power-On",
    description:
      "Pre-build Magic Smoke safety auditing, 32-part interactive 3D workbench, Web Serial live debugging, and instructor sign-off.",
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
      className={`${inter.variable} ${jetBrainsMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#07080A] text-[#F4F6F9] selection:bg-[#00D4FF]/25 selection:text-[#F4F6F9]">
        {children}
      </body>
    </html>
  );
}
