"use client";

import type { ReactNode } from "react";
import Logo from "@/components/layout/Logo";
import { useI18n } from "@/lib/i18n";

// Kerangka halaman masuk dan daftar: panel biru di kiri (hanya layar lebar), formulir di kanan.
export default function AuthSplit({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[1fr_1.1fr]">
      <div className="di-samudra relative hidden overflow-hidden bg-samudra p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <Logo className="absolute -right-16 -top-16 h-96 w-96 text-white/[0.06]" />
        <h2 className="max-w-sm text-4xl">{t("auth.samping")}</h2>
        <p className="mt-3 max-w-sm text-white/80">{t("auth.sampingSub")}</p>
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
