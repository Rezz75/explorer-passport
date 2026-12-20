"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import StatusMuat from "@/components/StatusMuat";
import LencanaKategori, { TitikKesulitan } from "@/components/misi/Lencana";
import StempelBerhasil from "@/components/misi/StempelBerhasil";
import Stempel from "@/components/misi/Stempel";
import { useApi } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { pilih, tanggalPanjang } from "@/lib/format";
import { TITIK } from "@/lib/kategori";
import { useI18n } from "@/lib/i18n";
import type { HasilSelesai, MisiDetail, Paspor } from "@/lib/types";

const MAKS_BERKAS = 5 * 1024 * 1024;

export default function DetailMisi() {
  const { id } = useParams<{ id: string }>();
  const { t, bahasa } = useI18n();
  const { user, memuat: memuatUser } = useAuth();
  const detail = useApi<MisiDetail>(`/misi/${id}`);
  const paspor = useApi<Paspor>(user?.role === "PELAJAR" ? "/paspor" : null);

  const kunciSimpan = `ep.langkah.${user?.id ?? "tamu"}.${id}`;
  const [centang, setCentang] = useState<boolean[]>([]);
  const [refleksi, setRefleksi] = useState("");
  const [berkas, setBerkas] = useState<File | null>(null);
  const [kirim, setKirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilSelesai | null>(null);

  const total = detail.data?.langkah.length ?? 0;

  // pulihkan centang langkah dari perangkat ini
  useEffect(() => {
    if (!total || memuatUser) return;
    let simpan: boolean[] = [];
    try {
      simpan = JSON.parse(localStorage.getItem(kunciSimpan) ?? "[]");
    } catch {
      simpan = [];
    }
    setCentang(Array.from({ length: total }, (_, i) => simpan[i] === true));
  }, [total, kunciSimpan, memuatUser]);

  const ubah = (i: number) => {
    setCentang((c) => {
      const baru = c.map((v, k) => (k === i ? !v : v));
      try {
        localStorage.setItem(kunciSimpan, JSON.stringify(baru));
      } catch {
        /* abaikan */
      }
      return baru;
    });
  };

  const selesaiSebelumnya = useMemo(() => paspor.data?.stempel.find((s) => s.misiId === id) ?? null, [paspor.data, id]);
  const jumlahCentang = centang.filter(Boolean).length;
  const lengkap = total > 0 && jumlahCentang === total;

  const tutupHasil = useCallback(() => setHasil(null), []);

  async function kirimSelesai(e: React.FormEvent) {
    e.preventDefault();
    if (!lengkap || kirim) return;
    setGalat(null);
    if (berkas && berkas.size > MAKS_BERKAS) return setGalat(t("detail.buktiBantu"));
    setKirim(true);
    try {
      const fd = new FormData();
      fd.set("langkah", String(total));
      if (refleksi.trim()) fd.set("refleksi", refleksi.trim());
      if (berkas) fd.set("bukti", berkas);
      const h = await api<HasilSelesai>(`/misi/${id}/selesai`, { body: fd });
      setHasil(h);
      paspor.muatUlang();
      detail.muatUlang();
      try {
        localStorage.removeItem(kunciSimpan);
      } catch {
        /* abaikan */
      }
    } catch (err) {
      setGalat(err instanceof Error ? err.message : t("umum.gagal"));
    } finally {
      setKirim(false);
    }
  }

  const m = detail.data;
  if (!m) {
    return (
      <div className="wadah py-14">
        <StatusMuat loading={detail.loading} error={detail.error} onUlang={detail.muatUlang} />
        {detail.error && (
          <Link href="/misi" className="tombol tombol-utama mt-4">{t("detail.kembali")}</Link>
        )}
      </div>
    );
  }

  return (
    <div className="wadah py-10 sm:py-14">
      <Link href="/misi" className="inline-flex items-center gap-1.5 text-sm font-bold no-underline hover:underline">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>
        {t("detail.kembali")}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <article>
          <LencanaKategori kategori={m.kategori} />
          <h1 className="mt-3 text-3xl sm:text-4xl">{pilih(m, "judul", bahasa)}</h1>
          <p className="teks-redup mt-3 max-w-2xl text-lg">{pilih(m, "ringkas", bahasa)}</p>

          <h2 className="mt-10 text-2xl">{t("detail.tujuan")}</h2>
          <p className="mt-2 max-w-2xl">{pilih(m, "tujuan", bahasa)}</p>

          <div className="mt-10 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl">{t("detail.langkah")}</h2>
            <p className="text-sm font-bold" aria-live="polite">
              {jumlahCentang}/{total} {t("detail.progres")}
            </p>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--tipis)]" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={jumlahCentang} aria-label={t("detail.langkah")}>
            <div className="h-full rounded-full bg-lang transition-[width] duration-500" style={{ width: `${total ? (jumlahCentang / total) * 100 : 0}%` }} />
          </div>

          <ol className="mt-5 space-y-3">
            {m.langkah.map((l, i) => (
              <li key={i}>
                <label className={`flex cursor-pointer items-start gap-4 rounded-xl border-2 bg-white p-4 transition-colors ${centang[i] ? "border-lang bg-lang-muda" : "border-[var(--garis)] hover:border-samudra"}`}>
                  <input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-[#0a7d6e]" checked={centang[i] === true} onChange={() => ubah(i)} disabled={Boolean(selesaiSebelumnya)} />
                  <span className={centang[i] ? "text-tinta" : ""}>
                    <span className="font-judul text-sm font-bold text-redup">{bahasa === "id" ? "Langkah" : "Step"} {i + 1}</span>
                    <span className="mt-0.5 block">{bahasa === "id" ? l.id : l.en}</span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="tiket">
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="font-judul text-4xl font-extrabold">
                  {m.poin}
                  <span className="ml-1.5 text-sm font-bold text-redup">{t("umum.poin")}</span>
                </p>
                <Stempel kategori={m.kategori} poin={m.poin} teksAtas={m.kategori.toUpperCase()} teksBawah="MISSION" benih={m.id} className="h-16 w-16 opacity-90" />
              </div>
              <dl className="mt-4 space-y-1.5 text-[0.95rem]">
                <div className="flex justify-between"><dt className="text-redup">{t("misi.waktu")}</dt><dd className="font-bold">{m.menit} {t("umum.menit")}</dd></div>
                <div className="flex justify-between"><dt className="text-redup">{t("misi.tingkat")}</dt><dd className="inline-flex items-center gap-2 font-bold"><TitikKesulitan tingkat={TITIK[m.kesulitan]} />{t(`sulit.${m.kesulitan}`)}</dd></div>
                <div className="flex justify-between"><dt className="text-redup">{t("misi.selesaiOleh")}</dt><dd className="font-bold">{m.selesai}</dd></div>
              </dl>
            </div>
            <div className="garis-sobek mx-4" aria-hidden="true" />
            <div className="p-5">
              {memuatUser ? null : !user ? (
                <>
                  <p className="text-[0.95rem]">{t("detail.masukInfo")}</p>
                  <Link href={`/masuk?lanjut=${encodeURIComponent(`/misi/${id}`)}`} className="tombol tombol-utama mt-4 w-full">{t("detail.masuk")}</Link>
                  <Link href="/daftar" className="tombol tombol-garis mt-2 w-full">{t("nav.daftar")}</Link>
                </>
              ) : user.role === "ADMIN" ? (
                <p className="text-[0.95rem]">{t("detail.admin")}</p>
              ) : selesaiSebelumnya ? (
                <div>
                  <p className="font-bold text-lang">{t("detail.sudah")}</p>
                  <p className="teks-redup mt-1 text-sm">{tanggalPanjang(selesaiSebelumnya.createdAt, bahasa)}</p>
                  {selesaiSebelumnya.refleksi && (
                    <blockquote className="mt-3 border-l-4 border-emas pl-3 text-[0.95rem]">{selesaiSebelumnya.refleksi}</blockquote>
                  )}
                  <Link href="/paspor" className="tombol tombol-utama mt-4 w-full">{t("detail.keRaspor")}</Link>
                </div>
              ) : (
                <form onSubmit={kirimSelesai} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="refleksi" className="label">{t("detail.refleksi")}</label>
                    <textarea id="refleksi" className="input min-h-[6rem]" maxLength={500} value={refleksi} onChange={(e) => setRefleksi(e.target.value)} placeholder={t("detail.refleksiPh")} />
                  </div>
                  <div>
                    <label htmlFor="bukti" className="label">{t("detail.bukti")}</label>
                    <input id="bukti" type="file" accept="image/jpeg,image/png,image/webp" className="input !py-2 text-sm" onChange={(e) => setBerkas(e.target.files?.[0] ?? null)} aria-describedby="bantu-bukti" />
                    <p id="bantu-bukti" className="teks-redup mt-1 text-xs">{t("detail.buktiBantu")}</p>
                  </div>
                  {galat && <p role="alert" className="rounded-md bg-lead-muda p-2.5 text-sm font-semibold text-lead">{galat}</p>}
                  <button type="submit" className="tombol tombol-emas w-full" disabled={!lengkap || kirim} aria-describedby={!lengkap ? "bantu-tandai" : undefined}>
                    {kirim ? t("detail.mengirim") : t("detail.tandai")}
                  </button>
                  {!lengkap && <p id="bantu-tandai" className="teks-redup text-center text-xs">{t("detail.selesaikan")}</p>}
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>

      {hasil && <StempelBerhasil hasil={hasil} kategori={m.kategori} judul={pilih(m, "judul", bahasa)} onTutup={tutupHasil} />}
    </div>
  );
}
