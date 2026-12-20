"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/components/AuthProvider";
import StatusMuat from "@/components/StatusMuat";
import TiketMisi from "@/components/misi/TiketMisi";
import { useApi } from "@/hooks/useApi";
import { pilih } from "@/lib/format";
import { KATEGORI, KESULITAN, WARNA } from "@/lib/kategori";
import { useI18n } from "@/lib/i18n";
import type { Kategori, Kesulitan, Misi, Paspor } from "@/lib/types";

type Waktu = "" | "20" | "45" | "46";

function DaftarMisi() {
  const { t, bahasa } = useI18n();
  const { user } = useAuth();
  const params = useSearchParams();
  const awal = params.get("kategori");
  const [kategori, setKategori] = useState<Kategori | "">(KATEGORI.includes(awal as Kategori) ? (awal as Kategori) : "");
  const [q, setQ] = useState("");
  const [tingkat, setTingkat] = useState<Kesulitan | "">("");
  const [waktu, setWaktu] = useState<Waktu>("");

  const misi = useApi<Misi[]>("/misi", "misi");
  const paspor = useApi<Paspor>(user?.role === "PELAJAR" ? "/paspor" : null);
  const sudah = useMemo(() => new Set((paspor.data?.stempel ?? []).map((s) => s.misiId)), [paspor.data]);

  // simpan pilihan kategori di alamat supaya bisa dibagikan
  useEffect(() => {
    const url = new URL(window.location.href);
    if (kategori) url.searchParams.set("kategori", kategori);
    else url.searchParams.delete("kategori");
    window.history.replaceState(null, "", url);
  }, [kategori]);

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    return (misi.data ?? []).filter((m) => {
      if (kategori && m.kategori !== kategori) return false;
      if (tingkat && m.kesulitan !== tingkat) return false;
      if (waktu === "20" && m.menit > 20) return false;
      if (waktu === "45" && (m.menit <= 20 || m.menit > 45)) return false;
      if (waktu === "46" && m.menit <= 45) return false;
      if (kata && !`${pilih({ ...m }, "judul", bahasa)} ${pilih({ ...m }, "ringkas", bahasa)}`.toLowerCase().includes(kata)) return false;
      return true;
    });
  }, [misi.data, kategori, tingkat, waktu, q, bahasa]);

  const adaFilter = Boolean(kategori || tingkat || waktu || q);
  const reset = () => {
    setKategori("");
    setTingkat("");
    setWaktu("");
    setQ("");
  };

  const tab = (nilai: Kategori | "", label: string) => {
    const aktif = kategori === nilai;
    return (
      <button
        key={nilai || "semua"}
        type="button"
        role="tab"
        aria-selected={aktif}
        onClick={() => setKategori(nilai)}
        className={`relative min-h-[2.75rem] rounded-full px-4 text-[0.95rem] font-bold transition-colors ${aktif ? "text-white" : "text-tinta hover:bg-white"}`}
      >
        {aktif && (
          <motion.span
            layoutId="tab-aktif"
            className="absolute inset-0 rounded-full"
            style={{ background: nilai ? WARNA[nilai].tinta : "var(--samudra)" }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        <span className="relative">{label}</span>
      </button>
    );
  };

  return (
    <div className="wadah py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">{t("misi.judul")}</h1>
      <p className="teks-redup mt-2 max-w-xl">{t("misi.sub")}</p>

      <div className="mt-8 space-y-4">
        <div role="tablist" aria-label={t("misi.kategori")} className="flex flex-wrap gap-1.5 rounded-full bg-[var(--tipis)] p-1.5 sm:inline-flex">
          {tab("", t("kat.semua"))}
          {KATEGORI.map((k) => tab(k, t(`kat.${k}`)))}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="cari" className="label">{t("misi.cari")}</label>
            <input id="cari" type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("misi.cariPh")} maxLength={60} />
          </div>
          <div>
            <label htmlFor="tingkat" className="label">{t("misi.tingkat")}</label>
            <select id="tingkat" className="input" value={tingkat} onChange={(e) => setTingkat(e.target.value as Kesulitan | "")}>
              <option value="">{t("misi.semuaTingkat")}</option>
              {KESULITAN.map((k) => (
                <option key={k} value={k}>{t(`sulit.${k}`)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="waktu" className="label">{t("misi.waktu")}</label>
            <select id="waktu" className="input" value={waktu} onChange={(e) => setWaktu(e.target.value as Waktu)}>
              <option value="">{t("misi.semuaWaktu")}</option>
              <option value="20">{t("misi.w20")}</option>
              <option value="45">{t("misi.w45")}</option>
              <option value="46">{t("misi.w46")}</option>
            </select>
          </div>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold text-redup" role="status" aria-live="polite">
        {hasil.length} {t("misi.hasil")}
      </p>

      <div className="mt-4">
        <StatusMuat loading={misi.loading && !misi.data} error={misi.data ? null : misi.error} onUlang={misi.muatUlang} />
      </div>

      <div className="mt-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false}>
          {hasil.map((m, i) => (
            <TiketMisi key={m.id} misi={m} indeks={i} selesai={sudah.has(m.id)} />
          ))}
        </AnimatePresence>
      </div>

      {misi.data && hasil.length === 0 && (
        <div className="mt-8 rounded-xl border-2 border-dashed border-[var(--garis)] p-8 text-center">
          <p className="font-semibold">{t("misi.kosong")}</p>
          {adaFilter && (
            <button type="button" onClick={reset} className="tombol tombol-utama mt-4">
              {t("misi.reset")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function HalamanMisi() {
  return (
    <Suspense fallback={null}>
      <DaftarMisi />
    </Suspense>
  );
}