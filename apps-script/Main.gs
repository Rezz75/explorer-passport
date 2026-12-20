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
