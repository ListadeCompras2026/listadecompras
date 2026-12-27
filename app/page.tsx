"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { LoginPage } from "@/components/login-page";
import { MainApp } from "@/components/main-app";
import { IosPwaInstallBanner } from "@/components/ios-pwa-install-banner";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const initializeAuth = useAppStore((state) => state.initializeAuth);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const isAuthLoading = useAppStore((state) => state.isAuthLoading);

  useEffect(() => {
    const init = async () => {
      await initializeAuth();
      setMounted(true);
    };

    void init();
  }, [initializeAuth]);

  if (!mounted || isAuthLoading) {
    return (
      <>
        <IosPwaInstallBanner />
        <div className="login-shell flex min-h-dvh items-center justify-center">
          <div className="animate-pulse text-sm font-medium tracking-[0.2em] text-emerald-200 uppercase">
            Carregando...
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <IosPwaInstallBanner />
      {isAuthenticated ? <MainApp /> : <LoginPage />}
    </>
  );
}
