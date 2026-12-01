import type { Metadata } from "next";
import { Bricolage_Grotesque, Manrope, JetBrains_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { APP_NAME } from "@/lib/constants";
import { asTheme, THEME_COOKIE } from "@/lib/themes";
import "./globals.css";

// Manrope: open, highly legible sans for headings and body alike.
const body = Manrope({ variable: "--font-body-face", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
// Display: titles and big numbers — a little character on top of a plain reading face.
const display = Bricolage_Grotesque({ variable: "--font-display-face", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
// Mono: ARNs, GSTINs, invoice numbers.
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Compliance, people and billing for chartered accountant firms.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const theme = asTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" data-theme={theme}>
      {/* Browser extensions such as Grammarly add attributes to <body> before React loads; ignore just those. */}
      <body className={`${body.variable} ${display.variable} ${mono.variable} antialiased`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
