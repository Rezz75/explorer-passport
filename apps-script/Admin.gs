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
