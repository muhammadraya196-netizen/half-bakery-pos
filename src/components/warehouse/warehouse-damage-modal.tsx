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
import { useWarehouseDamage, useWarehouseStock } from "@/hooks/use-stock";
import { useSessionStore } from "@/stores/session-store";
import { toast } from "@/stores/toast-store";
import { formatDate } from "@/lib/utils";

/** Alasan kerusakan yang diterima API Go (reason check constraint). */
const REASONS = [
  { value: "Produk Rusak", label: "Produk pecah / rusak" },
  { value: "Kemasan Rusak", label: "Kemasan rusak / cacat" },
  { value: "Produk Kedaluwarsa", label: "Produk kedaluwarsa" },
  { value: "Produk Tidak Layak Jual", label: "Produk tidak layak jual" },
  { value: "Kerusakan Lainnya", label: "Kerusakan lainnya / terkontaminasi" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WarehouseDamageModal({ open, onOpenChange }: Props) {
  const user = useSessionStore((s) => s.user);
  const { data, isLoading } = useWarehouseStock({ limit: 200 });
  const createDamage = useWarehouseDamage();
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [reason, setReason] = useState(REASONS[0].value);
  const [note, setNote] = useState("");

  const products = data?.data ?? [];
  const selected = useMemo(
    () => products.find((p) => p.productId === productId),
    [products, productId]
  );
  const available = selected?.warehouseStock ?? 0;

  useEffect(() => {
    if (!open) return;
    setQuantity("1");
    setUnit("pcs");
    setReason(REASONS[0].value);
    setNote("");
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      toast.error("Data tidak lengkap", "Pilih produk dan jumlah > 0.");
      return;
    }
    if (qty > available) {
      toast.error("Melebihi stok", `Stok gudang tersedia: ${available}`);
      return;
    }
    if (!reason.trim()) {
      toast.error("Alasan wajib", "Pilih jenis kerusakan.");
      return;
    }
    try {
      await createDamage.mutateAsync({
        productId,
        quantity: qty,
        unit,
        reason,
        note: note.trim() || undefined,
      });
      toast.success(
        "Stok rusak tercatat",
        `${qty} ${unit} dikurangi dari Stok Gudang.`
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
          <DialogTitle className="font-display">Stok Rusak Gudang</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Tanggal Kerusakan</Label>
            <Input value={formatDate(new Date())} disabled className="h-8 text-sm" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">PIC yang Mencatat</Label>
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
              value={selected ? `${available} ${selected.unit}` : ""}
              disabled
              placeholder="—"
              className="h-8 text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Jumlah Produk Rusak *</Label>
            <Input
              type="number"
              min={1}
              max={available || undefined}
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
            <Label className="text-xs">Jenis Kerusakan *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Catatan</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Detail kerusakan (opsional)"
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
            <Button type="submit" disabled={createDamage.isPending}>
              {createDamage.isPending ? "Menyimpan…" : "Simpan Stok Rusak"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
