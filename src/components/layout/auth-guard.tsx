"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSessionStore } from "@/stores/session-store";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const user = useSessionStore((s) => s.user);
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  const hasHydrated = useSessionStore((s) => s.hasHydrated);
  const logout = useSessionStore((s) => s.logout);

  const sessionOk =
    isAuthenticated &&
    Boolean(user?.id && user.token && user.id !== "user-1");

  useEffect(() => {
    if (!hasHydrated) return;

    // Sesi mock/lama tanpa token API → hapus dan minta login ulang.
    if (isAuthenticated && !sessionOk) {
      logout();
    }

    if (sessionOk) return;

    const search = searchParams.toString();
    const target = `${pathname}${search ? `?${search}` : ""}`;
    const redirect =
      target && target !== "/login"
        ? `?redirect=${encodeURIComponent(target)}`
        : "";
    router.replace(`/login${redirect}`);
  }, [
    hasHydrated,
    isAuthenticated,
    sessionOk,
    logout,
    pathname,
    router,
    searchParams,
  ]);

  if (!hasHydrated || !sessionOk) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
