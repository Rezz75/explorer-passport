"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import Logo from "./Logo";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="di-samudra mt-20 bg-samudra text-white">
      <div className="wadah flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo className="h-10 w-10 text-emas" />
          <div>
            <p className="font-judul text-lg font-bold">Explorer Passport</p>
            <p className="max-w-md text-sm text-white/75">{t("footer.teks")}</p>
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <Link href="/misi" className="text-white no-underline hover:text-emas">{t("nav.misi")}</Link>
          <Link href="/tim" className="text-white no-underline hover:text-emas">{t("nav.tim")}</Link>
          <Link href="/ungkapan" className="text-white no-underline hover:text-emas">{t("nav.ungkapan")}</Link>
          <Link href="/tentang" className="text-white no-underline hover:text-emas">{t("nav.tentang")}</Link>
        </nav>
      </div>
    </footer>
  );
}
