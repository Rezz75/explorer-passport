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
