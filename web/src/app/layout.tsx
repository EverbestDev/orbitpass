import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AccountProvider } from "@/components/account-provider";
import { WelcomePill } from "@/components/welcome-pill";
import "./globals.css";

const poppins = Poppins({ variable: "--font-poppins", weight: ["400", "500", "600", "700", "800"], subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "OrbitPass",
  description:
    "Buy event tickets with Face ID or your fingerprint. USDC on Stellar, no wallet app, no fees, resale capped at face value.",
  openGraph: {
    title: "OrbitPass",
    description: "Tickets you unlock with Face ID or your fingerprint. No touts, no fake tickets.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-[15px] leading-relaxed">
        <AccountProvider>
          <AppShell header={<SiteHeader />}>
            <main className="flex flex-1 flex-col">{children}</main>
            <SiteFooter />
          </AppShell>
          <WelcomePill />
        </AccountProvider>
      </body>
    </html>
  );
}
