import type { Metadata, Viewport } from "next";
import "./globals.css";
import { site } from "@/lib/site";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/Preloader";

export const metadata: Metadata = {
  title: { default: `${site.name} — Live Scores`, template: `%s · ${site.shortName}` },
  description: site.tagline,
  icons: { icon: site.logo },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060b16" },
    { media: "(prefers-color-scheme: light)", color: "#f3f5f9" },
  ],
};

// Applies the saved theme before paint (no flash). Dark is the default.
const themeScript = `try{var t=localStorage.getItem('theme');if(t!=='light')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <Preloader>
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 sm:px-5 md:pt-6">{children}</main>
          <Footer />
          <BottomNav />
        </Preloader>
      </body>
    </html>
  );
}
