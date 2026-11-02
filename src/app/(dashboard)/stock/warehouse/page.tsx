"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  PackagePlus,
  PackageX,
  ClipboardList,
  Inbox,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WarehouseStockInModal } from "@/components/warehouse/warehouse-stock-in-modal";
import { WarehouseDamageModal } from "@/components/warehouse/warehouse-damage-modal";
import { useWarehouseOverview } from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { formatDate } from "@/lib/utils";

export default function WarehouseDashboardPage() {
  const { canManageWarehouse, canViewWarehouse } = usePermissions();
  const { data, isLoading } = useWarehouseOverview();
  const [inOpen, setInOpen] = useState(false);
  const [damageOpen, setDamageOpen] = useState(false);

  useEffect(() => {
    const prev = document.title;
    document.title = "Stok Gudang | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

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

  const cards = [
    { label: "Jenis Produk", value: data?.totalProducts ?? 0 },
    { label: "Total Stok Gudang", value: data?.totalWarehouseStock ?? 0 },
    { label: "Stok Masuk Hari Ini", value: data?.stockInToday ?? 0 },
    { label: "Total Stok Rusak", value: data?.damageTotal ?? 0 },
    { label: "Menunggu Review", value: data?.pendingReviewRequests ?? 0 },
    { label: "Menunggu Pengiriman", value: data?.awaitingShipmentCount ?? 0 },
  ];

  return (
    <>
      <Header
        title="Dashboard Stok Gudang"
        description="Kelola persediaan gudang, stok rusak, dan request dari toko"
      />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap gap-2">
          {canManageWarehouse && (
            <>
              <Button onClick={() => setInOpen(true)}>
                <PackagePlus className="h-4 w-4 mr-1.5" />
                Tambah Stok
              </Button>
              <Button variant="outline" onClick={() => setDamageOpen(true)}>
                <PackageX className="h-4 w-4 mr-1.5" />
                Stok Rusak
              </Button>
            </>
          )}
          <Button asChild variant="outline">
            <Link href="/stock/warehouse/requests">
              <Inbox className="h-4 w-4 mr-1.5" />
              Request Stok dari Toko
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/stock/warehouse/recap">
              <ClipboardList className="h-4 w-4 mr-1.5" />
              Rekap Stok
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Card key={card.label}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">
                  {isLoading ? "…" : card.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Stok Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            {(data?.recent ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground py-6 text-center">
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
                      <th className="py-2 pr-3 font-medium text-right">Jumlah</th>
                      <th className="py-2 font-medium">PIC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.recent ?? []).map((row) => (
                      <tr key={row.id} className="border-b last:border-0">
                        <td className="py-2 pr-3">{formatDate(row.createdAt)}</td>
                        <td className="py-2 pr-3 font-medium">{row.productName}</td>
                        <td className="py-2 pr-3">{row.activityLabel}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {row.quantity} {row.unit}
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
