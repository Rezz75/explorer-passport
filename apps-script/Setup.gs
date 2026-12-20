// ===== Persiapan sekali jalan =====
// Jalankan siapkan() dari editor Apps Script (menu Run). Aman diulang.
// Sebelum menjalankan, isi Script Properties: ADMIN_EMAIL, ADMIN_NAMA, ADMIN_PASSWORD
// (ADMIN_PASSWORD dihapus otomatis setelah admin dibuat).

function siapkan() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss && prop("SPREADSHEET_ID")) ss = SpreadsheetApp.openById(prop("SPREADSHEET_ID"));
  if (!ss) throw new Error("Buat skrip ini dari menu Extensions > Apps Script di dalam Spreadsheet, atau isi SPREADSHEET_ID.");
  if (!prop("SPREADSHEET_ID")) props.setProperty("SPREADSHEET_ID", ss.getId());

  Object.keys(SKEMA).forEach(function (nama) {
    var sheet = ss.getSheetByName(nama) || ss.insertSheet(nama);
    var kolom = SKEMA[nama].map(function (s) { return s.split(":")[0]; });
    sheet.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight("bold");
    // format teks ("@") agar isi yang diawali = + - @ tidak pernah dianggap rumus
    sheet.getRange(1, 1, Math.max(sheet.getMaxRows(), 2), kolom.length).setNumberFormat("@");
    sheet.setFrozenRows(1);
  });
  var awal = ss.getSheetByName("Sheet1") || ss.getSheetByName("Sheet 1");
  if (awal && ss.getSheets().length > 1 && awal.getLastRow() === 0) ss.deleteSheet(awal);

  // rahasia dibuat acak sekali saja
  if (!prop("TOKEN_SECRET")) props.setProperty("TOKEN_SECRET", acakHeks(32));
  if (!prop("PEPPER")) props.setProperty("PEPPER", acakHeks(32));
  if (!prop("API_KEY")) {
    var k = acakHeks(24);
    props.setProperty("API_KEY", k);
    console.log("API_KEY (salin ke env Vercel APPS_SCRIPT_KEY, jangan dibagikan): " + k);
  }

  if (!prop("FOLDER_ID")) {
    var folder = DriveApp.createFolder("Explorer Passport - Berkas (PRIBADI, jangan dibagikan)");
    folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    props.setProperty("FOLDER_ID", folder.getId());
  }

  buatAdminAwal();
  var n = isiMisiAwal();
  if (n) console.log(n + " misi contoh dimasukkan.");
  console.log("Selesai. Spreadsheet: " + ss.getUrl());
}

function buatAdminAwal() {
  var email = (prop("ADMIN_EMAIL") || "").trim().toLowerCase();
  var sandi = prop("ADMIN_PASSWORD");
  if (!email || !sandi) return;
  dbReset();
  var ada = dbSistem(function () { return dbSemua("Pengguna").some(function (u) { return u.role === "ADMIN"; }); });
  if (ada) {
    PropertiesService.getScriptProperties().deleteProperty("ADMIN_PASSWORD");
    return;
  }
  if (sandi.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter.");
  dbSistem(function () {
    dbTambah("Pengguna", {
      nama: prop("ADMIN_NAMA") || "Pengurus YEN",
      email: email,
      passwordHash: hashSandi(sandi),
      role: "ADMIN",
      sekolah: "Young Explorers Network",
      negara: "Indonesia",
      bahasa: "id",
      versiSesi: 1,
    });
  });
  PropertiesService.getScriptProperties().deleteProperty("ADMIN_PASSWORD");
  console.log("Admin awal dibuat: " + email + ". Segera ganti kata sandi lewat menu Profil.");
}
