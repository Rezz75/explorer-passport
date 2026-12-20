"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "animejs";

// Menghitung naik (anime.js) dari 0 ke angka pada teks, mis. "Rp 25 jt", "12", "Rp 15.000".
// Awalan/akhiran dipertahankan. Teks tanpa angka ditampilkan apa adanya. Hormati "kurangi gerakan".
const POLA = /^([^0-9]*)(\d[\d.]*(?:,\d+)?)(.*)$/;

export default function AngkaHitung({ nilai }: { nilai: string }) {
  const [tampil, setTampil] = useState(nilai);
  const terakhir = useRef(0);

  useEffect(() => {
    const m = POLA.exec(nilai);
    const kurangiGerak = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!m || kurangiGerak) {
      setTampil(nilai);
      return;
    }
    const [, awalan, inti, akhiran] = m;
    const desimal = inti.includes(",") ? inti.split(",")[1].length : 0;
    const bertitik = inti.includes(".");
    const target = Number(inti.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(target)) {
      setTampil(nilai);
      return;
    }
    const format = new Intl.NumberFormat("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal, useGrouping: bertitik });
    const obj = { v: terakhir.current };
    const anim = animate(obj, {
      v: target,
      duration: 900,
      ease: "outExpo",
      onUpdate: () => setTampil(`${awalan}${format.format(obj.v)}${akhiran}`),
      onComplete: () => {
        terakhir.current = target;
        setTampil(nilai);
      },
    });
    return () => {
      anim.pause();
    };
  }, [nilai]);

  return <span aria-label={nilai}>{tampil}</span>;
}
