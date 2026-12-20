/*
  Explorer Passport: backend Google Apps Script.
  Semua logika aplikasi ada di sini; Google Spreadsheet = database; Google Drive = penyimpanan berkas.
  Rahasia (API_KEY, TOKEN_SECRET, PEPPER, ...) hanya di Script Properties, tidak pernah ada di kode.
  Gaya penulisan: tanpa "?." dan "??" agar aman di semua runtime Apps Script.
*/

var APP = {
  MAKS_GAGAL: 4, // kegagalan login berturut-turut sebelum dikunci
  KUNCI_MENIT: 10, // lama penguncian
  MAKS_GAGAL_IP: 20, // batas gagal per alamat IP (dikirim oleh proxy) dalam jendela yang sama
  SESI_JAM: 8,
  ITERASI: 2000, // putaran HMAC-SHA256 untuk hash sandi
  MAKS_BERKAS: 5 * 1024 * 1024,
  MAKS_TIM: 8, // anggota per tim
  MAKS_PERMINTAAN: 400000, // karakter JSON badan permintaan (belum termasuk berkas)
};

// jam disatukan di sini supaya mudah diatur saat pengujian
var _jam = {
  sekarang: function () {
    return Date.now();
  },
};

function prop(kunci) {
  return PropertiesService.getScriptProperties().getProperty(kunci);
}

// Galat yang aman ditampilkan ke pengguna (pesan sudah disaring)
class Galat extends Error {
  constructor(status, pesan) {
    super(pesan);
    this.status = status;
    this.pesan = pesan;
  }
}

/*
  Skema tabel. Format tiap kolom: "nama:tipe"
    T = teks wajib ('' bila kosong)   t = teks opsional (null bila kosong)
    n = angka                         b = boolean (disimpan "1"/"0")
    d = tanggal/waktu opsional (ISO)  D = tanggal/waktu wajib
  Semua sel disimpan sebagai TEKS agar Sheets tidak menafsirkan isi sebagai rumus, tanggal, atau angka.
*/
var SKEMA = {
  Pengguna: ["id:T", "nama:T", "email:T", "passwordHash:T", "role:T", "sekolah:T", "kota:t", "negara:T", "bahasa:T", "timId:t", "versiSesi:n", "createdAt:D"],
  Misi: ["id:T", "kategori:T", "kesulitan:T", "menit:n", "poin:n", "judulId:T", "judulEn:T", "ringkasId:T", "ringkasEn:T", "tujuanId:T", "tujuanEn:T", "langkah:T", "aktif:b", "urutan:n", "createdAt:D"],
  Stempel: ["id:T", "userId:T", "misiId:T", "poin:n", "refleksi:t", "buktiUrl:t", "createdAt:D"],
  Tim: ["id:T", "nama:T", "deskripsi:t", "pembuatId:T", "createdAt:D"],
  Berkas: ["id:T", "driveId:T", "mime:T", "nama:T", "jenis:T", "pemilikId:T", "createdAt:D"],
  PercobaanLogin: ["kunci:T", "jumlah:n", "kunciSampai:d", "terakhir:D"],
};

// kolom kunci utama tiap tabel (kebanyakan "id")
var KUNCI_TABEL = { PercobaanLogin: "kunci" };
