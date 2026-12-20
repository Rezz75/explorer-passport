// ===== Konfig.gs =====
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

// ===== Util.gs =====
// ===== Tanggal (semua dihitung dalam WIB, UTC+7) =====

function sekarangIso() {
  return new Date(_jam.sekarang()).toISOString();
}

function hariIniWib() {
  return new Date(_jam.sekarang() + 7 * 3600000).toISOString().slice(0, 10);
}

// "YYYY-MM-DD" -> epoch ms (tengah malam UTC); NaN bila tidak valid
function tanggalKeMs(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
  var ms = Date.parse(s + "T00:00:00.000Z");
  if (isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== s) return NaN;
  return ms;
}

function tanggalValid(s) {
  return !isNaN(tanggalKeMs(s));
}

function selisihHari(dari, sampai) {
  return Math.round((tanggalKeMs(sampai) - tanggalKeMs(dari)) / 86400000) + 1;
}

function rentangHari(dari, sampai) {
  var hasil = [];
  for (var t = tanggalKeMs(dari); t <= tanggalKeMs(sampai); t += 86400000) hasil.push(new Date(t).toISOString().slice(0, 10));
  return hasil;
}

// bulan "YYYY-MM" menurut WIB dari waktu ISO
function bulanWib(iso) {
  return new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 7);
}

// ===== Pembersihan teks (cegah penyisipan skrip pada kolom komentar, nama, dll.) =====

/*
  Teks biasa tidak boleh membawa markup. Urutan: normalisasi NFKC (tanda "<" versi lebar penuh ikut
  menjadi "<" lalu terbuang), buang karakter kontrol dan pengarah-teks tersembunyi, buang blok
  <script>/<style>/..., buang semua tag, buang sisa "<" dan ">", netralkan skema javascript:.
  React juga meng-escape saat tampil; ini lapisan kedua.
*/
function bersihkanTeks(nilai, banyakBaris) {
  var s = String(nilai);
  if (s.normalize) s = s.normalize("NFKC");
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g, "");
  s = s.replace(/<\s*(script|style|iframe|object|embed|svg|math|template)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  s = s.replace(/<[^>]*>?/g, "");
  s = s.replace(/[<>]/g, "");
  s = s.replace(/\b(javascript|vbscript)\s*:/gi, "");
  if (banyakBaris) {
    s = s.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  } else {
    s = s.replace(/\s+/g, " ");
  }
  return s.trim();
}

// ===== Validasi masukan (semua masukan pengguna lewat sini sebelum dipakai) =====

var RE_EMAIL = /^[^\s@<>"',;:\\]+@[^\s@<>"',;:\\]+\.[^\s@<>"',;:\\]+$/;

function cekNilai(a, v) {
  switch (a.t) {
    case "teks": {
      if (typeof v !== "string") throw new Galat(400, "format tidak sesuai");
      var s = bersihkanTeks(v, a.banyakBaris);
      if (a.min && s.length < a.min) throw new Galat(400, s.length === 0 ? "wajib diisi" : "minimal " + a.min + " karakter");
      if (a.maks && s.length > a.maks) throw new Galat(400, "maksimal " + a.maks + " karakter");
      if (a.re && !a.re.test(s)) throw new Galat(400, a.pesan || "format tidak valid");
      return s;
    }
    case "mentah": {
      // kata sandi: tidak di-trim atau diubah sama sekali
      if (typeof v !== "string") throw new Galat(400, "format tidak sesuai");
      if (a.min && v.length < a.min) throw new Galat(400, "minimal " + a.min + " karakter");
      if (a.maks && v.length > a.maks) throw new Galat(400, "maksimal " + a.maks + " karakter");
      return v;
    }
    case "email": {
      if (typeof v !== "string") throw new Galat(400, "format tidak sesuai");
      var e = v.trim().toLowerCase();
      if (e.length > 120 || !RE_EMAIL.test(e)) throw new Galat(400, "format email tidak valid");
      return e;
    }
    case "int": {
      var n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v) : NaN;
      if (!isFinite(n) || Math.floor(n) !== n) throw new Galat(400, "harus bilangan bulat");
      if (a.min !== undefined && n < a.min) throw new Galat(400, a.min === 1 ? "harus lebih dari 0" : "minimal " + a.min);
      if (a.maks !== undefined && n > a.maks) throw new Galat(400, "maksimal " + a.maks);
      return n;
    }
    case "enum": {
      if (a.nilai.indexOf(v) < 0) throw new Galat(400, "pilihan tidak valid");
      return v;
    }
    case "tgl": {
      if (!tanggalValid(v)) throw new Galat(400, "format harus YYYY-MM-DD");
      return v;
    }
    case "bool": {
      if (v === true || v === "true") return true;
      if (v === false || v === "false") return false;
      throw new Galat(400, "harus benar atau salah");
    }
    case "id": {
      if (typeof v !== "string" || !/^[A-Za-z0-9-]{1,64}$/.test(v)) throw new Galat(400, "tidak valid");
      return v;
    }
  }
  throw new Error("Aturan validasi tidak dikenal: " + a.t);
}

/*
  validasi(data, skema): kembalikan objek bersih berisi HANYA kolom yang ada di skema.
  Kolom lain di data diabaikan (mencegah mass-assignment seperti role/status).
  Aturan: {t, opsional, kosongBoleh, min, maks, ...}
*/
function validasi(data, skema) {
  var hasil = {};
  var galat = [];
  var sumber = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  Object.keys(skema).forEach(function (k) {
    var a = skema[k];
    var v = Object.prototype.hasOwnProperty.call(sumber, k) ? sumber[k] : undefined;
    var kosong = v === undefined || v === null || (typeof v === "string" && v.trim() === "" && a.t !== "mentah");
    if (kosong) {
      if (a.kosongBoleh && typeof v === "string") hasil[k] = "";
      else if (!a.opsional) galat.push(k + ": wajib diisi");
      return;
    }
    try {
      hasil[k] = cekNilai(a, v);
    } catch (e) {
      if (e instanceof Galat) galat.push(k + ": " + e.pesan);
      else throw e;
    }
  });
  if (galat.length) throw new Galat(400, galat.join("; "));
  return hasil;
}

// ===== Pembantu umum =====

function bandingAman(a, b) {
  a = String(a);
  b = String(b);
  var selisih = a.length === b.length ? 0 : 1;
  var n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) selisih |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return selisih === 0;
}

function heks(bytes) {
  var h = "";
  for (var i = 0; i < bytes.length; i++) h += ((bytes[i] & 0xff) + 0x100).toString(16).slice(1);
  return h;
}

function sha256Heks(teks) {
  return heks(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8));
}

function acakHeks(jumlahByte) {
  var s = "";
  while (s.length < jumlahByte * 2) s += Utilities.getUuid().replace(/-/g, "");
  return s.slice(0, jumlahByte * 2);
}

function rupiah(n) {
  return "Rp " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function urut(daftar, kunci, arah) {
  return daftar.slice().sort(function (a, b) {
    var x = a[kunci];
    var y = b[kunci];
    if (x === y) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return (x < y ? -1 : 1) * (arah === "desc" ? -1 : 1);
  });
}

function maskNik(nik) {
  nik = String(nik);
  if (nik.length <= 8) return new Array(nik.length + 1).join("*");
  return nik.slice(0, 4) + new Array(nik.length - 7).join("*") + nik.slice(-4);
}

function maskHp(hp) {
  hp = String(hp);
  if (hp.length <= 6) return new Array(hp.length + 1).join("*");
  return hp.slice(0, 4) + new Array(hp.length - 7).join("*") + hp.slice(-4);
}

// Sel CSV diawali = + - @ dapat dieksekusi sebagai rumus di Excel/Sheets, jadi diberi tanda petik
function selCsv(nilai) {
  if (typeof nilai === "number") return String(nilai);
  var teks = String(nilai === null || nilai === undefined ? "" : nilai);
  if (/^[=+\-@\t\r]/.test(teks)) teks = "'" + teks;
  return '"' + teks.replace(/"/g, '""') + '"';
}

function buatCsv(header, baris, pemisah) {
  var p = pemisah || ";";
  return (
    "﻿" +
    [header]
      .concat(baris)
      .map(function (r) {
        return r.map(selCsv).join(p);
      })
      .join("\r\n")
  );
}

// ===== Pembantu tambahan =====

// tanggal tanpa jam ("YYYY-MM-DD") disimpan sebagai tengah malam UTC agar tidak bergeser zona waktu
function tglKeIso(tgl) {
  return tgl + "T00:00:00.000Z";
}

// tanggal kalender WIB dari waktu ISO
function tglWib(iso) {
  return new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 10);
}

// nama pengguna untuk ditampilkan di data orang lain (hanya kolom nama, melewati RLS dengan sengaja)
function namaPengguna(id) {
  var u = dbSistem(function () {
    return dbSatu("Pengguna", "id", id);
  });
  return u ? u.nama : "-";
}

function dibuat(data) {
  return { status: 201, data: data };
}

function tanpaIsi() {
  return { status: 204, data: null };
}

// ===== Db.gs =====
/*
  Lapisan data di atas Google Spreadsheet.

  Semua akses data lewat sini, dan SETIAP baca/tulis diperiksa kebijakan RLS (lihat Rls.gs) menurut
  sesi pengguna yang sedang berjalan. Tanpa sesi dan di luar Db.sistem(), akses ditolak (gagal tertutup).

  Ada dua perlindungan injeksi untuk Sheets (padanan "query berparameter"):
  1. Tidak ada bahasa kueri sama sekali: baris dicari dengan perbandingan nilai di kode, bukan dengan
     merangkai teks perintah.
  2. Injeksi rumus: sel teks diawali = + - @ diberi tanda petik, dan kolom diformat teks ("@"), sehingga
     =IMPORTXML(...), =HYPERLINK(...), dll. tersimpan sebagai teks biasa.
*/

var _DB = { cache: {}, sistem: 0, sesi: null, ss: null };

function dbReset() {
  _DB.cache = {};
  _DB.sistem = 0;
  _DB.sesi = null;
}

function dbSpreadsheet() {
  if (!_DB.ss) {
    var id = prop("SPREADSHEET_ID");
    _DB.ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  }
  return _DB.ss;
}

function dbKolom(tabel) {
  var s = SKEMA[tabel];
  if (!s) throw new Error("Tabel tidak dikenal: " + tabel);
  return s.map(function (x) {
    var p = x.split(":");
    return { k: p[0], tipe: p[1] };
  });
}

// ----- konversi sel <-> nilai -----

function amanSel(teks) {
  return /^[=+\-@\t\r]/.test(teks) ? "'" + teks : teks;
}

function bukaSel(teks) {
  return /^'[=+\-@\t\r]/.test(teks) ? teks.slice(1) : teks;
}

function keSel(nilai, tipe) {
  if (nilai === null || nilai === undefined) return "";
  if (tipe === "b") return nilai ? "1" : "0";
  if (tipe === "n") return String(nilai);
  return amanSel(String(nilai));
}

function dariSel(sel, tipe) {
  var v = typeof sel === "string" ? bukaSel(sel) : sel;
  if (tipe === "n") return v === "" || v === null || v === undefined ? 0 : Number(v);
  if (tipe === "b") return v === "1" || v === 1 || v === true || v === "TRUE" || v === "true";
  if (v === "" || v === null || v === undefined) return tipe === "T" ? "" : null;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

// ----- baca -----

function dbBacaMentah(tabel) {
  if (_DB.cache[tabel]) return _DB.cache[tabel];
  var kolom = dbKolom(tabel);
  var sheet = dbSpreadsheet().getSheetByName(tabel);
  if (!sheet) throw new Error("Sheet '" + tabel + "' belum dibuat. Jalankan fungsi siapkan().");
  var akhir = sheet.getLastRow();
  var baris = [];
  if (akhir >= 2) {
    var nilai = sheet.getRange(2, 1, akhir - 1, kolom.length).getValues();
    nilai.forEach(function (r, i) {
      if (r[0] === "" || r[0] === null) return;
      var o = {};
      kolom.forEach(function (c, j) {
        o[c.k] = dariSel(r[j], c.tipe);
      });
      // nomor baris di sheet; tidak enumerable agar tidak ikut tersalin/terkirim
      Object.defineProperty(o, "_baris", { value: i + 2, enumerable: false });
      baris.push(o);
    });
  }
  _DB.cache[tabel] = baris;
  return baris;
}

function dbSistem(fn) {
  _DB.sistem++;
  try {
    return fn();
  } finally {
    _DB.sistem--;
  }
}

function dbSesi() {
  if (_DB.sistem > 0) return null;
  if (!_DB.sesi) throw new Galat(401, "Silakan login terlebih dahulu");
  return _DB.sesi;
}

function dbSemua(tabel) {
  var mentah = dbBacaMentah(tabel);
  if (_DB.sistem > 0) return mentah.slice();
  var s = dbSesi();
  return mentah.filter(function (r) {
    return rlsBaca(tabel, s, r);
  });
}

function dbCari(tabel, kolom, nilai) {
  return dbSemua(tabel).filter(function (r) {
    return r[kolom] === nilai;
  });
}

function dbSatu(tabel, kolom, nilai) {
  var h = dbCari(tabel, kolom, nilai);
  return h.length ? h[0] : null;
}

function dbId(tabel, id) {
  return dbSatu(tabel, KUNCI_TABEL[tabel] || "id", id);
}

// ----- tulis (selalu dipanggil di dalam kunci skrip, lihat denganKunci) -----

function dbBaris(tabel, obj) {
  return dbKolom(tabel).map(function (c) {
    return keSel(obj[c.k], c.tipe);
  });
}

function dbTambah(tabel, data) {
  var kolom = dbKolom(tabel);
  var kunci = KUNCI_TABEL[tabel] || "id";
  var o = {};
  kolom.forEach(function (c) {
    var v = data[c.k];
    if (v === undefined) v = c.tipe === "T" ? "" : c.tipe === "n" ? 0 : c.tipe === "b" ? false : null;
    o[c.k] = v;
  });
  if (kunci === "id" && !o.id) o.id = Utilities.getUuid();
  var sekarang = sekarangIso();
  kolom.forEach(function (c) {
    if ((c.k === "createdAt" || c.k === "updatedAt" || c.k === "terakhir") && !o[c.k]) o[c.k] = sekarang;
  });

  var s = dbSesi();
  if (s && !rlsTulis(tabel, s, null, o, "tambah")) throw new Galat(403, "Akses ditolak (RLS: " + tabel + ")");

  var sheet = dbSpreadsheet().getSheetByName(tabel);
  var baris = sheet.getLastRow() + 1;
  if (baris > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
  sheet.getRange(baris, 1, 1, kolom.length).setValues([dbBaris(tabel, o)]);
  delete _DB.cache[tabel];
  return o;
}

function dbUbah(tabel, id, patch) {
  var kunci = KUNCI_TABEL[tabel] || "id";
  var lama = dbSistem(function () {
    return dbSatu(tabel, kunci, id);
  });
  if (!lama) throw new Galat(404, "Data tidak ditemukan");

  var baru = {};
  Object.keys(lama).forEach(function (k) {
    baru[k] = lama[k];
  });
  Object.keys(patch).forEach(function (k) {
    if (patch[k] !== undefined && k !== kunci) baru[k] = patch[k];
  });
  var punyaUpdated = dbKolom(tabel).some(function (c) {
    return c.k === "updatedAt";
  });
  if (punyaUpdated && patch.updatedAt === undefined) baru.updatedAt = sekarangIso();

  var s = dbSesi();
  if (s && !(rlsTulis(tabel, s, lama, baru, "ubah"))) throw new Galat(403, "Akses ditolak (RLS: " + tabel + ")");

  var sheet = dbSpreadsheet().getSheetByName(tabel);
  sheet.getRange(lama._baris, 1, 1, dbKolom(tabel).length).setValues([dbBaris(tabel, baru)]);
  delete _DB.cache[tabel];
  return baru;
}

function dbHapus(tabel, id) {
  var kunci = KUNCI_TABEL[tabel] || "id";
  var lama = dbSistem(function () {
    return dbSatu(tabel, kunci, id);
  });
  if (!lama) throw new Galat(404, "Data tidak ditemukan");
  var s = dbSesi();
  if (s && !rlsTulis(tabel, s, lama, null, "hapus")) throw new Galat(403, "Akses ditolak (RLS: " + tabel + ")");
  dbSpreadsheet().getSheetByName(tabel).deleteRow(lama._baris);
  delete _DB.cache[tabel];
}

// Semua penulisan diserialkan: dua permintaan tidak boleh menulis bersamaan
// (mencegah pinjaman ganda untuk unit terakhir dan balapan pada penghitung login)
function denganKunci(fn) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(30000);
  try {
    _DB.cache = {};
    return fn();
  } finally {
    kunci.releaseLock();
  }
}

// ===== Rls.gs =====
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

// ===== Keamanan.gs =====
// ===== Hash sandi =====
/*
  Apps Script tidak menyediakan bcrypt/argon2/PBKDF2. Skema di sini: HMAC-SHA256 berulang (APP.ITERASI
  putaran) dengan garam acak per pengguna dan "pepper" rahasia dari Script Properties. Format tersimpan:
  hmac1$<iterasi>$<garam>$<hash>. Jumlah putaran ikut tersimpan sehingga bisa dinaikkan nanti.
  Sandi tidak pernah disimpan atau dicatat dalam bentuk asli.
*/

function turunkanSandi(sandi, garam, iterasi) {
  var pepper = prop("PEPPER");
  if (!pepper) throw new Error("PEPPER belum diset. Jalankan siapkan().");
  var h = Utilities.computeHmacSha256Signature(garam + ":" + sandi, pepper);
  for (var i = 1; i < iterasi; i++) h = Utilities.computeHmacSha256Signature(heks(h), pepper + garam + sandi);
  return heks(h);
}

function hashSandi(sandi) {
  var garam = acakHeks(16);
  return "hmac1$" + APP.ITERASI + "$" + garam + "$" + turunkanSandi(sandi, garam, APP.ITERASI);
}

function cekSandi(sandi, tersimpan) {
  var p = String(tersimpan).split("$");
  if (p.length !== 4 || p[0] !== "hmac1") return false;
  var iterasi = Number(p[1]);
  if (!isFinite(iterasi) || iterasi < 1 || iterasi > 200000) return false;
  return bandingAman(turunkanSandi(sandi, p[2], iterasi), p[3]);
}

// hash pura-pura agar waktu respons tetap sama saat email tidak terdaftar
var _hashPalsu = null;
function cekSandiPalsu(sandi) {
  if (!_hashPalsu) _hashPalsu = hashSandi(acakHeks(8));
  cekSandi(sandi, _hashPalsu);
  return false;
}

// ===== Token sesi (HMAC, tanpa pustaka luar) =====

function buatToken(user) {
  var payload = { u: user.id, r: user.role, v: user.versiSesi, e: Math.floor(_jam.sekarang() / 1000) + APP.SESI_JAM * 3600 };
  var isi = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  var tanda = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(isi, prop("TOKEN_SECRET")));
  return isi + "." + tanda;
}

// kembalikan payload bila tanda tangan benar dan belum kedaluwarsa; selain itu null
function bacaToken(token) {
  if (typeof token !== "string" || token.length > 600) return null;
  var p = token.split(".");
  if (p.length !== 2) return null;
  var tandaBenar = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(p[0], prop("TOKEN_SECRET")));
  if (!bandingAman(tandaBenar, p[1])) return null;
  try {
    var payload = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
    if (!payload || typeof payload.e !== "number" || payload.e < Math.floor(_jam.sekarang() / 1000)) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

// ===== Pembatas percobaan (login 4x gagal -> kunci 10 menit) =====

function batasCek(kunci) {
  var r = dbSistem(function () {
    return dbSatu("PercobaanLogin", "kunci", kunci);
  });
  if (r && r.kunciSampai && Date.parse(r.kunciSampai) > _jam.sekarang()) {
    var menit = Math.ceil((Date.parse(r.kunciSampai) - _jam.sekarang()) / 60000);
    throw new Galat(429, "Terlalu banyak percobaan gagal. Coba lagi dalam " + menit + " menit");
  }
}

// catat satu kegagalan; kembalikan true bila kegagalan ini memicu penguncian
function batasCatat(kunci, maks) {
  return dbSistem(function () {
    var sekarang = _jam.sekarang();
    var r = dbSatu("PercobaanLogin", "kunci", kunci);
    var jendela = APP.KUNCI_MENIT * 60000;
    var jumlah = 1;
    if (r && r.jumlah > 0 && sekarang - Date.parse(r.terakhir) < jendela) jumlah = r.jumlah + 1;

    var terkunci = jumlah >= maks;
    var data = {
      jumlah: terkunci ? 0 : jumlah,
      kunciSampai: terkunci ? new Date(sekarang + jendela).toISOString() : null,
      terakhir: new Date(sekarang).toISOString(),
    };
    if (r) dbUbah("PercobaanLogin", kunci, data);
    else dbTambah("PercobaanLogin", Object.assign({ kunci: kunci }, data));
    return terkunci;
  });
}

function batasReset(kunci) {
  dbSistem(function () {
    if (dbSatu("PercobaanLogin", "kunci", kunci)) dbHapus("PercobaanLogin", kunci);
  });
}

// pembatas umum (mis. pendaftaran): maks N kejadian per jendela menit; dicatat di sheet yang sama
function batasKejadian(kunci, maks, menit) {
  return dbSistem(function () {
    var sekarang = _jam.sekarang();
    var r = dbSatu("PercobaanLogin", "kunci", kunci);
    var jumlah = 1;
    var mulai = new Date(sekarang).toISOString();
    if (r && sekarang - Date.parse(r.kunciSampai || r.terakhir) < menit * 60000) {
      jumlah = r.jumlah + 1;
      mulai = r.kunciSampai || r.terakhir;
    }
    if (jumlah > maks) throw new Galat(429, "Terlalu banyak permintaan. Coba lagi beberapa menit lagi");
    var data = { jumlah: jumlah, kunciSampai: mulai, terakhir: new Date(sekarang).toISOString() };
    if (r) dbUbah("PercobaanLogin", kunci, data);
    else dbTambah("PercobaanLogin", Object.assign({ kunci: kunci }, data));
  });
}

// ===== Berkas.gs =====
// ===== Berkas di Google Drive =====
// Berkas disimpan di folder Drive pribadi (FOLDER_ID) dan TIDAK dibagikan. Satu-satunya jalan baca
// adalah GET /berkas/:id yang memeriksa RLS dulu. Basis data hanya menyimpan "/berkas/<id>".

var TIPE_BERKAS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "application/pdf": ".pdf" };

// cek isi sebenarnya (magic bytes), jangan percaya tipe yang dikirim pengguna
function tipeDariIsi(b) {
  function u(i) {
    return b[i] & 0xff;
  }
  if (b.length < 12) return null;
  if (u(0) === 0xff && u(1) === 0xd8 && u(2) === 0xff) return "image/jpeg";
  if (u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4e && u(3) === 0x47) return "image/png";
  if (u(0) === 0x52 && u(1) === 0x49 && u(2) === 0x46 && u(3) === 0x46 && u(8) === 0x57 && u(9) === 0x45 && u(10) === 0x42 && u(11) === 0x50) return "image/webp";
  if (u(0) === 0x25 && u(1) === 0x50 && u(2) === 0x44 && u(3) === 0x46) return "application/pdf";
  return null;
}

// diizinkan: daftar tipe yang boleh untuk kolom ini
function simpanBerkas(berkas, diizinkan, jenis, pemilikId) {
  if (!berkas) return null;
  if (typeof berkas.base64 !== "string" || !berkas.base64) throw new Galat(400, "Berkas tidak valid");
  var bytes;
  try {
    bytes = Utilities.base64Decode(berkas.base64);
  } catch (e) {
    throw new Galat(400, "Berkas tidak valid");
  }
  if (bytes.length > APP.MAKS_BERKAS) throw new Galat(400, "Ukuran berkas maksimal 5 MB");
  var mime = tipeDariIsi(bytes);
  if (!mime || diizinkan.indexOf(mime) < 0) {
    throw new Galat(400, diizinkan.indexOf("application/pdf") >= 0 ? "Berkas harus berupa gambar (JPG, PNG, WEBP) atau PDF" : "Berkas harus berupa gambar JPG, PNG, atau WEBP");
  }

  var id = Utilities.getUuid();
  var nama = jenis + "-" + id + TIPE_BERKAS[mime]; // nama dibuat sendiri, bukan dari pengguna
  var folder = DriveApp.getFolderById(prop("FOLDER_ID"));
  var file = folder.createFile(Utilities.newBlob(bytes, mime, nama));
  dbTambah("Berkas", { id: id, driveId: file.getId(), mime: mime, nama: nama, jenis: jenis, pemilikId: pemilikId });
  return "/berkas/" + id;
}

function berkasIdDariUrl(url) {
  var m = /^\/berkas\/([A-Za-z0-9-]{1,64})$/.exec(url || "");
  return m ? m[1] : null;
}

function hapusBerkas(url) {
  var id = berkasIdDariUrl(url);
  if (!id) return;
  var b = dbSistem(function () {
    return dbSatu("Berkas", "id", id);
  });
  if (!b) return;
  try {
    DriveApp.getFileById(b.driveId).setTrashed(true);
  } catch (e) {
    console.error("[berkas] gagal membuang " + b.driveId + ": " + e);
  }
  dbSistem(function () {
    dbHapus("Berkas", id);
  });
}

function aksiBerkas(c) {
  var b = dbId("Berkas", c.param.id); // RLS menentukan boleh atau tidak
  if (!b) throw new Galat(404, "Berkas tidak ditemukan");
  var blob = DriveApp.getFileById(b.driveId).getBlob();
  return { __berkas: { mime: b.mime, nama: b.nama, base64: Utilities.base64Encode(blob.getBytes()) } };
}

// ===== Auth.gs =====
// ===== Akun: masuk, daftar, profil =====

var SKEMA_SANDI = { t: "mentah", min: 8, maks: 72 };
var BAHASA = ["id", "en"];

// bentuk pengguna yang boleh keluar dari server: tanpa hash sandi dan versi sesi
function bentukPengguna(u) {
  return {
    id: u.id,
    nama: u.nama,
    email: u.email,
    role: u.role,
    sekolah: u.sekolah,
    kota: u.kota,
    negara: u.negara,
    bahasa: u.bahasa,
    timId: u.timId,
    createdAt: u.createdAt,
  };
}

function pastikanEmailBelumAda(email, kecualiId) {
  dbSistem(function () {
    dbSemua("Pengguna").forEach(function (u) {
      if (u.id !== kecualiId && u.email === email) throw new Galat(409, "Email sudah terdaftar");
    });
  });
}

function aksiLogin(c) {
  var d = validasi(c.b, { email: { t: "email" }, password: { t: "mentah", min: 1, maks: 200 } });
  var kunciEmail = "e:" + sha256Heks(d.email);
  var kunciIp = c.ip ? "i:" + sha256Heks(String(c.ip)) : null;

  // sudah terkunci: tolak tanpa memeriksa sandi sama sekali
  batasCek(kunciEmail);
  if (kunciIp) batasCek(kunciIp);

  var user = dbSistem(function () {
    return dbSatu("Pengguna", "email", d.email);
  });
  var cocok = user ? cekSandi(d.password, user.passwordHash) : cekSandiPalsu(d.password);

  if (!cocok) {
    var kunci = batasCatat(kunciEmail, APP.MAKS_GAGAL);
    if (kunciIp) batasCatat(kunciIp, APP.MAKS_GAGAL_IP);
    if (kunci) throw new Galat(429, "Terlalu banyak percobaan gagal. Akun dikunci " + APP.KUNCI_MENIT + " menit");
    // pesan disamakan agar tidak membocorkan email mana yang terdaftar
    throw new Galat(401, "Email atau kata sandi salah");
  }
  batasReset(kunciEmail);
  return { __token: buatToken(user), user: bentukPengguna(user) };
}

function aksiDaftar(c) {
  var d = validasi(c.b, {
    nama: { t: "teks", min: 2, maks: 60 },
    email: { t: "email" },
    password: SKEMA_SANDI,
    sekolah: { t: "teks", min: 2, maks: 80 },
    kota: { t: "teks", maks: 60, opsional: true },
    negara: { t: "teks", min: 2, maks: 60 },
    bahasa: { t: "enum", nilai: BAHASA },
  });
  batasKejadian("daftar", 20, 10);
  pastikanEmailBelumAda(d.email, null);
  var user = dbSistem(function () {
    return dbTambah("Pengguna", {
      nama: d.nama,
      email: d.email,
      passwordHash: hashSandi(d.password),
      role: "PELAJAR",
      sekolah: d.sekolah,
      kota: d.kota || null,
      negara: d.negara,
      bahasa: d.bahasa,
      versiSesi: 1,
    });
  });
  // pelajar langsung masuk setelah membuat profil
  return dibuat({ __token: buatToken(user), user: bentukPengguna(user) });
}

function aksiKeluar() {
  return { message: "Berhasil keluar" };
}

function aksiSaya(c) {
  return bentukPengguna(dbId("Pengguna", c.sesi.uid));
}

function aksiProfilUbah(c) {
  var d = validasi(c.b, {
    nama: { t: "teks", min: 2, maks: 60, opsional: true },
    sekolah: { t: "teks", min: 2, maks: 80, opsional: true },
    kota: { t: "teks", maks: 60, opsional: true, kosongBoleh: true },
    negara: { t: "teks", min: 2, maks: 60, opsional: true },
    bahasa: { t: "enum", nilai: BAHASA, opsional: true },
    passwordLama: { t: "mentah", maks: 200, opsional: true },
    passwordBaru: Object.assign({ opsional: true }, SKEMA_SANDI),
  });
  var u = dbId("Pengguna", c.sesi.uid);
  var patch = { nama: d.nama, sekolah: d.sekolah, negara: d.negara, bahasa: d.bahasa };
  if (d.kota !== undefined) patch.kota = d.kota === "" ? null : d.kota;
  if (d.passwordBaru) {
    if (!d.passwordLama || !cekSandi(d.passwordLama, u.passwordHash)) throw new Galat(400, "Kata sandi lama tidak sesuai");
    patch.passwordHash = hashSandi(d.passwordBaru);
    patch.versiSesi = u.versiSesi + 1;
  }
  var baru = dbUbah("Pengguna", u.id, patch);
  var hasil = bentukPengguna(baru);
  if (d.passwordBaru) hasil.__token = buatToken(baru); // sesi ini tetap hidup, sesi di perangkat lain mati
  return hasil;
}

// ===== DataMisi.gs =====
// ===== Misi contoh (12 misi, 4 per kategori), dua bahasa =====
// Format: [kategori, kesulitan, menit, judulId, judulEn, ringkasId, ringkasEn, tujuanId, tujuanEn, [[langkahId, langkahEn], ...]]
// Poin ditentukan kesulitan: MUDAH 10, SEDANG 20, SULIT 35.

var POIN_KESULITAN = { MUDAH: 10, SEDANG: 20, SULIT: 35 };

function dataMisi() {
  return [
    ["Technology", "MUDAH", 20,
      "Jelajahi situs sekolahmu hanya dengan keyboard", "Explore your school's website using only a keyboard",
      "Coba pakai Tab, Enter, dan Esc saja, lalu catat apa yang menghalangimu.", "Use Tab, Enter and Esc only, then note what gets in your way.",
      "Merasakan sendiri bagaimana pengguna tanpa mouse memakai web, supaya kamu bisa membangun situs yang lebih inklusif.",
      "Feel how people who can't use a mouse use the web, so you can build more inclusive sites.",
      [["Buka situs sekolah atau situs favoritmu, lalu simpan mouse.", "Open your school's site or a favorite site, then put the mouse away."],
       ["Pindah antar tautan dengan Tab. Catat tiga tempat di mana fokusnya tidak terlihat atau macet.", "Move between links with Tab. Note three places where focus is invisible or stuck."],
       ["Buka satu menu dan satu formulir hanya dengan keyboard.", "Open one menu and one form with the keyboard only."],
       ["Tulis satu saran perbaikan untuk tiap masalah yang kamu temukan.", "Write one suggested fix for each problem you found."]]],
    ["Technology", "SEDANG", 45,
      "Bangun kartu profil satu halaman", "Build a one-page profile card",
      "Satu file HTML dan CSS yang tampil rapi di ponsel maupun laptop.", "One HTML and CSS file that looks right on a phone and a laptop.",
      "Berlatih struktur HTML yang benar dan tata letak responsif dari nol, tanpa pustaka.",
      "Practice correct HTML structure and responsive layout from scratch, with no libraries.",
      [["Tulis kerangka HTML dengan heading, foto, dan daftar minatmu.", "Write the HTML skeleton with a heading, photo and a list of your interests."],
       ["Beri gaya dengan CSS. Pakai flexbox atau grid, bukan posisi absolut.", "Style it with CSS. Use flexbox or grid, not absolute positioning."],
       ["Tambahkan satu media query agar kartu tetap nyaman di lebar 360 px.", "Add one media query so the card stays comfortable at 360 px wide."],
       ["Cek kontras warna teks dengan alat pemeriksa kontras.", "Check text colour contrast with a contrast checker."],
       ["Kirim tautan atau tangkapan layarnya ke satu teman dan minta pendapatnya.", "Send the link or a screenshot to a friend and ask what they think."]]],
    ["Technology", "SULIT", 60,
      "Percepat satu halaman web", "Speed up one web page",
      "Ukur dengan Lighthouse, perbaiki gambar dan skrip, lalu ukur lagi.", "Measure with Lighthouse, fix images and scripts, then measure again.",
      "Membuktikan dengan angka bahwa halaman yang ringan lebih adil bagi pelajar dengan sinyal lemah.",
      "Show with numbers that a lighter page is fairer to students on weak connections.",
      [["Pilih satu halaman, jalankan Lighthouse di Chrome, dan simpan skor Performance-nya.", "Pick one page, run Lighthouse in Chrome and save its Performance score."],
       ["Kecilkan atau ubah format tiga gambar terberat (WebP, ukuran sesuai tampilan).", "Shrink or convert the three heaviest images (WebP, sized for display)."],
       ["Tambahkan loading=\"lazy\" pada gambar di bawah layar dan tunda satu skrip yang tidak penting.", "Add loading=\"lazy\" to below-the-fold images and defer one non-essential script."],
       ["Jalankan Lighthouse lagi dengan pengaturan yang sama dan bandingkan hasilnya.", "Run Lighthouse again with the same settings and compare."],
       ["Tulis tiga kalimat: apa yang paling berpengaruh dan apa yang belum sempat kamu perbaiki.", "Write three sentences: what mattered most and what you haven't fixed yet."]]],
    ["Technology", "MUDAH", 15,
      "Amankan tiga akun pentingmu", "Secure your three most important accounts",
      "Kata sandi unik dan verifikasi dua langkah untuk email, media sosial, dan sekolah.", "Unique passwords and two-step verification for email, social media and school.",
      "Menutup kebiasaan paling berisiko: memakai kata sandi yang sama di banyak tempat.",
      "Close off the riskiest habit: reusing one password everywhere.",
      [["Pilih tiga akun yang paling merugikan kalau diambil orang.", "Pick the three accounts that would hurt most if someone took them."],
       ["Ganti kata sandi tiap akun menjadi frasa panjang yang berbeda-beda.", "Change each password to a different long passphrase."],
       ["Nyalakan verifikasi dua langkah di setidaknya dua akun.", "Turn on two-step verification on at least two of them."]]],

    ["Language", "MUDAH", 15,
      "Perkenalkan dirimu dalam bahasa kedua", "Introduce yourself in a second language",
      "Rekam perkenalan 30 detik dan kirim ke seorang teman.", "Record a 30-second introduction and send it to a friend.",
      "Berani bicara lebih dulu, karena kelancaran datang dari memakai bahasa itu, bukan dari menunggu siap.",
      "Speak first. Fluency comes from using the language, not from waiting until you feel ready.",
      [["Tulis lima kalimat: nama, sekolah, kota, satu hobi, satu tujuan belajar.", "Write five sentences: name, school, city, one hobby, one learning goal."],
       ["Baca keras-keras dua kali sampai tidak tersendat.", "Read it aloud twice until you stop stumbling."],
       ["Rekam suaramu sekitar 30 detik dan kirim ke teman, lebih baik teman dari sekolah lain.", "Record about 30 seconds and send it to a friend, ideally from another school."]]],
    ["Language", "SEDANG", 30,
      "Susun kamus mini dari budaya temanmu", "Build a mini dictionary from a friend's culture",
      "Kumpulkan 15 kata dan ungkapan dari teman yang bahasanya berbeda.", "Collect 15 words and phrases from a friend who speaks a different language.",
      "Belajar bahwa satu kata sering membawa kebiasaan di baliknya, bukan hanya terjemahan.",
      "Learn that a word often carries a custom behind it, not just a translation.",
      [["Tanya seorang teman dari daerah atau negara lain tentang kata sehari-harinya.", "Ask a friend from another region or country for their everyday words."],
       ["Catat 15 kata atau ungkapan beserta cara membacanya dan contoh kalimat.", "Write down 15 words or phrases with pronunciation and an example sentence."],
       ["Tandai tiga yang tidak punya padanan langsung dan minta temanmu menjelaskan latarnya.", "Mark three with no direct equivalent and ask your friend to explain the context."],
       ["Ucapkan seluruh daftar ke temanmu dan minta dikoreksi.", "Say the whole list back to your friend and ask to be corrected."]]],
    ["Language", "SEDANG", 30,
      "Tulis pesan sambutan dua bahasa untuk anggota baru", "Write a bilingual welcome message for a new member",
      "Satu pesan pendek yang ramah, dalam Bahasa Indonesia dan Inggris.", "One short, friendly message in both Indonesian and English.",
      "Membuat orang baru merasa diterima sejak pesan pertama, apa pun bahasa yang mereka kuasai.",
      "Make newcomers feel welcome from the first message, whatever language they speak best.",
      [["Tentukan siapa penerimanya dan apa satu hal yang ingin mereka ketahui pertama kali.", "Decide who the reader is and the one thing they need to know first."],
       ["Tulis versi pertama dalam bahasa yang kamu kuasai.", "Write a first version in the language you know best."],
       ["Terjemahkan sendiri, lalu minta satu penutur asli memeriksa nadanya.", "Translate it yourself, then ask a native speaker to check the tone."],
       ["Pasang kedua versi berdampingan dan pastikan isinya setara, bukan sekadar mirip.", "Put the two versions side by side and make sure they say the same thing, not just something similar."]]],
    ["Language", "SULIT", 45,
      "Pandu percakapan 15 menit lintas bahasa", "Host a 15-minute cross-language conversation",
      "Ajak dua teman bertukar bahasa dengan topik yang kamu siapkan.", "Invite two friends to swap languages around a topic you prepare.",
      "Memimpin percakapan yang adil: semua orang mendapat giliran bicara, termasuk yang masih ragu.",
      "Lead a fair conversation where everyone gets a turn, including those who still hesitate.",
      [["Pilih topik yang bisa dijawab siapa saja, misalnya makanan favorit atau hari libur.", "Pick a topic anyone can answer, like favorite food or holidays."],
       ["Siapkan lima pertanyaan sederhana dan satu aturan: tiap orang berbicara dua bahasa secara bergantian.", "Prepare five simple questions and one rule: everyone alternates between two languages."],
       ["Jalankan percakapan 15 menit dan atur giliran supaya tidak ada yang mendominasi.", "Run the 15-minute conversation and manage turns so nobody dominates."],
       ["Tanyakan pada peserta apa yang terasa sulit dan catat tiga ungkapan baru.", "Ask participants what felt hard and note three new phrases."],
       ["Tulis satu hal yang akan kamu ubah kalau memandu lagi.", "Write one thing you would change if you hosted again."]]],

    ["Leadership", "MUDAH", 20,
      "Temukan satu masalah kecil di sekolah dan usulkan perbaikannya", "Spot one small problem at school and propose a fix",
      "Foto masalahnya, tulis tiga kalimat usulan, tunjukkan ke seorang guru.", "Photograph it, write a three-sentence proposal and show a teacher.",
      "Berlatih melihat masalah sebagai sesuatu yang bisa kamu mulai selesaikan, bukan hanya dikeluhkan.",
      "Practice seeing a problem as something you can start fixing, not just complain about.",
      [["Jalan keliling sekolah dan pilih satu masalah kecil yang bisa diperbaiki dalam seminggu.", "Walk around school and pick one small problem fixable within a week."],
       ["Foto masalahnya dan tulis: apa yang salah, siapa yang terdampak, apa usulanmu.", "Photograph it and write: what is wrong, who it affects, what you propose."],
       ["Tunjukkan ke seorang guru atau pengurus OSIS dan catat tanggapannya.", "Show it to a teacher or student council member and note their reply."]]],
    ["Leadership", "SEDANG", 30,
      "Pimpin rapat 15 menit yang berujung tindakan", "Lead a 15-minute meeting that ends in action",
      "Agenda tertulis, notulen singkat, dan siapa mengerjakan apa sebelum selesai.", "A written agenda, brief notes and who does what before it ends.",
      "Rapat yang baik berakhir dengan nama dan tenggat, bukan dengan 'nanti kita bahas lagi'.",
      "A good meeting ends with names and deadlines, not with \"let's discuss it later\".",
      [["Kumpulkan dua sampai empat teman dan tulis agenda tiga poin.", "Gather two to four friends and write a three-point agenda."],
       ["Buka dengan tujuan rapat dalam satu kalimat dan pasang batas waktu 15 menit.", "Open with the meeting's goal in one sentence and set a 15-minute limit."],
       ["Catat keputusan dan tiap tugas lengkap dengan nama penanggung jawab.", "Record decisions and each task with an owner's name."],
       ["Kirim notulen ke semua peserta dalam satu jam setelah rapat.", "Send the notes to everyone within an hour of the meeting."]]],
    ["Leadership", "SEDANG", 60,
      "Ajak tim membersihkan satu sudut lingkungan", "Rally a team to clean up one corner of your neighborhood",
      "Aksi nyata bersama minimal tiga orang, sebelum dan sesudahnya difoto.", "A real action with at least three people, photographed before and after.",
      "Menggerakkan orang lain untuk aksi kecil yang terlihat hasilnya dan dilakukan bersama.",
      "Move other people to a small action with a visible result, done together.",
      [["Pilih satu lokasi, minta izin pengelolanya bila perlu, dan tentukan waktunya.", "Choose a location, ask the owner for permission if needed, and set a time."],
       ["Ajak minimal dua orang lain dan bagi tugas: pungut, kumpulkan, dokumentasi.", "Invite at least two others and split the jobs: collecting, sorting, documenting."],
       ["Foto lokasinya sebelum dan sesudah, lalu bersihkan bersama-sama.", "Photograph the spot before and after, and clean it up together."],
       ["Tanyakan ke tiap orang apa yang membuat mereka mau ikut dan catat jawabannya.", "Ask each person why they joined and note their answers."]]],
    ["Leadership", "SULIT", 90,
      "Rancang proyek kecil dengan ukuran keberhasilan", "Design a small project with a measure of success",
      "Rencana satu halaman: tujuan, peran, jadwal, dan angka yang menandai berhasil.", "A one-page plan: goal, roles, schedule and the number that shows it worked.",
      "Belajar bahwa gagasan baru menjadi proyek ketika ada peran, tenggat, dan cara mengukur hasilnya.",
      "Learn that an idea becomes a project when it has roles, deadlines and a way to measure the result.",
      [["Tuliskan satu masalah di komunitasmu dan siapa yang paling terdampak.", "State one problem in your community and who it affects most."],
       ["Tetapkan tujuan yang terukur, misalnya jumlah orang atau barang dalam batas waktu tertentu.", "Set a measurable goal, such as a number of people or items by a set date."],
       ["Bagi peran untuk tiga sampai lima orang dan susun jadwal mingguan.", "Assign roles for three to five people and draft a weekly schedule."],
       ["Tulis tiga risiko terbesar dan satu langkah antisipasi untuk masing-masing.", "List the three biggest risks and one counter-step for each."],
       ["Presentasikan rencananya ke guru pendamping atau orang dewasa yang kamu percaya dan catat masukannya.", "Present the plan to a mentor or trusted adult and note their feedback."]]],
  ];
}

// isi sheet Misi bila masih kosong; aman dijalankan berulang
function isiMisiAwal() {
  dbReset();
  return dbSistem(function () {
    if (dbSemua("Misi").length > 0) return 0;
    var n = 0;
    dataMisi().forEach(function (m, i) {
      dbTambah("Misi", {
        kategori: m[0],
        kesulitan: m[1],
        menit: m[2],
        poin: POIN_KESULITAN[m[1]],
        judulId: m[3],
        judulEn: m[4],
        ringkasId: m[5],
        ringkasEn: m[6],
        tujuanId: m[7],
        tujuanEn: m[8],
        langkah: JSON.stringify(
          m[9].map(function (l) {
            return { id: l[0], en: l[1] };
          })
        ),
        aktif: true,
        urutan: i + 1,
      });
      n++;
    });
    return n;
  });
}

// ===== Misi.gs =====
// ===== Misi, stempel, paspor =====

var KATEGORI = ["Technology", "Language", "Leadership"];
var KESULITAN = ["MUDAH", "SEDANG", "SULIT"];
var TIPE_GAMBAR = ["image/jpeg", "image/png", "image/webp"];
// ambang poin tiap level paspor; nama level ditampilkan oleh frontend
var AMBANG_LEVEL = [0, 40, 100, 200, 350];

function levelDari(poin) {
  var i = 0;
  for (var k = 0; k < AMBANG_LEVEL.length; k++) if (poin >= AMBANG_LEVEL[k]) i = k;
  return { indeks: i, mulai: AMBANG_LEVEL[i], berikut: i + 1 < AMBANG_LEVEL.length ? AMBANG_LEVEL[i + 1] : null };
}

function langkahDari(m) {
  try {
    var arr = JSON.parse(m.langkah);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function ringkasMisi(m, selesai) {
  return {
    id: m.id,
    kategori: m.kategori,
    kesulitan: m.kesulitan,
    menit: m.menit,
    poin: m.poin,
    judulId: m.judulId,
    judulEn: m.judulEn,
    ringkasId: m.ringkasId,
    ringkasEn: m.ringkasEn,
    jumlahLangkah: langkahDari(m).length,
    selesai: selesai || 0, // berapa pelajar yang sudah menyelesaikan (popularitas)
  };
}

// jumlah penyelesaian per misi; agregat tanpa data pribadi
function hitungSelesai() {
  var peta = {};
  dbSistem(function () {
    dbSemua("Stempel").forEach(function (s) {
      peta[s.misiId] = (peta[s.misiId] || 0) + 1;
    });
  });
  return peta;
}

function misiAktifSistem() {
  return dbSistem(function () {
    return urut(
      dbSemua("Misi").filter(function (m) {
        return m.aktif;
      }),
      "urutan",
      "asc"
    );
  });
}

// ----- publik: boleh dilihat tanpa login -----

function aksiMisiDaftar(c) {
  var q = validasi(c.q, {
    kategori: { t: "enum", nilai: KATEGORI, opsional: true },
    kesulitan: { t: "enum", nilai: KESULITAN, opsional: true },
    q: { t: "teks", maks: 60, opsional: true },
  });
  var kata = (q.q || "").toLowerCase();
  var selesai = hitungSelesai();
  return misiAktifSistem()
    .filter(function (m) {
      if (q.kategori && m.kategori !== q.kategori) return false;
      if (q.kesulitan && m.kesulitan !== q.kesulitan) return false;
      return !kata || (m.judulId + " " + m.judulEn + " " + m.ringkasId + " " + m.ringkasEn).toLowerCase().indexOf(kata) >= 0;
    })
    .map(function (m) {
      return ringkasMisi(m, selesai[m.id]);
    });
}

function aksiMisiDetail(c) {
  var m = misiAktifSistem().filter(function (x) {
    return x.id === c.param.id;
  })[0];
  if (!m) throw new Galat(404, "Misi tidak ditemukan");
  var o = ringkasMisi(m, hitungSelesai()[m.id]);
  o.tujuanId = m.tujuanId;
  o.tujuanEn = m.tujuanEn;
  o.langkah = langkahDari(m);
  return o;
}

// ----- pelajar -----

function aksiMisiSelesai(c) {
  var d = validasi(c.b, { langkah: { t: "int", min: 0, maks: 50 }, refleksi: { t: "teks", maks: 500, opsional: true, banyakBaris: true } });
  var m = dbId("Misi", c.param.id);
  if (!m || !m.aktif) throw new Galat(404, "Misi tidak ditemukan");
  if (d.langkah !== langkahDari(m).length) throw new Galat(400, "Selesaikan semua langkah dulu sebelum menandai misi selesai");
  var sudah = dbSemua("Stempel").some(function (s) {
    return s.userId === c.sesi.uid && s.misiId === m.id;
  });
  if (sudah) throw new Galat(409, "Misi ini sudah kamu selesaikan");

  var sebelum = totalPoinUser(c.sesi.uid);
  var bukti = simpanBerkas(c.berkas, TIPE_GAMBAR, "bukti", c.sesi.uid);
  var s = dbTambah("Stempel", { userId: c.sesi.uid, misiId: m.id, poin: m.poin, refleksi: d.refleksi || null, buktiUrl: bukti });
  var sesudah = sebelum + m.poin;
  var lv = levelDari(sesudah);
  return dibuat({ stempel: s, totalPoin: sesudah, level: lv, levelNaik: lv.indeks > levelDari(sebelum).indeks });
}

function totalPoinUser(uid) {
  return dbSemua("Stempel")
    .filter(function (s) {
      return s.userId === uid;
    })
    .reduce(function (n, s) {
      return n + s.poin;
    }, 0);
}

function aksiPaspor(c) {
  var u = dbId("Pengguna", c.sesi.uid);
  var misi = misiAktifSistem();
  var peta = {};
  misi.forEach(function (m) {
    peta[m.id] = m;
  });
  var stempel = urut(
    dbSemua("Stempel").filter(function (s) {
      return s.userId === u.id;
    }),
    "createdAt",
    "desc"
  );
  var total = stempel.reduce(function (n, s) {
    return n + s.poin;
  }, 0);

  var progres = KATEGORI.map(function (k) {
    var semua = misi.filter(function (m) {
      return m.kategori === k;
    });
    var done = stempel.filter(function (s) {
      return peta[s.misiId] && peta[s.misiId].kategori === k;
    });
    return {
      kategori: k,
      selesai: done.length,
      total: semua.length,
      poin: done.reduce(function (n, s) {
        return n + s.poin;
      }, 0),
    };
  });

  var tim = null;
  if (u.timId) {
    var daftar = hitungTim();
    var t = daftar.filter(function (x) {
      return x.id === u.timId;
    })[0];
    if (t) tim = { id: t.id, nama: t.nama, peringkat: t.peringkat, poin: t.poin, anggota: t.anggota };
  }

  return {
    user: bentukPengguna(u),
    totalPoin: total,
    level: levelDari(total),
    progres: progres,
    tim: tim,
    stempel: stempel
      .filter(function (s) {
        return peta[s.misiId];
      })
      .map(function (s) {
        var m = peta[s.misiId];
        return {
          id: s.id,
          misiId: m.id,
          kategori: m.kategori,
          judulId: m.judulId,
          judulEn: m.judulEn,
          poin: s.poin,
          refleksi: s.refleksi,
          buktiUrl: s.buktiUrl,
          createdAt: s.createdAt,
        };
      }),
  };
}

// ===== Tim.gs =====
// ===== Tim lintas sekolah dan papan peringkat =====

function namaSingkat(nama) {
  var p = String(nama).split(" ").filter(Boolean);
  return p.length > 1 ? p[0] + " " + p[1].charAt(0) + "." : p[0] || "-";
}

// Peringkat dihitung dari seluruh data (dbSistem) tetapi hanya mengembalikan agregat tim.
function hitungTim() {
  return dbSistem(function () {
    var poinUser = {};
    var minggu = {};
    var batas = _jam.sekarang() - 7 * 86400000;
    dbSemua("Stempel").forEach(function (s) {
      poinUser[s.userId] = (poinUser[s.userId] || 0) + s.poin;
      if (Date.parse(s.createdAt) >= batas) minggu[s.userId] = (minggu[s.userId] || 0) + s.poin;
    });
    var tim = {};
    dbSemua("Tim").forEach(function (t) {
      tim[t.id] = { id: t.id, nama: t.nama, deskripsi: t.deskripsi, createdAt: t.createdAt, anggota: 0, poin: 0, poinMinggu: 0, _sekolah: {} };
    });
    dbSemua("Pengguna").forEach(function (u) {
      var t = u.timId ? tim[u.timId] : null;
      if (!t) return;
      t.anggota += 1;
      t.poin += poinUser[u.id] || 0;
      t.poinMinggu += minggu[u.id] || 0;
      t._sekolah[u.sekolah.toLowerCase()] = true;
    });
    var daftar = Object.keys(tim).map(function (k) {
      var t = tim[k];
      t.sekolah = Object.keys(t._sekolah).length;
      delete t._sekolah;
      return t;
    });
    daftar.sort(function (a, b) {
      return b.poin - a.poin || b.anggota - a.anggota || a.nama.localeCompare(b.nama);
    });
    daftar.forEach(function (t, i) {
      t.peringkat = i + 1;
    });
    return daftar;
  });
}

function aksiTimDaftar() {
  return hitungTim(); // publik: hanya agregat
}

function aksiTimDetail(c) {
  var t = hitungTim().filter(function (x) {
    return x.id === c.param.id;
  })[0];
  if (!t) throw new Galat(404, "Tim tidak ditemukan");
  var anggota = dbSistem(function () {
    var poin = {};
    dbSemua("Stempel").forEach(function (s) {
      poin[s.userId] = (poin[s.userId] || 0) + s.poin;
    });
    return dbSemua("Pengguna")
      .filter(function (u) {
        return u.timId === t.id;
      })
      .map(function (u) {
        // data anggota lain dibatasi: nama singkat, sekolah, negara, poin
        return { nama: namaSingkat(u.nama), sekolah: u.sekolah, negara: u.negara, poin: poin[u.id] || 0 };
      });
  });
  anggota.sort(function (a, b) {
    return b.poin - a.poin;
  });
  t.daftarAnggota = anggota;
  return t;
}

function aksiTimBuat(c) {
  var d = validasi(c.b, { nama: { t: "teks", min: 3, maks: 40 }, deskripsi: { t: "teks", maks: 200, opsional: true } });
  var u = dbId("Pengguna", c.sesi.uid);
  if (u.timId) throw new Galat(409, "Kamu sudah punya tim. Keluar dulu untuk membuat tim baru");
  var kembar = dbSistem(function () {
    return dbSemua("Tim").some(function (t) {
      return t.nama.toLowerCase() === d.nama.toLowerCase();
    });
  });
  if (kembar) throw new Galat(409, "Nama tim sudah dipakai");
  var tim = dbTambah("Tim", { nama: d.nama, deskripsi: d.deskripsi || null, pembuatId: u.id });
  dbUbah("Pengguna", u.id, { timId: tim.id });
  return dibuat(tim);
}

function aksiTimGabung(c) {
  var u = dbId("Pengguna", c.sesi.uid);
  if (u.timId) throw new Galat(409, "Kamu sudah punya tim. Keluar dulu untuk pindah tim");
  var t = hitungTim().filter(function (x) {
    return x.id === c.param.id;
  })[0];
  if (!t) throw new Galat(404, "Tim tidak ditemukan");
  if (t.anggota >= APP.MAKS_TIM) throw new Galat(409, "Tim sudah penuh (maksimal " + APP.MAKS_TIM + " anggota)");
  dbUbah("Pengguna", u.id, { timId: t.id });
  return { id: t.id, nama: t.nama };
}

function aksiTimKeluar(c) {
  var u = dbId("Pengguna", c.sesi.uid);
  if (!u.timId) throw new Galat(409, "Kamu belum bergabung ke tim mana pun");
  var timId = u.timId;
  dbUbah("Pengguna", u.id, { timId: null });
  // tim tanpa anggota dihapus agar papan tidak penuh tim kosong
  dbSistem(function () {
    var sisa = dbSemua("Pengguna").some(function (x) {
      return x.timId === timId;
    });
    if (!sisa) dbHapus("Tim", timId);
  });
  return tanpaIsi();
}

// ===== Admin.gs =====
// ===== Dashboard pengurus =====

function aksiStatistik() {
  var pengguna = dbSemua("Pengguna").filter(function (u) {
    return u.role === "PELAJAR";
  });
  var stempel = dbSemua("Stempel");
  var misi = dbSemua("Misi").filter(function (m) {
    return m.aktif;
  });
  var peta = {};
  misi.forEach(function (m) {
    peta[m.id] = m;
  });
  var kini = _jam.sekarang();
  var batas7 = kini - 7 * 86400000;

  var aktif = {};
  var poinUser = {};
  var terakhir = {};
  stempel.forEach(function (s) {
    poinUser[s.userId] = (poinUser[s.userId] || 0) + s.poin;
    if (!terakhir[s.userId] || s.createdAt > terakhir[s.userId]) terakhir[s.userId] = s.createdAt;
    if (Date.parse(s.createdAt) >= batas7) aktif[s.userId] = true;
  });

  var perKategori = KATEGORI.map(function (k) {
    return {
      kategori: k,
      stempel: stempel.filter(function (s) {
        return peta[s.misiId] && peta[s.misiId].kategori === k;
      }).length,
    };
  });

  var hitung = {};
  stempel.forEach(function (s) {
    hitung[s.misiId] = (hitung[s.misiId] || 0) + 1;
  });
  var populer = misi
    .map(function (m) {
      return { id: m.id, kategori: m.kategori, judulId: m.judulId, judulEn: m.judulEn, selesai: hitung[m.id] || 0 };
    })
    .sort(function (a, b) {
      return b.selesai - a.selesai;
    })
    .slice(0, 5);

  // 14 hari terakhir menurut WIB
  var hari = rentangHari(new Date(tanggalKeMs(hariIniWib()) - 13 * 86400000).toISOString().slice(0, 10), hariIniWib());
  var harian = hari.map(function (t) {
    return {
      tanggal: t,
      stempel: stempel.filter(function (s) {
        return tglWib(s.createdAt) === t;
      }).length,
      pelajarBaru: pengguna.filter(function (u) {
        return tglWib(u.createdAt) === t;
      }).length,
    };
  });

  var negara = {};
  pengguna.forEach(function (u) {
    var k = u.negara.trim();
    negara[k] = (negara[k] || 0) + 1;
  });
  var perNegara = Object.keys(negara)
    .map(function (k) {
      return { negara: k, jumlah: negara[k] };
    })
    .sort(function (a, b) {
      return b.jumlah - a.jumlah;
    })
    .slice(0, 6);

  var timBerkembang = hitungTim()
    .slice()
    .sort(function (a, b) {
      return b.poinMinggu - a.poinMinggu || b.poin - a.poin;
    })
    .slice(0, 5)
    .map(function (t) {
      return { id: t.id, nama: t.nama, anggota: t.anggota, sekolah: t.sekolah, poin: t.poin, poinMinggu: t.poinMinggu };
    });

  var pelajarAktif = pengguna
    .filter(function (u) {
      return terakhir[u.id];
    })
    .sort(function (a, b) {
      return terakhir[b.id] < terakhir[a.id] ? -1 : 1;
    })
    .slice(0, 8)
    .map(function (u) {
      return { nama: u.nama, sekolah: u.sekolah, negara: u.negara, poin: poinUser[u.id] || 0, terakhir: terakhir[u.id] };
    });

  var totalPoin = Object.keys(poinUser).reduce(function (n, k) {
    return n + poinUser[k];
  }, 0);
  return {
    totalPelajar: pengguna.length,
    aktif7Hari: Object.keys(aktif).length,
    totalStempel: stempel.length,
    misiAktif: misi.length,
    rataPoin: pengguna.length ? Math.round(totalPoin / pengguna.length) : 0,
    totalTim: dbSemua("Tim").length,
    perKategori: perKategori,
    populer: populer,
    harian: harian,
    perNegara: perNegara,
    timBerkembang: timBerkembang,
    pelajarAktif: pelajarAktif,
  };
}

// ===== Demo.gs =====
// ===== Data contoh untuk demo juri (opsional) =====
// isiDataDemo() membuat pelajar, tim, dan stempel fiktif supaya papan tim, paspor, dan dashboard tidak kosong.
// hapusDataDemo() membersihkannya. Akun demo memakai email @demo.yen.id dan kata sandi acak yang dibuang,
// jadi tidak ada yang bisa masuk memakai akun itu.

var DEMO = {
  domain: "@demo.yen.id",
  pelajar: [
    ["Aulia Rahma", "SMAN 1 Bogor", "Bogor", "Indonesia", "id", 0],
    ["Dimas Pratama", "SMKN 4 Bandung", "Bandung", "Indonesia", "id", 0],
    ["Sinta Lestari", "MAN 2 Jonggol", "Bogor", "Indonesia", "id", 0],
    ["Kenji Watanabe", "Sakura High School", "Osaka", "Japan", "en", 1],
    ["Maya Chen", "Garden International School", "Kuala Lumpur", "Malaysia", "en", 1],
    ["Rafi Akbar", "SMAN 3 Surabaya", "Surabaya", "Indonesia", "id", 1],
    ["Lina Suryani", "SMKN 2 Medan", "Medan", "Indonesia", "id", 2],
    ["Omar Haddad", "Cairo Language School", "Cairo", "Egypt", "en", 2],
    ["Nadia Putri", "SMAN 8 Yogyakarta", "Yogyakarta", "Indonesia", "id", 2],
    ["Tomas Silva", "Colegio Horizonte", "Lisbon", "Portugal", "en", -1],
  ],
  tim: ["Garuda Coders", "Bridge Builders", "Pathfinder Lab"],
};

function isiDataDemo() {
  dbReset();
  isiMisiAwal();
  denganKunci(function () {
    dbSistem(function () {
      if (dbSemua("Pengguna").some(function (u) { return u.email.indexOf(DEMO.domain) > 0; })) throw new Error("Data demo sudah ada. Jalankan hapusDataDemo() dulu.");
      var misi = urut(dbSemua("Misi"), "urutan", "asc");
      var benih = 7;
      var acak = function () {
        benih = (benih * 1103515245 + 12345) % 2147483648;
        return benih / 2147483648;
      };
      var tim = DEMO.tim.map(function (nama, i) {
        return dbTambah("Tim", { nama: nama, deskripsi: "Tim contoh untuk demo", pembuatId: "demo-" + i });
      });
      DEMO.pelajar.forEach(function (p, i) {
        var u = dbTambah("Pengguna", {
          nama: p[0],
          email: "demo" + (i + 1) + DEMO.domain,
          passwordHash: hashSandi(acakHeks(16)),
          role: "PELAJAR",
          sekolah: p[1],
          kota: p[2],
          negara: p[3],
          bahasa: p[4],
          timId: p[5] >= 0 ? tim[p[5]].id : null,
          versiSesi: 1,
          createdAt: new Date(_jam.sekarang() - Math.floor(acak() * 13 + 1) * 86400000).toISOString(),
        });
        var jumlah = 2 + Math.floor(acak() * 6);
        var dipakai = {};
        for (var k = 0; k < jumlah; k++) {
          var m = misi[Math.floor(acak() * misi.length)];
          if (dipakai[m.id]) continue;
          dipakai[m.id] = true;
          dbTambah("Stempel", {
            userId: u.id,
            misiId: m.id,
            poin: m.poin,
            refleksi: null,
            createdAt: new Date(_jam.sekarang() - Math.floor(acak() * 13 * 86400000)).toISOString(),
          });
        }
      });
    });
  });
  console.log("Data demo dibuat.");
}

function hapusDataDemo() {
  dbReset();
  denganKunci(function () {
    dbSistem(function () {
      var ids = dbSemua("Pengguna").filter(function (u) { return u.email.indexOf(DEMO.domain) > 0; }).map(function (u) { return u.id; });
      dbSemua("Stempel").slice().reverse().forEach(function (s) { if (ids.indexOf(s.userId) >= 0) dbHapus("Stempel", s.id); });
      var timIds = {};
      dbSemua("Pengguna").forEach(function (u) { if (ids.indexOf(u.id) >= 0 && u.timId) timIds[u.timId] = true; });
      dbSemua("Pengguna").slice().reverse().forEach(function (u) { if (ids.indexOf(u.id) >= 0) dbHapus("Pengguna", u.id); });
      dbSemua("Tim").slice().reverse().forEach(function (t) { if (timIds[t.id]) dbHapus("Tim", t.id); });
    });
  });
  console.log("Data demo dihapus.");
}

// ===== Main.gs =====
// ===== Pintu masuk web app + router =====
// Hanya proxy Next.js (server) yang boleh memanggil ini; ia membawa API_KEY rahasia.

var ADM = "ADMIN";
var PLJ = "PELAJAR";
var SMUA = "SEMUA";
var PBLK = "PUBLIK";

// [metode, pola, peran, fungsi, tulis?]. Yang cocok pertama menang, jadi pola khusus ditaruh di atas.
var RUTE = [
  ["POST", "/auth/login", PBLK, aksiLogin, true],
  ["POST", "/auth/register", PBLK, aksiDaftar, true],
  ["POST", "/auth/logout", PBLK, aksiKeluar, false],
  ["GET", "/auth/me", SMUA, aksiSaya],

  ["PATCH", "/profil", SMUA, aksiProfilUbah, true],
  ["GET", "/paspor", PLJ, aksiPaspor],

  ["GET", "/misi", PBLK, aksiMisiDaftar],
  ["GET", "/misi/:id", PBLK, aksiMisiDetail],
  ["POST", "/misi/:id/selesai", PLJ, aksiMisiSelesai, true],

  ["GET", "/tim", PBLK, aksiTimDaftar],
  ["POST", "/tim", PLJ, aksiTimBuat, true],
  ["POST", "/tim/keluar", PLJ, aksiTimKeluar, true],
  ["GET", "/tim/:id", SMUA, aksiTimDetail],
  ["POST", "/tim/:id/gabung", PLJ, aksiTimGabung, true],

  ["GET", "/admin/statistik", ADM, aksiStatistik],

  ["GET", "/berkas/:id", SMUA, aksiBerkas],
];

function cocokRute(metode, jalur) {
  var bagian = jalur.split("/");
  for (var i = 0; i < RUTE.length; i++) {
    var r = RUTE[i];
    if (r[0] !== metode) continue;
    var pola = r[1].split("/");
    if (pola.length !== bagian.length) continue;
    var param = {};
    var cocok = true;
    for (var j = 0; j < pola.length; j++) {
      if (pola[j].charAt(0) === ":") {
        if (!/^[A-Za-z0-9-]{1,64}$/.test(bagian[j])) {
          cocok = false;
          break;
        }
        param[pola[j].slice(1)] = bagian[j];
      } else if (pola[j] !== bagian[j]) {
        cocok = false;
        break;
      }
    }
    if (cocok) return { rute: r, param: param };
  }
  return null;
}

function keluaran(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  // tidak membuka apa pun selain tanda hidup
  return keluaran({ ok: true, nama: "Explorer Passport API" });
}

// Kembalikan sesi dari token: tanda tangan, masa berlaku, dan versi sesi dicek ke baris pengguna.
function sesiDariToken(token) {
  var p = bacaToken(token);
  if (!p) return null;
  var u = dbSistem(function () {
    return dbSatu("Pengguna", "id", p.u);
  });
  if (!u || u.versiSesi !== p.v) return null;
  return { uid: u.id, role: u.role };
}

// inti: dipisah dari doPost agar bisa diuji tanpa objek event Apps Script
function tangani(req) {
  dbReset();
  if (!req || typeof req !== "object") throw new Galat(400, "Permintaan tidak valid");
  var kunciApi = prop("API_KEY");
  if (!kunciApi || typeof req.kunci !== "string" || !bandingAman(req.kunci, kunciApi)) throw new Galat(403, "Akses ditolak");

  var metode = String(req.metode || "").toUpperCase();
  var jalur = typeof req.jalur === "string" ? req.jalur : "";
  if (jalur.length > 200 || jalur.charAt(0) !== "/") throw new Galat(404, "Endpoint tidak ditemukan");
  jalur = jalur.replace(/\/+$/, "") || "/";
  var hit = cocokRute(metode, jalur);
  if (!hit) throw new Galat(404, "Endpoint tidak ditemukan");
  var r = hit.rute;

  var c = {
    b: req.body && typeof req.body === "object" ? req.body : {},
    q: req.query && typeof req.query === "object" ? req.query : {},
    param: hit.param,
    ip: typeof req.ip === "string" ? req.ip.slice(0, 64) : "",
    berkas: req.berkas && typeof req.berkas === "object" ? req.berkas : null,
    sesi: null,
  };

  var jalan = function () {
    if (r[2] !== PBLK) {
      var s = sesiDariToken(req.token);
      if (!s) throw new Galat(401, "Silakan login terlebih dahulu");
      if (r[2] === ADM && s.role !== "ADMIN") throw new Galat(403, "Hanya untuk pengurus RT");
      if (r[2] === PLJ && s.role !== "PELAJAR") throw new Galat(403, "Hanya untuk pelajar");
      c.sesi = s;
      _DB.sesi = s;
    }
    return r[3](c);
  };
  return r[4] ? denganKunci(jalan) : jalan();
}

function doPost(e) {
  try {
    var teks = e && e.postData ? e.postData.contents : "";
    if (!teks || teks.length > APP.MAKS_PERMINTAAN + APP.MAKS_BERKAS * 2) throw new Galat(413, "Permintaan terlalu besar");
    var req;
    try {
      req = JSON.parse(teks);
    } catch (x) {
      throw new Galat(400, "Permintaan tidak valid");
    }
    var hasil = tangani(req);
    var status = 200;
    var data = hasil;
    if (hasil && hasil.status && Object.prototype.hasOwnProperty.call(hasil, "data") && Object.keys(hasil).length === 2) {
      status = hasil.status;
      data = hasil.data;
    }
    if (data && data.__token) {
      // dipindahkan ke tingkat atas agar proxy menaruhnya di cookie, bukan di badan respons
      var tk = data.__token;
      delete data.__token;
      return keluaran({ ok: true, status: status, data: data, token: tk });
    }
    return keluaran({ ok: true, status: status, data: data });
  } catch (err) {
    if (err instanceof Galat) return keluaran({ ok: false, status: err.status, pesan: err.pesan });
    console.error("Galat tak terduga: " + (err && err.stack ? err.stack : err)); // detail hanya di log, tidak ke klien
    return keluaran({ ok: false, status: 500, pesan: "Terjadi kesalahan pada server" });
  }
}

// ===== Setup.gs =====
// ===== Persiapan sekali jalan =====
// Jalankan siapkan() dari editor Apps Script (menu Run). Aman diulang.
// Sebelum menjalankan, isi Script Properties: ADMIN_EMAIL, ADMIN_NAMA, ADMIN_PASSWORD
// (ADMIN_PASSWORD dihapus otomatis setelah admin dibuat).

function siapkan() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss && prop("SPREADSHEET_ID")) ss = SpreadsheetApp.openById(prop("SPREADSHEET_ID"));
  if (!ss) throw new Error("Buat skrip ini dari menu Extensions > Apps Script di dalam Spreadsheet, atau isi SPREADSHEET_ID.");
  if (!prop("SPREADSHEET_ID")) props.setProperty("SPREADSHEET_ID", ss.getId());

  Object.keys(SKEMA).forEach(function (nama) {
    var sheet = ss.getSheetByName(nama) || ss.insertSheet(nama);
    var kolom = SKEMA[nama].map(function (s) { return s.split(":")[0]; });
    sheet.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight("bold");
    // format teks ("@") agar isi yang diawali = + - @ tidak pernah dianggap rumus
    sheet.getRange(1, 1, Math.max(sheet.getMaxRows(), 2), kolom.length).setNumberFormat("@");
    sheet.setFrozenRows(1);
  });
  var awal = ss.getSheetByName("Sheet1") || ss.getSheetByName("Sheet 1");
  if (awal && ss.getSheets().length > 1 && awal.getLastRow() === 0) ss.deleteSheet(awal);

  // rahasia dibuat acak sekali saja
  if (!prop("TOKEN_SECRET")) props.setProperty("TOKEN_SECRET", acakHeks(32));
  if (!prop("PEPPER")) props.setProperty("PEPPER", acakHeks(32));
  if (!prop("API_KEY")) {
    var k = acakHeks(24);
    props.setProperty("API_KEY", k);
    console.log("API_KEY (salin ke env Vercel APPS_SCRIPT_KEY, jangan dibagikan): " + k);
  }

  if (!prop("FOLDER_ID")) {
    var folder = DriveApp.createFolder("Explorer Passport - Berkas (PRIBADI, jangan dibagikan)");
    folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    props.setProperty("FOLDER_ID", folder.getId());
  }

  buatAdminAwal();
  var n = isiMisiAwal();
  if (n) console.log(n + " misi contoh dimasukkan.");
  console.log("Selesai. Spreadsheet: " + ss.getUrl());
}

function buatAdminAwal() {
  var email = (prop("ADMIN_EMAIL") || "").trim().toLowerCase();
  var sandi = prop("ADMIN_PASSWORD");
  if (!email || !sandi) return;
  dbReset();
  var ada = dbSistem(function () { return dbSemua("Pengguna").some(function (u) { return u.role === "ADMIN"; }); });
  if (ada) {
    PropertiesService.getScriptProperties().deleteProperty("ADMIN_PASSWORD");
    return;
  }
  if (sandi.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter.");
  dbSistem(function () {
    dbTambah("Pengguna", {
      nama: prop("ADMIN_NAMA") || "Pengurus YEN",
      email: email,
      passwordHash: hashSandi(sandi),
      role: "ADMIN",
      sekolah: "Young Explorers Network",
      negara: "Indonesia",
      bahasa: "id",
      versiSesi: 1,
    });
  });
  PropertiesService.getScriptProperties().deleteProperty("ADMIN_PASSWORD");
  console.log("Admin awal dibuat: " + email + ". Segera ganti kata sandi lewat menu Profil.");
}

