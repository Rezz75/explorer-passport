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
