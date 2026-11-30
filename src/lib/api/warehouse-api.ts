import { API_BASE_URL } from "@/lib/api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type { ActorHeaders } from "@/lib/api/inventory-api";
import type { StoreStockResult, StockRequest, StockRequestResult } from "@/types";

const WAREHOUSE_API_BASE = API_BASE_URL;

export interface WarehouseOverview {
  totalProducts: number;
  totalWarehouseStock: number;
  stockInToday: number;
  damageTotal: number;
  pendingReviewRequests: number;
  awaitingShipmentCount: number;
  recent: WarehouseMovement[];
}

export interface WarehouseMovement {
  id: string;
  transactionNumber: string;
  createdAt: string;
  productId: string;
  productName: string;
  activity: string;
  activityLabel: string;
  quantity: number;
  unit: string;
  note?: string;
  reason?: string;
  officerId: string;
  officerName: string;
  stockBefore: number;
  stockAfter: number;
  voidedAt?: string;
  canEdit: boolean;
}

export interface WarehouseMovementResult {
  data: WarehouseMovement[];
  total: number;
  limit: number;
  offset: number;
}

function actorHeaders(actor?: ActorHeaders): HeadersInit {
  const session = getAuthHeaders();
  if (!actor) return session;
  return { ...session, "X-User-Id": actor.id, "X-User-Role": actor.role };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function optionalText(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  return String(value);
}

async function request<T>(path: string, init?: RequestInit, actor?: ActorHeaders): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let response: Response;
  try {
    response = await fetch(`${WAREHOUSE_API_BASE}${path}`, {
      ...init,
      headers: { ...(init?.headers ?? {}), ...actorHeaders(actor) },
      signal: init?.signal ?? controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    const aborted =
      error instanceof Error &&
      (error.name === "AbortError" || /aborted|timeout/i.test(error.message));
    throw new Error(
      aborted
        ? "Koneksi gudang timeout. Pastikan API Go (:8080) berjalan."
        : "Tidak dapat terhubung ke server gudang. Pastikan API Go (:8080) berjalan."
    );
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    const message =
      error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : "";
    throw new Error(message || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function mapMovement(value: unknown): WarehouseMovement {
  const raw = asRecord(value) ?? {};
  return {
    id: text(raw.id),
    transactionNumber: text(raw.transactionNumber),
    createdAt: text(raw.createdAt),
    productId: text(raw.productId),
    productName: text(raw.productName),
    activity: text(raw.activity),
    activityLabel: text(raw.activityLabel),
    quantity: num(raw.quantity),
    unit: text(raw.unit) || "pcs",
    note: optionalText(raw.note),
    reason: optionalText(raw.reason),
    officerId: text(raw.officerId),
    officerName: text(raw.officerName),
    stockBefore: num(raw.stockBefore),
    stockAfter: num(raw.stockAfter),
    voidedAt: optionalText(raw.voidedAt),
    canEdit: Boolean(raw.canEdit),
  };
}

function mapOverview(value: unknown): WarehouseOverview {
  const raw = asRecord(value) ?? {};
  const recent = Array.isArray(raw.recent) ? raw.recent : [];
  return {
    totalProducts: num(raw.totalProducts),
    totalWarehouseStock: num(raw.totalWarehouseStock),
    stockInToday: num(raw.stockInToday),
    damageTotal: num(raw.damageTotal),
    pendingReviewRequests: num(raw.pendingReviewRequests),
    awaitingShipmentCount: num(raw.awaitingShipmentCount),
    recent: recent.map(mapMovement),
  };
}

export const warehouseApi = {
  overview(actor: ActorHeaders) {
    return request<unknown>("/api/warehouse/overview", undefined, actor).then(mapOverview);
  },

  stock(
    query: { search?: string; category?: string; limit?: number; offset?: number },
    actor: ActorHeaders
  ): Promise<StoreStockResult> {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category && query.category !== "all") params.set("category", query.category);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    const qs = params.toString();
    return request<unknown>(
      `/api/warehouse/stock${qs ? `?${qs}` : ""}`,
      undefined,
      actor
    ).then((payload) => {
      const raw = asRecord(payload) ?? {};
      const rows = Array.isArray(raw.data) ? raw.data : [];
      return {
        data: rows.map((row) => {
          const item = asRecord(row) ?? {};
          const statusRaw = text(item.status);
          const status =
            statusRaw === "out" || statusRaw === "low" || statusRaw === "safe"
              ? statusRaw
              : "safe";
          return {
            productId: text(item.productId),
            name: text(item.name),
            category: text(item.category),
            sku: text(item.sku),
            storeStock: num(item.storeStock),
            warehouseStock: num(item.warehouseStock),
            minStock: num(item.minStock),
            unit: text(item.unit) || "pcs",
            status,
            statusLabel: text(item.statusLabel) || "Tersedia",
            storeListed: Boolean(item.storeListed),
            updatedAt: text(item.updatedAt),
            ...(item.price != null ? { price: num(item.price) } : {}),
          };
        }),
        total: num(raw.total),
        limit: num(raw.limit),
        offset: num(raw.offset),
      };
    });
  },

  movements(
    query: {
      search?: string;
      activity?: string;
      officerId?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      offset?: number;
      includeVoided?: boolean;
    },
    actor: ActorHeaders
  ): Promise<WarehouseMovementResult> {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.activity && query.activity !== "all") params.set("activity", query.activity);
    if (query.officerId && query.officerId !== "all") params.set("officerId", query.officerId);
    if (query.startDate) params.set("startDate", query.startDate);
    if (query.endDate) params.set("endDate", query.endDate);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    if (query.includeVoided) params.set("includeVoided", "1");
    const qs = params.toString();
    return request<unknown>(`/api/warehouse/movements${qs ? `?${qs}` : ""}`, undefined, actor).then(
      (payload) => {
        const raw = asRecord(payload) ?? {};
        const rows = Array.isArray(raw.data) ? raw.data : [];
        return {
          data: rows.map(mapMovement),
          total: num(raw.total),
          limit: num(raw.limit),
          offset: num(raw.offset),
        };
      }
    );
  },

  stockIn(
    payload: { productId: string; quantity: number; unit?: string; source?: string; note?: string },
    actor: ActorHeaders
  ) {
    return request(
      "/api/warehouse/in",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      actor
    );
  },

  damage(
    payload: { productId: string; quantity: number; unit?: string; reason: string; note?: string },
    actor: ActorHeaders
  ) {
    return request(
      "/api/warehouse/damage",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      actor
    );
  },

  editMovement(
    id: string,
    payload: { quantity: number; note?: string; reason?: string },
    actor: ActorHeaders
  ) {
    return request(
      `/api/warehouse/movements/${encodeURIComponent(id)}`,
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      actor
    );
  },

  voidMovement(id: string, reason: string, actor: ActorHeaders) {
    return request(
      `/api/warehouse/movements/${encodeURIComponent(id)}/void`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      },
      actor
    );
  },

  reviewRequest(
    id: string,
    payload: {
      action: "approve" | "reject";
      reviewNote?: string;
      items?: Array<{ itemId: string; approvedQuantity: number }>;
    },
    actor: ActorHeaders
  ): Promise<StockRequest> {
    return request(
      `/api/stock-requests/${encodeURIComponent(id)}/review`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      actor
    );
  },

  shipRequest(id: string, actor: ActorHeaders): Promise<StockRequest> {
    return request(
      `/api/stock-requests/${encodeURIComponent(id)}/ship`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
      actor
    );
  },

  receiveRequest(
    id: string,
    payload: { items?: Array<{ itemId: string; receivedQuantity: number }> },
    actor: ActorHeaders
  ): Promise<StockRequest> {
    return request(
      `/api/stock-requests/${encodeURIComponent(id)}/receive`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      actor
    );
  },

  listRequests(
    query: { status?: string; limit?: number; offset?: number },
    actor: ActorHeaders
  ): Promise<StockRequestResult> {
    const params = new URLSearchParams();
    if (query.status && query.status !== "all") params.set("status", query.status);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    const qs = params.toString();
    return request(`/api/stock-requests${qs ? `?${qs}` : ""}`, undefined, actor);
  },
};
