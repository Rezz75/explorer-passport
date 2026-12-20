"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Scroll halus (Lenis) yang disinkronkan ke ScrollTrigger milik GSAP. Dimatikan bila pengguna memilih "kurangi gerak".
export default function LenisProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ duration: 1.05, easing: (x) => 1 - Math.pow(1 - x, 3), smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tik = (waktu: number) => lenis.raf(waktu * 1000);
    gsap.ticker.add(tik);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tik);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
