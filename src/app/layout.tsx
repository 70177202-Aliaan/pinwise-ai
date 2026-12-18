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
  title: "PinWise — Hardware Intelligence Platform",
  description:
    "Design, wire, and debug embedded electronics and robotics before power-on. Pre-build safety auditing, interactive 3D workbench, Web Serial live debugging, and instructor sign-off.",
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
