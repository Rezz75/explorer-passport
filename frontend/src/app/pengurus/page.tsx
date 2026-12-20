"use client";

import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, XAxis, YAxis } from "recharts";
import AngkaHitung from "@/components/motion/AngkaHitung";
import Kartu from "@/components/motion/Kartu";
import StatusMuat from "@/components/StatusMuat";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useApi } from "@/hooks/useApi";
import { useWajibMasuk } from "@/hooks/useWajibMasuk";
import { angka, pilih, tanggalPendek } from "@/lib/format";
import { WARNA } from "@/lib/kategori";
import { useI18n } from "@/lib/i18n";
import type { Statistik } from "@/lib/types";

const kegiatan = {
  stempel: { label: "Stamps", color: "#2446d6" },
  pelajarBaru: { label: "New students", color: "#c8421a" },
} satisfies ChartConfig;
const kategoriKonfig = {
  stempel: { label: "Stamps", color: "#0b1f3a" },
} satisfies ChartConfig;
const negaraKonfig = { jumlah: { label: "Students", color: "#0a7d6e" } } satisfies ChartConfig;

function Panel({ judul, id, children, className = "" }: { judul: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`rounded-xl border border-[var(--garis)] bg-white p-6 ${className}`}>
      <h2 id={id} className="text-xl">{judul}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Pengurus() {
  const { t, bahasa } = useI18n();
  const { siap } = useWajibMasuk("ADMIN");
  const s = useApi<Statistik>(siap ? "/admin/statistik" : null);

  if (!siap || !s.data) {
    return (
      <div className="wadah py-14">
        <StatusMuat loading={true} error={s.error} onUlang={s.muatUlang} />
      </div>
    );
  }
  const d = s.data;
  const kosong = d.totalStempel === 0;
  const kartu: { label: string; nilai: number }[] = [
    { label: t("admin.pelajar"), nilai: d.totalPelajar },
    { label: t("admin.aktif"), nilai: d.aktif7Hari },
    { label: t("admin.stempelTotal"), nilai: d.totalStempel },
    { label: t("admin.rata"), nilai: d.rataPoin },
  ];
  const harian = d.harian.map((x) => ({ ...x, label: tanggalPendek(x.tanggal + "T12:00:00Z", bahasa) }));
  const kat = d.perKategori.map((x) => ({ ...x, nama: t(`kat.${x.kategori}`) }));

  return (
    <div className="wadah py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">{t("admin.judul")}</h1>
      <p className="teks-redup mt-2">{t("admin.sub")}</p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((k, i) => (
          <li key={k.label}>
            <Kartu indeks={i} className="h-full">
              <div className="h-full rounded-xl bg-samudra p-5 text-white">
                <p className="font-judul text-5xl font-extrabold text-emas"><AngkaHitung nilai={String(k.nilai)} /></p>
                <p className="mt-1 text-sm font-semibold text-white/80">{k.label}</p>
              </div>
            </Kartu>
          </li>
        ))}
      </ul>

      {kosong && <p className="mt-6 rounded-lg border-2 border-dashed border-[var(--garis)] p-4 font-semibold">{t("admin.kosong")}</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Panel id="h-harian" judul={t("admin.harian")} className="lg:col-span-2">
          <ChartContainer config={kegiatan} className="aspect-auto h-72 w-full" role="img" aria-label={t("admin.harian")}>
            <ComposedChart data={harian} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval={1} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="stempel" name={t("admin.stempelHarian")} fill="var(--color-stempel)" radius={[4, 4, 0, 0]} animationDuration={800} />
              <Line type="monotone" dataKey="pelajarBaru" name={t("admin.pelajarBaru")} stroke="var(--color-pelajarBaru)" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={800} />
            </ComposedChart>
          </ChartContainer>
        </Panel>

        <Panel id="h-kat" judul={t("admin.kategori")}>
          <ChartContainer config={kategoriKonfig} className="aspect-auto h-72 w-full" role="img" aria-label={t("admin.kategori")}>
            <BarChart data={kat} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="nama" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="stempel" radius={[6, 6, 0, 0]} animationDuration={800}>
                {kat.map((x) => (
                  <Cell key={x.kategori} fill={WARNA[x.kategori].tinta} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel id="h-pop" judul={t("admin.populer")}>
          <ol className="space-y-3">
            {d.populer.map((m, i) => (
              <li key={m.id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-judul font-extrabold text-white" style={{ background: WARNA[m.kategori].tinta }}>{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{pilih(m, "judul", bahasa)}</span>
                <span className="font-judul font-bold">{m.selesai}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel id="h-tim" judul={t("admin.timNaik")}>
          {d.timBerkembang.length === 0 ? (
            <p className="teks-redup">{t("tim.kosong")}</p>
          ) : (
            <ol className="space-y-3">
              {d.timBerkembang.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{x.nama}</span>
                    <span className="teks-redup text-xs">{x.anggota} {t("umum.anggota")}, {x.sekolah} {t("umum.sekolah")}</span>
                  </span>
                  <span className="font-judul font-bold text-lang">+{x.poinMinggu}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel id="h-neg" judul={t("admin.negara")}>
          <ChartContainer config={negaraKonfig} className="aspect-auto h-60 w-full" role="img" aria-label={t("admin.negara")}>
            <BarChart data={d.perNegara} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis type="category" dataKey="negara" tickLine={false} axisLine={false} width={84} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="jumlah" fill="var(--color-jumlah)" radius={4} animationDuration={800} />
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel id="h-aktif" judul={t("admin.aktifTabel")} className="lg:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-[0.95rem]">
              <thead>
                <tr className="border-b-2 border-[var(--garis)] text-sm text-redup">
                  <th scope="col" className="py-2 pr-4">{t("admin.kolomNama")}</th>
                  <th scope="col" className="py-2 pr-4">{t("admin.kolomSekolah")}</th>
                  <th scope="col" className="py-2 pr-4 text-right">{t("admin.kolomPoin")}</th>
                  <th scope="col" className="py-2 text-right">{t("admin.kolomTerakhir")}</th>
                </tr>
              </thead>
              <tbody>
                {d.pelajarAktif.map((p, i) => (
                  <tr key={i} className="border-b border-[var(--garis)] last:border-0">
                    <td className="py-2.5 pr-4 font-semibold">{p.nama}</td>
                    <td className="py-2.5 pr-4">{p.sekolah}, {p.negara}</td>
                    <td className="py-2.5 pr-4 text-right font-judul font-bold">{angka(p.poin, bahasa)}</td>
                    <td className="py-2.5 text-right text-redup">{tanggalPendek(p.terakhir, bahasa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
