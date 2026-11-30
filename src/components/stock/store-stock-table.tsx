"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/bakery/product-image";
import { formatCurrency } from "@/lib/utils";
import type { StoreStockItem } from "@/types";

interface StoreStockTableProps {
  items: StoreStockItem[];
  isLoading?: boolean;
  pageOffset?: number;
  canManage?: boolean;
  onDetail?: (item: StoreStockItem) => void;
  onRequest?: (item: StoreStockItem) => void;
  onAdjust?: (item: StoreStockItem) => void;
  onUnlist?: (item: StoreStockItem) => void;
}

function statusBadge(item: StoreStockItem) {
  if (item.status === "out") {
    return <Badge variant="destructive">Habis</Badge>;
  }
  if (item.status === "low") {
    return <Badge variant="warning">Menipis</Badge>;
  }
  return <Badge variant="success">Aman</Badge>;
}

export function StoreStockTable({
  items,
  isLoading,
  pageOffset = 0,
  canManage,
  onDetail,
  onRequest,
  onAdjust,
  onUnlist,
}: StoreStockTableProps) {
  if (isLoading) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Memuat stok toko…
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-bakery-dark/80">
          Belum ada produk di Stok Toko
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Produk akan muncul di sini setelah tersedia di daftar Stok Toko.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-2 font-medium">No</th>
            <th className="py-2 pr-2 font-medium">Gambar</th>
            <th className="py-2 pr-3 font-medium">Nama Produk</th>
            <th className="py-2 pr-3 font-medium">SKU</th>
            <th className="py-2 pr-3 font-medium">Kategori</th>
            <th className="py-2 pr-3 text-right font-medium">Stok</th>
            <th className="py-2 pr-3 text-right font-medium">Min</th>
            <th className="py-2 pr-3 text-right font-medium">Harga Jual</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.productId} className="border-b last:border-0">
              <td className="py-2 pr-2 tabular-nums text-muted-foreground">
                {pageOffset + index + 1}
              </td>
              <td className="py-2 pr-2">
                <div className="relative h-10 w-10 overflow-hidden rounded-md bg-cream/40">
                  <ProductImage
                    name={item.name}
                    category={item.category}
                    src={item.image}
                    alt={item.name}
                    sizes="40px"
                  />
                </div>
              </td>
              <td className="py-2 pr-3">
                <button
                  type="button"
                  className="max-w-[14rem] truncate text-left font-medium text-bakery-dark hover:underline"
                  onClick={() => onDetail?.(item)}
                  title={item.name}
                >
                  {item.name}
                </button>
              </td>
              <td className="py-2 pr-3 font-mono text-xs">{item.sku}</td>
              <td className="py-2 pr-3">{item.category}</td>
              <td className="py-2 pr-3 text-right tabular-nums font-semibold">
                {item.storeStock}
              </td>
              <td className="py-2 pr-3 text-right tabular-nums">{item.minStock}</td>
              <td className="py-2 pr-3 text-right tabular-nums">
                {item.price != null ? formatCurrency(item.price) : "—"}
              </td>
              <td className="py-2 pr-3">{statusBadge(item)}</td>
              <td className="py-2">
                <div className="flex flex-wrap gap-1">
                  {onDetail && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => onDetail(item)}
                    >
                      Detail
                    </Button>
                  )}
                  {onRequest && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => onRequest(item)}
                    >
                      Request
                    </Button>
                  )}
                  {canManage && onAdjust && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => onAdjust(item)}
                    >
                      Update
                    </Button>
                  )}
                  {canManage && onUnlist && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-destructive"
                      onClick={() => onUnlist(item)}
                    >
                      Hapus
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
