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
