import "server-only";

// Rahasia server. Tidak diawali NEXT_PUBLIC_, jadi Next.js tidak pernah memasukkannya ke bundel browser.
export function konfigBackend(): { url: string; kunci: string } {
  const url = process.env.APPS_SCRIPT_URL?.trim();
  const kunci = process.env.APPS_SCRIPT_KEY?.trim();
  if (!url || !kunci) throw new Error("APPS_SCRIPT_URL dan APPS_SCRIPT_KEY belum diisi di environment server.");
  const u = new URL(url);
  // hanya Google yang boleh dihubungi (mencegah env salah diarahkan ke host lain)
  if (u.protocol !== "https:" || !/(^|\.)script\.google\.com$|(^|\.)googleusercontent\.com$/.test(u.hostname)) {
    throw new Error("APPS_SCRIPT_URL harus alamat https://script.google.com/macros/s/.../exec");
  }
  return { url, kunci };
}

export const NAMA_COOKIE = "sesi";
export const SESI_DETIK = 8 * 3600;
export const MAKS_BERKAS = 5 * 1024 * 1024;
export const MAKS_JSON = 200_000; // karakter
