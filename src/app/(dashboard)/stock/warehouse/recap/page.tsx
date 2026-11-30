"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductPagination } from "@/components/products/product-pagination";
import {
  useEditWarehouseMovement,
  useVoidWarehouseMovement,
  useWarehouseMovements,
} from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { useDebounce } from "@/hooks/use-debounce";
import { getPeriodRange } from "@/lib/services/sales-service";
import { formatDate } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { WarehouseMovement } from "@/lib/api/warehouse-api";
import type { SalesPeriod } from "@/types";

const LIMIT = 10;

const DAMAGE_REASONS = [
  "Produk Rusak",
  "Kemasan Rusak",
  "Produk Kedaluwarsa",
  "Produk Tidak Layak Jual",
  "Kerusakan Lainnya",
];

export default function WarehouseRecapPage() {
  const { canManageWarehouse, canViewWarehouse } = usePermissions();
  const [searchInput, setSearchInput] = useState("");
  const [activity, setActivity] = useState("all");
  const [officerId, setOfficerId] = useState("all");
  const [period, setPeriod] = useState<SalesPeriod>("thisMonth");
  const [page, setPage] = useState(1);
  const range = useMemo(() => getPeriodRange(period), [period]);
  const debouncedSearch = useDebounce(searchInput, 350);

  const [editTarget, setEditTarget] = useState<WarehouseMovement | null>(null);
  const [editQty, setEditQty] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editReason, setEditReason] = useState(DAMAGE_REASONS[0]);

  const [voidTarget, setVoidTarget] = useState<WarehouseMovement | null>(null);
  const [voidReason, setVoidReason] = useState("");

  const offset = (page - 1) * LIMIT;
  const { data, isLoading, refetch } = useWarehouseMovements({
    search: debouncedSearch || undefined,
    activity,
    officerId,
    startDate: range.startDate,
    endDate: range.endDate,
    limit: LIMIT,
    offset,
  });
  const editMovement = useEditWarehouseMovement();
  const voidMovement = useVoidWarehouseMovement();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activity, officerId, period]);

  useEffect(() => {
    const prev = document.title;
    document.title = "Rekap Stok Gudang | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;
  const officers = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) map.set(row.officerId, row.officerName);
    return Array.from(map.entries());
  }, [rows]);

  const openEdit = (row: WarehouseMovement) => {
    if (!canManageWarehouse || !row.canEdit) return;
    setEditTarget(row);
    setEditQty(String(row.quantity));
    setEditNote(row.note ?? "");
    setEditReason(row.reason || DAMAGE_REASONS[0]);
  };

  const openVoid = (row: WarehouseMovement) => {
    if (!canManageWarehouse || !row.canEdit) return;
    setVoidTarget(row);
    setVoidReason("");
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    const quantity = Number(editQty);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error("Jumlah tidak valid", "Masukkan bilangan > 0.");
      return;
    }
    if (editTarget.activity === "damage" && !editReason.trim()) {
      toast.error("Alasan wajib", "Alasan kerusakan harus diisi.");
      return;
    }
    try {
      await editMovement.mutateAsync({
        id: editTarget.id,
        quantity,
        note: editNote.trim() || undefined,
        reason:
          editTarget.activity === "damage" ? editReason.trim() : undefined,
      });
      toast.success("Data diperbarui", editTarget.transactionNumber);
      setEditTarget(null);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal mengedit");
    }
  };

  const handleVoidSave = async () => {
    if (!voidTarget) return;
    if (!voidReason.trim()) {
      toast.error("Alasan wajib", "Isi alasan pembatalan/penghapusan.");
      return;
    }
    try {
      await voidMovement.mutateAsync({
        id: voidTarget.id,
        reason: voidReason.trim(),
      });
      toast.success("Data dihapus (dibatalkan)", voidTarget.transactionNumber);
      setVoidTarget(null);
      refetch();
    } catch (err) {
      toast.error(
        "Gagal",
        err instanceof Error ? err.message : "Gagal menghapus"
      );
    }
  };

  if (!canViewWarehouse) {
    return (
      <>
        <Header title="Rekap Stok Gudang" description="Akses terbatas" />
        <div className="p-6 text-sm text-muted-foreground">
          Tidak memiliki akses.
        </div>
      </>
    );
  }

  return (
    <>
      <Header
        title="Rekap Stok Gudang"
        description="PIC Gudang dapat mengupdate & menghapus (soft-void) stok masuk dan stok rusak"
      />
      <div className="space-y-6 p-6">
        <Card>
          <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Riwayat Pergerakan Gudang</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari produk / nomor…"
                className="w-48 text-sm"
              />
              <Select
                value={period}
                onValueChange={(v) => setPeriod(v as SalesPeriod)}
              >
                <SelectTrigger className="w-40 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="thisMonth">Bulan ini</SelectItem>
                  <SelectItem value="last30days">30 hari terakhir</SelectItem>
                  <SelectItem value="thisYear">Tahun ini</SelectItem>
                </SelectContent>
              </Select>
              <Select value={activity} onValueChange={setActivity}>
                <SelectTrigger className="w-44 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua aktivitas</SelectItem>
                  <SelectItem value="in">Stok Masuk</SelectItem>
                  <SelectItem value="damage">Stok Rusak</SelectItem>
                  <SelectItem value="transfer_out">Kirim ke Toko</SelectItem>
                </SelectContent>
              </Select>
              <Select value={officerId} onValueChange={setOfficerId}>
                <SelectTrigger className="w-40 text-sm">
                  <SelectValue placeholder="PIC" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua PIC</SelectItem>
                  {officers.map(([id, name]) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {canManageWarehouse && (
              <p className="mb-3 text-xs text-muted-foreground">
                Tombol <span className="font-medium text-foreground">Update</span>{" "}
                dan <span className="font-medium text-foreground">Hapus</span>{" "}
                tersedia untuk data Stok Masuk & Stok Rusak yang belum
                dibatalkan. Pengiriman ke toko tidak bisa dihapus permanen.
              </p>
            )}
            {isLoading && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Memuat…
              </p>
            )}
            {!isLoading && rows.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Tidak ada data rekap pada periode ini.
              </p>
            )}
            {rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">No</th>
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium">Aktivitas</th>
                      <th className="py-2 pr-3 text-right font-medium">Jumlah</th>
                      <th className="py-2 pr-3 text-right font-medium">Sebelum</th>
                      <th className="py-2 pr-3 text-right font-medium">Sesudah</th>
                      <th className="py-2 pr-3 font-medium">Keterangan</th>
                      <th className="py-2 pr-3 font-medium">PIC</th>
                      {canManageWarehouse && (
                        <th className="py-2 font-medium">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr
                        key={row.id}
                        className={`border-b last:border-0 ${
                          row.voidedAt ? "opacity-50" : ""
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {row.transactionNumber}
                        </td>
                        <td className="py-2.5 pr-3">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="py-2.5 pr-3 font-medium">
                          {row.productName}
                        </td>
                        <td className="py-2.5 pr-3">{row.activityLabel}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {row.quantity} {row.unit}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {row.stockBefore}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {row.stockAfter}
                        </td>
                        <td className="max-w-[12rem] truncate py-2.5 pr-3">
                          {row.reason || row.note || "—"}
                          {row.voidedAt ? " · dibatalkan" : ""}
                        </td>
                        <td className="py-2.5 pr-3">{row.officerName}</td>
                        {canManageWarehouse && (
                          <td className="py-2.5">
                            {row.canEdit ? (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEdit(row)}
                                >
                                  Update
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  onClick={() => openVoid(row)}
                                >
                                  Hapus
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {row.activity === "transfer_out"
                                  ? "Terkunci"
                                  : "—"}
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-4">
              <ProductPagination
                total={total}
                limit={LIMIT}
                offset={offset}
                currentPage={page}
                onPageChange={setPage}
                itemLabel="pencatatan"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(o) => !o && setEditTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Update{" "}
              {editTarget?.activity === "damage" ? "Stok Rusak" : "Stok Masuk"}
            </DialogTitle>
          </DialogHeader>
          {editTarget && (
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="font-mono text-xs">{editTarget.transactionNumber}</p>
                <p className="font-medium">{editTarget.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {editTarget.activityLabel} · jumlah lama {editTarget.quantity}{" "}
                  {editTarget.unit}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Jumlah baru *</Label>
                <Input
                  type="number"
                  min={1}
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="text-sm"
                />
              </div>
              {editTarget.activity === "damage" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Alasan kerusakan *</Label>
                  <Select value={editReason} onValueChange={setEditReason}>
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAMAGE_REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs">Catatan</Label>
                <Input
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Opsional"
                  className="text-sm"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Perubahan akan membatalkan pencatatan lama (audit trail) lalu
                membuat koreksi baru dan menyesuaikan stok gudang.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Batal
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={editMovement.isPending}
            >
              {editMovement.isPending ? "Menyimpan…" : "Simpan Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(voidTarget)}
        onOpenChange={(o) => !o && setVoidTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Pencatatan</DialogTitle>
          </DialogHeader>
          {voidTarget && (
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="font-mono text-xs">{voidTarget.transactionNumber}</p>
                <p className="font-medium">{voidTarget.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {voidTarget.activityLabel} · {voidTarget.quantity}{" "}
                  {voidTarget.unit}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Alasan pembatalan *</Label>
                <Input
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="Wajib diisi untuk audit"
                  className="text-sm"
                />
              </div>
              <p className="text-xs text-amber-800">
                Data tidak dihapus permanen. Sistem membatalkan (soft-void) dan
                mengembalikan/menyesuaikan stok gudang.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidTarget(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleVoidSave}
              disabled={voidMovement.isPending}
            >
              {voidMovement.isPending ? "Memproses…" : "Konfirmasi Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
