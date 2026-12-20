"use client";

import { useI18n } from "@/lib/i18n";

// Satu tempat untuk keadaan memuat dan gagal, supaya pesannya seragam di semua halaman.
export default function StatusMuat({ loading, error, onUlang }: { loading: boolean; error: string | null; onUlang?: () => void }) {
  const { t } = useI18n();
  if (error)
    return (
      <div role="alert" className="rounded-lg border-2 border-lead bg-lead-muda p-4 text-[0.95rem]">
        <p className="font-semibold">{t("umum.gagal")}</p>
        <p className="mt-1">{error}</p>
        {onUlang && (
          <button type="button" onClick={onUlang} className="tombol tombol-utama mt-3 !min-h-[2.5rem]">
            {t("umum.coba")}
          </button>
        )}
      </div>
    );
  if (loading)
    return (
      <p role="status" className="teks-redup animate-kilau py-6">
        {t("umum.memuat")}
      </p>
    );
  return null;
}
