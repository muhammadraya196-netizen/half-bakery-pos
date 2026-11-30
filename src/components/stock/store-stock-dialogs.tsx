"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/bakery/product-image";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useStockMovements } from "@/hooks/use-stock";
import type { StoreStockItem } from "@/types";

function statusBadge(item: StoreStockItem) {
  if (item.status === "out") return <Badge variant="destructive">Habis</Badge>;
  if (item.status === "low") return <Badge variant="warning">Menipis</Badge>;
  return <Badge variant="success">Aman</Badge>;
}

interface DetailDialogProps {
  item: StoreStockItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage?: boolean;
  onSaveMinStock?: (productId: string, minStock: number) => Promise<void>;
  savingMinStock?: boolean;
}

export function StoreStockDetailDialog({
  item,
  open,
  onOpenChange,
  canManage,
  onSaveMinStock,
  savingMinStock,
}: DetailDialogProps) {
  const [minStock, setMinStock] = useState("");

  useEffect(() => {
    if (item) setMinStock(String(item.minStock));
  }, [item]);

  const movementQuery = useMemo(
    () => ({
      productId: item?.productId ?? "all",
      limit: 8,
      offset: 0,
    }),
    [item?.productId]
  );
  const { data: movements, isLoading: loadingMovements } = useStockMovements(
    movementQuery
  );

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display">Detail Stok Toko</DialogTitle>
        </DialogHeader>

        <div className="flex gap-4">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-cream/40">
            <ProductImage
              name={item.name}
              category={item.category}
              src={item.image}
              alt={item.name}
              sizes="96px"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="truncate text-base font-semibold text-bakery-dark">
              {item.name}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
            <p className="text-sm text-muted-foreground">{item.category}</p>
            <div className="pt-1">{statusBadge(item)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Harga Jual</p>
            <p className="font-semibold tabular-nums">
              {item.price != null ? formatCurrency(item.price) : "—"}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Satuan</p>
            <p className="font-semibold">{item.unit}</p>
          </div>
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Stok Toko</p>
            <p className="text-lg font-bold tabular-nums text-primary">
              {item.storeStock}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Stok Gudang</p>
            <p className="text-lg font-bold tabular-nums">
              {item.warehouseStock}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Total Masuk</p>
            <p className="font-semibold tabular-nums">
              {item.totalIn ?? movements?.data.reduce((s, m) => s + m.quantityIn, 0) ?? "—"}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-cream/20 p-3">
            <p className="text-[11px] text-muted-foreground">Total Keluar</p>
            <p className="font-semibold tabular-nums">
              {item.totalOut ??
                movements?.data.reduce((s, m) => s + m.quantityOut, 0) ??
                "—"}
            </p>
          </div>
        </div>

        {canManage && onSaveMinStock && (
          <div className="space-y-2 rounded-lg border border-primary/15 bg-white p-3">
            <Label htmlFor="min-stock" className="text-xs">
              Stok Minimum
            </Label>
            <div className="flex gap-2">
              <Input
                id="min-stock"
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="h-8"
              />
              <Button
                type="button"
                size="sm"
                className="h-8"
                disabled={savingMinStock}
                onClick={() =>
                  onSaveMinStock(item.productId, Number(minStock) || 0)
                }
              >
                Simpan
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">Riwayat Pergerakan Terbaru</p>
          {loadingMovements ? (
            <p className="text-xs text-muted-foreground">Memuat riwayat…</p>
          ) : (movements?.data.length ?? 0) === 0 ? (
            <p className="text-xs text-muted-foreground">Belum ada pergerakan.</p>
          ) : (
            <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
              {movements!.data.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/50 px-2 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {row.type === "in" ? "Masuk" : "Keluar"} · {row.transactionNumber}
                    </p>
                    <p className="text-muted-foreground">
                      {formatDate(row.createdAt)}
                      {row.reason ? ` · ${row.reason}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums font-semibold">
                    {row.type === "in" ? `+${row.quantityIn}` : `-${row.quantityOut}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface AdjustDialogProps {
  item: StoreStockItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: {
    productId: string;
    quantity: number;
    reason: string;
    note?: string;
  }) => Promise<void>;
  submitting?: boolean;
}

export function StoreStockAdjustDialog({
  item,
  open,
  onOpenChange,
  onSubmit,
  submitting,
}: AdjustDialogProps) {
  const [actualStock, setActualStock] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (item) {
      setActualStock(String(item.storeStock));
      setReason("");
      setNote("");
    }
  }, [item]);

  if (!item) return null;

  const systemStock = item.storeStock;
  const actual = Number(actualStock);
  const diff =
    Number.isFinite(actual) ? Math.trunc(actual) - systemStock : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Penyesuaian Stok Toko</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div>
            <p className="font-medium text-bakery-dark">{item.name}</p>
            <p className="text-xs text-muted-foreground">{item.sku}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border bg-cream/20 p-2.5">
              <p className="text-[11px] text-muted-foreground">Stok Sistem</p>
              <p className="text-lg font-bold tabular-nums">{systemStock}</p>
            </div>
            <div className="rounded-lg border bg-cream/20 p-2.5">
              <p className="text-[11px] text-muted-foreground">Selisih</p>
              <p
                className={`text-lg font-bold tabular-nums ${
                  diff === 0
                    ? ""
                    : diff > 0
                      ? "text-emerald-600"
                      : "text-destructive"
                }`}
              >
                {diff > 0 ? `+${diff}` : diff}
              </p>
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="actual-stock" className="text-xs">
              Stok Aktual
            </Label>
            <Input
              id="actual-stock"
              type="number"
              min={0}
              value={actualStock}
              onChange={(e) => setActualStock(e.target.value)}
              className="h-8"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="adjust-reason" className="text-xs">
              Alasan Penyesuaian
            </Label>
            <Input
              id="adjust-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Koreksi stock opname"
              className="h-8"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="adjust-note" className="text-xs">
              Catatan
            </Label>
            <Input
              id="adjust-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Opsional"
              className="h-8"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={submitting || diff === 0 || !reason.trim()}
            onClick={async () => {
              await onSubmit({
                productId: item.productId,
                quantity: diff,
                reason: reason.trim(),
                note: note.trim() || undefined,
              });
            }}
          >
            {submitting ? "Menyimpan…" : "Simpan Penyesuaian"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
