# Explorer Passport

Paspor digital Young Explorers Network (YEN) untuk lomba WebDev IDN IT Fest 2026. Pelajar memilih misi, mengerjakan langkahnya, mengumpulkan stempel dan poin, lalu melihat peringkat tim. Antarmuka tersedia dalam bahasa Indonesia dan Inggris.

## Arsitektur

```
Browser ──► Next.js (/api/* proxy, server-only) ──► Google Apps Script (web app) ──► Google Sheets + Google Drive
```

- Browser hanya memanggil `/api/*` di domain yang sama. URL Apps Script dan kunci API ada di environment variable server (`APPS_SCRIPT_URL`, `APPS_SCRIPT_KEY`) dan tidak pernah masuk kode frontend.
- Seluruh logika aplikasi berjalan di Apps Script (`apps-script/`). Sheets adalah database, Drive menyimpan foto bukti di folder privat.

## Pemetaan ke brief

| Fitur / halaman | Lokasi |
|---|---|
| Beranda | `src/app/page.tsx` |
| Daftar Misi (12 misi, 3 kategori, cari, filter tingkat dan waktu) | `src/app/misi/page.tsx` |
| Detail Misi (tujuan, langkah, tombol selesai) | `src/app/misi/[id]/page.tsx` |
| Paspor Saya (stempel, total poin, progres per kategori) | `src/app/paspor/page.tsx` |
| Papan Tim (gabung tim lintas sekolah, peringkat poin) | `src/app/tim/page.tsx` |
| Tentang YEN | `src/app/tentang/page.tsx` |
| Kartu ungkapan harian (belajar bahasa) | `src/app/ungkapan/page.tsx` |
| Dasbor pengurus (opsional) | `src/app/pengurus/page.tsx` |

Aksesibilitas: tautan lompat, fokus terlihat, label ARIA, kontras WCAG AA, `prefers-reduced-motion`. Daftar misi dan tim disimpan di localStorage agar tetap terbuka saat sinyal lemah (bukan service worker, jadi tidak penuh offline).

## Menjalankan backend (Google Apps Script)

1. Buat Google Spreadsheet baru, lalu **Extensions > Apps Script**.
2. Tempel `Code.gs` (versi satu berkas) atau semua berkas di `apps-script/`, dan isi `appsscript.json` (Project Settings > tampilkan manifest).
3. Di **Project Settings > Script Properties** tambahkan `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAMA`.
4. Jalankan fungsi `siapkan` sekali dan setujui izin. Fungsi ini membuat sheet, folder Drive privat, kunci rahasia, akun admin, dan 12 misi awal. `ADMIN_PASSWORD` dihapus otomatis setelah admin dibuat.
5. Salin nilai `API_KEY` dari Script Properties.
6. **Deploy > New deployment > Web app**: Execute as *Me*, access *Anyone*. Salin URL `/exec`.
7. Opsional untuk demo juri: jalankan `isiDataDemo()` (hapus dengan `hapusDataDemo()`).

## Menjalankan frontend

```bash
cd frontend
cp .env.example .env.local   # isi APPS_SCRIPT_URL dan APPS_SCRIPT_KEY
npm install
npm run dev
```

Deploy ke Vercel atau Netlify: isi dua variable yang sama di pengaturan proyek.

## Keamanan

| Kebutuhan | Penerapan |
|---|---|
| API tidak di kode frontend | Proxy `/api/*` di server Next; URL dan kunci hanya di env server |
| Validasi input | zod di proxy, lalu `validasi()` berbasis skema di Apps Script; hanya kolom skema yang diterima |
| Row level security | `Rls.gs`, ditegakkan di lapisan data pada setiap baca dan tulis; tanpa sesi, akses ditolak |
| Query berparameter | Tidak ada bahasa query; pencarian memakai perbandingan nilai. Teks yang diawali `= + - @` diberi awalan `'` agar tidak jadi rumus |
| Anti-script di komentar | Teks dinormalisasi dan dibersihkan dari tag/skrip; React meng-escape saat render; CSP dengan nonce |
| Password | Hash HMAC-SHA256 berulang dengan salt dan pepper, tidak pernah disimpan polos |
| Rate limit login | 4 gagal per email, terkunci 10 menit (HTTP 429); pesan galat sama untuk email salah dan sandi salah |
| Sesi | Cookie httpOnly, SameSite=Lax, Secure di produksi, 8 jam; ganti sandi mematikan sesi lama |
| Unggahan | Maks 5 MB, daftar tipe yang diizinkan, cek magic byte, simpan di Drive privat, baca lewat `/berkas/:id` dengan cek RLS |

### Batasan yang jujur

- Sheets tidak punya RLS, SQL, atau bcrypt asli. RLS di sini ditegakkan oleh kode; hash lebih lemah daripada bcrypt/argon2.
- Siapa pun yang punya akses edit ke Spreadsheet atau folder Drive melewati semua lapisan ini. Jaga keduanya tetap privat.
- Penulisan diserialisasi dengan lock dan tunduk pada kuota Apps Script.
- Ganti password admin awal setelah login pertama.

## Animasi

Lenis (scroll halus, disinkronkan dengan GSAP), GSAP + ScrollTrigger (muncul saat scroll, transisi antarhalaman), Motion (masuk kartu, hover, indikator tab), anime.js (hitung angka, stempel jatuh), grafik bergaya shadcn (`components/ui/chart.tsx`). Semua menghormati pengaturan reduce motion.

## Tes

```bash
node apps-script/tests/tes.js   # 87 tes backend dengan mock Sheets/Drive
```

Frontend belum diuji build di lingkungan pembuatnya; jalankan `npm run build` dan perbaiki bila ada galat tipe.

## Catatan lomba

Bantuan AI dalam pembuatan proyek ini wajib dicantumkan di proposal. Proposal PDF, surat orisinalitas, dan video pitch disiapkan tim sendiri (batas 30 Des 2026, 23:59 WIB).
