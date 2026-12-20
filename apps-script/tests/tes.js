const M = require("./mock.js");
const { ctx, props, ss } = M;
let gagal = 0, lulus = 0;
const ok = (c, n, info) => { if (c) lulus++; else { gagal++; console.log("GAGAL:", n, info === undefined ? "" : JSON.stringify(info).slice(0, 400)); } };

props.ADMIN_EMAIL = "admin@yen.id"; props.ADMIN_PASSWORD = "KataSandiAdmin1"; props.ADMIN_NAMA = "Pengurus";
ctx.siapkan();
ok(!props.ADMIN_PASSWORD, "ADMIN_PASSWORD dihapus");
ok(props.API_KEY && props.TOKEN_SECRET && props.PEPPER && props.FOLDER_ID, "rahasia dibuat");
const API = props.API_KEY;
function api(metode, jalur, o = {}) {
  const req = { kunci: o.kunci === undefined ? API : o.kunci, metode, jalur, query: o.query || {}, body: o.body || {}, berkas: o.berkas || null, token: o.token || null, ip: o.ip || "1.1.1.1" };
  return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(req) } }).getContent());
}
const PNG = Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), Buffer.alloc(40, 1)]).toString("base64");
const berkasPng = { field: "bukti", nama: "x.png", mime: "image/png", base64: PNG };

// --- kunci API & rute ---
ok(api("GET", "/misi", { kunci: "salah" }).status === 403, "kunci API salah ditolak");
ok(api("GET", "/tidak/ada").status === 404, "rute tak dikenal 404");
ok(JSON.parse(ctx.doGet().getContent()).nama, "doGet hanya tanda hidup");
ok(Object.keys(ss.sheets).length >= 6, "sheet dibuat");

// --- misi publik ---
let r = api("GET", "/misi");
ok(r.ok && r.data.length === 12, "12 misi contoh", r.data && r.data.length);
const kat = k => r.data.filter(m => m.kategori === k).length;
ok(kat("Technology") === 4 && kat("Language") === 4 && kat("Leadership") === 4, "3 kategori x 4");
ok(r.data.every(m => m.menit > 0 && ["MUDAH","SEDANG","SULIT"].includes(m.kesulitan) && m.judulId && m.judulEn && m.jumlahLangkah >= 3), "setiap misi punya kesulitan, waktu, dua bahasa, langkah");
ok(!JSON.stringify(r.data).includes("langkah\":["), "daftar tidak membawa langkah penuh");
ok(api("GET", "/misi", { query: { kategori: "Language" } }).data.length === 4, "filter kategori");
ok(api("GET", "/misi", { query: { q: "keyboard" } }).data.length === 1, "pencarian kata");
ok(api("GET", "/misi", { query: { kategori: "Hack" } }).status === 400, "kategori divalidasi");
ok(api("GET", "/misi", { query: { q: { $ne: 1 } } }).status === 400, "kueri objek ditolak");
const misi = r.data;
const m0 = misi[0];
r = api("GET", "/misi/" + m0.id);
ok(r.ok && r.data.langkah.length === m0.jumlahLangkah && r.data.langkah[0].id && r.data.langkah[0].en && r.data.tujuanEn, "detail misi + langkah dua bahasa", r);
ok(api("GET", "/misi/bukan-id").status === 404, "misi tak ada 404");
ok(api("GET", "/paspor").status === 401, "paspor butuh login");
ok(api("POST", `/misi/${m0.id}/selesai`, { body: { langkah: 4 } }).status === 401, "selesai butuh login");

// --- login admin ---
r = api("POST", "/auth/login", { body: { email: "admin@yen.id", password: "KataSandiAdmin1" } });
ok(r.ok && r.token && r.data.user.role === "ADMIN", "login admin", r);
ok(!JSON.stringify(r).includes("passwordHash") && !JSON.stringify(r).includes("versiSesi"), "tak membocorkan hash");
const tAdmin = r.token;
const dump = JSON.stringify(ss.sheets.Pengguna.rows);
ok(!dump.includes("KataSandiAdmin1") && dump.includes("hmac1$"), "sandi tersimpan sebagai hash");

// --- daftar pelajar ---
const reg = (n, e, ekstra = {}) => api("POST", "/auth/register", { body: Object.assign({ nama: n, email: e, password: "rahasia123", sekolah: "SMAN 1 Bogor", kota: "Bogor", negara: "Indonesia", bahasa: "id" }, ekstra), ip: "5.5.5.5" });
r = reg("Aulia Rahma", "aulia@x.id", { role: "ADMIN" });
ok(r.ok && r.status === 201 && r.token && r.data.user.role === "PELAJAR", "daftar langsung masuk; role dari klien diabaikan", r);
const tA = r.token;
r = reg("<script>alert(1)</script>Budi Santoso", "budi@x.id", { sekolah: "SMKN 4 <b>Bandung</b>", negara: "Japan", bahasa: "en" });
ok(r.ok && r.data.user.nama === "Budi Santoso" && r.data.user.sekolah === "SMKN 4 Bandung", "script dibuang dari profil", r.data && r.data.user);
const tB = r.token;
ok(reg("X", "bukan-email").status === 400, "validasi email/nama");
ok(api("POST", "/auth/register", { body: { nama: "Cici", email: "c@x.id", password: "pendek", sekolah: "S", negara: "ID", bahasa: "fr" } }).status === 400, "sandi pendek, bahasa tak dikenal ditolak");
ok(reg("Aulia 2", "aulia@x.id").status === 409, "email kembar 409");
ok(api("GET", "/auth/me", { token: tA }).data.bahasa === "id", "me");

// --- rate limit login ---
const t0 = Date.now(); M.setWaktu(t0);
const hasil = [];
for (let i = 0; i < 4; i++) hasil.push(api("POST", "/auth/login", { body: { email: "aulia@x.id", password: "salah" + i }, ip: "9.9.9.9" }).status);
ok(JSON.stringify(hasil) === "[401,401,401,429]", "4 gagal -> terkunci", hasil);
ok(api("POST", "/auth/login", { body: { email: "aulia@x.id", password: "rahasia123" }, ip: "8.8.8.8" }).status === 429, "sandi benar pun ditolak saat terkunci");
M.setWaktu(t0 + 9 * 60000);
ok(api("POST", "/auth/login", { body: { email: "aulia@x.id", password: "rahasia123" }, ip: "8.8.8.8" }).status === 429, "masih terkunci menit ke-9");
M.setWaktu(t0 + 10 * 60000 + 1000);
r = api("POST", "/auth/login", { body: { email: "aulia@x.id", password: "rahasia123" }, ip: "8.8.8.8" });
ok(r.ok, "terbuka setelah 10 menit", r);
const tAul = r.token;
for (let i = 0; i < 3; i++) api("POST", "/auth/login", { body: { email: "budi@x.id", password: "x" }, ip: "7.7.7.7" });
ok(api("POST", "/auth/login", { body: { email: "budi@x.id", password: "rahasia123" }, ip: "7.7.7.7" }).ok, "sukses mereset hitungan");
r = api("POST", "/auth/login", { body: { email: "nope@x.id", password: "x" } });
ok(r.status === 401 && r.pesan === "Email atau kata sandi salah", "email tak dikenal: pesan sama");

// --- token ---
ok(api("GET", "/auth/me", { token: tA + "x" }).status === 401, "token diubah 401");
const [p1, p2] = tA.split("."); const pl = JSON.parse(Buffer.from(p1, "base64url")); pl.r = "ADMIN";
ok(api("GET", "/admin/statistik", { token: Buffer.from(JSON.stringify(pl)).toString("base64url") + "." + p2 }).status === 401, "token dipalsukan jadi ADMIN ditolak");
ok(api("GET", "/admin/statistik", { token: tA }).status === 403, "pelajar tak boleh dashboard");
M.setWaktu(t0 + 10 * 60000 + 1000 + 9 * 3600000);
ok(api("GET", "/auth/me", { token: tA }).status === 401, "token kedaluwarsa 8 jam");
M.setWaktu(t0 + 11 * 60000);
ok(api("POST", `/misi/${m0.id}/selesai`, { token: tAdmin, body: { langkah: m0.jumlahLangkah } }).status === 403, "admin bukan pelajar: tak bisa menyelesaikan misi");

// --- selesaikan misi ---
r = api("POST", `/misi/${m0.id}/selesai`, { token: tAul, body: { langkah: 1 } });
ok(r.status === 400, "langkah belum lengkap ditolak", r);
r = api("POST", `/misi/${m0.id}/selesai`, { token: tAul, body: { langkah: m0.jumlahLangkah, refleksi: "<img src=x onerror=alert(1)>Seru, <b>banyak</b> yang tidak bisa difokus" }, berkas: berkasPng });
ok(r.ok && r.status === 201 && r.data.totalPoin === m0.poin && r.data.stempel.refleksi === "Seru, banyak yang tidak bisa difokus", "selesai + refleksi bersih", r);
ok(/^\/berkas\/[\w-]+$/.test(r.data.stempel.buktiUrl), "bukti -> /berkas/<id>");
const bukti = r.data.stempel.buktiUrl;
ok(api("POST", `/misi/${m0.id}/selesai`, { token: tAul, body: { langkah: m0.jumlahLangkah } }).status === 409, "tak bisa dua kali");
const palsu = { field: "bukti", nama: "a.png", mime: "image/png", base64: Buffer.from("<?php echo 1; ?> bukan gambar sungguhan").toString("base64") };
ok(api("POST", `/misi/${misi[1].id}/selesai`, { token: tAul, body: { langkah: misi[1].jumlahLangkah }, berkas: palsu }).status === 400, "bukti palsu ditolak (magic bytes)");
ok(api("POST", `/misi/${misi[1].id}/selesai`, { token: tAul, body: { langkah: misi[1].jumlahLangkah, poin: 9999, userId: "orang-lain" } }).data.totalPoin === m0.poin + misi[1].poin, "poin dari server, bukan dari klien");
ok(api("GET", bukti, { token: tB }).status === 404, "RLS: bukti Aulia tak bisa dibuka Budi");
ok(api("GET", bukti, { token: tAul }).ok && api("GET", bukti, { token: tAdmin }).ok, "pemilik dan admin bisa buka bukti");
ok(api("GET", bukti).status === 401, "tanpa login tak bisa buka bukti");

// --- paspor + RLS ---
r = api("GET", "/paspor", { token: tAul });
ok(r.ok && r.data.stempel.length === 2 && r.data.totalPoin === m0.poin + misi[1].poin, "paspor Aulia", r.data && r.data.totalPoin);
ok(r.data.progres.length === 3 && r.data.progres.every(p => p.total === 4), "progres 3 kategori", r.data.progres);
ok(r.data.level.indeks >= 0 && "berikut" in r.data.level, "level");
r = api("GET", "/paspor", { token: tB });
ok(r.data.stempel.length === 0 && r.data.totalPoin === 0, "RLS: Budi tak melihat stempel Aulia");
ok(api("GET", "/paspor", { token: tAdmin }).status === 403, "paspor khusus pelajar");
ok(api("GET", "/misi/" + m0.id).data.selesai === 1, "popularitas misi");

// --- tim ---
ok(api("POST", "/tim", { token: tAul, body: { nama: "A" } }).status === 400, "nama tim min 3 huruf");
r = api("POST", "/tim", { token: tAul, body: { nama: "Garuda <i>Coders</i>", deskripsi: "Tim <script>x()</script>lintas sekolah" } });
ok(r.status === 201 && r.data.nama === "Garuda Coders" && r.data.deskripsi === "Tim lintas sekolah", "buat tim, teks bersih", r);
const timId = r.data.id;
ok(api("POST", "/tim", { token: tAul, body: { nama: "Lain" } }).status === 409, "sudah punya tim");
ok(api("POST", "/tim", { token: tB, body: { nama: "garuda coders" } }).status === 409, "nama tim kembar (tak peka huruf besar)");
r = api("GET", "/tim");
ok(r.ok && r.data.length === 1 && r.data[0].anggota === 1 && r.data[0].poin === m0.poin + misi[1].poin && r.data[0].peringkat === 1, "papan tim publik", r);
ok(!JSON.stringify(r.data).includes("aulia@x.id") && !JSON.stringify(r.data).includes("pembuatId"), "papan tim tak membocorkan data pribadi");
ok(api("POST", `/tim/${timId}/gabung`, { token: tB }).ok, "Budi bergabung");
r = api("GET", "/tim/" + timId, { token: tB });
ok(r.data.anggota === 2 && r.data.sekolah === 2 && r.data.daftarAnggota[0].nama === "Aulia R.", "detail tim: nama singkat, 2 sekolah berbeda", r.data);
ok(api("GET", "/tim/" + timId).status === 401, "detail tim butuh login");
ok(api("POST", `/tim/${timId}/gabung`, { token: tB }).status === 409, "sudah di tim");
// penuh
for (let i = 0; i < 6; i++) { const x = reg("Anggota " + i, `a${i}@x.id`); api("POST", `/tim/${timId}/gabung`, { token: x.token }); }
const tOver = reg("Kelebihan", "over@x.id").token;
ok(api("POST", `/tim/${timId}/gabung`, { token: tOver }).status === 409, "tim penuh (maks 8)");
ok(api("POST", "/tim/keluar", { token: tOver }).status === 409, "keluar tanpa tim 409");
ok(api("POST", "/tim/keluar", { token: tB }).status === 204, "keluar tim");
ok(api("GET", "/tim").data[0].anggota === 7, "anggota berkurang");

// --- profil ---
r = api("PATCH", "/profil", { token: tAul, body: { passwordLama: "salah", passwordBaru: "SandiBaru123" } });
ok(r.status === 400, "sandi lama salah", r);
r = api("PATCH", "/profil", { token: tAul, body: { passwordLama: "rahasia123", passwordBaru: "SandiBaru123", bahasa: "en", nama: "Aulia R", role: "ADMIN", email: "hack@x.id" } });
ok(r.ok && r.token && r.data.role === "PELAJAR" && r.data.bahasa === "en" && r.data.email === "aulia@x.id", "profil: token baru, role/email tak berubah", r);
ok(api("GET", "/auth/me", { token: tAul }).status === 401, "token lama mati setelah ganti sandi");
ok(api("GET", "/auth/me", { token: r.token }).ok, "token baru hidup");

// --- RLS lapisan data ---
ctx.dbReset();
let err = null; try { ctx.dbSemua("Pengguna"); } catch (e) { err = e; }
ok(err && err.status === 401, "lapisan data tanpa sesi ditolak");
ctx._DB.sesi = { uid: "x", role: "PELAJAR" };
ok(ctx.dbSemua("PercobaanLogin").length === 0 && ctx.dbSemua("Pengguna").length === 0 && ctx.dbSemua("Stempel").length === 0, "pelajar tak melihat tabel lain");
err = null; try { ctx.denganKunci(() => ctx.dbTambah("Misi", { judulId: "x" })); } catch (e) { err = e; }
ok(err && err.status === 403, "RLS tulis: pelajar tak bisa menambah misi");
err = null; try { ctx.denganKunci(() => ctx.dbTambah("Stempel", { userId: "orang-lain", misiId: "m", poin: 999 })); } catch (e) { err = e; }
ok(err && err.status === 403, "RLS tulis: tak bisa membuat stempel atas nama orang lain");
ctx.dbReset();

// --- injeksi rumus ---
r = api("POST", "/tim", { token: tOver, body: { nama: "=HYPERLINK(\"http://x\")" } });
ok(r.status === 201 && r.data.nama.startsWith("=HYPERLINK"), "nama tim berawalan = diterima sebagai teks");
ok(Object.values(ss.sheets.Tim.rows).some(x => x[1] === "'=HYPERLINK(\"http://x\")"), "disimpan dengan penanda teks, bukan rumus");
ok(api("GET", "/tim").data.some(t => t.nama.startsWith("=HYPERLINK")), "kembali utuh saat dibaca");

// --- dashboard pengurus ---
ctx.isiDataDemo();
r = api("GET", "/admin/statistik", { token: tAdmin });
const s = r.data;
ok(r.ok && s.totalPelajar >= 15 && s.totalStempel > 20 && s.misiAktif === 12, "statistik dasar", s && { p: s.totalPelajar, st: s.totalStempel });
ok(s.harian.length === 14 && s.populer.length === 5 && s.perKategori.length === 3 && s.timBerkembang.length > 0 && s.perNegara.length > 0, "statistik: harian, populer, kategori, tim, negara");
ok(s.aktif7Hari > 0 && s.pelajarAktif.length > 0, "pelajar aktif");
ok(api("GET", "/tim").data.length >= 4, "papan tim berisi tim demo");
ctx.hapusDataDemo();
ok(!Object.values(ss.sheets.Pengguna.rows).some(x => String(x[2]).includes("@demo.yen.id")), "hapusDataDemo membersihkan akun demo");
ok(api("GET", "/admin/statistik", { token: tAdmin }).data.totalPelajar < s.totalPelajar, "statistik turun setelah demo dihapus");

// --- util ---
ok(ctx.bersihkanTeks("a\u202Eb\u0000c") === "abc", "bidi/kontrol dibuang");
ok(ctx.bersihkanTeks("＜script＞alert(1)＜/script＞hai") === "hai", "'<' lebar penuh");
ok(!/javascript:/i.test(ctx.bersihkanTeks("klik javascript:alert(1)")), "javascript: dinetralkan");

console.log(`\nLulus ${lulus}, gagal ${gagal}`);
process.exit(gagal ? 1 : 0);
