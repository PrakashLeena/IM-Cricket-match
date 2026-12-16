import "./globals.css"; // first: declares the cascade-layer order
import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import { Providers } from "./providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/Preloader";

export const metadata: Metadata = {
  title: { default: `${site.name} — Live Score`, template: `%s · ${site.shortName}` },
  description: site.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b2c6b",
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
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:px-6">{children}</main>
            <Footer />
          </div>
        </Providers>
        <Preloader />
      </body>
    </html>
  );
}
