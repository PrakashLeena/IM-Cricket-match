import "./globals.css"; // first: declares the cascade-layer order
import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import { Providers } from "./providers";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/Preloader";

export const metadata: Metadata = {
  title: { default: `${site.name} — Live Scores`, template: `%s · ${site.shortName}` },
  description: site.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#020b24" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

// Runs before paint: restores the colour mode (dark by default) and skips the
// preloader if it already played in this browser session.
const bootScript = `(function(){var d=document.documentElement;try{d.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark';if(sessionStorage.getItem('im-preloaded'))d.dataset.preloaded='1'}catch(e){d.dataset.theme='dark'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="app-backdrop min-h-dvh antialiased">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 sm:px-5 md:pt-8">{children}</main>
            <Footer />
            <BottomNav />
          </div>
        </Providers>
        <Preloader />
      </body>
    </html>
  );
}
