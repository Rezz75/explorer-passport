"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

// Pita kecil saat perangkat offline. Data yang sudah tersimpan (misi, tim) tetap tampil.
export default function StatusJaringan() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const perbarui = () => setOffline(!navigator.onLine);
    perbarui();
    window.addEventListener("online", perbarui);
    window.addEventListener("offline", perbarui);
    return () => {
      window.removeEventListener("online", perbarui);
      window.removeEventListener("offline", perbarui);
    };
  }, []);

  if (!offline) return null;
  return (
    <p role="status" className="bg-emas px-4 py-2 text-center text-sm font-semibold text-samudra">
      {t("umum.offline")}
    </p>
  );
}
