import { NextResponse } from "next/server";
import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

/**
 * Atur stok minimum produk (Supervisor+).
 * Mem-proxy ke PUT /api/products/:id di API Go setelah memastikan sesi valid
 * lewat probe endpoint supervisor (adjust dengan qty 0 → 400 untuk supervisor, 403 untuk kasir).
 */
export async function POST(request: Request) {
  let body: { productId?: string; minStock?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Body JSON tidak valid" }, { status: 400 });
  }

  const productId = String(body.productId || "").trim();
  const minStock = Number(body.minStock);
  if (!productId) {
    return NextResponse.json({ message: "Produk wajib diisi" }, { status: 400 });
  }
  if (!Number.isFinite(minStock) || minStock < 0) {
    return NextResponse.json({ message: "Stok minimum tidak valid" }, { status: 400 });
  }

  const authHeaders = forwardAuthHeaders(request);
  if (!("Authorization" in (authHeaders as Record<string, string>))) {
    return NextResponse.json(
      { message: "Sesi login tidak valid. Silakan login ulang." },
      { status: 401 }
    );
  }

  // Probe: Kasir ditolak 403; Supervisor mendapat 400 (qty 0 tidak valid).
  const probe = await proxyToGo("/api/inventory/store/adjust", {
    method: "POST",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      productId,
      quantity: 0,
      reason: "probe-min-stock",
    }),
    timeoutMs: 12000,
  });
  if (probe.status === 401 || probe.status === 403) {
    const payload = await probe.json().catch(() => ({}));
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message?: unknown }).message || "")
        : "";
    return NextResponse.json(
      {
        message:
          message || "Hanya Supervisor yang diizinkan mengatur stok minimum",
      },
      { status: probe.status }
    );
  }
  if (probe.status >= 500) {
    return NextResponse.json(
      { message: "Tidak dapat memverifikasi hak akses ke server stok" },
      { status: 502 }
    );
  }

  return proxyToGo(`/api/products/${encodeURIComponent(productId)}`, {
    method: "PUT",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ minStock: Math.trunc(minStock) }),
  });
}
