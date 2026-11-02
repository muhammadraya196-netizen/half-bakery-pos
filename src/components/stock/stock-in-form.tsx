"use client";

import { useState } from "react";
import { Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCreateStockMovement, useStockProducts } from "@/hooks/use-stock";
import { useSessionStore } from "@/stores/session-store";
import { toast } from "@/stores/toast-store";
import { STOCK_UNITS, SUPPLIERS } from "@/lib/stock-data";
import { formatDate } from "@/lib/utils";
import type { StockMovement } from "@/types";

interface StockInFormProps {
  onCancel?: () => void;
  onSuccess?: () => void;
}

interface StockInRow {
  id: string;
  productId: string;
  quantity: string;
  unit: string;
}

interface RowErrors {
  productId?: string;
  quantity?: string;
}

let rowSeq = 0;

function createRow(): StockInRow {
  rowSeq += 1;
  return {
    id: `in-${rowSeq}`,
    productId: "",
    quantity: "",
    unit: "pcs",
  };
}

function parseAmount(value: string): number {
  if (value.trim() === "") return 0;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

export function StockInForm({ onCancel, onSuccess }: StockInFormProps) {
  const { data: products, refetch: refetchProducts } = useStockProducts();
  const user = useSessionStore((s) => s.user);
  const createMovement = useCreateStockMovement();

  const [supplier, setSupplier] = useState("");
  const [supplierError, setSupplierError] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<StockInRow[]>(() => [createRow()]);
  const [rowErrors, setRowErrors] = useState<Record<string, RowErrors>>({});
  const [saving, setSaving] = useState(false);
  const [savedRows, setSavedRows] = useState<StockMovement[]>([]);

  const updateRow = (id: string, patch: Partial<StockInRow>) => {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
    setRowErrors((current) => ({ ...current, [id]: {} }));
  };

  const addRow = () => {
    setRows((current) => [...current, createRow()]);
  };

  const removeRow = (id: string) => {
    setRows((current) =>
      current.length <= 1 ? current : current.filter((row) => row.id !== id)
    );
    setRowErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const validate = () => {
    const nextRows: Record<string, RowErrors> = {};

    for (const row of rows) {
      const errors: RowErrors = {};
      const quantity = parseAmount(row.quantity);
      if (!row.productId) errors.productId = "Produk wajib dipilih";
      if (!Number.isFinite(quantity) || quantity <= 0) {
        errors.quantity = "Jumlah harus lebih dari 0";
      }
      if (Object.keys(errors).length > 0) nextRows[row.id] = errors;
    }

    setRowErrors(nextRows);
    if (!supplier) setSupplierError("Supplier wajib dipilih");
    else setSupplierError("");
    return Object.keys(nextRows).length === 0 && Boolean(supplier);
  };

  const handleReset = () => {
    setSupplier("");
    setSupplierError("");
    setNote("");
    setRows([createRow()]);
    setRowErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !validate() || !user) return;

    setSaving(true);
    const recorded: StockMovement[] = [];
    try {
      for (const row of rows) {
        const movement = await createMovement.mutateAsync({
          type: "in",
          productId: row.productId,
          supplier,
          unit: row.unit,
          quantity: Number(row.quantity),
          note: note || undefined,
          officerId: user.id,
          officerName: user.name,
          officerEmail: user.email,
          officerRole: user.role,
        });
        recorded.push(movement);
      }
      setSavedRows((current) => [...recorded, ...current]);
      toast.success(
        "Stok masuk tersimpan",
        `${recorded.length} item masuk ke Stok Gudang. Transfer ke toko lewat Request Stok.`
      );
      handleReset();
      await refetchProducts();
      // Biarkan data tersimpan terlihat di tabel; dashboard ikut refresh via query invalidate.
      onSuccess?.();
    } catch (err) {
      if (recorded.length > 0) {
        setSavedRows((current) => [...recorded, ...current]);
        setRows((current) =>
          current.filter(
            (row) =>
              !recorded.some((item) => item.productId === row.productId)
          )
        );
      }
      toast.error(
        "Gagal menyimpan",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs">Nomor Transaksi</Label>
          <Input value="(otomatis saat disimpan)" disabled className="text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Tanggal</Label>
          <Input value={formatDate(new Date())} disabled className="text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Petugas Input</Label>
          <Input value={user?.name ?? ""} disabled className="text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Supplier *</Label>
          <Select
            value={supplier}
            onValueChange={(value) => {
              setSupplier(value);
              setSupplierError("");
            }}
          >
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Pilih supplier" />
            </SelectTrigger>
            <SelectContent>
              {SUPPLIERS.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {supplierError && (
            <p className="text-xs text-destructive">{supplierError}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Keterangan</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Opsional"
            className="text-sm"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs">Item Stok Masuk</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={addRow}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah Item
          </Button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border/50">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Produk *</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="w-28">Jumlah *</TableHead>
                <TableHead className="w-28">Satuan</TableHead>
                <TableHead className="w-14 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => {
                const selected = products?.find(
                  (product) => product.id === row.productId
                );
                const errors = rowErrors[row.id] ?? {};

                return (
                  <TableRow key={row.id}>
                    <TableCell className="align-top text-muted-foreground">
                      {index + 1}
                    </TableCell>
                    <TableCell className="align-top min-w-[12rem]">
                      <Select
                        value={row.productId}
                        onValueChange={(value) =>
                          updateRow(row.id, { productId: value })
                        }
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Pilih produk" />
                        </SelectTrigger>
                        <SelectContent>
                          {(products ?? []).map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.productId && (
                        <p className="mt-1 text-xs text-destructive">
                          {errors.productId}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="align-top text-sm text-muted-foreground">
                      {selected?.category || "-"}
                    </TableCell>
                    <TableCell className="align-top">
                      <Input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          updateRow(row.id, { quantity: e.target.value })
                        }
                        placeholder="0"
                        className="h-9 text-sm"
                      />
                      {errors.quantity && (
                        <p className="mt-1 text-xs text-destructive">
                          {errors.quantity}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="align-top">
                      <Select
                        value={row.unit}
                        onValueChange={(value) =>
                          updateRow(row.id, { unit: value })
                        }
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STOCK_UNITS.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="align-top text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => removeRow(row.id)}
                        disabled={rows.length <= 1}
                        aria-label={`Hapus item ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {savedRows.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs">Data Stok Masuk Tersimpan</Label>
          <div className="overflow-x-auto rounded-xl border border-border/50">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Transaksi</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Qty Masuk</TableHead>
                  <TableHead className="text-right">Stok</TableHead>
                  <TableHead>Petugas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {savedRows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">
                      {item.transactionNumber}
                    </TableCell>
                    <TableCell className="font-medium">
                      {item.productName}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums text-emerald-600">
                      +{item.quantityIn}
                      {item.unit ? ` ${item.unit}` : ""}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.stockBefore} → {item.stockAfter}
                    </TableCell>
                    <TableCell className="text-sm">{item.officerName}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" disabled={saving}>
          <Save className="mr-1.5 h-4 w-4" />
          {saving ? "Menyimpan..." : "Simpan Semua"}
        </Button>
        <Button type="button" variant="outline" onClick={handleReset}>
          <RotateCcw className="mr-1.5 h-4 w-4" />
          Reset
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            <X className="mr-1.5 h-4 w-4" />
            Batal
          </Button>
        )}
      </div>
    </form>
  );
}
