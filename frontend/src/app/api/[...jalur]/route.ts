import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { konfigBackend, MAKS_BERKAS, MAKS_JSON, NAMA_COOKIE, SESI_DETIK } from "@/lib/server/konfig";
import { terlaluBanyak } from "@/lib/server/pembatas";
import { bolehBerkas, rutePerbolehkan } from "@/lib/server/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
  Satu-satunya pintu dari browser ke backend. Urutan pemeriksaan:
  1. rute ada di daftar putih  2. asal permintaan (CSRF)  3. batas laju kasar per IP
  4. bentuk badan permintaan (ukuran, kedalaman, tipe)  5. berkas (ukuran dan tipe)
  6. baru diteruskan ke Apps Script bersama API key rahasia, token sesi dari cookie httpOnly, dan IP klien.
  Apps Script memvalidasi ulang semuanya (jangan percaya klien, termasuk proxy ini).
*/

const TIPE_BERKAS = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const TIPE_KELUAR = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf", "text/csv; charset=utf-8"]);

const galat = (status: number, message: string) =>
  NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });

// bentuk dasar: objek polos berisi nilai sederhana, tidak bersarang dalam (cegah payload aneh)
const nilaiDasar = z.union([z.string().max(5000), z.number().finite(), z.boolean(), z.null()]);
const badanSkema = z.record(z.string().max(60), nilaiDasar);
const kueriSkema = z.record(z.string().max(60), z.string().max(200));

function ipKlien(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  return (xff ? xff.split(",")[0] : req.headers.get("x-real-ip") ?? "").trim().slice(0, 64);
}

function asalSama(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function tangani(req: NextRequest, { params }: { params: { jalur: string[] } }) {
  const metode = req.method.toUpperCase();
  const jalur = "/" + params.jalur.map((s) => s).join("/");
  if (!rutePerbolehkan(metode, jalur)) return galat(404, "Endpoint tidak ditemukan");

  const mengubah = metode !== "GET";
  if (mengubah && !asalSama(req)) return galat(403, "Permintaan ditolak");

  const ip = ipKlien(req);
  if (terlaluBanyak(`u:${ip}`, 300, 60_000)) return galat(429, "Terlalu banyak permintaan. Coba lagi sebentar lagi.");
  if (jalur === "/auth/login" && terlaluBanyak(`l:${ip}`, 30, 60_000)) return galat(429, "Terlalu banyak percobaan masuk. Coba lagi sebentar lagi.");
  if (jalur === "/auth/register" && terlaluBanyak(`d:${ip}`, 10, 600_000)) return galat(429, "Terlalu banyak pendaftaran. Coba lagi nanti.");

  // ---- kueri ----
  const kueriMentah: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    kueriMentah[k] = v;
  });
  const kueri = kueriSkema.safeParse(kueriMentah);
  if (!kueri.success || Object.keys(kueriMentah).length > 10) return galat(400, "Parameter tidak valid");

  // ---- badan & berkas ----
  let body: Record<string, string | number | boolean | null> = {};
  let berkas: { field: string; nama: string; mime: string; base64: string } | null = null;

  if (mengubah && metode !== "DELETE") {
    const tipe = (req.headers.get("content-type") ?? "").toLowerCase();
    try {
      if (tipe.startsWith("multipart/form-data")) {
        if (!bolehBerkas(jalur)) return galat(415, "Jenis permintaan tidak didukung");
        const fd = await req.formData();
        const biasa: Record<string, string> = {};
        let jumlahBerkas = 0;
        for (const [k, v] of Array.from(fd.entries())) {
          if (typeof v === "string") {
            biasa[k] = v;
            continue;
          }
          jumlahBerkas += 1;
          if (jumlahBerkas > 1) return galat(400, "Hanya satu berkas per permintaan");
          if (v.size === 0) continue;
          if (v.size > MAKS_BERKAS) return galat(413, "Ukuran berkas maksimal 5 MB");
          if (!TIPE_BERKAS.has(v.type)) return galat(400, "Berkas harus berupa gambar (JPG, PNG, WEBP) atau PDF");
          berkas = { field: k, nama: "unggahan", mime: v.type, base64: Buffer.from(await v.arrayBuffer()).toString("base64") };
        }
        const cek = badanSkema.safeParse(biasa);
        if (!cek.success) return galat(400, "Data tidak valid");
        body = cek.data;
      } else if (tipe.startsWith("application/json")) {
        const teks = await req.text();
        if (teks.length > MAKS_JSON) return galat(413, "Permintaan terlalu besar");
        const cek = badanSkema.safeParse(teks ? JSON.parse(teks) : {});
        if (!cek.success) return galat(400, "Data tidak valid");
        body = cek.data;
      } else if (tipe !== "" && jalur !== "/auth/logout" && jalur !== "/notifikasi/baca") {
        return galat(415, "Jenis permintaan tidak didukung");
      }
    } catch {
      return galat(400, "Data tidak valid");
    }
  }

  // ---- teruskan ke Apps Script ----
  let cfg;
  try {
    cfg = konfigBackend();
  } catch (e) {
    console.error("[proxy] konfigurasi backend:", e instanceof Error ? e.message : e);
    return galat(500, "Server belum dikonfigurasi");
  }

  let hasil: { ok?: boolean; status?: number; data?: unknown; pesan?: string; token?: string };
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(28_000),
      body: JSON.stringify({
        kunci: cfg.kunci,
        metode,
        jalur,
        query: kueri.data,
        body,
        berkas,
        token: req.cookies.get(NAMA_COOKIE)?.value ?? null,
        ip,
      }),
    });
    hasil = await res.json();
  } catch (e) {
    console.error("[proxy] gagal menghubungi backend:", e instanceof Error ? e.message : e);
    return galat(502, "Server data tidak dapat dihubungi. Coba lagi sebentar lagi.");
  }

  const status = typeof hasil.status === "number" ? hasil.status : 500;
  if (!hasil.ok) {
    // 5xx dari backend tidak membawa detail ke browser
    const pesan = status >= 500 ? "Terjadi kesalahan pada server" : hasil.pesan ?? "Permintaan ditolak";
    const r = galat(status >= 400 && status < 600 ? status : 500, pesan);
    if (status === 401) r.cookies.delete(NAMA_COOKIE);
    return r;
  }

  // unduhan atau tampilan berkas
  const data = hasil.data as { __berkas?: { mime: string; nama: string; base64?: string; teks?: string } } | null;
  if (data && typeof data === "object" && data.__berkas) {
    const b = data.__berkas;
    if (!TIPE_KELUAR.has(b.mime)) return galat(500, "Terjadi kesalahan pada server");
    const isi = b.teks !== undefined ? Buffer.from(b.teks, "utf8") : Buffer.from(b.base64 ?? "", "base64");
    const unduhan = b.mime.startsWith("text/");
    return new NextResponse(new Uint8Array(isi), {
      status: 200,
      headers: {
        "Content-Type": b.mime,
        "Content-Disposition": `${unduhan ? "attachment" : "inline"}; filename="${b.nama.replace(/[^A-Za-z0-9._-]/g, "_")}"`,
        "X-Content-Type-Options": "nosniff",
        // berkas pengguna tidak boleh menjalankan skrip walau dibuka langsung
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const respons = status === 204 ? new NextResponse(null, { status: 204 }) : NextResponse.json(hasil.data ?? null, { status });
  respons.headers.set("Cache-Control", "no-store");

  // token sesi tidak pernah dikirim ke JavaScript; hanya lewat cookie httpOnly
  if (typeof hasil.token === "string" && hasil.token) {
    respons.cookies.set(NAMA_COOKIE, hasil.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESI_DETIK,
    });
  }
  if (jalur === "/auth/logout") respons.cookies.delete(NAMA_COOKIE);
  return respons;
}

export { tangani as GET, tangani as POST, tangani as PATCH, tangani as DELETE };
