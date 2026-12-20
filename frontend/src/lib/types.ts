export type Kategori = "Technology" | "Language" | "Leadership";
export type Kesulitan = "MUDAH" | "SEDANG" | "SULIT";
export type KodeBahasa = "id" | "en";

export interface Pengguna {
  id: string;
  nama: string;
  email: string;
  role: "PELAJAR" | "ADMIN";
  sekolah: string;
  kota: string | null;
  negara: string;
  bahasa: KodeBahasa;
  timId: string | null;
  createdAt: string;
}

export interface Misi {
  id: string;
  kategori: Kategori;
  kesulitan: Kesulitan;
  menit: number;
  poin: number;
  judulId: string;
  judulEn: string;
  ringkasId: string;
  ringkasEn: string;
  jumlahLangkah: number;
  selesai: number;
}

export interface MisiDetail extends Misi {
  tujuanId: string;
  tujuanEn: string;
  langkah: { id: string; en: string }[];
}

export interface LevelInfo {
  indeks: number;
  mulai: number;
  berikut: number | null;
}

export interface StempelPaspor {
  id: string;
  misiId: string;
  kategori: Kategori;
  judulId: string;
  judulEn: string;
  poin: number;
  refleksi: string | null;
  buktiUrl: string | null;
  createdAt: string;
}

export interface Paspor {
  user: Pengguna;
  totalPoin: number;
  level: LevelInfo;
  progres: { kategori: Kategori; selesai: number; total: number; poin: number }[];
  tim: { id: string; nama: string; peringkat: number; poin: number; anggota: number } | null;
  stempel: StempelPaspor[];
}

export interface HasilSelesai {
  stempel: StempelPaspor & { userId: string };
  totalPoin: number;
  level: LevelInfo;
  levelNaik: boolean;
}

export interface Tim {
  id: string;
  nama: string;
  deskripsi: string | null;
  anggota: number;
  sekolah: number;
  poin: number;
  poinMinggu: number;
  peringkat: number;
  createdAt: string;
}

export interface TimDetail extends Tim {
  daftarAnggota: { nama: string; sekolah: string; negara: string; poin: number }[];
}

export interface Statistik {
  totalPelajar: number;
  aktif7Hari: number;
  totalStempel: number;
  misiAktif: number;
  rataPoin: number;
  totalTim: number;
  perKategori: { kategori: Kategori; stempel: number }[];
  populer: { id: string; kategori: Kategori; judulId: string; judulEn: string; selesai: number }[];
  harian: { tanggal: string; stempel: number; pelajarBaru: number }[];
  perNegara: { negara: string; jumlah: number }[];
  timBerkembang: { id: string; nama: string; anggota: number; sekolah: number; poin: number; poinMinggu: number }[];
  pelajarAktif: { nama: string; sekolah: string; negara: string; poin: number; terakhir: string }[];
}
