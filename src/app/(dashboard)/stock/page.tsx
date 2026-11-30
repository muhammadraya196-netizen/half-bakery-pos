"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PackagePlus, PackageX, ClipboardList, History } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockSummaryCards } from "@/components/stock/stock-summary";
import { StockProductTable } from "@/components/stock/stock-product-table";
import { StockInModal } from "@/components/stock/stock-in-modal";
import { StockOutModal } from "@/components/stock/stock-out-modal";
import { useStockOverview } from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";

const EMPTY_SUMMARY = {
  totalProducts: 0,
  totalStock: 0,
  totalStockInToday: 0,
  totalStockOutToday: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
};

export default function StockDashboardPage() {
  const { canManageStoreStock, canAccessStockDamage } = usePermissions();
  const { data, isLoading, refetch } = useStockOverview();
  const [inOpen, setInOpen] = useState(false);
  const [damageOpen, setDamageOpen] = useState(false);

  useEffect(() => {
    const prev = document.title;
    document.title = "Dashboard Stok | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const summary = data?.summary ?? EMPTY_SUMMARY;
  const products = data?.products ?? [];

  return (
    <>
      <Header
        title="Dashboard Stok"
        description="Ringkasan & status stok produk realtime"
      />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap gap-2">
          {canManageStoreStock && (
            <Button onClick={() => setInOpen(true)}>
              <PackagePlus className="mr-1.5 h-4 w-4" />
              + Tambah Stok
            </Button>
          )}
          {canAccessStockDamage && canManageStoreStock && (
            <Button variant="outline" onClick={() => setDamageOpen(true)}>
              <PackageX className="mr-1.5 h-4 w-4" />
              + Stok Rusak
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/stock/store">Stok Toko</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/stock/recap">
              <ClipboardList className="mr-1.5 h-4 w-4" />
              Rekap Stok
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/stock/history">
              <History className="mr-1.5 h-4 w-4" />
              Riwayat Pergerakan
            </Link>
          </Button>
        </div>

        <StockSummaryCards summary={summary} isLoading={isLoading} />

        <Card>
          <CardHeader>
            <CardTitle>Dashboard Produk</CardTitle>
          </CardHeader>
          <CardContent>
            <StockProductTable products={products} isLoading={isLoading} />
          </CardContent>
        </Card>
      </div>

      <StockInModal
        open={inOpen}
        onOpenChange={setInOpen}
        onSuccess={() => refetch()}
      />
      <StockOutModal
        open={damageOpen}
        onOpenChange={setDamageOpen}
        onSuccess={() => refetch()}
      />
    </>
  );
}
