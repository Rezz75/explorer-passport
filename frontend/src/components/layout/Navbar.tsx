"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/lib/i18n";
import type { KunciKamus } from "@/lib/kamus";
import Logo from "./Logo";

const TAUTAN: { href: string; kunci: KunciKamus }[] = [
  { href: "/", kunci: "nav.beranda" },
  { href: "/misi", kunci: "nav.misi" },
  { href: "/paspor", kunci: "nav.paspor" },
  { href: "/tim", kunci: "nav.tim" },
  { href: "/ungkapan", kunci: "nav.ungkapan" },
  { href: "/tentang", kunci: "nav.tentang" },
];

export default function Navbar() {
  const { t, bahasa } = useI18n();
  const { user, keluar, gantiBahasa } = useAuth();
  const pathname = usePathname();
  const [buka, setBuka] = useState(false);

  useEffect(() => setBuka(false), [pathname]);
  useEffect(() => {
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, []);

  const aktif = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const tautan = user?.role === "ADMIN" ? [...TAUTAN.filter((x) => x.href !== "/paspor"), { href: "/pengurus", kunci: "nav.pengurus" as KunciKamus }] : TAUTAN;

  return (
    <header className="di-samudra sticky top-0 z-40 border-b border-white/10 bg-samudra text-white">
      <div className="wadah flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-white no-underline" aria-label="Explorer Passport, YEN">
          <Logo className="h-9 w-9 text-emas" />
          <span className="font-judul text-lg font-bold leading-none tracking-tight">
            Explorer Passport
            <span className="block text-[0.7rem] font-medium tracking-normal text-white/70">Young Explorers Network</span>
          </span>
        </Link>

        <nav aria-label="Menu utama" className="hidden items-center gap-1 lg:flex">
          {tautan.map((x) => (
            <Link
              key={x.href}
              href={x.href}
              aria-current={aktif(x.href) ? "page" : undefined}
              className={`relative rounded-md px-3 py-2 text-[0.95rem] font-semibold no-underline transition-colors hover:text-emas ${aktif(x.href) ? "text-emas" : "text-white/90"}`}
            >
              {t(x.kunci)}
              {aktif(x.href) && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-emas" aria-hidden="true" />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div role="group" aria-label={t("nav.bahasa")} className="flex overflow-hidden rounded-full border border-white/30 text-sm font-bold">
            {(["id", "en"] as const).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={bahasa === b}
                onClick={() => gantiBahasa(b)}
                className={`min-h-[2.25rem] px-3 transition-colors ${bahasa === b ? "bg-emas text-samudra" : "text-white hover:bg-white/10"}`}
              >
                {b.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <button type="button" onClick={keluar} className="tombol tombol-garis !min-h-[2.25rem] !px-4 !py-1.5 text-sm">
                {t("nav.keluar")}
              </button>
            ) : (
              <>
                <Link href="/masuk" className="px-2 py-2 text-sm font-semibold text-white no-underline hover:text-emas">
                  {t("nav.masuk")}
                </Link>
                <Link href="/daftar" className="tombol tombol-emas !min-h-[2.25rem] !px-4 !py-1.5 text-sm">
                  {t("nav.daftar")}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-white/30 lg:hidden"
            aria-expanded={buka}
            aria-controls="menu-seluler"
            aria-label={t("nav.menu")}
            onClick={() => setBuka((b) => !b)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {buka ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {buka && (
        <nav id="menu-seluler" aria-label="Menu utama" className="border-t border-white/10 bg-samudra-2 lg:hidden">
          <ul className="wadah space-y-1 py-3">
            {tautan.map((x) => (
              <li key={x.href}>
                <Link
                  href={x.href}
                  aria-current={aktif(x.href) ? "page" : undefined}
                  className={`block rounded-md px-3 py-3 text-base font-semibold no-underline ${aktif(x.href) ? "bg-white/10 text-emas" : "text-white"}`}
                >
                  {t(x.kunci)}
                </Link>
              </li>
            ))}
            <li className="flex gap-2 pt-2">
              {user ? (
                <button type="button" onClick={keluar} className="tombol tombol-garis w-full">
                  {t("nav.keluar")}
                </button>
              ) : (
                <>
                  <Link href="/masuk" className="tombol tombol-garis flex-1">
                    {t("nav.masuk")}
                  </Link>
                  <Link href="/daftar" className="tombol tombol-emas flex-1">
                    {t("nav.daftar")}
                  </Link>
                </>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
