"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { stockApi } from "@/lib/api/stock-api";
import { useVoidStoreMovement } from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { getPeriodRange } from "@/lib/services/sales-service";
import { formatDate } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { StockMovement } from "@/types";

type RecapKind = "in" | "out" | "damaged";

function kindOf(movement: StockMovement): RecapKind {
  if (movement.type === "in") return "in";
  if (
    movement.reason === "Produk Rusak" ||
    movement.reason === "Produk Kedaluwarsa" ||
    movement.reason === "Kemasan Rusak" ||
    movement.reason === "Produk Tidak Layak Jual" ||
    movement.reason === "Kerusakan Lainnya" ||
    movement.reason === "Kadaluarsa"
  ) {
    return "damaged";
  }
  return "out";
}

function qtyOf(movement: StockMovement, kind: RecapKind): number {
  if (kind === "in") return movement.quantityIn;
  return movement.quantityOut;
}

function canVoidRow(movement: StockMovement, kind: RecapKind): boolean {
  if (kind === "damaged") return true;
  if (kind === "in" && (movement.reason === "Penyesuaian Stok Toko" || movement.note?.includes("Penyesuaian") || movement.note?.includes("Koreksi"))) {
    return true;
  }
  if (kind === "out" && movement.reason === "Penyesuaian Stok Toko") return true;
  return false;
}

export default function StockRecapPage() {
  const { canManageStoreStock } = usePermissions();
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [voidTarget, setVoidTarget] = useState<StockMovement | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const range = useMemo(() => getPeriodRange("thisMonth"), []);
  const voidMovement = useVoidStoreMovement();

  useEffect(() => {
    const prev = document.title;
    document.title = "Rekap Stok | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["stock", "recap", range.startDate, range.endDate, appliedSearch],
    queryFn: () =>
      stockApi.movements({
        startDate: range.startDate,
        endDate: range.endDate,
        search: appliedSearch || undefined,
        limit: 500,
        offset: 0,
      }),
  });

  const movements = data?.data ?? [];
  const grouped = useMemo(() => {
    const buckets: Record<RecapKind, StockMovement[]> = {
      in: [],
      out: [],
      damaged: [],
    };
    for (const movement of movements) {
      buckets[kindOf(movement)].push(movement);
    }
    return buckets;
  }, [movements]);

  const totals = {
    in: grouped.in.reduce((sum, row) => sum + row.quantityIn, 0),
    out: grouped.out.reduce((sum, row) => sum + row.quantityOut, 0),
    damaged: grouped.damaged.reduce((sum, row) => sum + row.quantityOut, 0),
  };

  const handleVoid = async () => {
    if (!voidTarget || !voidReason.trim()) {
      toast.error("Alasan wajib", "Isi alasan pembatalan.");
      return;
    }
    try {
      await voidMovement.mutateAsync({
        id: voidTarget.id,
        reason: voidReason.trim(),
      });
      toast.success("Pencatatan dihapus", voidTarget.transactionNumber);
      setVoidTarget(null);
      refetch();
    } catch (err) {
      toast.error(
        "Gagal",
        err instanceof Error ? err.message : "Gagal menghapus pencatatan"
      );
    }
  };

  return (
    <>
      <Header
        title="Rekap Stok"
        description="Stok masuk, stok keluar, dan stok rusak. Supervisor dapat menghapus stok rusak/penyesuaian."
      />
      <div className="space-y-6 p-6">
        <form
          className="flex max-w-md gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedSearch(search.trim());
          }}
        >
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari produk atau nomor transaksi"
          />
          <Button type="submit" variant="secondary">
            Cari
          </Button>
        </form>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rekap Stok Masuk
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{totals.in}</p>
              <p className="text-xs text-muted-foreground">
                {grouped.in.length} transaksi
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rekap Stok Keluar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{totals.out}</p>
              <p className="text-xs text-muted-foreground">
                {grouped.out.length} transaksi penjualan dan keluar lain
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rekap Stok Rusak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{totals.damaged}</p>
              <p className="text-xs text-muted-foreground">
                {grouped.damaged.length} transaksi, stok sudah dikurangi
              </p>
            </CardContent>
          </Card>
        </div>

        {isError ? (
          <div className="py-12 text-center">
            <p className="font-medium">Gagal memuat rekap stok</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Terjadi kesalahan."}
            </p>
            <Button className="mt-4" variant="outline" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <Tabs defaultValue="in">
                <TabsList>
                  <TabsTrigger value="in">Stok Masuk</TabsTrigger>
                  <TabsTrigger value="out">Stok Keluar</TabsTrigger>
                  <TabsTrigger value="damaged">Stok Rusak</TabsTrigger>
                </TabsList>
                {(["in", "out", "damaged"] as const).map((kind) => (
                  <TabsContent key={kind} value={kind} className="mt-4">
                    <RecapTable
                      rows={grouped[kind]}
                      kind={kind}
                      isLoading={isLoading}
                      canManage={canManageStoreStock}
                      onVoid={(row) => {
                        setVoidTarget(row);
                        setVoidReason("");
                      }}
                    />
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog
        open={Boolean(voidTarget)}
        onOpenChange={(o) => !o && setVoidTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Pencatatan Stok</DialogTitle>
          </DialogHeader>
          {voidTarget && (
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="font-mono text-xs">{voidTarget.transactionNumber}</p>
                <p className="font-medium">{voidTarget.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {voidTarget.reason || voidTarget.note || "—"}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Alasan pembatalan *</Label>
                <Input
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="Wajib untuk audit"
                  className="text-sm"
                />
              </div>
              <p className="text-xs text-amber-800">
                Data tidak dihapus permanen (soft-void). Stok toko akan
                disesuaikan kembali.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidTarget(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleVoid}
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

function RecapTable({
  rows,
  kind,
  isLoading,
  canManage,
  onVoid,
}: {
  rows: StockMovement[];
  kind: RecapKind;
  isLoading: boolean;
  canManage?: boolean;
  onVoid?: (row: StockMovement) => void;
}) {
  if (isLoading) {
    return <div className="h-24 animate-pulse rounded bg-muted" />;
  }
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Belum ada data.
      </p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead>No. Transaksi</TableHead>
          <TableHead>Produk</TableHead>
          <TableHead className="text-right">Jumlah</TableHead>
          <TableHead>Keterangan</TableHead>
          {canManage && <TableHead>Aksi</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{formatDate(row.createdAt)}</TableCell>
            <TableCell className="font-mono text-xs">
              {row.transactionNumber}
            </TableCell>
            <TableCell>{row.productName}</TableCell>
            <TableCell className="text-right font-medium">
              {qtyOf(row, kind)}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {row.note || row.reason || "-"}
            </TableCell>
            {canManage && (
              <TableCell>
                {canVoidRow(row, kind) ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => onVoid?.(row)}
                  >
                    Hapus
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">Terkunci</span>
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
