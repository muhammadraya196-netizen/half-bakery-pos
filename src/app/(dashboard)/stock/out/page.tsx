"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StockOutForm } from "@/components/stock/stock-out-form";
import { useDamageHistory } from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate } from "@/lib/utils";
import { getPeriodRange } from "@/lib/services/sales-service";

export default function StockOutPage() {
  const router = useRouter();
  const { canManageStoreStock } = usePermissions();
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 350);
  const range = useMemo(() => getPeriodRange("thisMonth"), []);

  const { data, isLoading, refetch } = useDamageHistory({
    search: debouncedSearch || undefined,
    startDate: range.startDate,
    endDate: range.endDate,
    limit: 50,
    offset: 0,
  });

  useEffect(() => {
    const prev = document.title;
    document.title = "Stok Rusak | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const rows = data?.data ?? [];

  return (
    <>
      <Header
        title="Stok Rusak"
        description="Catat produk rusak/tidak layak jual. Mengurangi Stok Toko, bukan omzet penjualan."
      />
      <div className="space-y-6 p-6">
        {canManageStoreStock ? (
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Form Stok Rusak</CardTitle>
            </CardHeader>
            <CardContent>
              <StockOutForm
                onCancel={() => router.push("/stock/store")}
                onSuccess={() => refetch()}
              />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Kasir hanya dapat melihat riwayat. Pencatatan stok rusak dilakukan Supervisor.
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Riwayat Stok Rusak</CardTitle>
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari produk / nomor…"
              className="w-56 text-sm"
            />
          </CardHeader>
          <CardContent>
            {isLoading && (
              <p className="text-sm text-muted-foreground py-6 text-center">Memuat…</p>
            )}
            {!isLoading && rows.length === 0 && (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Belum ada pencatatan stok rusak.
              </p>
            )}
            {rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">No. Pencatatan</th>
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium text-right">Jumlah</th>
                      <th className="py-2 pr-3 font-medium">Alasan</th>
                      <th className="py-2 font-medium">Supervisor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {row.transactionNumber}
                        </td>
                        <td className="py-2.5 pr-3">{formatDate(row.createdAt)}</td>
                        <td className="py-2.5 pr-3 font-medium">{row.productName}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {row.quantity}
                        </td>
                        <td className="py-2.5 pr-3">
                          {row.reason}
                          {row.note ? (
                            <span className="block text-xs text-muted-foreground">
                              {row.note}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2.5">{row.officerName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
