import type { KodeBahasa } from "./types";

const lokal = (b: KodeBahasa) => (b === "id" ? "id-ID" : "en-GB");

export const tanggalPanjang = (iso: string, b: KodeBahasa) =>
  new Date(iso).toLocaleDateString(lokal(b), { day: "numeric", month: "long", year: "numeric" });

export const tanggalPendek = (iso: string, b: KodeBahasa) =>
  new Date(iso).toLocaleDateString(lokal(b), { day: "numeric", month: "short" });

export const angka = (n: number, b: KodeBahasa) => n.toLocaleString(lokal(b));

// "<judul>Id"/"<judul>En" dipilih sesuai bahasa antarmuka
export function pilih<T extends object>(obj: T, kunci: string, bahasa: string) {
  const data = obj as unknown as Record<string, unknown>;
  const akhiran = bahasa === "id" ? "Id" : "En";
  return String(data[`${kunci}${akhiran}`] ?? data[kunci] ?? "");
}