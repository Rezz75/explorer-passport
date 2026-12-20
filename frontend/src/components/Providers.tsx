"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "./AuthProvider";
import LenisProvider from "./motion/LenisProvider";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <AuthProvider>
          <LenisProvider>{children}</LenisProvider>
        </AuthProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
