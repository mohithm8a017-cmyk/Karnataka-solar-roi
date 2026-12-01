import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import "../styles/glass.css";
import "../styles/solar.css";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeProvider, themeInitScript } from "@/components/layout/theme-provider";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Karnataka Rooftop Solar ROI Calculator | PM Surya Ghar & KERC Tariffs",
    template: "%s | Karnataka Solar ROI",
  },
  description:
    "Calculate rooftop solar system size, PM Surya Ghar subsidy, payback period, and 25-year savings across all 31 Karnataka districts (BESCOM, MESCOM, HESCOM, GESCOM, CESC). Estimates only, not financial advice.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#cdb298" },
    { media: "(prefers-color-scheme: dark)", color: "#16201a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
