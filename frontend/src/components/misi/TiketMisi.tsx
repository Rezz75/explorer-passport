"use client";

import Link from "next/link";
import Kartu from "@/components/motion/Kartu";
import { useI18n } from "@/lib/i18n";
import { pilih } from "@/lib/format";
import { TITIK } from "@/lib/kategori";
import type { Misi } from "@/lib/types";
import LencanaKategori, { TitikKesulitan } from "./Lencana";

// Satu misi tampil sebagai tiket: bagian atas isi misi, garis sobek, lalu rincian waktu dan tingkat.
export default function TiketMisi({ misi, indeks = 0, selesai = false }: { misi: Misi; indeks?: number; selesai?: boolean }) {
  const { t, bahasa } = useI18n();
  return (
    <Kartu indeks={indeks} className="h-full">
      <Link
        href={`/misi/${misi.id}`}
        className="tiket group flex h-full flex-col text-tinta no-underline"
        aria-label={`${pilih(misi, "judul", bahasa)}, ${misi.poin} ${t("umum.poin")}${selesai ? `, ${t("misi.sudah")}` : ""}`}
      >
        <div className="flex-1 p-5 pb-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <LencanaKategori kategori={misi.kategori} />
            <span className="font-judul text-lg font-extrabold">
              {misi.poin}
              <span className="ml-1 text-xs font-bold text-redup">{t("umum.poin")}</span>
            </span>
          </div>
          <h3 className="text-[1.15rem] group-hover:underline">{pilih(misi, "judul", bahasa)}</h3>
          <p className="teks-redup mt-2 text-[0.95rem] leading-snug">{pilih(misi, "ringkas", bahasa)}</p>
        </div>
        <div className="garis-sobek mx-4" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm text-redup">
          <span>
            {misi.menit} {t("umum.menit")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TitikKesulitan tingkat={TITIK[misi.kesulitan]} />
            {t(`sulit.${misi.kesulitan}`)}
          </span>
          {selesai ? (
            <span className="ml-auto inline-flex items-center gap-1 font-bold text-lang">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9" />
              </svg>
              {t("misi.sudah")}
            </span>
          ) : (
            <span className="ml-auto">
              {misi.jumlahLangkah} {t("misi.langkah")}
            </span>
          )}
        </div>
      </Link>
    </Kartu>
  );
}
