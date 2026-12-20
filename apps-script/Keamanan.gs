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
