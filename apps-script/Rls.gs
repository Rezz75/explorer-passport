/*
  Row Level Security untuk Sheets. Google Sheets tidak punya RLS bawaan, jadi kebijakan ditegakkan
  di SATU tempat ini dan dipaksa oleh lapisan data (Db.gs) pada setiap baca dan tulis:

  - rlsBaca(tabel, sesi, baris): baris boleh dilihat sesi ini?
  - rlsTulis(tabel, sesi, lama, baru, op): perubahan ini boleh dilakukan? (lama = null untuk tambah,
    baru = null untuk hapus)

  Kode yang memang perlu melihat data lintas pengguna (papan tim, daftar misi publik) memakai dbSistem(),
  setara "SECURITY DEFINER" di Postgres, dan hanya mengembalikan kolom yang aman.

  PENTING: ini hanya berlaku untuk akses lewat aplikasi. Siapa pun yang punya akses edit ke
  Spreadsheet atau Drive-nya melihat semuanya. Jangan bagikan file itu ke siapa pun.
*/

function rlsAdmin(s) {
  return s.role === "ADMIN";
}

function rlsBaca(tabel, s, r) {
  if (rlsAdmin(s)) return tabel !== "PercobaanLogin";
  switch (tabel) {
    case "Pengguna":
      return r.id === s.uid; // pelajar hanya melihat dirinya sendiri
    case "Misi":
      return r.aktif === true;
    case "Tim":
      return true;
    case "Stempel":
      return r.userId === s.uid;
    case "Berkas":
      return r.pemilikId === s.uid;
    default:
      return false; // PercobaanLogin dan tabel lain: hanya lewat dbSistem
  }
}

function rlsTulis(tabel, s, lama, baru, op) {
  if (rlsAdmin(s)) return tabel !== "PercobaanLogin";

  switch (tabel) {
    case "Pengguna":
      // pelajar hanya boleh mengubah dirinya sendiri, dan tidak boleh menyentuh peran atau email
      return op === "ubah" && lama.id === s.uid && baru.role === lama.role && baru.email === lama.email;
    case "Stempel":
      return op === "tambah" && baru.userId === s.uid; // stempel tidak bisa diubah atau dihapus pelajar
    case "Tim":
      return op === "tambah" && baru.pembuatId === s.uid;
    case "Berkas":
      return op === "tambah" && baru.pemilikId === s.uid;
    default:
      return false; // Misi hanya dikelola pengurus
  }
}
