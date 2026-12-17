import "./globals.css"; // first: declares the cascade-layer order
import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { appUrl, site } from "@/lib/site";
import { Providers } from "./providers";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/Preloader";

const description = `${site.name} - the Industrial Management inter-batch cricket tournament at ${site.event.venue}, ${site.event.campus} on ${site.event.date}. Live scores, team clashes, leaderboard and team registration.`;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  applicationName: site.name,
  title: { default: `${site.name} | Live Score, Fixtures & Team Registration`, template: `%s | ${site.shortName}` },
  description,
  keywords: [
    "IM MATCH 2026",
    "IM MATCH",
    "IMSSA",
    "University of Kelaniya cricket",
    "Industrial Management cricket tournament",
    "live cricket score",
    "cricket scorecard",
    "SAIBE Ground",
    "team registration",
    "Kelaniya",
  ],
  authors: [{ name: "IMSSA - University of Kelaniya" }],
  creator: "IMSSA",
  publisher: "Industrial Management Science Students' Association",
  category: "sports",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_LK",
    url: "/",
    title: `${site.name} | Live Score & Team Registration`,
    description,
    images: [{ url: "/logo.jpeg", alt: `${site.name} logo` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} | Live Score & Team Registration`,
    description,
    images: ["/logo.jpeg"],
  },
  icons: { icon: [{ url: "/icon.png", type: "image/png" }], apple: [{ url: "/apple-icon.png" }], shortcut: "/icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ color: "#0b2c6b" }],
};

// Runs before paint: skips the preloader if it already played in this browser session.
const bootScript = `(function(){try{if(sessionStorage.getItem('im-preloaded'))document.documentElement.dataset.preloaded='1'}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>
          <div id="app-shell" className="flex min-h-dvh flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0">
            <Header />
            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-4 md:gap-6 md:px-6 md:py-6">{children}</main>
            <Footer />
          </div>
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        </Providers>
        <Preloader />
      </body>
    </html>
  );
}