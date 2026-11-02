"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { stockApi } from "@/lib/api/stock-api";
import { getPeriodRange } from "@/lib/services/sales-service";
import { formatDate } from "@/lib/utils";
import type { StockMovement } from "@/types";

type RecapKind = "in" | "out" | "damaged";

function kindOf(movement: StockMovement): RecapKind {
  if (movement.type === "in") return "in";
  if (movement.reason === "Produk Rusak") return "damaged";
  return "out";
}

function qtyOf(movement: StockMovement, kind: RecapKind): number {
  if (kind === "in") return movement.quantityIn;
  return movement.quantityOut;
}

export default function StockRecapPage() {
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const range = useMemo(() => getPeriodRange("thisMonth"), []);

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

  return (
    <>
      <Header
        title="Rekap Stok"
        description="Stok masuk, stok keluar penjualan, dan stok rusak bulan ini"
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
              <p className="text-xs text-muted-foreground">{grouped.in.length} transaksi</p>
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
                    />
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

function RecapTable({
  rows,
  kind,
  isLoading,
}: {
  rows: StockMovement[];
  kind: RecapKind;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <div className="h-24 animate-pulse rounded bg-muted" />;
  }
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Belum ada data.</p>;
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{formatDate(row.createdAt)}</TableCell>
            <TableCell className="font-mono text-xs">{row.transactionNumber}</TableCell>
            <TableCell>{row.productName}</TableCell>
            <TableCell className="text-right font-medium">{qtyOf(row, kind)}</TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {row.note || row.reason || "-"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
