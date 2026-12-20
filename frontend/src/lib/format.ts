import type { KodeBahasa } from "./types";

const lokal = (b: KodeBahasa) => (b === "id" ? "id-ID" : "en-GB");

export const tanggalPanjang = (iso: string, b: KodeBahasa) =>
  new Date(iso).toLocaleDateString(lokal(b), { day: "numeric", month: "long", year: "numeric" });

export const tanggalPendek = (iso: string, b: KodeBahasa) =>
  new Date(iso).toLocaleDateString(lokal(b), { day: "numeric", month: "short" });

export const angka = (n: number, b: KodeBahasa) => n.toLocaleString(lokal(b));

// "<judul>Id"/"<judul>En" dipilih sesuai bahasa antarmuka
export function pilih<T extends object>(o: T, dasar: string, b: KodeBahasa): string {
  const kunci = `${dasar}${b === "id" ? "Id" : "En"}`;
  return String((o as Record<string, unknown>)[kunci] ?? "");
}
