import "server-only";

// Daftar putih rute. Permintaan di luar daftar ini ditolak di server Next.js dan tidak pernah sampai ke Apps Script.
// Menjaga sisi server tetap sama dengan router di apps-script/Main.gs.
const ID = "[A-Za-z0-9-]{1,64}";

const POLA: Array<[string, RegExp]> = [
  ["POST", /^\/auth\/(login|register|logout)$/],
  ["GET", /^\/auth\/me$/],
  ["PATCH", /^\/profil$/],
  ["GET", /^\/paspor$/],
  ["GET", /^\/misi$/],
  ["GET", new RegExp(`^/misi/${ID}$`)],
  ["POST", new RegExp(`^/misi/${ID}/selesai$`)],
  ["GET", /^\/tim$/],
  ["POST", /^\/tim$/],
  ["POST", /^\/tim\/keluar$/],
  ["GET", new RegExp(`^/tim/${ID}$`)],
  ["POST", new RegExp(`^/tim/${ID}/gabung$`)],
  ["GET", /^\/admin\/statistik$/],
  ["GET", new RegExp(`^/berkas/${ID}$`)],
];

export function rutePerbolehkan(metode: string, jalur: string): boolean {
  if (jalur.length > 200) return false;
  return POLA.some(([m, re]) => m === metode && re.test(jalur));
}

// rute yang memuat unggahan berkas (multipart): hanya bukti penyelesaian misi
export function bolehBerkas(jalur: string): boolean {
  return /^\/misi\/[A-Za-z0-9-]{1,64}\/selesai$/.test(jalur);
}
