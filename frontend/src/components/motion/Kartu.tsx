"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

// Kartu dengan animasi masuk dan efek hover (Motion). Jarak tunda kecil per indeks agar daftar muncul beruntun.
// MotionConfig reducedMotion="user" di Providers mematikan gerak bagi yang memintanya.
export default function Kartu({ children, indeks = 0, className }: { children: ReactNode; indeks?: number; className?: string }) {
  return (
    <motion.div
      layout="position"
      className={className}
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      transition={{ duration: 0.45, delay: Math.min(indeks, 6) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6, rotate: -0.4, transition: { type: "spring", stiffness: 320, damping: 20 } }}
      whileTap={{ scale: 0.985 }}
    >
      {children}
    </motion.div>
  );
}
