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
  const { data } = useWarehouseStock({ limit: 200 });
  const createIn = useWarehouseStockIn();
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [source, setSource] = useState("");
  const [note, setNote] = useState("");

  const products = data?.data ?? [];
  const selected = useMemo(
    () => products.find((p) => p.productId === productId),
    [products, productId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      toast.error("Data tidak lengkap", "Pilih produk dan jumlah > 0.");
      return;
    }
    try {
      await createIn.mutateAsync({
        productId,
        quantity: qty,
        unit,
        source: source.trim() || undefined,
        note: note.trim() || undefined,
      });
      toast.success("Stok masuk tersimpan", `${qty} ditambahkan ke Stok Gudang.`);
      setQuantity("1");
      setSource("");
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
          <DialogTitle>Tambah Stok Gudang</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Tanggal Stok Masuk</Label>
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
            <Label className="text-xs">Jumlah *</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="text-sm"
            />
            {selected && (
              <p className="text-xs text-muted-foreground">
                Stok gudang saat ini: {selected.warehouseStock}
              </p>
            )}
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
            <Label className="text-xs">Sumber / Keterangan</Label>
            <Input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Supplier / produksi / transfer"
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Catatan</Label>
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
            <Button type="submit" disabled={createIn.isPending}>
              {createIn.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
