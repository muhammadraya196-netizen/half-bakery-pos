"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const LIMIT = 10;

export default function WarehouseRecapPage() {
  const { canManageWarehouse, canViewWarehouse } = usePermissions();
  const [searchInput, setSearchInput] = useState("");
  const [activity, setActivity] = useState("all");
  const [officerId, setOfficerId] = useState("all");
  const [page, setPage] = useState(1);
  const range = useMemo(() => getPeriodRange("thisMonth"), []);
  const debouncedSearch = useDebounce(searchInput, 350);

  const offset = (page - 1) * LIMIT;
  const { data, isLoading } = useWarehouseMovements({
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
  }, [debouncedSearch, activity, officerId]);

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

  const handleEdit = async (row: WarehouseMovement) => {
    if (!canManageWarehouse || !row.canEdit) return;
    const raw = window.prompt(`Edit jumlah untuk ${row.productName}:`, String(row.quantity));
    if (raw == null) return;
    const quantity = Number(raw);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error("Jumlah tidak valid", "Masukkan bilangan > 0.");
      return;
    }
    try {
      await editMovement.mutateAsync({
        id: row.id,
        quantity,
        note: row.note,
        reason: row.reason,
      });
      toast.success("Pencatatan diperbarui", row.transactionNumber);
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal mengedit");
    }
  };

  const handleVoid = async (row: WarehouseMovement) => {
    if (!canManageWarehouse || !row.canEdit) return;
    const reason = window.prompt("Alasan pembatalan (wajib):", "");
    if (!reason?.trim()) return;
    try {
      await voidMovement.mutateAsync({ id: row.id, reason: reason.trim() });
      toast.success("Pencatatan dibatalkan", row.transactionNumber);
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal membatalkan");
    }
  };

  if (!canViewWarehouse) {
    return (
      <>
        <Header title="Rekap Stok Gudang" description="Akses terbatas" />
        <div className="p-6 text-sm text-muted-foreground">Tidak memiliki akses.</div>
      </>
    );
  }

  return (
    <>
      <Header
        title="Rekap Stok Gudang"
        description="Riwayat stok masuk & stok rusak gudang (soft-delete aman)"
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
              <Select value={activity} onValueChange={setActivity}>
                <SelectTrigger className="w-40 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua aktivitas</SelectItem>
                  <SelectItem value="in">Stok Masuk</SelectItem>
                  <SelectItem value="damage">Stok Rusak</SelectItem>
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
            {isLoading && (
              <p className="text-sm text-muted-foreground py-6 text-center">Memuat…</p>
            )}
            {!isLoading && rows.length === 0 && (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Tidak ada data rekap.
              </p>
            )}
            {rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">No. Pencatatan</th>
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium">Aktivitas</th>
                      <th className="py-2 pr-3 font-medium text-right">Jumlah</th>
                      <th className="py-2 pr-3 font-medium">Satuan</th>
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
                        className={`border-b last:border-0 ${row.voidedAt ? "opacity-50" : ""}`}
                      >
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {row.transactionNumber}
                        </td>
                        <td className="py-2.5 pr-3">{formatDate(row.createdAt)}</td>
                        <td className="py-2.5 pr-3 font-medium">{row.productName}</td>
                        <td className="py-2.5 pr-3">{row.activityLabel}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {row.quantity}
                        </td>
                        <td className="py-2.5 pr-3">{row.unit}</td>
                        <td className="py-2.5 pr-3 max-w-[12rem] truncate">
                          {row.reason || row.note || "—"}
                        </td>
                        <td className="py-2.5 pr-3">{row.officerName}</td>
                        {canManageWarehouse && (
                          <td className="py-2.5">
                            {row.canEdit ? (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleEdit(row)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  onClick={() => handleVoid(row)}
                                >
                                  Hapus
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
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
    </>
  );
}
