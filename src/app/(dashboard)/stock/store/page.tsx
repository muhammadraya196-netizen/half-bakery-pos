"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  Package,
  PackagePlus,
  PackageX,
} from "lucide-react";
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
  StoreStockAdjustDialog,
  StoreStockDetailDialog,
} from "@/components/stock/store-stock-dialogs";
import { StockInModal } from "@/components/stock/stock-in-modal";
import { StockOutModal } from "@/components/stock/stock-out-modal";
import { ProductPagination } from "@/components/products/product-pagination";
import {
  useAdjustStoreStock,
  useStockOverview,
  useStockProducts,
  useStoreStock,
  useUnlistStoreProduct,
} from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { useDebounce } from "@/hooks/use-debounce";
import { inventoryApi } from "@/lib/api/inventory-api";
import { useSessionStore } from "@/stores/session-store";
import { toast } from "@/stores/toast-store";
import { cn } from "@/lib/utils";
import type { StockStatus, StoreStockItem } from "@/types";
import { useQueryClient } from "@tanstack/react-query";

const PAGE_SIZE = 12;

export default function StoreStockPage() {
  const {
    canManageStoreStock,
    canRequestStock,
    canViewStockHistory,
    canAccessStockDamage,
  } = usePermissions();
  const hasHydrated = useSessionStore((s) => s.hasHydrated);
  const sessionUser = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [category, setCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [detailItem, setDetailItem] = useState<StoreStockItem | null>(null);
  const [adjustItem, setAdjustItem] = useState<StoreStockItem | null>(null);
  const [inOpen, setInOpen] = useState(false);
  const [damageOpen, setDamageOpen] = useState(false);
  const [savingMinStock, setSavingMinStock] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 350);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, statusFilter]);

  const listQuery = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category,
      limit: 200,
      offset: 0,
    }),
    [debouncedSearch, category]
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useStoreStock(listQuery);
  const { data: catalog } = useStockProducts();
  const { data: overview } = useStockOverview();
  const adjust = useAdjustStoreStock();
  const unlist = useUnlistStoreProduct();

  const waitingSession = !hasHydrated;
  const missingSession = hasHydrated && !sessionUser;
  const showLoading = waitingSession || (Boolean(sessionUser) && isLoading);
  const showRefreshing = Boolean(sessionUser) && isFetching && !isLoading && Boolean(data);

  useEffect(() => {
    const prev = document.title;
    document.title = "Stok Toko | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const enrichedItems = useMemo(() => {
    const catalogMap = new Map((catalog ?? []).map((p) => [p.id, p]));
    const overviewMap = new Map(
      (overview?.products ?? []).map((p) => [p.productId, p])
    );
    return (data?.data ?? []).map((item) => {
      const product = catalogMap.get(item.productId);
      const stats = overviewMap.get(item.productId);
      return {
        ...item,
        price: item.price ?? product?.price,
        image: item.image ?? product?.image,
        totalIn: item.totalIn ?? stats?.totalIn,
        totalOut: item.totalOut ?? stats?.totalOut,
        minStock: item.minStock || product?.minStock || item.minStock,
      } satisfies StoreStockItem;
    });
  }, [data?.data, catalog, overview?.products]);

  const filteredItems = useMemo(() => {
    if (statusFilter === "all") return enrichedItems;
    return enrichedItems.filter((item) => item.status === statusFilter);
  }, [enrichedItems, statusFilter]);

  const totalFiltered = filteredItems.length;
  const offset = (page - 1) * PAGE_SIZE;
  const pageItems = filteredItems.slice(offset, offset + PAGE_SIZE);

  const summary = useMemo(() => {
    const all = enrichedItems;
    return {
      totalProducts: all.length,
      totalQty: all.reduce((sum, item) => sum + item.storeStock, 0),
      lowCount: all.filter((item) => item.status === "low").length,
      outCount: all.filter((item) => item.status === "out").length,
    };
  }, [enrichedItems]);

  const categories = useMemo(() => {
    const set = new Set(enrichedItems.map((item) => item.category).filter(Boolean));
    return Array.from(set).sort();
  }, [enrichedItems]);

  const handleUnlist = async (item: StoreStockItem) => {
    if (!canManageStoreStock) return;
    const reason = window.prompt(
      `Hapus "${item.name}" dari daftar Stok Toko?\nRiwayat transaksi tetap ada.\nAlasan:`,
      ""
    );
    if (!reason?.trim()) return;
    try {
      await unlist.mutateAsync({
        productId: item.productId,
        reason: reason.trim(),
      });
      toast.success("Dihapus dari Stok Toko", item.name);
    } catch (err) {
      toast.error(
        "Gagal",
        err instanceof Error ? err.message : "Gagal menghapus"
      );
    }
  };

  const handleSaveMinStock = async (productId: string, minStock: number) => {
    if (!canManageStoreStock) return;
    if (!Number.isFinite(minStock) || minStock < 0) {
      toast.error("Tidak valid", "Stok minimum harus ≥ 0.");
      return;
    }
    const user = useSessionStore.getState().user;
    if (!user?.id || !user.role) {
      toast.error("Sesi tidak valid", "Silakan login ulang.");
      return;
    }
    setSavingMinStock(true);
    try {
      await inventoryApi.setMinStock(
        { productId, minStock: Math.trunc(minStock) },
        { id: user.id, role: user.role }
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["stock"] }),
      ]);
      toast.success("Stok minimum disimpan", `Minimum: ${Math.trunc(minStock)}`);
      setDetailItem((prev) =>
        prev && prev.productId === productId
          ? { ...prev, minStock: Math.trunc(minStock) }
          : prev
      );
    } catch (err) {
      toast.error(
        "Gagal menyimpan",
        err instanceof Error ? err.message : "Gagal memperbarui stok minimum"
      );
    } finally {
      setSavingMinStock(false);
    }
  };

  const summaryCards = [
    {
      title: "Total Jenis Produk",
      value: summary.totalProducts,
      icon: Package,
    },
    {
      title: "Total Kuantitas Stok",
      value: summary.totalQty,
      icon: Boxes,
    },
    {
      title: "Produk Stok Menipis",
      value: summary.lowCount,
      icon: AlertTriangle,
      accent: "text-amber-600",
    },
    {
      title: "Produk Stok Habis",
      value: summary.outCount,
      icon: PackageX,
      accent: "text-destructive",
    },
  ];

  return (
    <>
      <Header
        title="Stok Toko"
        description="Persediaan siap jual di POS — terpisah dari Stok Gudang"
      />
      <div className="space-y-5 p-6">
        <div className="flex flex-wrap gap-2">
          {canManageStoreStock && (
            <Button onClick={() => setInOpen(true)}>
              <PackagePlus className="mr-1.5 h-4 w-4" />
              + Tambah Stok
            </Button>
          )}
          {canManageStoreStock && canAccessStockDamage && (
            <Button variant="outline" onClick={() => setDamageOpen(true)}>
              <PackageX className="mr-1.5 h-4 w-4" />
              + Stok Rusak
            </Button>
          )}
          {canRequestStock && (
            <Button asChild variant="outline">
              <Link href="/stock/requests">
                <PackagePlus className="mr-1.5 h-4 w-4" />
                Request Stok ke Gudang
              </Link>
            </Button>
          )}
          {canViewStockHistory && (
            <Button asChild variant="ghost">
              <Link href="/stock/history">
                <ClipboardList className="mr-1.5 h-4 w-4" />
                Riwayat Pergerakan
              </Link>
            </Button>
          )}
        </div>

        {!isLoading && (summary.lowCount > 0 || summary.outCount > 0) && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
            {summary.outCount > 0 && (
              <p>
                <span className="font-semibold">{summary.outCount}</span> produk
                stok habis — tidak dapat dijual di POS sampai ada penerimaan
                stok.
              </p>
            )}
            {summary.lowCount > 0 && (
              <p className={summary.outCount > 0 ? "mt-1" : undefined}>
                <span className="font-semibold">{summary.lowCount}</span> produk
                stok menipis — pertimbangkan Request Stok ke gudang.
              </p>
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title} className="border-border/60 shadow-none">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </CardTitle>
                  <Icon
                    className={cn(
                      "h-4 w-4 text-muted-foreground",
                      card.accent
                    )}
                  />
                </CardHeader>
                <CardContent>
                  {showLoading ? (
                    <div className="h-7 w-16 animate-pulse rounded bg-muted" />
                  ) : isError || missingSession ? (
                    <div className="text-2xl font-bold tabular-nums text-muted-foreground">
                      —
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "text-2xl font-bold tabular-nums",
                        card.accent
                      )}
                    >
                      {card.value}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="border-border/60">
          <CardHeader className="gap-4 space-y-0 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="font-display text-base">
              Daftar Stok Toko
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama / SKU…"
                className="h-8 w-48 text-sm"
              />
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-8 w-40 text-sm">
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
              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as StockStatus | "all")
                }
              >
                <SelectTrigger className="h-8 w-36 text-sm">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua status</SelectItem>
                  <SelectItem value="safe">Aman</SelectItem>
                  <SelectItem value="low">Menipis</SelectItem>
                  <SelectItem value="out">Habis</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!canManageStoreStock && sessionUser && (
              <p className="text-xs text-muted-foreground">
                Mode kasir: hanya melihat stok. Tidak dapat mengubah atau request
                stok.
              </p>
            )}
            {showRefreshing && (
              <p className="text-xs text-muted-foreground">Memperbarui data…</p>
            )}
            {missingSession ? (
              <div className="py-8 text-center">
                <p className="font-medium">Sesi tidak ditemukan</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Silakan login ulang untuk memuat Stok Toko.
                </p>
                <Button className="mt-3" variant="outline" size="sm" asChild>
                  <Link href="/login?redirect=%2Fstock%2Fstore">Login Ulang</Link>
                </Button>
              </div>
            ) : isError ? (
              <div className="py-8 text-center">
                <p className="font-medium">Gagal memuat Stok Toko</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {error instanceof Error
                    ? error.message
                    : "Tidak dapat mengambil data dari server stok."}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetch()}
                  >
                    Coba Lagi
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      useSessionStore.getState().logout();
                      window.location.href =
                        "/login?redirect=" + encodeURIComponent("/stock/store");
                    }}
                  >
                    Login Ulang
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <StoreStockTable
                  items={pageItems}
                  isLoading={showLoading}
                  pageOffset={offset}
                  canManage={canManageStoreStock}
                  onDetail={setDetailItem}
                  onRequest={
                    canRequestStock
                      ? (item) => {
                          window.location.href = `/stock/requests?productId=${encodeURIComponent(item.productId)}`;
                        }
                      : undefined
                  }
                  onAdjust={
                    canManageStoreStock ? setAdjustItem : undefined
                  }
                  onUnlist={canManageStoreStock ? handleUnlist : undefined}
                />
                {totalFiltered > PAGE_SIZE && (
                  <ProductPagination
                    total={totalFiltered}
                    limit={PAGE_SIZE}
                    offset={offset}
                    currentPage={page}
                    onPageChange={setPage}
                    itemLabel="produk"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <StoreStockDetailDialog
        item={detailItem}
        open={Boolean(detailItem)}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
        canManage={canManageStoreStock}
        onSaveMinStock={handleSaveMinStock}
        savingMinStock={savingMinStock}
      />

      <StoreStockAdjustDialog
        item={adjustItem}
        open={Boolean(adjustItem)}
        onOpenChange={(open) => {
          if (!open) setAdjustItem(null);
        }}
        submitting={adjust.isPending}
        onSubmit={async (payload) => {
          try {
            await adjust.mutateAsync(payload);
            toast.success(
              "Stok diperbarui",
              `${payload.quantity > 0 ? "+" : ""}${payload.quantity}`
            );
            setAdjustItem(null);
          } catch (err) {
            toast.error(
              "Gagal",
              err instanceof Error ? err.message : "Gagal memperbarui stok"
            );
          }
        }}
      />

      <StockInModal
        open={inOpen}
        onOpenChange={setInOpen}
        onSuccess={() => {
          void refetch();
          void queryClient.invalidateQueries({ queryKey: ["stock"] });
        }}
      />
      <StockOutModal
        open={damageOpen}
        onOpenChange={setDamageOpen}
        onSuccess={() => {
          void refetch();
          void queryClient.invalidateQueries({ queryKey: ["stock"] });
        }}
      />
    </>
  );
}
