"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/components/AuthProvider";
import StatusMuat from "@/components/StatusMuat";
import { useApi } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { angka } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Pengguna, Tim, TimDetail } from "@/lib/types";

const MAKS_TIM = 8;

function Anggota({ id }: { id: string }) {
  const { t, bahasa } = useI18n();
  const d = useApi<TimDetail>(`/tim/${id}`);
  if (!d.data) return <StatusMuat loading={d.loading} error={d.error} />;
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-label={t("tim.anggotaJudul")}>
      {d.data.daftarAnggota.map((a, i) => (
        <li key={i} className="flex items-center justify-between rounded-lg bg-[var(--tipis)] px-3 py-2 text-sm">
          <span>
            <span className="font-bold">{a.nama}</span>
            <span className="teks-redup block text-xs">{a.sekolah}, {a.negara}</span>
          </span>
          <span className="font-judul font-bold">{angka(a.poin, bahasa)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PapanTim() {
  const { t, bahasa } = useI18n();
  const { user, perbarui } = useAuth();
  const tim = useApi<Tim[]>("/tim", "tim");
  const [nama, setNama] = useState("");
  const [desk, setDesk] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [buka, setBuka] = useState<string | null>(null);

  const pelajar = user?.role === "PELAJAR";

  async function segarkan() {
    const u = await api<Pengguna>("/auth/me").catch(() => null);
    if (u) perbarui(u);
    tim.muatUlang();
  }

  async function aksi(fn: () => Promise<unknown>) {
    setSibuk(true);
    setGalat(null);
    try {
      await fn();
      await segarkan();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : t("umum.gagal"));
    } finally {
      setSibuk(false);
    }
  }

  const buat = (e: React.FormEvent) => {
    e.preventDefault();
    void aksi(async () => {
      await api("/tim", { body: { nama, ...(desk.trim() ? { deskripsi: desk } : {}) } });
      setNama("");
      setDesk("");
    });
  };

  const daftar = tim.data ?? [];

  return (
    <div className="wadah py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">{t("tim.judul")}</h1>
      <p className="teks-redup mt-2 max-w-2xl">{t("tim.sub")}</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_21rem]">
        <section aria-labelledby="h-rank">
          <h2 id="h-rank" className="sr-only">{t("tim.peringkat")}</h2>
          <StatusMuat loading={tim.loading && !tim.data} error={tim.data ? null : tim.error} onUlang={tim.muatUlang} />
          {tim.data && daftar.length === 0 && <p className="rounded-xl border-2 border-dashed border-[var(--garis)] p-8 text-center font-semibold">{t("tim.kosong")}</p>}
          <ol className="space-y-3">
            {daftar.map((x, i) => {
              const milikku = user?.timId === x.id;
              const terbuka = buka === x.id;
              return (
                <motion.li
                  key={x.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.35 }}
                  whileHover={{ x: 4 }}
                  className={`rounded-xl border-2 bg-white p-4 sm:p-5 ${milikku ? "border-emas" : "border-[var(--garis)]"}`}
                >
                  <div className="flex items-center gap-4">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-judul text-xl font-extrabold ${i === 0 ? "bg-emas text-samudra" : "bg-samudra text-white"}`}>{x.peringkat}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-lg">
                        {x.nama}
                        {milikku && <span className="lencana ml-2 bg-emas text-samudra">{t("tim.milikmu")}</span>}
                      </h3>
                      <p className="teks-redup text-sm">
                        {x.anggota} {t("umum.anggota")} · {x.sekolah} {t("umum.sekolah")} · +{x.poinMinggu} {t("tim.mingguIni")}
                      </p>
                    </div>
                    <p className="font-judul text-2xl font-extrabold">
                      {angka(x.poin, bahasa)}
                      <span className="ml-1 text-xs font-bold text-redup">{t("umum.poin")}</span>
                    </p>
                  </div>
                  {x.deskripsi && <p className="teks-redup mt-2 text-[0.95rem]">{x.deskripsi}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {user && (
                      <button type="button" className="tombol tombol-garis !min-h-[2.25rem] !px-4 !py-1 text-sm" aria-expanded={terbuka} onClick={() => setBuka(terbuka ? null : x.id)}>
                        {terbuka ? t("tim.tutup") : t("tim.lihat")}
                      </button>
                    )}
                    {pelajar && !user?.timId && (
                      <button type="button" className="tombol tombol-utama !min-h-[2.25rem] !px-4 !py-1 text-sm" disabled={sibuk || x.anggota >= MAKS_TIM} onClick={() => aksi(() => api(`/tim/${x.id}/gabung`, { method: "POST" }))}>
                        {x.anggota >= MAKS_TIM ? t("tim.penuh") : t("tim.gabung")}
                      </button>
                    )}
                    {milikku && (
                      <button
                        type="button"
                        className="tombol !min-h-[2.25rem] !px-4 !py-1 text-sm text-lead underline"
                        disabled={sibuk}
                        onClick={() => window.confirm(t("tim.keluarKonfirm")) && aksi(() => api("/tim/keluar", { method: "POST" }))}
                      >
                        {t("tim.keluar")}
                      </button>
                    )}
                  </div>
                  <AnimatePresence initial={false}>
                    {terbuka && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <Anggota id={x.id} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </ol>
          {galat && <p role="alert" className="mt-4 rounded-md bg-lead-muda p-3 font-semibold text-lead">{galat}</p>}
        </section>

        <aside>
          <section aria-labelledby="h-buat" className="rounded-xl bg-samudra p-6 text-white di-samudra lg:sticky lg:top-24">
            <h2 id="h-buat" className="text-xl">{t("tim.buat")}</h2>
            {!user ? (
              <>
                <p className="mt-2 text-white/85">{t("tim.masukDulu")}</p>
                <Link href="/masuk?lanjut=%2Ftim" className="tombol tombol-emas mt-4 w-full">{t("nav.masuk")}</Link>
              </>
            ) : !pelajar ? null : user.timId ? (
              <p className="mt-2 text-white/85">{t("tim.sudahPunya")}</p>
            ) : (
              <form onSubmit={buat} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="nt" className="label">{t("tim.namaTim")}</label>
                  <input id="nt" className="input !text-tinta" value={nama} onChange={(e) => setNama(e.target.value)} minLength={3} maxLength={40} required />
                </div>
                <div>
                  <label htmlFor="dt" className="label">{t("tim.deskripsi")}</label>
                  <textarea id="dt" className="input min-h-[5rem] !text-tinta" value={desk} onChange={(e) => setDesk(e.target.value)} maxLength={200} />
                </div>
                <button type="submit" className="tombol tombol-emas w-full" disabled={sibuk || nama.trim().length < 3}>{t("tim.buatTombol")}</button>
              </form>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
