"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import AuthSplit from "@/components/AuthSplit";
import { useI18n } from "@/lib/i18n";
import type { KodeBahasa } from "@/lib/types";

export default function Daftar() {
  const { t, bahasa, setBahasa } = useI18n();
  const { daftar } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ nama: "", email: "", password: "", sekolah: "", kota: "", negara: "Indonesia" });
  const [bahasaPilih, setBahasaPilih] = useState<KodeBahasa>(bahasa);
  const [galat, setGalat] = useState<string | null>(null);
  const [kirim, setKirim] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setKirim(true);
    setGalat(null);
    try {
      await daftar({ ...f, nama: f.nama.trim(), email: f.email.trim(), kota: f.kota.trim() || undefined, bahasa: bahasaPilih });
      setBahasa(bahasaPilih);
      router.replace("/misi");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : t("umum.gagal"));
      setKirim(false);
    }
  }

  return (
    <AuthSplit>
      <h1 className="text-3xl">{t("auth.daftarJudul")}</h1>
      <p className="teks-redup mt-2">{t("auth.daftarSub")}</p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="nama" className="label">{t("auth.nama")}</label>
          <input id="nama" autoComplete="name" className="input" value={f.nama} onChange={set("nama")} required minLength={2} maxLength={60} />
        </div>
        <div>
          <label htmlFor="email" className="label">{t("auth.email")}</label>
          <input id="email" type="email" autoComplete="email" className="input" value={f.email} onChange={set("email")} required maxLength={120} />
        </div>
        <div>
          <label htmlFor="sandi" className="label">{t("auth.sandi")}</label>
          <input id="sandi" type="password" autoComplete="new-password" className="input" value={f.password} onChange={set("password")} required minLength={8} maxLength={72} aria-describedby="bantu-sandi" />
          <p id="bantu-sandi" className="teks-redup mt-1 text-xs">{t("auth.sandiBantu")}</p>
        </div>
        <div>
          <label htmlFor="sekolah" className="label">{t("auth.sekolah")}</label>
          <input id="sekolah" autoComplete="organization" className="input" value={f.sekolah} onChange={set("sekolah")} required minLength={2} maxLength={80} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="kota" className="label">{t("auth.kota")}</label>
            <input id="kota" className="input" value={f.kota} onChange={set("kota")} maxLength={60} />
          </div>
          <div>
            <label htmlFor="negara" className="label">{t("auth.negara")}</label>
            <input id="negara" className="input" value={f.negara} onChange={set("negara")} required minLength={2} maxLength={60} />
          </div>
        </div>
        <fieldset>
          <legend className="label">{t("auth.bahasa")}</legend>
          <div className="flex gap-3">
            {(["id", "en"] as const).map((b) => (
              <label key={b} className={`flex min-h-[2.75rem] flex-1 cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-emas items-center justify-center gap-2 rounded-lg border-2 px-3 font-semibold ${bahasaPilih === b ? "border-samudra bg-samudra text-white" : "border-[var(--garis)] bg-white"}`}>
                <input type="radio" name="bahasa" value={b} checked={bahasaPilih === b} onChange={() => { setBahasaPilih(b); setBahasa(b); }} className="sr-only" />
                {b === "id" ? "Bahasa Indonesia" : "English"}
              </label>
            ))}
          </div>
        </fieldset>
        {galat && <p role="alert" className="rounded-md bg-lead-muda p-3 text-sm font-semibold text-lead">{galat}</p>}
        <button type="submit" className="tombol tombol-emas w-full" disabled={kirim}>{t("auth.daftarTombol")}</button>
      </form>
      <p className="mt-6 text-[0.95rem]">
        {t("auth.sudahPunya")}{" "}
        <Link href="/masuk" className="font-bold underline underline-offset-4">{t("nav.masuk")}</Link>
      </p>
    </AuthSplit>
  );
}
