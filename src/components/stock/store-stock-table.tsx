"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StoreStockItem } from "@/types";

interface StoreStockTableProps {
  items: StoreStockItem[];
  isLoading?: boolean;
  canManage?: boolean;
  onRequest?: (item: StoreStockItem) => void;
  onAdjust?: (item: StoreStockItem) => void;
  onUnlist?: (item: StoreStockItem) => void;
}

function statusBadge(item: StoreStockItem) {
  if (item.status === "out") {
    return <Badge variant="destructive">Habis</Badge>;
  }
  if (item.status === "low") {
    return <Badge variant="warning">Stok Menipis</Badge>;
  }
  return <Badge variant="success">Tersedia</Badge>;
}

export function StoreStockTable({
  items,
  isLoading,
  canManage,
  onRequest,
  onAdjust,
  onUnlist,
}: StoreStockTableProps) {
  if (isLoading) {
    return <p className="text-sm text-muted-foreground py-8 text-center">Memuat stok toko…</p>;
  }
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        Tidak ada produk di Stok Toko.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Produk</th>
            <th className="py-2 pr-3 font-medium">Kategori</th>
            <th className="py-2 pr-3 font-medium">SKU</th>
            <th className="py-2 pr-3 font-medium text-right">Stok Toko</th>
            <th className="py-2 pr-3 font-medium text-right">Min</th>
            <th className="py-2 pr-3 font-medium">Satuan</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            {canManage && <th className="py-2 font-medium">Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.productId} className="border-b last:border-0">
              <td className="py-2.5 pr-3 font-medium text-bakery-dark">{item.name}</td>
              <td className="py-2.5 pr-3">{item.category}</td>
              <td className="py-2.5 pr-3 font-mono text-xs">{item.sku}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{item.storeStock}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{item.minStock}</td>
              <td className="py-2.5 pr-3">{item.unit}</td>
              <td className="py-2.5 pr-3">{statusBadge(item)}</td>
              {canManage && (
                <td className="py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {onRequest && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onRequest(item)}
                      >
                        Request
                      </Button>
                    )}
                    {onAdjust && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onAdjust(item)}
                      >
                        Sesuaikan
                      </Button>
                    )}
                    {onUnlist && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => onUnlist(item)}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
