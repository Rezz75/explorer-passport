"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function TidakDitemukan() {
  const { t } = useI18n();
  return (
    <div className="wadah py-24">
      <h1 className="text-4xl">{t("galat.404")}</h1>
      <p className="teks-redup mt-3 max-w-md">{t("galat.404d")}</p>
      <Link href="/" className="tombol tombol-utama mt-6">
        {t("galat.pulang")}
      </Link>
    </div>
  );
}
