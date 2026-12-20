"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import Muncul from "@/components/motion/Muncul";
import HeroPaspor from "@/components/misi/HeroPaspor";
import Stempel from "@/components/misi/Stempel";
import TiketMisi from "@/components/misi/TiketMisi";
import { useApi } from "@/hooks/useApi";
import { KATEGORI, WARNA } from "@/lib/kategori";
import { UNGKAPAN, indeksHariIni } from "@/lib/ungkapan";
import { useI18n } from "@/lib/i18n";
import type { KunciKamus } from "@/lib/kamus";
import type { Kategori, Misi, Tim } from "@/lib/types";

const LANGKAH: { j: KunciKamus; d: KunciKamus }[] = [
  { j: "beranda.cara1", d: "beranda.cara1d" },
  { j: "beranda.cara2", d: "beranda.cara2d" },
  { j: "beranda.cara3", d: "beranda.cara3d" },
  { j: "beranda.cara4", d: "beranda.cara4d" },
  { j: "beranda.cara5", d: "beranda.cara5d" },
];

export default function Beranda() {
  const { t, bahasa } = useI18n();
  const { user } = useAuth();
  const misi = useApi<Misi[]>("/misi", "misi");
  const tim = useApi<Tim[]>("/tim", "tim");

  const jumlah = useMemo(() => {
    const h: Record<Kategori, number> = { Technology: 0, Language: 0, Leadership: 0 };
    (misi.data ?? []).forEach((m) => (h[m.kategori] += 1));
    return h;
  }, [misi.data]);

  // tiga misi yang paling banyak diselesaikan; bila belum ada yang selesai, satu dari tiap kategori
  const pilihan = useMemo(() => {
    const semua = misi.data ?? [];
    if (semua.some((m) => m.selesai > 0)) return [...semua].sort((a, b) => b.selesai - a.selesai).slice(0, 3);
    return KATEGORI.map((k) => semua.find((m) => m.kategori === k)).filter((m): m is Misi => Boolean(m));
  }, [misi.data]);

  const kartu = UNGKAPAN[indeksHariIni()];
  const puncak = (tim.data ?? []).slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="di-samudra overflow-hidden bg-samudra text-white">
        <div className="wadah grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h1 className="text-[2.4rem] leading-[1.05] sm:text-5xl lg:text-[3.4rem]">{t("beranda.judul")}</h1>
            <p className="mt-5 max-w-xl text-lg text-white/85">{t("beranda.sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/misi" className="tombol tombol-emas">
                {t("beranda.mulai")}
              </Link>
              {user ? (
                <Link href={user.role === "ADMIN" ? "/pengurus" : "/paspor"} className="tombol tombol-garis">
                  {user.role === "ADMIN" ? t("nav.pengurus") : t("beranda.paspor")}
                </Link>
              ) : (
                <Link href="/daftar" className="tombol tombol-garis">
                  {t("beranda.buat")}
                </Link>
              )}
            </div>
          </div>
          <HeroPaspor />
        </div>
      </section>

      {/* Tiga jalur */}
      <Muncul className="wadah py-16 sm:py-20">
        <h2 data-muncul className="max-w-xl text-3xl sm:text-4xl">{t("beranda.tiga")}</h2>
        <p data-muncul className="teks-redup mt-3 max-w-xl">{t("beranda.tigaSub")}</p>
        <div className="mt-10 grid gap-0 divide-y divide-[var(--garis)] border-y border-[var(--garis)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {KATEGORI.map((k, i) => (
            <Link key={k} href={`/misi?kategori=${k}`} data-muncul className="group flex gap-4 px-0 py-7 text-tinta no-underline md:flex-col md:px-7 md:first:pl-0 md:last:pr-0">
              <Stempel kategori={k} poin={jumlah[k]} teksAtas={k.toUpperCase()} teksBawah={t("beranda.misiAda").toUpperCase()} benih={k + i} className="h-24 w-24 shrink-0 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105" />
              <div>
                <h3 className={`text-2xl ${WARNA[k].kelas}`}>{t(`kat.${k}`)}</h3>
                <p className="teks-redup mt-1.5">{t(`kat.${k}.desk`)}</p>
                <p className="mt-3 text-sm font-bold group-hover:underline">
                  {jumlah[k]} {t("beranda.misiAda")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </Muncul>

      {/* Cara kerja */}
      <section className="bg-white py-16 sm:py-20">
        <Muncul className="wadah">
          <h2 data-muncul className="text-3xl sm:text-4xl">{t("beranda.cara")}</h2>
          <div className="relative mt-12">
            <div data-garis className="absolute left-0 right-0 top-5 hidden h-0.5 bg-samudra/25 lg:block" aria-hidden="true" />
            <ol className="relative grid gap-8 lg:grid-cols-5 lg:gap-6">
              {LANGKAH.map((l, i) => (
                <li key={l.j} data-muncul className="flex gap-4 lg:block">
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-samudra font-judul text-lg font-extrabold text-emas ring-4 ring-white">{i + 1}</span>
                  <div className="lg:mt-4">
                    <h3 className="text-lg">{t(l.j)}</h3>
                    <p className="teks-redup mt-1 text-[0.95rem] leading-snug">{t(l.d)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Muncul>
      </section>

      {/* Misi pilihan */}
      <section className="wadah py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl sm:text-4xl">{t("beranda.pilihan")}</h2>
          <Link href="/misi" className="font-bold underline underline-offset-4">{t("umum.lihatSemua")}</Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {pilihan.map((m, i) => (
            <TiketMisi key={m.id} misi={m} indeks={i} />
          ))}
        </div>
        {misi.loading && !misi.data && <p className="teks-redup mt-6" role="status">{t("umum.memuat")}</p>}
        {misi.error && !misi.data && <p className="mt-6 font-semibold text-lead" role="alert">{t("umum.gagal")}</p>}
      </section>

      {/* Ungkapan dan tim */}
      <section className="di-samudra bg-samudra text-white">
        <Muncul className="wadah grid gap-12 py-16 sm:py-20 lg:grid-cols-2">
          <div data-muncul>
            <h2 className="text-3xl">{t("beranda.ungkapanJudul")}</h2>
            <p className="mt-2 max-w-md text-white/80">{t("beranda.ungkapanSub")}</p>
            <Link href="/ungkapan" className="mt-6 block rounded-xl bg-[#f7f4ea] p-6 text-samudra no-underline transition-transform hover:-translate-y-1">
              <p lang="id" className="font-judul text-2xl font-bold">{kartu.id}</p>
              <p className="mt-1 text-sm text-samudra/70">{kartu.bacaId}</p>
              <hr className="my-4 border-dashed border-samudra/30" />
              <p lang="en" className="font-judul text-2xl font-bold text-lang">{kartu.en}</p>
              <p className="mt-1 text-sm text-samudra/70">{kartu.bacaEn}</p>
              <p className="mt-4 text-sm font-bold underline underline-offset-4">{t("ung.balik")}</p>
            </Link>
          </div>

          <div data-muncul>
            <h2 className="text-3xl">{t("beranda.timJudul")}</h2>
            <p className="mt-2 max-w-md text-white/80">{t("beranda.timSub")}</p>
            {puncak.length === 0 ? (
              <p className="mt-6 rounded-xl border border-white/25 p-5 text-white/85">{t("beranda.timKosong")}</p>
            ) : (
              <ol className="mt-6 space-y-3">
                {puncak.map((x) => (
                  <li key={x.id} className="flex items-center gap-4 rounded-xl bg-white/10 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emas font-judul text-xl font-extrabold text-samudra">{x.peringkat}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-judul text-lg font-bold">{x.nama}</p>
                      <p className="text-sm text-white/75">
                        {x.anggota} {t("umum.anggota")}, {x.sekolah} {t("umum.sekolah")}
                      </p>
                    </div>
                    <p className="font-judul text-xl font-extrabold text-emas">
                      {x.poin.toLocaleString(bahasa === "id" ? "id-ID" : "en-GB")}
                      <span className="ml-1 text-xs font-bold text-white/70">{t("umum.poin")}</span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
            <Link href="/tim" className="tombol tombol-garis mt-6">{t("nav.tim")}</Link>
          </div>
        </Muncul>
      </section>

      <section className="wadah py-16 text-center sm:py-20">
        <p className="mx-auto max-w-xl font-judul text-2xl font-bold sm:text-3xl">{t("beranda.penutup")}</p>
        <Link href="/misi" className="tombol tombol-utama mt-6">{t("beranda.mulai")}</Link>
      </section>
    </>
  );
}
