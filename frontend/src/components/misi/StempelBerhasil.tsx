"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate } from "animejs";
import AngkaHitung from "@/components/motion/AngkaHitung";
import { useI18n } from "@/lib/i18n";
import type { KunciKamus } from "@/lib/kamus";
import type { HasilSelesai, Kategori } from "@/lib/types";
import Stempel from "./Stempel";

// Layar konfirmasi setelah misi selesai: stempel "dicap" ke layar (anime.js), lalu total poin dan level.
export default function StempelBerhasil({ hasil, kategori, judul, onTutup }: { hasil: HasilSelesai; kategori: Kategori; judul: string; onTutup: () => void }) {
  const { t } = useI18n();
  const cap = useRef<HTMLDivElement>(null);
  const cincin = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    tombol.current?.focus();
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && onTutup();
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, [onTutup]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = cap.current ? animate(cap.current, { scale: [2.6, 1], rotate: [-25, -6], opacity: [0, 1], duration: 650, ease: "outBack" }) : null;
    const b = cincin.current ? animate(cincin.current, { scale: [0.6, 2.2], opacity: [0.7, 0], duration: 900, delay: 420, ease: "outQuad" }) : null;
    return () => {
      a?.pause();
      b?.pause();
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="judul-berhasil" className="fixed inset-0 z-[70] flex items-center justify-center bg-samudra/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-[#f7f4ea] p-8 text-center text-samudra shadow-2xl">
        <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
          <div ref={cincin} className="absolute inset-4 rounded-full border-4" style={{ borderColor: "currentColor", opacity: 0 }} aria-hidden="true" />
          <div ref={cap}>
            <Stempel kategori={kategori} poin={hasil.stempel.poin} teksAtas={kategori.toUpperCase()} teksBawah="COMPLETED" tanpaMiring className="h-44 w-44" />
          </div>
        </div>
        <h2 id="judul-berhasil" className="mt-4 text-3xl">{t("detail.berhasil")}</h2>
        <p className="mt-1 text-samudra/80">{judul}</p>
        <p className="mt-5 text-sm font-semibold text-samudra/70">{t("detail.totalPoin")}</p>
        <p className="font-judul text-5xl font-extrabold">
          <AngkaHitung nilai={String(hasil.totalPoin)} />
        </p>
        {hasil.levelNaik && (
          <p className="mt-3 rounded-full bg-emas px-4 py-1.5 text-sm font-bold" role="status">
            {t("detail.levelNaik")} {t(`level.${hasil.level.indeks}` as KunciKamus)}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link ref={tombol} href="/paspor" className="tombol tombol-utama">{t("detail.keRaspor")}</Link>
          <Link href="/misi" className="tombol tombol-garis" onClick={onTutup}>{t("detail.misiLain")}</Link>
        </div>
        <button type="button" onClick={onTutup} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-samudra hover:bg-black/5" aria-label={t("tim.tutup")}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </div>
  );
}
