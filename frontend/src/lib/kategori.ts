import type { Kategori, Kesulitan } from "./types";

// Warna tiap kategori dipakai konsisten di lencana, stempel, dan grafik.
export const KATEGORI: Kategori[] = ["Technology", "Language", "Leadership"];

export const WARNA: Record<Kategori, { tinta: string; muda: string; kelas: string; kelasMuda: string; huruf: string }> = {
  Technology: { tinta: "#2446d6", muda: "#e3e9fd", kelas: "text-tech", kelasMuda: "bg-tech-muda text-tech", huruf: "T" },
  Language: { tinta: "#0a7d6e", muda: "#d6f0eb", kelas: "text-lang", kelasMuda: "bg-lang-muda text-lang", huruf: "L" },
  Leadership: { tinta: "#c8421a", muda: "#fbe3da", kelas: "text-lead", kelasMuda: "bg-lead-muda text-lead", huruf: "P" },
};

export const KESULITAN: Kesulitan[] = ["MUDAH", "SEDANG", "SULIT"];
export const TITIK: Record<Kesulitan, 1 | 2 | 3> = { MUDAH: 1, SEDANG: 2, SULIT: 3 };
