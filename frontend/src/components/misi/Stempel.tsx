import { useId } from "react";
import { WARNA } from "@/lib/kategori";
import type { Kategori } from "@/lib/types";

// Stempel bulat berwarna tinta kategori, sedikit miring dan memakai blend multiply agar terlihat seperti cap sungguhan.
// Kemiringan ditentukan dari `benih` supaya stabil antar render.
function miring(benih: string): number {
  let h = 0;
  for (let i = 0; i < benih.length; i++) h = (h * 31 + benih.charCodeAt(i)) | 0;
  return (Math.abs(h) % 21) - 10;
}

export default function Stempel({
  kategori,
  poin,
  teksAtas,
  teksBawah,
  benih = "x",
  className = "h-28 w-28",
  tanpaMiring = false,
}: {
  kategori: Kategori;
  poin: number;
  teksAtas: string;
  teksBawah: string;
  benih?: string;
  className?: string;
  tanpaMiring?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const w = WARNA[kategori];
  return (
    <svg
      viewBox="0 0 120 120"
      className={`stempel-tinta ${className}`}
      style={{ color: w.tinta, transform: tanpaMiring ? undefined : `rotate(${miring(benih)}deg)` }}
      role="img"
      aria-label={`${kategori}, ${poin}`}
    >
      <defs>
        <path id={`atas-${id}`} d="M 18 60 A 42 42 0 0 1 102 60" />
        <path id={`bawah-${id}`} d="M 14 60 A 46 46 0 0 0 106 60" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
      <text fontSize="10.5" fontWeight="800" letterSpacing="2" fill="currentColor" textAnchor="middle" fontFamily="var(--font-judul), sans-serif">
        <textPath href={`#atas-${id}`} startOffset="50%">{teksAtas}</textPath>
      </text>
      <text fontSize="10" fontWeight="700" letterSpacing="1.5" fill="currentColor" textAnchor="middle" fontFamily="var(--font-judul), sans-serif">
        <textPath href={`#bawah-${id}`} startOffset="50%">{teksBawah}</textPath>
      </text>
      <text x="60" y="63" fontSize="26" fontWeight="800" fill="currentColor" textAnchor="middle" fontFamily="var(--font-judul), sans-serif">{poin}</text>
      <text x="60" y="78" fontSize="9" fontWeight="700" letterSpacing="1" fill="currentColor" textAnchor="middle">PTS</text>
    </svg>
  );
}
