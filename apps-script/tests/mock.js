const crypto = require("crypto"), fs = require("fs"), vm = require("vm"), path = require("path");
const DIR = process.argv[2] || path.join(__dirname, "..");

function bufKeBytes(b) { return Array.from(b).map(x => (x > 127 ? x - 256 : x)); }
function keBuf(v) { return typeof v === "string" ? Buffer.from(v, "utf8") : Buffer.from(v.map(x => x & 0xff)); }

class Sheet {
  constructor(n) { this.n = n; this.rows = []; this.max = 1000; this.fmt = false; }
  getLastRow() { let l = 0; this.rows.forEach((r, i) => { if (r && r.some(c => c !== "" && c != null)) l = i + 1; }); return l; }
  getMaxRows() { return this.max; }
  insertRowsAfter(a, n) { this.max += n; }
  getRange(r, c, nr, nc) {
    const s = this;
    return {
      getValues() { const o = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push(((s.rows[r - 1 + i] || [])[c - 1 + j]) ?? ""); o.push(row); } return o; },
      setValues(v) {
        for (let i = 0; i < nr; i++) { if (r - 1 + i >= s.max) throw new Error("di luar batas sheet"); s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; for (let j = 0; j < nc; j++) { let x = v[i][j]; if (typeof x === "string" && x.startsWith("'")) x = x.slice(0) ; s.rows[r - 1 + i][c - 1 + j] = x; } }
        return this;
      },
      setFontWeight() { return this; }, setNumberFormat() { return this; },
    };
  }
  deleteRow(r) { this.rows.splice(r - 1, 1); }
  setFrozenRows() {}
}
const store = {};
const ss = { sheets: {}, getSheetByName(n) { return this.sheets[n] || null; }, insertSheet(n) { return (this.sheets[n] = new Sheet(n)); }, getSheets() { return Object.values(this.sheets); }, deleteSheet() {}, getId() { return "ss1"; }, getUrl() { return "http://ss"; } };
const props = {};
const drive = { files: {} };
const mails = [], fetches = [];
let waktu = Date.now();

const ctx = {
  console: { log() {}, error() {} },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    computeHmacSha256Signature: (v, k) => bufKeBytes(crypto.createHmac("sha256", keBuf(k)).update(keBuf(v)).digest()),
    computeDigest: (a, t) => bufKeBytes(crypto.createHash("sha256").update(keBuf(t)).digest()),
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    base64EncodeWebSafe: v => keBuf(v).toString("base64url") + "",
    base64DecodeWebSafe: s => bufKeBytes(Buffer.from(s, "base64url")),
    base64Decode: s => { if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error("bad"); return bufKeBytes(Buffer.from(s, "base64")); },
    base64Encode: v => keBuf(v).toString("base64"),
    newBlob: (b, mime, nama) => ({ b, mime, nama, getDataAsString: () => keBuf(b).toString("utf8"), getBytes: () => b }),
  },
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => (props[k] = v), deleteProperty: k => delete props[k] }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  DriveApp: {
    Access: { PRIVATE: 1 }, Permission: { NONE: 1 },
    createFolder: () => ({ getId: () => "folder1", setSharing() {} }),
    getFolderById: () => ({ createFile: blob => { const id = "d" + Object.keys(drive.files).length; drive.files[id] = blob; return { getId: () => id }; } }),
    getFileById: id => ({ getBlob: () => ({ getBytes: () => drive.files[id].b }), setTrashed: () => { drive.files[id].sampah = true; } }),
  },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; }, getContent() { return t; } }) },
  MailApp: { sendEmail: (...a) => mails.push(a) },
  UrlFetchApp: { fetchAll: r => { fetches.push(...r); return []; } },
};
ctx.global = ctx;
vm.createContext(ctx);
const urut = ["Konfig", "Util", "Db", "Rls", "Keamanan", "Berkas", "Auth", "DataMisi", "Misi", "Tim", "Admin", "Demo", "Main", "Setup"];
for (const f of urut) vm.runInContext(fs.readFileSync(path.join(DIR, f + ".gs"), "utf8"), ctx, { filename: f + ".gs" });
// "class Galat" dan "var" top-level: class tidak jadi properti global, ambil lewat evaluasi
ctx.Galat = vm.runInContext("Galat", ctx);
module.exports = { ctx, props, ss, drive, mails, fetches, run: s => vm.runInContext(s, ctx), setWaktu: t => { waktu = t; vm.runInContext("_jam.sekarang = function(){return " + t + "}", ctx); } };
