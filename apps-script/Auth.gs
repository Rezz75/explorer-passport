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
