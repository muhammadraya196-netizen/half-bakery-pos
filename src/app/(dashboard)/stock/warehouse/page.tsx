"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PackagePlus,
  PackageX,
  ClipboardList,
  Inbox,
  Package,
  Boxes,
  AlertTriangle,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WarehouseStockInModal } from "@/components/warehouse/warehouse-stock-in-modal";
import { WarehouseDamageModal } from "@/components/warehouse/warehouse-damage-modal";
import {
  useWarehouseOverview,
  useWarehouseStock,
} from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatDate } from "@/lib/utils";

export default function WarehouseDashboardPage() {
  const { canManageWarehouse, canViewWarehouse, canReviewWarehouseRequests } =
    usePermissions();
  const { data, isLoading, isError, error, refetch } = useWarehouseOverview();
  const { data: stockData } = useWarehouseStock({ limit: 200, offset: 0 });
  const [inOpen, setInOpen] = useState(false);
  const [damageOpen, setDamageOpen] = useState(false);

  useEffect(() => {
    const prev = document.title;
    document.title = "Stok Gudang | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const lowStockCount = useMemo(() => {
    const rows = stockData?.data ?? [];
    return rows.filter(
      (row) => row.warehouseStock > 0 && row.warehouseStock <= row.minStock
    ).length;
  }, [stockData?.data]);

  if (!canViewWarehouse) {
    return (
      <>
        <Header title="Stok Gudang" description="Akses terbatas" />
        <div className="p-6 text-sm text-muted-foreground">
          Anda tidak memiliki akses ke Dashboard Stok Gudang.
        </div>
      </>
    );
  }

  const summaryCards = [
    {
      label: "Total Jenis Produk",
      value: data?.totalProducts ?? 0,
      icon: Package,
    },
    {
      label: "Total Kuantitas Stok Gudang",
      value: data?.totalWarehouseStock ?? 0,
      icon: Boxes,
    },
    {
      label: "Produk Stok Menipis",
      value: lowStockCount,
      icon: AlertTriangle,
      accent: "text-amber-600",
    },
    {
      label: "Total Produk Stok Rusak",
      value: data?.damageTotal ?? 0,
      icon: PackageX,
      accent: "text-destructive",
    },
  ];

  const pending = data?.pendingReviewRequests ?? 0;
  const awaiting = data?.awaitingShipmentCount ?? 0;

  return (
    <>
      <Header
        title="Dashboard Stok Gudang"
        description="Kelola persediaan gudang, stok rusak, dan request dari toko"
      />
      <div className="space-y-5 p-6">
        <div className="flex flex-wrap gap-2">
          {canManageWarehouse && (
            <>
              <Button onClick={() => setInOpen(true)}>
                <PackagePlus className="mr-1.5 h-4 w-4" />
                + Tambah Stok
              </Button>
              <Button variant="outline" onClick={() => setDamageOpen(true)}>
                <PackageX className="mr-1.5 h-4 w-4" />
                + Stok Rusak
              </Button>
            </>
          )}
          {(canReviewWarehouseRequests || canViewWarehouse) && (
            <Button asChild className="relative">
              <Link href="/stock/warehouse/requests">
                <Inbox className="mr-1.5 h-4 w-4" />
                Request Stok dari Toko
                {pending > 0 && (
                  <Badge
                    variant="destructive"
                    className="ml-2 h-5 min-w-5 rounded-full px-1.5 text-[10px]"
                  >
                    {pending}
                  </Badge>
                )}
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost">
            <Link href="/stock/warehouse/recap">
              <ClipboardList className="mr-1.5 h-4 w-4" />
              Rekap Stok
            </Link>
          </Button>
        </div>

        {(pending > 0 || awaiting > 0) && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
            {pending > 0 && (
              <p>
                <span className="font-semibold">{pending}</span> request menunggu
                review PIC.
              </p>
            )}
            {awaiting > 0 && (
              <p className={pending > 0 ? "mt-1" : undefined}>
                <span className="font-semibold">{awaiting}</span> request siap
                dikirim ke toko.
              </p>
            )}
          </div>
        )}

        {isError ? (
          <Card>
            <CardContent className="space-y-2 py-8 text-center">
              <p className="font-medium">Gagal memuat Dashboard Gudang</p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "Periksa koneksi API Go (:8080)."}
              </p>
              <Button size="sm" variant="outline" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.label} className="border-border/60 shadow-none">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      {card.label}
                    </CardTitle>
                    <Icon
                      className={cn(
                        "h-4 w-4 text-muted-foreground",
                        card.accent
                      )}
                    />
                  </CardHeader>
                  <CardContent>
                    <p
                      className={cn(
                        "text-2xl font-bold tabular-nums",
                        card.accent
                      )}
                    >
                      {isLoading ? "…" : card.value}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="font-display text-base">
              Aktivitas Stok Terbaru
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(data?.recent ?? []).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Belum ada aktivitas gudang.
              </p>
            )}
            {(data?.recent ?? []).length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium">Aktivitas</th>
                      <th className="py-2 pr-3 text-right font-medium">Jumlah</th>
                      <th className="py-2 pr-3 font-medium">Sebelum→Sesudah</th>
                      <th className="py-2 font-medium">PIC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.recent ?? []).map((row) => (
                      <tr key={row.id} className="border-b last:border-0">
                        <td className="py-2 pr-3">{formatDate(row.createdAt)}</td>
                        <td className="py-2 pr-3 font-medium text-bakery-dark">
                          {row.productName}
                        </td>
                        <td className="py-2 pr-3">{row.activityLabel}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {row.quantity} {row.unit}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-muted-foreground">
                          {row.stockBefore}→{row.stockAfter}
                        </td>
                        <td className="py-2">{row.officerName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <WarehouseStockInModal open={inOpen} onOpenChange={setInOpen} />
      <WarehouseDamageModal open={damageOpen} onOpenChange={setDamageOpen} />
    </>
  );
}
