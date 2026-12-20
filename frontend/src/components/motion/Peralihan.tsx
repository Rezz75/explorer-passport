"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Peralihan antar halaman (GSAP): isi halaman naik dan menyala halus setiap kali rute berganti,
// sementara navigasi atas tetap diam. Dipasang lewat app/template.tsx.
export default function Peralihan({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = ref.current;
    if (!el) return;
    window.scrollTo(0, 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tw = gsap.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity", onComplete: () => ScrollTrigger.refresh() });
    return () => {
      tw.kill();
      gsap.set(el, { clearProps: "all" });
    };
  }, [pathname]);

  return <div ref={ref}>{children}</div>;
}
