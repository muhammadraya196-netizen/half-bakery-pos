"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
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

const REASONS = [
  "Produk Rusak",
  "Produk Kedaluwarsa",
  "Kemasan Rusak",
  "Produk Tidak Layak Jual",
  "Kerusakan Lainnya",
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WarehouseDamageModal({ open, onOpenChange }: Props) {
  const user = useSessionStore((s) => s.user);
  const { data } = useWarehouseStock({ limit: 200 });
  const createDamage = useWarehouseDamage();
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");

  const products = data?.data ?? [];
  const selected = useMemo(
    () => products.find((p) => p.productId === productId),
    [products, productId]
  );
  const available = selected?.warehouseStock ?? 0;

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
    try {
      await createDamage.mutateAsync({
        productId,
        quantity: qty,
        unit,
        reason,
        note: note.trim() || undefined,
      });
      toast.success("Stok rusak tercatat", `${qty} dikurangi dari Stok Gudang.`);
      setQuantity("1");
      setNote("");
      onOpenChange(false);
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal menyimpan");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Stok Rusak Gudang</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Tanggal Pencatatan</Label>
            <Input value={formatDate(new Date())} disabled className="text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">PIC Gudang</Label>
            <Input value={user?.name ?? ""} disabled className="text-sm" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Produk *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Pilih produk" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.productId} value={p.productId}>
                    {p.name} (gudang: {p.warehouseStock})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Jumlah Stok Rusak *</Label>
            <Input
              type="number"
              min={1}
              max={available || undefined}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Satuan</Label>
            <Select value={unit} onValueChange={setUnit}>
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pcs">pcs</SelectItem>
                <SelectItem value="box">box</SelectItem>
                <SelectItem value="pack">pack</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Alasan Kerusakan *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Keterangan Tambahan</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={createDamage.isPending}>
              {createDamage.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
