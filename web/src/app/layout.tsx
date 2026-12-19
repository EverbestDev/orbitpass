import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AccountProvider } from "@/components/account-provider";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OrbitPass",
  description:
    "Buy event tickets with your fingerprint. USDC on Stellar, no wallet app, no fees, resale capped at face value.",
  openGraph: {
    title: "OrbitPass",
    description: "Tickets you buy with your fingerprint. No touts, no fake tickets.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffc21a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-[16px] leading-relaxed">
        <AccountProvider>
          <SiteHeader />
          <main className="flex flex-1 flex-col">{children}</main>
          <SiteFooter />
        </AccountProvider>
      </body>
    </html>
  );
}
