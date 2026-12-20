import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Providers from "@/components/Providers";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import StatusJaringan from "@/components/layout/StatusJaringan";
import "./globals.css";

// Bricolage Grotesque untuk judul (lebar dan berkarakter), Figtree untuk isi (bersih di layar kecil)
const judul = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-judul", display: "swap" });
const isi = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-isi", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Explorer Passport | Young Explorers Network", template: "%s | Explorer Passport" },
  description: "Ambil misi teknologi, bahasa, dan kepemimpinan, lalu kumpulkan stempel di paspor digitalmu. Take missions, collect stamps.",
};

export const viewport: Viewport = { themeColor: "#0b1f3a", width: "device-width", initialScale: 1 };

// CSP ber-nonce (middleware.ts) butuh halaman dirender per permintaan, bukan di-cache statis
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${judul.variable} ${isi.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Providers>
          <a
            href="#konten"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-emas focus:px-4 focus:py-2 focus:font-bold focus:text-samudra"
          >
            Lewati ke konten / Skip to content
          </a>
          <Navbar />
          <StatusJaringan />
          <main id="konten">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
