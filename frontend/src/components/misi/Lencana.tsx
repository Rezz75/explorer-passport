"use client";

import { WARNA } from "@/lib/kategori";
import { useI18n } from "@/lib/i18n";
import type { Kategori } from "@/lib/types";

export default function LencanaKategori({ kategori }: { kategori: Kategori }) {
  const { t } = useI18n();
  return (
    <span className={`lencana ${WARNA[kategori].kelasMuda}`}>
      <span className="h-2 w-2 rounded-full" style={{ background: WARNA[kategori].tinta }} aria-hidden="true" />
      {t(`kat.${kategori}`)}
    </span>
  );
}

export function TitikKesulitan({ tingkat }: { tingkat: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span key={n} className={`h-2 w-2 rounded-full ${n <= tingkat ? "bg-tinta" : "bg-[var(--garis)]"}`} />
      ))}
    </span>
  );
}
