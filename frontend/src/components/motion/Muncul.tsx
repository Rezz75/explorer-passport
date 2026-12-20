"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/*
  Animasi saat di-scroll (GSAP ScrollTrigger). Bungkus satu bagian halaman:
  - elemen bertanda data-muncul naik satu per satu saat bagian itu masuk layar,
  - elemen bertanda data-garis memanjang mengikuti scroll (garis alur),
  - elemen bertanda data-geser bergerak sedikit lebih lambat dari halaman (kedalaman).
  Tanpa JavaScript atau dengan "kurangi gerak", isinya tampil biasa.
*/
export default function Muncul({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const akar = ref.current;
    if (!akar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const butir = gsap.utils.toArray<HTMLElement>("[data-muncul]", akar);
      if (butir.length) {
        gsap.from(butir, {
          opacity: 0,
          y: 28,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: { trigger: akar, start: "top 82%", once: true },
        });
      }
      gsap.utils.toArray<HTMLElement>("[data-garis]", akar).forEach((g) => {
        gsap.fromTo(g, { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", ease: "none", scrollTrigger: { trigger: g, start: "top 85%", end: "top 45%", scrub: true } });
      });
      gsap.utils.toArray<HTMLElement>("[data-geser]", akar).forEach((g) => {
        gsap.to(g, { yPercent: -12, ease: "none", scrollTrigger: { trigger: g, start: "top bottom", end: "bottom top", scrub: true } });
      });
    }, akar);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
