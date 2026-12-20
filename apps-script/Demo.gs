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
