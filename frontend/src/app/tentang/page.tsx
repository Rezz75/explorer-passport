"use client";

import Link from "next/link";
import Muncul from "@/components/motion/Muncul";
import { useI18n } from "@/lib/i18n";
import { KATEGORI, WARNA } from "@/lib/kategori";
import type { KunciKamus } from "@/lib/kamus";

const MASALAH: { j: KunciKamus; d: KunciKamus }[] = [
  { j: "tentang.m1", d: "tentang.m1d" },
  { j: "tentang.m2", d: "tentang.m2d" },
  { j: "tentang.m3", d: "tentang.m3d" },
];
const AKSES: KunciKamus[] = ["tentang.a1", "tentang.a2", "tentang.a3", "tentang.a4"];

export default function Tentang() {
  const { t } = useI18n();
  return (
    <>
      <section className="di-samudra bg-samudra text-white">
        <div className="wadah py-14 sm:py-20">
          <h1 className="max-w-3xl text-4xl sm:text-5xl">{t("tentang.judul")}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85">{t("tentang.intro")}</p>
        </div>
      </section>

      <Muncul className="wadah py-16">
        <h2 data-muncul className="text-3xl">{t("tentang.masalah")}</h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-3">
          {MASALAH.map((m, i) => (
            <li key={m.j} data-muncul className="border-t-4 pt-4" style={{ borderColor: WARNA[KATEGORI[i]].tinta }}>
              <h3 className="text-xl">{t(m.j)}</h3>
              <p className="teks-redup mt-2">{t(m.d)}</p>
            </li>
          ))}
        </ul>
      </Muncul>

      <section className="bg-white py-16">
        <Muncul className="wadah">
          <h2 data-muncul className="text-3xl">{t("tentang.tema")}</h2>
          <p data-muncul className="teks-redup mt-2">{t("tentang.temaSub")}</p>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {KATEGORI.map((k) => (
              <li key={k} data-muncul className={`rounded-xl p-6 ${WARNA[k].kelasMuda}`}>
                <h3 className="text-xl">{t(`kat.${k}`)}</h3>
                <p className="mt-2 text-tinta">{t(`kat.${k}.desk`)}</p>
              </li>
            ))}
          </ul>
        </Muncul>
      </section>

      <Muncul className="wadah py-16">
        <h2 data-muncul className="text-3xl">{t("tentang.aksesibel")}</h2>
        <ul className="mt-6 max-w-2xl space-y-3">
          {AKSES.map((a) => (
            <li key={a} data-muncul className="flex gap-3">
              <svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0 text-lang" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
              <span>{t(a)}</span>
            </li>
          ))}
        </ul>
        <p data-muncul className="teks-redup mt-8 max-w-xl">{t("tentang.kontak")}</p>
        <Link data-muncul href="/misi" className="tombol tombol-utama mt-6">{t("beranda.mulai")}</Link>
      </Muncul>
    </>
  );
}
