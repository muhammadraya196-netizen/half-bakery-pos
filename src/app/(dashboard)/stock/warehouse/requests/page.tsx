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
  const [reviewTarget, setReviewTarget] = useState<StockRequest | null>(null);
  const [approvedQty, setApprovedQty] = useState<Record<string, string>>({});
  const [reviewNote, setReviewNote] = useState("");

  const { data, isLoading, refetch } = useStockRequests({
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

  const handleShip = async (req: StockRequest) => {
    if (!canReviewWarehouseRequests) return;
    try {
      await ship.mutateAsync(req.id);
      toast.success("Stok dikirim", req.requestNumber);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal mengirim");
    }
  };

  const flatRows = useMemo(() => {
    const rows: Array<{
      req: StockRequest;
      productName: string;
      quantity: number;
      warehouseStock?: number;
    }> = [];
    for (const req of requests) {
      for (const item of req.items) {
        rows.push({
          req,
          productName: item.productName,
          quantity: item.quantity,
          warehouseStock: item.warehouseStock,
        });
      }
      if (req.items.length === 0) {
        rows.push({ req, productName: "—", quantity: 0 });
      }
    }
    return rows;
  }, [requests]);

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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-52 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="pending">Menunggu Review</SelectItem>
                <SelectItem value="awaiting_shipment">Menunggu Pengiriman</SelectItem>
                <SelectItem value="shipped">Dikirim</SelectItem>
                <SelectItem value="completed">Selesai</SelectItem>
                <SelectItem value="rejected">Ditolak</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <p className="text-sm text-muted-foreground">Memuat…</p>
            )}
            {!isLoading && flatRows.length === 0 && (
              <p className="text-sm text-muted-foreground">Belum ada request.</p>
            )}
            {flatRows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">No. Request</th>
                      <th className="py-2 pr-3 font-medium">Tanggal</th>
                      <th className="py-2 pr-3 font-medium">Supervisor</th>
                      <th className="py-2 pr-3 font-medium">Produk</th>
                      <th className="py-2 pr-3 font-medium text-right">Diminta</th>
                      <th className="py-2 pr-3 font-medium text-right">Stok Gudang</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flatRows.map(({ req, productName, quantity, warehouseStock }, idx) => (
                      <tr key={`${req.id}-${idx}`} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {req.requestNumber}
                        </td>
                        <td className="py-2.5 pr-3">{formatDate(req.createdAt)}</td>
                        <td className="py-2.5 pr-3">{req.requestedByName}</td>
                        <td className="py-2.5 pr-3 font-medium">{productName}</td>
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
                                  onClick={() => handleShip(req)}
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
                <div key={item.id} className="rounded-lg border p-3 space-y-2">
                  <p className="font-medium text-sm">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    Diminta: {item.quantity} · Stok gudang: {item.warehouseStock ?? 0}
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
    </>
  );
}
