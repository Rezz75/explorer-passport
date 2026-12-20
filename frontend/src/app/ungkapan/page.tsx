"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useI18n } from "@/lib/i18n";
import { UNGKAPAN, indeksHariIni } from "@/lib/ungkapan";

const KUNCI = "ep.hafal";

export default function Ungkapan() {
  const { t, bahasa } = useI18n();
  const hariIni = indeksHariIni();
  const [i, setI] = useState(hariIni);
  const [balik, setBalik] = useState(false);
  const [hafal, setHafal] = useState<number[]>([]);

  useEffect(() => {
    try {
      setHafal(JSON.parse(localStorage.getItem(KUNCI) ?? "[]"));
    } catch {
      setHafal([]);
    }
  }, []);

  const k = UNGKAPAN[i];
  // pengguna antarmuka Indonesia belajar Inggris, dan sebaliknya
  const belajar: "id" | "en" = bahasa === "id" ? "en" : "id";
  const depan = belajar === "en" ? { teks: k.en, baca: k.bacaEn, lang: "en" } : { teks: k.id, baca: k.bacaId, lang: "id" };
  const belakang = belajar === "en" ? { teks: k.id, lang: "id" } : { teks: k.en, lang: "en" };
  const sudah = hafal.includes(i);

  const pindah = (arah: number) => {
    setBalik(false);
    setI((x) => (x + arah + UNGKAPAN.length) % UNGKAPAN.length);
  };
  const tandai = () => {
    const baru = sudah ? hafal.filter((x) => x !== i) : [...hafal, i];
    setHafal(baru);
    try {
      localStorage.setItem(KUNCI, JSON.stringify(baru));
    } catch {
      /* abaikan */
    }
  };
  const dengar = () => {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(depan.teks);
    u.lang = depan.lang === "en" ? "en-US" : "id-ID";
    u.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="wadah py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">{t("ung.judul")}</h1>
      <p className="teks-redup mt-2 max-w-xl">{t("ung.sub")}</p>

      <div className="mx-auto mt-10 max-w-xl">
        <p className="mb-3 flex items-center justify-between text-sm font-semibold text-redup">
          <span>{i === hariIni ? t("ung.hariIni") : `${i + 1}/${UNGKAPAN.length}`}</span>
          <span>{hafal.length}/{UNGKAPAN.length} {t("ung.terhafal")}</span>
        </p>

        <div className="[perspective:1400px]">
          <motion.div
            className="relative h-80 w-full [transform-style:preserve-3d]"
            animate={{ rotateY: balik ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
          >
            <button
              type="button"
              onClick={() => setBalik(true)}
              aria-label={`${t("ung.depan")}: ${depan.teks}. ${t("ung.balik")}`}
              aria-hidden={balik}
              tabIndex={balik ? -1 : 0}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-samudra p-7 text-left text-white [backface-visibility:hidden]"
            >
              <span className="text-sm font-semibold text-white/70">{t("ung.arah")} {belajar === "en" ? "English" : "Bahasa Indonesia"}</span>
              <span>
                <span lang={depan.lang} className="block font-judul text-3xl font-bold leading-tight sm:text-4xl">{depan.teks}</span>
                <span className="mt-3 block text-white/80">{t("ung.cara")}: {depan.baca}</span>
              </span>
              <span className="text-sm font-bold text-emas">{t("ung.balik")}</span>
            </button>

            <div
              className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-[#f7f4ea] p-7 text-samudra ring-1 ring-black/10 [backface-visibility:hidden] [transform:rotateY(180deg)]"
              aria-hidden={!balik}
            >
              <span className="text-sm font-semibold text-samudra/70">{t("ung.belakang")}</span>
              <span>
                <span lang={belakang.lang} className="block font-judul text-3xl font-bold leading-tight text-lang sm:text-4xl">{belakang.teks}</span>
                <span className="mt-4 block text-[0.95rem]"><span className="font-bold">{t("ung.konteks")}: </span>{bahasa === "id" ? k.konteksId : k.konteksEn}</span>
              </span>
              <button type="button" onClick={() => setBalik(false)} tabIndex={balik ? 0 : -1} className="self-start text-sm font-bold underline underline-offset-4">{t("ung.balik")}</button>
            </div>
          </motion.div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button type="button" className="tombol tombol-garis" onClick={() => pindah(-1)}>{t("ung.sebelum")}</button>
            <button type="button" className="tombol tombol-garis" onClick={() => pindah(1)}>{t("ung.berikut")}</button>
          </div>
          <div className="flex gap-2">
            <button type="button" className="tombol tombol-garis" onClick={dengar}>{t("ung.dengar")}</button>
            <button type="button" className={`tombol ${sudah ? "bg-lang text-white" : "tombol-emas"}`} aria-pressed={sudah} onClick={tandai}>
              {sudah ? t("ung.hafalSudah") : t("ung.hafal")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
