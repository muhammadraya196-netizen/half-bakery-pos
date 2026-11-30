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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWarehouseStock, useWarehouseStockIn } from "@/hooks/use-stock";
import { useSessionStore } from "@/stores/session-store";
import { toast } from "@/stores/toast-store";
import { formatDate } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WarehouseStockInModal({ open, onOpenChange }: Props) {
  const user = useSessionStore((s) => s.user);
  const { data, isLoading } = useWarehouseStock({ limit: 200 });
  const createIn = useWarehouseStockIn();
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [source, setSource] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const products = data?.data ?? [];
  const selected = useMemo(
    () => products.find((p) => p.productId === productId),
    [products, productId]
  );

  useEffect(() => {
    if (!open) return;
    setQuantity("1");
    setUnit("pcs");
    setSource("");
    setReference("");
    setNote("");
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      toast.error("Data tidak lengkap", "Pilih produk dan jumlah > 0.");
      return;
    }
    const noteParts = [
      source.trim() ? `Supplier/Sumber: ${source.trim()}` : "",
      reference.trim() ? `Referensi: ${reference.trim()}` : "",
      note.trim(),
    ].filter(Boolean);

    try {
      await createIn.mutateAsync({
        productId,
        quantity: qty,
        unit,
        source: source.trim() || undefined,
        note: noteParts.join(" · ") || undefined,
      });
      toast.success(
        "Stok masuk tersimpan",
        `${qty} ${unit} ditambahkan ke Stok Gudang.`
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(
        "Gagal",
        err instanceof Error ? err.message : "Gagal menyimpan"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Tambah Stok Gudang</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Tanggal Stok Masuk</Label>
            <Input value={formatDate(new Date())} disabled className="h-8 text-sm" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">PIC Gudang</Label>
            <Input value={user?.name ?? ""} disabled className="h-8 text-sm" />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Pilih Produk *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue
                  placeholder={isLoading ? "Memuat produk…" : "Pilih produk"}
                />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.productId} value={p.productId}>
                    {p.name} · gudang {p.warehouseStock}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">SKU</Label>
            <Input
              value={selected?.sku ?? ""}
              disabled
              placeholder="Otomatis"
              className="h-8 font-mono text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Kategori</Label>
            <Input
              value={selected?.category ?? ""}
              disabled
              placeholder="Otomatis"
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Stok Gudang Saat Ini</Label>
            <Input
              value={
                selected ? `${selected.warehouseStock} ${selected.unit}` : ""
              }
              disabled
              placeholder="—"
              className="h-8 text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Jumlah Stok Masuk *</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Satuan</Label>
            <Select value={unit} onValueChange={setUnit}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pcs">pcs</SelectItem>
                <SelectItem value="box">box</SelectItem>
                <SelectItem value="pack">pack</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">No. Referensi / Pembelian</Label>
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Opsional"
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Supplier / Sumber</Label>
            <Input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Supplier / produksi / transfer"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Catatan</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Opsional"
              className="h-8 text-sm"
            />
          </div>

          <DialogFooter className="sm:col-span-2 gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={createIn.isPending}>
              {createIn.isPending ? "Menyimpan…" : "Simpan Stok"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
