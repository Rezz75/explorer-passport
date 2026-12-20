"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import AuthSplit from "@/components/AuthSplit";
import { tujuanAman } from "@/lib/aman";
import { useI18n } from "@/lib/i18n";

function FormMasuk() {
  const { t } = useI18n();
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [kirim, setKirim] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setKirim(true);
    setGalat(null);
    try {
      const u = await login(email.trim(), sandi);
      router.replace(tujuanAman(params.get("lanjut"), u.role === "ADMIN" ? "/pengurus" : "/paspor"));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : t("umum.gagal"));
      setKirim(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl">{t("auth.masukJudul")}</h1>
      {params.get("keluar") && <p role="status" className="mt-3 rounded-md bg-lang-muda p-3 text-sm font-semibold text-lang">{t("auth.keluarInfo")}</p>}
      <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="label">{t("auth.email")}</label>
          <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={120} />
        </div>
        <div>
          <label htmlFor="sandi" className="label">{t("auth.sandi")}</label>
          <input id="sandi" type="password" autoComplete="current-password" className="input" value={sandi} onChange={(e) => setSandi(e.target.value)} required maxLength={72} />
        </div>
        {galat && <p role="alert" className="rounded-md bg-lead-muda p-3 text-sm font-semibold text-lead">{galat}</p>}
        <button type="submit" className="tombol tombol-utama w-full" disabled={kirim || !email || !sandi}>{t("auth.masukTombol")}</button>
      </form>
      <p className="mt-6 text-[0.95rem]">
        {t("auth.belumPunya")}{" "}
        <Link href="/daftar" className="font-bold underline underline-offset-4">{t("nav.daftar")}</Link>
      </p>
    </>
  );
}

export default function Masuk() {
  return (
    <AuthSplit>
      <Suspense fallback={null}>
        <FormMasuk />
      </Suspense>
    </AuthSplit>
  );
}
