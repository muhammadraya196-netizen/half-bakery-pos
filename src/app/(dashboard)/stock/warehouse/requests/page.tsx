"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useReviewStockRequest,
  useShipStockRequest,
  useStockRequests,
} from "@/hooks/use-stock";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "@/stores/toast-store";
import { formatDate } from "@/lib/utils";
import type { StockRequest } from "@/types";

function statusVariant(
  status: string
): "secondary" | "warning" | "success" | "destructive" {
  switch (status) {
    case "completed":
    case "received":
      return "success";
    case "awaiting_shipment":
    case "approved":
    case "shipped":
      return "warning";
    case "rejected":
    case "cancelled":
      return "destructive";
    default:
      return "secondary";
  }
}

export default function WarehouseRequestsPage() {
  const { canReviewWarehouseRequests, canViewWarehouse } = usePermissions();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [reviewTarget, setReviewTarget] = useState<StockRequest | null>(null);
  const [shipTarget, setShipTarget] = useState<StockRequest | null>(null);
  const [approvedQty, setApprovedQty] = useState<Record<string, string>>({});
  const [reviewNote, setReviewNote] = useState("");

  const { data, isLoading, isError, error, refetch } = useStockRequests({
    status: statusFilter,
    limit: 50,
    offset: 0,
  });
  const review = useReviewStockRequest();
  const ship = useShipStockRequest();

  useEffect(() => {
    const prev = document.title;
    document.title = "Request Stok dari Toko | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  const requests = data?.data ?? [];

  const openReview = (req: StockRequest) => {
    setReviewTarget(req);
    setReviewNote("");
    const next: Record<string, string> = {};
    for (const item of req.items) {
      const max = Math.min(item.quantity, item.warehouseStock ?? item.quantity);
      next[item.id] = String(max);
    }
    setApprovedQty(next);
  };

  const handleApprove = async () => {
    if (!reviewTarget) return;
    const items = reviewTarget.items.map((item) => ({
      itemId: item.id,
      approvedQuantity: Number(approvedQty[item.id] || 0),
    }));
    for (const item of reviewTarget.items) {
      const qty = Number(approvedQty[item.id] || 0);
      const wh = item.warehouseStock ?? 0;
      if (qty <= 0 || qty > item.quantity || qty > wh) {
        toast.error(
          "Jumlah tidak valid",
          `${item.productName}: max ${Math.min(item.quantity, wh)}`
        );
        return;
      }
    }
    try {
      await review.mutateAsync({
        id: reviewTarget.id,
        action: "approve",
        reviewNote: reviewNote.trim() || undefined,
        items,
      });
      toast.success("Request disetujui", reviewTarget.requestNumber);
      setReviewTarget(null);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal review");
    }
  };

  const handleReject = async () => {
    if (!reviewTarget) return;
    if (!reviewNote.trim()) {
      toast.error("Catatan wajib", "Tolak request harus menyertakan catatan.");
      return;
    }
    try {
      await review.mutateAsync({
        id: reviewTarget.id,
        action: "reject",
        reviewNote: reviewNote.trim(),
      });
      toast.success("Request ditolak", reviewTarget.requestNumber);
      setReviewTarget(null);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal menolak");
    }
  };

  const handleShip = async () => {
    if (!canReviewWarehouseRequests || !shipTarget) return;
    try {
      await ship.mutateAsync(shipTarget.id);
      toast.success(
        "Stok dikirim",
        `${shipTarget.requestNumber} — stok gudang berkurang, menunggu konfirmasi Supervisor.`
      );
      setShipTarget(null);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal mengirim");
    }
  };

  const flatRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows: Array<{
      req: StockRequest;
      productName: string;
      sku: string;
      quantity: number;
      warehouseStock?: number;
    }> = [];
    for (const req of requests) {
      for (const item of req.items) {
        const hay = `${req.requestNumber} ${req.requestedByName} ${item.productName} ${item.sku}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        rows.push({
          req,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          warehouseStock: item.warehouseStock,
        });
      }
      if (req.items.length === 0) {
        const hay = `${req.requestNumber} ${req.requestedByName}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        rows.push({ req, productName: "—", sku: "—", quantity: 0 });
      }
    }
    return rows;
  }, [requests, search]);

  if (!canViewWarehouse) {
    return (
      <>
        <Header title="Request Stok dari Toko" description="Akses terbatas" />
        <div className="p-6 text-sm text-muted-foreground">Tidak memiliki akses.</div>
      </>
    );
  }

  return (
    <>
      <Header
        title="Request Stok dari Toko"
        description="Review permintaan Supervisor, setujui jumlah, lalu kirim ke toko"
      />
      <div className="space-y-6 p-6">
        <Card>
          <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Daftar Request</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. request / produk / SKU…"
                className="h-8 w-56 text-sm"
              />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 w-52 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua status</SelectItem>
                  <SelectItem value="pending">PENDING</SelectItem>
                  <SelectItem value="approved">APPROVED</SelectItem>
                  <SelectItem value="awaiting_shipment">Menunggu Kirim</SelectItem>
                  <SelectItem value="shipped">SHIPPED</SelectItem>
                  <SelectItem value="received">RECEIVED</SelectItem>
                  <SelectItem value="completed">Selesai</SelectItem>
                  <SelectItem value="rejected">REJECTED</SelectItem>
                  <SelectItem value="cancelled">CANCELLED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <p className="text-sm text-muted-foreground">Memuat…</p>
            )}
            {isError && (
              <div className="space-y-2 py-6 text-center">
                <p className="text-sm font-medium">Gagal memuat request</p>
                <p className="text-xs text-muted-foreground">
                  {error instanceof Error ? error.message : "Coba lagi."}
                </p>
                <Button size="sm" variant="outline" onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
            )}
            {!isLoading && !isError && flatRows.length === 0 && (
              <p className="text-sm text-muted-foreground">Belum ada request.</p>
            )}
            {flatRows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">No. Request</th>
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Supervisor</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium">SKU</th>
                      <th className="py-2 pr-3 text-right font-medium">Diminta</th>
                      <th className="py-2 pr-3 text-right font-medium">Stok Gudang</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flatRows.map(({ req, productName, sku, quantity, warehouseStock }, idx) => (
                      <tr key={`${req.id}-${idx}`} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {req.requestNumber}
                        </td>
                        <td className="py-2.5 pr-3">{formatDate(req.createdAt)}</td>
                        <td className="py-2.5 pr-3">{req.requestedByName}</td>
                        <td className="py-2.5 pr-3 font-medium">{productName}</td>
                        <td className="py-2.5 pr-3 font-mono text-xs">{sku}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{quantity}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {warehouseStock ?? "—"}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge variant={statusVariant(req.status)}>
                            {req.statusLabel}
                          </Badge>
                        </td>
                        <td className="py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {canReviewWarehouseRequests && req.status === "pending" && (
                              <Button size="sm" onClick={() => openReview(req)}>
                                Review
                              </Button>
                            )}
                            {canReviewWarehouseRequests &&
                              (req.status === "awaiting_shipment" ||
                                req.status === "approved") && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setShipTarget(req)}
                                >
                                  Kirim
                                </Button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(reviewTarget)} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review Request {reviewTarget?.requestNumber}</DialogTitle>
          </DialogHeader>
          {reviewTarget && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Supervisor: {reviewTarget.requestedByName}
              </p>
              {reviewTarget.items.map((item) => (
                <div key={item.id} className="space-y-2 rounded-lg border p-3">
                  <p className="text-sm font-medium">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    SKU {item.sku} · Diminta: {item.quantity} · Stok gudang:{" "}
                    {item.warehouseStock ?? 0}
                  </p>
                  <div className="space-y-1">
                    <Label className="text-xs">Jumlah disetujui</Label>
                    <Input
                      type="number"
                      min={1}
                      max={Math.min(item.quantity, item.warehouseStock ?? item.quantity)}
                      value={approvedQty[item.id] ?? ""}
                      onChange={(e) =>
                        setApprovedQty((cur) => ({ ...cur, [item.id]: e.target.value }))
                      }
                      className="text-sm"
                    />
                  </div>
                </div>
              ))}
              <div className="space-y-1">
                <Label className="text-xs">Catatan PIC</Label>
                <Input
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="destructive" onClick={handleReject} disabled={review.isPending}>
                  Tolak
                </Button>
                <Button onClick={handleApprove} disabled={review.isPending}>
                  Setujui
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(shipTarget)} onOpenChange={(o) => !o && setShipTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pengiriman</DialogTitle>
          </DialogHeader>
          {shipTarget && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {shipTarget.requestNumber} · {shipTarget.requestedByName}
              </p>
              <p className="text-xs text-amber-800">
                Setelah dikonfirmasi, stok gudang berkurang. Stok toko baru bertambah saat
                Supervisor mengonfirmasi penerimaan.
              </p>
              <ul className="space-y-2 text-sm">
                {shipTarget.items.map((item) => (
                  <li key={item.id} className="rounded-lg border p-3">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      SKU {item.sku} · Dikirim:{" "}
                      {item.approvedQuantity ?? item.quantity} {item.unit} · Stok gudang:{" "}
                      {item.warehouseStock ?? 0}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShipTarget(null)}>
                  Batal
                </Button>
                <Button onClick={handleShip} disabled={ship.isPending}>
                  {ship.isPending ? "Mengirim…" : "Konfirmasi Kirim"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
