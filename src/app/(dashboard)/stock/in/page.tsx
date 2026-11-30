"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Form Tambah Stok sekarang popup di Dashboard Stok. */
export default function StockInPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/stock");
  }, [router]);

  return (
    <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
      Mengalihkan ke Dashboard Stok…
    </div>
  );
}
