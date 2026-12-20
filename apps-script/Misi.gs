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
