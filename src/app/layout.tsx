import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Manrope: open, highly legible sans for headings and body alike.
const body = Manrope({ variable: "--font-body-face", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
// Mono: ARNs, GSTINs, invoice numbers.
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: "CA ORG Management Tool", template: "%s · CA ORG" },
  description: "Compliance, people and billing for chartered accountant firms.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${mono.variable} antialiased`}>{children}</body>
    </html>
  );
}
