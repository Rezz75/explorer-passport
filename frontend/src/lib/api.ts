// Browser hanya bicara ke server Next.js miliknya sendiri (same-origin, /api/*).
// Alamat dan kunci backend (Google Apps Script) TIDAK ada di kode ini: keduanya hanya hidup
// di variabel lingkungan server (APPS_SCRIPT_URL, APPS_SCRIPT_KEY) dan dipakai oleh src/app/api.
const BASE = "/api";

// berkas unggahan dibuka lewat server yang memeriksa hak akses (cookie sesi ikut terkirim otomatis)
export const fileUrl = (path: string) => `${BASE}${path.startsWith("/") ? path : `/${path}`}`;

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

interface Opsi {
  method?: string;
  body?: unknown;
}

// sesi habis di tengah pemakaian: kembalikan ke halaman masuk
function sesiBerakhir(path: string, status: number) {
  if (status !== 401 || typeof window === "undefined") return;
  if (path.startsWith("/auth/") || window.location.pathname === "/login") return;
  window.location.href = "/login";
}

export async function api<T = unknown>(path: string, opsi: Opsi = {}): Promise<T> {
  const adaBody = opsi.body !== undefined;
  const form = adaBody && typeof FormData !== "undefined" && opsi.body instanceof FormData;

  const res = await fetch(`${BASE}${path}`, {
    method: opsi.method ?? (adaBody ? "POST" : "GET"),
    credentials: "same-origin",
    cache: "no-store",
    headers: adaBody && !form ? { "Content-Type": "application/json" } : undefined,
    body: !adaBody ? undefined : form ? (opsi.body as FormData) : JSON.stringify(opsi.body),
  });

  if (res.status === 204) return undefined as T;

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    sesiBerakhir(path, res.status);
    throw new ApiError(typeof json?.message === "string" ? json.message : "Terjadi kesalahan pada server", res.status);
  }
  return json as T;
}

// unduh berkas (mis. laporan CSV) dengan cookie login
export async function unduh(path: string, namaBerkas: string) {
  const res = await fetch(`${BASE}${path}`, { credentials: "same-origin", cache: "no-store" });
  if (!res.ok) {
    const json = await res.json().catch(() => null);
    sesiBerakhir(path, res.status);
    throw new ApiError(typeof json?.message === "string" ? json.message : "Gagal mengunduh berkas", res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = namaBerkas;
  a.click();
  URL.revokeObjectURL(url);
}

// ambil isi form tanpa kolom kosong (kolom opsional tidak ikut terkirim)
export function dataForm(form: HTMLFormElement): Record<string, string> {
  const hasil: Record<string, string> = {};
  new FormData(form).forEach((nilai, kunci) => {
    if (typeof nilai === "string" && nilai.trim() !== "") hasil[kunci] = nilai.trim();
  });
  return hasil;
}

// untuk form dengan unggahan berkas: buang berkas kosong supaya server tidak bingung
export function formDenganBerkas(form: HTMLFormElement): FormData {
  const fd = new FormData(form);
  const kosong: string[] = [];
  fd.forEach((nilai, kunci) => {
    if (nilai instanceof File && nilai.size === 0) kosong.push(kunci);
    if (typeof nilai === "string" && nilai.trim() === "") kosong.push(kunci);
  });
  kosong.forEach((k) => fd.delete(k));
  return fd;
}
