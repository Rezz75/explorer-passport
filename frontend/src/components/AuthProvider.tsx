"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { KodeBahasa, Pengguna } from "@/lib/types";

export interface DataDaftar {
  nama: string;
  email: string;
  password: string;
  sekolah: string;
  kota?: string;
  negara: string;
  bahasa: KodeBahasa;
}

interface NilaiAuth {
  user: Pengguna | null;
  memuat: boolean;
  login: (email: string, password: string) => Promise<Pengguna>;
  daftar: (d: DataDaftar) => Promise<Pengguna>;
  keluar: () => Promise<void>;
  perbarui: (p: Pengguna) => void;
  gantiBahasa: (b: KodeBahasa) => void;
}

const Konteks = createContext<NilaiAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { setBahasa, adaPilihan } = useI18n();
  const [user, setUser] = useState<Pengguna | null>(null);
  const [memuat, setMemuat] = useState(true);

  // cek sesi yang masih berlaku (cookie httpOnly) saat aplikasi dibuka
  useEffect(() => {
    api<Pengguna>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setMemuat(false));
  }, []);

  // bila perangkat ini belum punya pilihan bahasa, ikuti bahasa di profil
  useEffect(() => {
    if (user && !adaPilihan) setBahasa(user.bahasa, false);
  }, [user, adaPilihan, setBahasa]);

  const login = useCallback(async (email: string, password: string) => {
    const h = await api<{ user: Pengguna }>("/auth/login", { body: { email, password } });
    setUser(h.user);
    return h.user;
  }, []);

  const daftar = useCallback(async (d: DataDaftar) => {
    const h = await api<{ user: Pengguna }>("/auth/register", { body: d });
    setUser(h.user);
    return h.user;
  }, []);

  const keluar = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    router.replace("/masuk?keluar=1");
  }, [router]);

  const gantiBahasa = useCallback(
    (b: KodeBahasa) => {
      setBahasa(b);
      if (user) api<Pengguna>("/profil", { method: "PATCH", body: { bahasa: b } }).then(setUser).catch(() => undefined);
    },
    [setBahasa, user]
  );

  const nilai = useMemo(() => ({ user, memuat, login, daftar, keluar, perbarui: setUser, gantiBahasa }), [user, memuat, login, daftar, keluar, gantiBahasa]);
  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useAuth(): NilaiAuth {
  const n = useContext(Konteks);
  if (!n) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return n;
}
