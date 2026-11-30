"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCreateStockRequest,
  usePatchStockRequest,
  useReceiveStockRequest,
  useStockRequests,
  useStoreStock,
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
    case "approved":
    case "processing":
    case "awaiting_shipment":
    case "shipped":
      return "warning";
    case "rejected":
    case "cancelled":
      return "destructive";
    default:
      return "secondary";
  }
}

function StockRequestsContent() {
  const params = useSearchParams();
  const prefillProduct = params.get("productId") ?? "";
  const { canRequestStock } = usePermissions();

  const [statusFilter, setStatusFilter] = useState("all");
  const [productId, setProductId] = useState(prefillProduct);
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [receiveTarget, setReceiveTarget] = useState<StockRequest | null>(null);
  const [receivedQty, setReceivedQty] = useState<Record<string, string>>({});
  const [receiveNote, setReceiveNote] = useState("");

  const { data: storeData } = useStoreStock({ limit: 200, offset: 0 });
  const { data, isLoading, refetch } = useStockRequests({
    status: statusFilter,
    limit: 50,
    offset: 0,
  });
  const createRequest = useCreateStockRequest();
  const patchRequest = usePatchStockRequest();
  const receiveRequest = useReceiveStockRequest();

  useEffect(() => {
    if (prefillProduct) setProductId(prefillProduct);
  }, [prefillProduct]);

  const products = storeData?.data ?? [];
  const selected = useMemo(
    () => products.find((p) => p.productId === productId),
    [products, productId]
  );
  const requests = data?.data ?? [];

  const openReceive = (req: StockRequest) => {
    setReceiveTarget(req);
    setReceiveNote("");
    const next: Record<string, string> = {};
    for (const item of req.items) {
      next[item.id] = String(
        item.shippedQuantity ?? item.approvedQuantity ?? item.quantity
      );
    }
    setReceivedQty(next);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRequestStock) {
      toast.error("Akses ditolak", "Hanya Supervisor yang dapat mengajukan request.");
      return;
    }
    const qty = Number(quantity);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      toast.error("Data tidak lengkap", "Pilih produk dan jumlah > 0.");
      return;
    }
    if (selected && qty > selected.warehouseStock) {
      toast.error(
        "Melebihi stok gudang",
        `Stok gudang tersedia: ${selected.warehouseStock}`
      );
      return;
    }
    try {
      const created = await createRequest.mutateAsync({
        note: note.trim() || undefined,
        items: [{ productId, quantity: qty, unit: selected?.unit || "pcs" }],
      });
      toast.success("Request terkirim", created.requestNumber);
      setQuantity("1");
      setNote("");
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal membuat request");
    }
  };

  const runAction = async (req: StockRequest, action: string) => {
    if (!canRequestStock) return;
    const reviewNote =
      action === "reject"
        ? window.prompt("Alasan penolakan:", "") ?? ""
        : undefined;
    if (action === "reject" && !(reviewNote ?? "").trim()) {
      toast.error("Alasan wajib", "Penolakan harus menyertakan catatan.");
      return;
    }
    try {
      const updated = await patchRequest.mutateAsync({
        id: req.id,
        action,
        reviewNote: reviewNote?.trim(),
      });
      toast.success("Status diperbarui", updated.statusLabel);
      refetch();
    } catch (err) {
      toast.error("Gagal", err instanceof Error ? err.message : "Gagal memproses");
    }
  };

  const handleConfirmReceive = async () => {
    if (!receiveTarget || !canRequestStock) return;
    const items = receiveTarget.items.map((item) => {
      const shipped =
        item.shippedQuantity ?? item.approvedQuantity ?? item.quantity;
      const qty = Number(receivedQty[item.id] ?? shipped);
      return { item, shipped, qty };
    });
    for (const row of items) {
      if (!Number.isFinite(row.qty) || row.qty < 0 || row.qty > row.shipped) {
        toast.error(
          "Jumlah tidak valid",
          `${row.item.productName}: 0–${row.shipped}`
        );
        return;
      }
    }
    const hasDiff = items.some((row) => row.qty < row.shipped);
    if (hasDiff && !receiveNote.trim()) {
      toast.error(
        "Catatan selisih wajib",
        "Isi alasan jika jumlah diterima kurang dari yang dikirim."
      );
      return;
    }
    try {
      await receiveRequest.mutateAsync({
        id: receiveTarget.id,
        items: items.map((row) => ({
          itemId: row.item.id,
          receivedQuantity: row.qty,
        })),
      });
      toast.success("Stok diterima", receiveTarget.requestNumber);
      setReceiveTarget(null);
      refetch();
    } catch (err) {
      toast.error(
        "Gagal",
        err instanceof Error ? err.message : "Gagal menerima"
      );
    }
  };

  if (!canRequestStock) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Kasir tidak dapat mengajukan atau memproses request stok ke gudang.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Ajukan Request</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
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
                max={selected?.warehouseStock || undefined}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="text-sm"
              />
              {selected && (
                <p className="text-xs text-muted-foreground">
                  SKU {selected.sku} · {selected.category}
                  <br />
                  Stok gudang: {selected.warehouseStock} {selected.unit} · Stok
                  toko: {selected.storeStock}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan</Label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Opsional"
                className="text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={createRequest.isPending}>
                {createRequest.isPending ? "Mengirim…" : "Kirim Request"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Daftar Request</CardTitle>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="pending">Menunggu (PENDING)</SelectItem>
              <SelectItem value="approved">Disetujui (APPROVED)</SelectItem>
              <SelectItem value="awaiting_shipment">Menunggu Kirim</SelectItem>
              <SelectItem value="shipped">Dikirim (SHIPPED)</SelectItem>
              <SelectItem value="received">Diterima (RECEIVED)</SelectItem>
              <SelectItem value="rejected">Ditolak (REJECTED)</SelectItem>
              <SelectItem value="cancelled">Dibatalkan (CANCELLED)</SelectItem>
              <SelectItem value="completed">Selesai</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading && (
            <p className="text-sm text-muted-foreground">Memuat request…</p>
          )}
          {!isLoading && requests.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada request stok.</p>
          )}
          {requests.map((req) => (
            <div
              key={req.id}
              className="space-y-3 rounded-xl border border-border/60 bg-cream/20 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold">{req.requestNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(req.createdAt)} · {req.requestedByName}
                  </p>
                </div>
                <Badge variant={statusVariant(req.status)}>{req.statusLabel}</Badge>
              </div>
              <ul className="space-y-1 text-sm">
                {req.items.map((item) => (
                  <li key={item.id}>
                    {item.productName}{" "}
                    <span className="text-muted-foreground">
                      ({item.sku}) — diminta {item.quantity}
                      {item.shippedQuantity != null
                        ? ` · dikirim ${item.shippedQuantity}`
                        : ""}
                      {item.receivedQuantity != null
                        ? ` · diterima ${item.receivedQuantity}`
                        : ""}{" "}
                      {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
              {req.note && (
                <p className="text-xs text-muted-foreground">Catatan: {req.note}</p>
              )}
              {req.reviewNote && (
                <p className="text-xs text-muted-foreground">Review: {req.reviewNote}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {req.status === "pending" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => runAction(req, "cancel")}
                  >
                    Batalkan
                  </Button>
                )}
                {req.status === "shipped" && (
                  <Button size="sm" onClick={() => openReceive(req)}>
                    Konfirmasi Penerimaan
                  </Button>
                )}
                {(req.status === "awaiting_shipment" ||
                  req.status === "approved") && (
                  <p className="self-center text-xs text-muted-foreground">
                    Menunggu PIC Gudang mengirim stok
                  </p>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog
        open={!!receiveTarget}
        onOpenChange={(open) => !open && setReceiveTarget(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Konfirmasi Penerimaan</DialogTitle>
          </DialogHeader>
          {receiveTarget && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="font-mono font-medium">{receiveTarget.requestNumber}</p>
                <p className="text-xs text-muted-foreground">
                  Dikirim:{" "}
                  {receiveTarget.shippedAt
                    ? formatDate(receiveTarget.shippedAt)
                    : "—"}
                  {receiveTarget.shippedByName
                    ? ` · oleh ${receiveTarget.shippedByName}`
                    : ""}
                </p>
              </div>
              {receiveTarget.items.map((item) => {
                const shipped =
                  item.shippedQuantity ?? item.approvedQuantity ?? item.quantity;
                const qty = Number(receivedQty[item.id] ?? shipped);
                const diff = shipped - (Number.isFinite(qty) ? qty : shipped);
                return (
                  <div key={item.id} className="space-y-2 rounded-lg border p-3">
                    <p className="text-sm font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      SKU {item.sku} · Dikirim: {shipped} {item.unit}
                    </p>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Jumlah diterima *</Label>
                      <Input
                        type="number"
                        min={0}
                        max={shipped}
                        value={receivedQty[item.id] ?? String(shipped)}
                        onChange={(e) =>
                          setReceivedQty((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="text-sm"
                      />
                      {diff > 0 && (
                        <p className="text-xs text-amber-700">
                          Selisih {diff} akan dikembalikan ke stok gudang.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              <div className="space-y-1.5">
                <Label className="text-xs">Catatan penerimaan / selisih</Label>
                <Input
                  value={receiveNote}
                  onChange={(e) => setReceiveNote(e.target.value)}
                  placeholder="Wajib jika ada selisih"
                  className="text-sm"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiveTarget(null)}>
              Batal
            </Button>
            <Button
              onClick={handleConfirmReceive}
              disabled={receiveRequest.isPending}
            >
              {receiveRequest.isPending ? "Menyimpan…" : "Konfirmasi Terima"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StockRequestsPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Request Stok | HALF Bakery POS";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <>
      <Header
        title="Request Stok"
        description="Permintaan transfer Stok Gudang → Stok Toko. Stok baru berubah saat request selesai."
      />
      <div className="p-6">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Memuat halaman request…</p>
          }
        >
          <StockRequestsContent />
        </Suspense>
      </div>
    </>
  );
}
