"use client";

import { useState } from "react";
import Link from "next/link";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { useAuth } from "@/components/AuthProvider";
import AngkaHitung from "@/components/motion/AngkaHitung";
import Kartu from "@/components/motion/Kartu";
import Muncul from "@/components/motion/Muncul";
import StatusMuat from "@/components/StatusMuat";
import Stempel from "@/components/misi/Stempel";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useApi } from "@/hooks/useApi";
import { useWajibMasuk } from "@/hooks/useWajibMasuk";
import { api } from "@/lib/api";
import { pilih, tanggalPanjang } from "@/lib/format";
import { KATEGORI, WARNA } from "@/lib/kategori";
import { useI18n } from "@/lib/i18n";
import type { KunciKamus } from "@/lib/kamus";
import type { KodeBahasa, Paspor, Pengguna } from "@/lib/types";

const konfig = {
  Technology: { label: "Technology", color: WARNA.Technology.tinta },
  Language: { label: "Language", color: WARNA.Language.tinta },
  Leadership: { label: "Leadership", color: WARNA.Leadership.tinta },
} satisfies ChartConfig;

function Pengaturan() {
  const { t } = useI18n();
  const { user, perbarui, gantiBahasa } = useAuth();
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);
  const [kirim, setKirim] = useState(false);
  if (!user) return null;

  async function ganti(e: React.FormEvent) {
    e.preventDefault();
    setKirim(true);
    setPesan(null);
    try {
      const u = await api<Pengguna>("/profil", { method: "PATCH", body: { passwordLama: lama, passwordBaru: baru } });
      perbarui(u);
      setLama("");
      setBaru("");
      setPesan({ ok: true, teks: t("paspor.tersimpan") });
    } catch (err) {
      setPesan({ ok: false, teks: err instanceof Error ? err.message : t("umum.gagal") });
    } finally {
      setKirim(false);
    }
  }

  return (
    <section aria-labelledby="h-atur" className="rounded-xl border border-[var(--garis)] bg-white p-6">
      <h2 id="h-atur" className="text-xl">{t("paspor.ubah")}</h2>
      <div className="mt-4">
        <label htmlFor="bhs" className="label">{t("paspor.bahasaAntarmuka")}</label>
        <select id="bhs" className="input max-w-xs" value={user.bahasa} onChange={(e) => gantiBahasa(e.target.value as KodeBahasa)}>
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>
      <form onSubmit={ganti} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
        <h3 className="text-base sm:col-span-2">{t("paspor.sandi")}</h3>
        <div>
          <label htmlFor="sl" className="label">{t("paspor.sandiLama")}</label>
          <input id="sl" type="password" autoComplete="current-password" className="input" value={lama} onChange={(e) => setLama(e.target.value)} maxLength={72} />
        </div>
        <div>
          <label htmlFor="sb" className="label">{t("paspor.sandiBaru")}</label>
          <input id="sb" type="password" autoComplete="new-password" className="input" value={baru} onChange={(e) => setBaru(e.target.value)} minLength={8} maxLength={72} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="tombol tombol-utama" disabled={kirim || lama.length === 0 || baru.length < 8}>{t("umum.simpan")}</button>
          {pesan && (
            <p role={pesan.ok ? "status" : "alert"} className={`mt-3 text-sm font-semibold ${pesan.ok ? "text-lang" : "text-lead"}`}>{pesan.teks}</p>
          )}
        </div>
      </form>
    </section>
  );
}

export default function PasporSaya() {
  const { t, bahasa } = useI18n();
  const { siap } = useWajibMasuk("PELAJAR");
  const p = useApi<Paspor>(siap ? "/paspor" : null);

  if (!siap || !p.data) {
    return (
      <div className="wadah py-14">
        <StatusMuat loading={true} error={p.error} onUlang={p.muatUlang} />
      </div>
    );
  }
  const d = p.data;
  const persenLevel = d.level.berikut ? Math.min(100, ((d.totalPoin - d.level.mulai) / (d.level.berikut - d.level.mulai)) * 100) : 100;
  const data = d.progres.map((x) => ({ kategori: x.kategori, persen: x.total ? Math.round((x.selesai / x.total) * 100) : 0, fill: `var(--color-${x.kategori})` }));

  return (
    <>
      <section className="di-samudra bg-samudra text-white">
        <div className="wadah grid gap-8 py-10 sm:py-14 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-sm font-semibold text-white/70">{t("paspor.pemegang")}</p>
            <h1 className="mt-1 text-4xl sm:text-5xl">{d.user.nama}</h1>
            <p className="mt-2 text-white/85">
              {d.user.sekolah}
              {d.user.kota ? `, ${d.user.kota}` : ""}, {d.user.negara}
            </p>
            <div className="mt-6 max-w-md">
              <div className="flex items-baseline justify-between text-sm font-semibold">
                <span>{t("paspor.level")} {t(`level.${d.level.indeks}` as KunciKamus)}</span>
                <span className="text-white/75">
                  {d.level.berikut ? `${d.level.berikut - d.totalPoin} ${t("paspor.keLevel")}` : t("paspor.levelTop")}
                </span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(persenLevel)} aria-label={t("paspor.level")}>
                <div className="h-full rounded-full bg-emas transition-[width] duration-700" style={{ width: `${persenLevel}%` }} />
              </div>
            </div>
          </div>
          <div className="md:text-right">
            <p className="text-sm font-semibold text-white/70">{t("paspor.total")}</p>
            <p className="font-judul text-6xl font-extrabold text-emas sm:text-7xl">
              <AngkaHitung nilai={String(d.totalPoin)} />
            </p>
          </div>
        </div>
      </section>

      <div className="wadah grid gap-10 py-12 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-8">
          <section aria-labelledby="h-prog" className="rounded-xl border border-[var(--garis)] bg-white p-6">
            <h2 id="h-prog" className="text-xl">{t("paspor.progres")}</h2>
            <ChartContainer config={konfig} className="mx-auto mt-2 aspect-square max-h-[15rem]">
              <RadialBarChart data={data} innerRadius="35%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={14}>
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel valueFormatter={(v) => `${v}%`} />} />
                <RadialBar dataKey="persen" background cornerRadius={8} animationDuration={900} />
              </RadialBarChart>
            </ChartContainer>
            <ul className="mt-2 space-y-2">
              {d.progres.map((x) => (
                <li key={x.kategori} className="flex items-center justify-between text-[0.95rem]">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <span className="h-3 w-3 rounded-sm" style={{ background: WARNA[x.kategori].tinta }} aria-hidden="true" />
                    {t(`kat.${x.kategori}`)}
                  </span>
                  <span className="text-redup">{x.selesai}/{x.total} · {x.poin} {t("umum.poin")}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="h-tim" className="rounded-xl border border-[var(--garis)] bg-white p-6">
            <h2 id="h-tim" className="text-xl">{t("paspor.tim")}</h2>
            {d.tim ? (
              <div className="mt-3">
                <p className="font-judul text-2xl font-bold">{d.tim.nama}</p>
                <p className="teks-redup mt-1 text-sm">
                  {t("paspor.peringkat")} #{d.tim.peringkat} · {d.tim.poin} {t("umum.poin")} · {d.tim.anggota} {t("umum.anggota")}
                </p>
              </div>
            ) : (
              <p className="teks-redup mt-3">{t("paspor.tanpaTim")}</p>
            )}
            <Link href="/tim" className="tombol tombol-garis mt-4">{t("paspor.keTim")}</Link>
          </section>
        </div>

        <div className="space-y-10">
          <section aria-labelledby="h-stempel">
            <h2 id="h-stempel" className="text-2xl">{t("paspor.stempel")} <span className="text-redup">({d.stempel.length})</span></h2>
            {d.stempel.length === 0 ? (
              <div className="mt-5 rounded-xl border-2 border-dashed border-[var(--garis)] p-8 text-center">
                <p className="font-semibold">{t("paspor.kosong")}</p>
                <Link href="/misi" className="tombol tombol-utama mt-4">{t("paspor.cariMisi")}</Link>
              </div>
            ) : (
              <Muncul>
                <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {d.stempel.map((s, i) => (
                    <li key={s.id} data-muncul>
                      <Kartu indeks={i} className="h-full">
                        <div className="flex h-full flex-col items-center rounded-xl bg-[#f7f4ea] p-5 text-center ring-1 ring-black/5" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 27px, rgba(11,31,58,0.05) 27px 28px)" }}>
                          <Stempel kategori={s.kategori} poin={s.poin} teksAtas={s.kategori.toUpperCase()} teksBawah={new Date(s.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()} benih={s.id} className="h-32 w-32" />
                          <Link href={`/misi/${s.misiId}`} className="mt-3 font-judul text-base font-bold hover:underline">{pilih(s, "judul", bahasa)}</Link>
                          <p className="teks-redup mt-0.5 text-xs">{tanggalPanjang(s.createdAt, bahasa)}</p>
                          {s.refleksi && <p className="mt-2 border-t border-dashed border-samudra/25 pt-2 text-left text-sm"><span className="font-bold">{t("paspor.catatan")}: </span>{s.refleksi}</p>}
                        </div>
                      </Kartu>
                    </li>
                  ))}
                </ul>
              </Muncul>
            )}
          </section>
          <Pengaturan />
        </div>
      </div>
    </>
  );
}
