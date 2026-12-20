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
