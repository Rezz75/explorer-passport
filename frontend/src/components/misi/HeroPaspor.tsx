"use client";

import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";
import Stempel from "./Stempel";
import { useI18n } from "@/lib/i18n";

// Halaman paspor di hero. Stempel jatuh satu per satu (anime.js) saat halaman dibuka.
export default function HeroPaspor() {
  const { bahasa } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    const el = ref.current.querySelectorAll(".stempel-hero");
    const anim = animate(el, {
      opacity: [0, 1],
      scale: [1.9, 1],
      duration: 520,
      delay: stagger(520, { start: 700 }),
      ease: "outBack",
    });
    return () => {
      anim.pause();
    };
  }, []);

  const kecil = bahasa === "id" ? "STEMPEL" : "STAMP";
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[26rem] rotate-[2deg]" aria-hidden="true">
      <div className="rounded-lg bg-[#f7f4ea] p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-black/10" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 27px, rgba(11,31,58,0.06) 27px 28px)" }}>
        <div className="flex items-start justify-between border-b-2 border-samudra/30 pb-3">
          <div>
            <p className="font-judul text-xl font-extrabold text-samudra">PASSPORT</p>
            <p className="text-[0.72rem] font-semibold tracking-wide text-samudra/70">YOUNG EXPLORERS NETWORK</p>
          </div>
          <div className="h-12 w-10 rounded-sm bg-samudra/15 ring-1 ring-samudra/30" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-y-3">
          <div className="stempel-hero flex justify-center"><Stempel kategori="Technology" poin={20} teksAtas="TECHNOLOGY" teksBawah={kecil} benih="a" className="h-[7.5rem] w-[7.5rem]" /></div>
          <div className="stempel-hero flex justify-center pt-6"><Stempel kategori="Language" poin={20} teksAtas="LANGUAGE" teksBawah={kecil} benih="bb" className="h-[7.5rem] w-[7.5rem]" /></div>
          <div className="stempel-hero flex justify-center"><Stempel kategori="Leadership" poin={35} teksAtas="LEADERSHIP" teksBawah={kecil} benih="ccc" className="h-[7.5rem] w-[7.5rem]" /></div>
          <div className="flex items-center justify-center pt-6">
            <div className="flex h-[6.5rem] w-[6.5rem] items-center justify-center whitespace-pre-line rounded-full border-2 border-dashed border-samudra/35 text-center text-[0.7rem] font-bold leading-tight text-samudra/55">
              {bahasa === "id" ? "stempel\nberikutnya" : "next\nstamp"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
