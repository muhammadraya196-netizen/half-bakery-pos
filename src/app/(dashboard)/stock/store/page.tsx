"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, PackagePlus } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StoreStockTable } from "@/components/stock/store-stock-table";
import {
  useAdjustStoreStock,
  useStoreStock,
  useUnlistStoreProduct,
} from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { useDebounce } from "@/hooks/use-debounce";
import { toast } from "@/stores/toast-store";
import type { StoreStockItem } from "@/types";

export default function StoreStockPage() {
  const { canManageStoreStock, canRequestStock } = usePermissions();
  const [searchInput, setSearchInput] = useState("");
  const [category, setCategory] = useState("all");
  const debouncedSearch = useDebounce(searchInput, 350);

  const query = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category,
      limit: 100,
      offset: 0,
    }),
    [debouncedSearch, category]
  );

  const { data, isLoading } = useStoreStock(query);
  const adjust = useAdjustStoreStock();
  const unlist = useUnlistStoreProduct();

  useEffect(() => {
    const prev = document.title;
    document.title = "Stok Toko | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const items = data?.data ?? [];
  const categories = useMemo(() => {
    const set = new Set(items.map((item) => item.category).filter(Boolean));
    return Array.from(set).sort();
  }, [items]);

  const handleAdjust = async (item: StoreStockItem) => {
    if (!canManageStoreStock) return;
    const raw = window.prompt(
      `Penyesuaian stok toko untuk "${item.name}".\nMasukkan jumlah (+ tambah / - kurangi):`,
      "1"
    );
    if (raw == null) return;
    const quantity = Number(raw);
    if (!Number.isFinite(quantity) || quantity === 0) {
      toast.error("Jumlah tidak valid", "Masukkan bilangan selain 0.");
      return;
    }
    const reason = window.prompt("Alasan penyesuaian (wajib):", "");
    if (!reason?.trim()) {
      toast.error("Alasan wajib", "Penyesuaian stok harus punya alasan.");
      return;
    }
    try {
      await adjust.mutateAsync({
        productId: item.productId,
        quantity,
        reason: reason.trim(),
      });
      toast.success("Stok disesuaikan", `${item.name}: ${quantity > 0 ? "+" : ""}${quantity}`);
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal menyesuaikan stok");
    }
  };

  const handleUnlist = async (item: StoreStockItem) => {
    if (!canManageStoreStock) return;
    const reason = window.prompt(
      `Hapus "${item.name}" dari daftar Stok Toko?\nRiwayat transaksi tetap ada.\nAlasan:`,
      ""
    );
    if (!reason?.trim()) return;
    try {
      await unlist.mutateAsync({ productId: item.productId, reason: reason.trim() });
      toast.success("Dihapus dari Stok Toko", item.name);
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal menghapus");
    }
  };

  return (
    <>
      <Header
        title="Stok Toko"
        description="Persediaan siap jual di POS — terpisah dari Stok Gudang"
      />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap gap-2">
          {canRequestStock && (
            <Button asChild>
              <Link href="/stock/requests">
                <PackagePlus className="h-4 w-4 mr-1.5" />
                Request Stok
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/stock/history">
              <ClipboardList className="h-4 w-4 mr-1.5" />
              Riwayat Pergerakan
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Daftar Stok Toko</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama / SKU…"
                className="w-48 text-sm"
              />
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-40 text-sm">
                  <SelectValue placeholder="Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua kategori</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {!canManageStoreStock && (
              <p className="mb-3 text-xs text-muted-foreground">
                Mode kasir: hanya melihat stok. Tidak dapat mengubah atau request stok.
              </p>
            )}
            <StoreStockTable
              items={items}
              isLoading={isLoading}
              canManage={canManageStoreStock}
              onRequest={
                canRequestStock
                  ? (item) => {
                      window.location.href = `/stock/requests?productId=${encodeURIComponent(item.productId)}`;
                    }
                  : undefined
              }
              onAdjust={canManageStoreStock ? handleAdjust : undefined}
              onUnlist={canManageStoreStock ? handleUnlist : undefined}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
