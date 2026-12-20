"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { KAMUS, type KunciKamus } from "./kamus";
import type { KodeBahasa } from "./types";

interface NilaiI18n {
  bahasa: KodeBahasa;
  // simpan=false dipakai saat bahasa diambil dari profil, supaya pilihan manual di perangkat ini tidak tertimpa
  setBahasa: (b: KodeBahasa, simpan?: boolean) => void;
  t: (kunci: KunciKamus) => string;
  adaPilihan: boolean;
}

const KUNCI = "ep.bahasa";
const Konteks = createContext<NilaiI18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [bahasa, setB] = useState<KodeBahasa>("id");
  const [adaPilihan, setAda] = useState(false);

  // pulihkan pilihan bahasa, atau ikuti bahasa peramban saat pertama kali
  useEffect(() => {
    try {
      const s = localStorage.getItem(KUNCI);
      if (s === "id" || s === "en") {
        setB(s);
        setAda(true);
        return;
      }
    } catch {
      /* penyimpanan tidak tersedia */
    }
    if (typeof navigator !== "undefined" && !navigator.language.toLowerCase().startsWith("id")) setB("en");
  }, []);

  useEffect(() => {
    document.documentElement.lang = bahasa;
  }, [bahasa]);

  const setBahasa = useCallback((b: KodeBahasa, simpan = true) => {
    setB(b);
    if (simpan) {
      setAda(true);
      try {
        localStorage.setItem(KUNCI, b);
      } catch {
        /* abaikan */
      }
    }
  }, []);

  const t = useCallback((kunci: KunciKamus) => KAMUS[bahasa][kunci] ?? kunci, [bahasa]);
  const nilai = useMemo(() => ({ bahasa, setBahasa, t, adaPilihan }), [bahasa, setBahasa, t, adaPilihan]);
  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useI18n(): NilaiI18n {
  const n = useContext(Konteks);
  if (!n) throw new Error("useI18n harus dipakai di dalam I18nProvider");
  return n;
}
