"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

/*
  Ambil data GET dari API. Dengan `simpan` (kunci penyimpanan), hasil terakhir disimpan di perangkat dan langsung
  ditampilkan saat data baru sedang diambil atau saat koneksi gagal: daftar misi dan papan tim tetap terbuka
  walau sinyal lemah atau sempat offline.
*/
export function useApi<T>(path: string | null, simpan?: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [dariCache, setDariCache] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let batal = false;
    setLoading(true);

    if (simpan) {
      try {
        const s = localStorage.getItem(`ep.cache.${simpan}`);
        if (s) {
          setData(JSON.parse(s) as T);
          setDariCache(true);
        }
      } catch {
        /* abaikan */
      }
    }

    api<T>(path)
      .then((hasil) => {
        if (batal) return;
        setData(hasil);
        setError(null);
        setDariCache(false);
        if (simpan) {
          try {
            localStorage.setItem(`ep.cache.${simpan}`, JSON.stringify(hasil));
          } catch {
            /* penyimpanan penuh atau dimatikan */
          }
        }
      })
      .catch((e: unknown) => {
        if (!batal) setError(e instanceof Error ? e.message : "Gagal memuat data");
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [path, simpan, tick]);

  const muatUlang = useCallback(() => setTick((n) => n + 1), []);
  return { data, error, loading, dariCache, muatUlang, setData };
}
