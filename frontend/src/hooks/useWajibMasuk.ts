"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

// Arahkan tamu ke halaman masuk, lalu kembali ke halaman ini setelah berhasil.
export function useWajibMasuk(role?: "PELAJAR" | "ADMIN") {
  const { user, memuat } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (memuat) return;
    if (!user) router.replace(`/masuk?lanjut=${encodeURIComponent(pathname)}`);
    else if (role && user.role !== role) router.replace(user.role === "ADMIN" ? "/pengurus" : "/paspor");
  }, [memuat, user, role, router, pathname]);

  return { user, siap: !memuat && !!user && (!role || user.role === role) };
}
