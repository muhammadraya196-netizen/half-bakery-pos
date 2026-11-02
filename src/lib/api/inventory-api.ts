import { STOCK_API_BASE } from "@/lib/api/stock-api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type {
  DamageHistoryItem,
  DamageHistoryResult,
  StockRequest,
  StockRequestResult,
  StockRequestStatus,
  StoreStockItem,
  StoreStockResult,
  StockStatus,
  UserRole,
} from "@/types";

export interface ActorHeaders {
  id: string;
  role: UserRole;
}

function actorHeaders(actor?: ActorHeaders): HeadersInit {
  const session = getAuthHeaders();
  if (!actor) return session;
  return {
    ...session,
    "X-User-Id": actor.id,
    "X-User-Role": actor.role,
  };
}

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function optionalText(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  return String(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

async function inventoryRequest<T>(
  path: string,
  init?: RequestInit,
  actor?: ActorHeaders
): Promise<T> {
  const headers: HeadersInit = {
    ...(init?.headers ?? {}),
    ...actorHeaders(actor),
  };
  const response = await fetch(`${STOCK_API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    const message =
      error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : "";
    throw new Error(message || `HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function mapStoreItem(value: unknown): StoreStockItem {
  const raw = asRecord(value) ?? {};
  const status = text(raw.status);
  const stockStatus: StockStatus =
    status === "out" || status === "low" || status === "safe" ? status : "safe";
  return {
    productId: text(raw.productId),
    name: text(raw.name),
    category: text(raw.category),
    sku: text(raw.sku),
    storeStock: num(raw.storeStock),
    warehouseStock: num(raw.warehouseStock),
    minStock: num(raw.minStock),
    unit: text(raw.unit) || "pcs",
    status: stockStatus,
    statusLabel: text(raw.statusLabel) || "Tersedia",
    storeListed: Boolean(raw.storeListed),
    updatedAt: text(raw.updatedAt),
  };
}

function mapRequest(value: unknown): StockRequest {
  const raw = asRecord(value) ?? {};
  const items = Array.isArray(raw.items) ? raw.items : [];
  return {
    id: text(raw.id),
    requestNumber: text(raw.requestNumber),
    status: text(raw.status) as StockRequestStatus,
    statusLabel: text(raw.statusLabel),
    requestedBy: text(raw.requestedBy),
    requestedByName: text(raw.requestedByName),
    reviewedBy: optionalText(raw.reviewedBy),
    reviewedByName: optionalText(raw.reviewedByName),
    note: optionalText(raw.note),
    reviewNote: optionalText(raw.reviewNote),
    reviewedAt: optionalText(raw.reviewedAt),
    shippedAt: optionalText(raw.shippedAt),
    receivedAt: optionalText(raw.receivedAt),
    shippedByName: optionalText(raw.shippedByName),
    receivedByName: optionalText(raw.receivedByName),
    items: items.map((item) => {
      const row = asRecord(item) ?? {};
      return {
        id: text(row.id),
        productId: text(row.productId),
        productName: text(row.productName),
        sku: text(row.sku),
        quantity: num(row.quantity),
        approvedQuantity:
          row.approvedQuantity == null ? undefined : num(row.approvedQuantity),
        shippedQuantity:
          row.shippedQuantity == null ? undefined : num(row.shippedQuantity),
        receivedQuantity:
          row.receivedQuantity == null ? undefined : num(row.receivedQuantity),
        warehouseStock:
          row.warehouseStock == null ? undefined : num(row.warehouseStock),
        unit: text(row.unit) || "pcs",
      };
    }),
    createdAt: text(raw.createdAt),
    updatedAt: text(raw.updatedAt),
  };
}

function mapDamage(value: unknown): DamageHistoryItem {
  const raw = asRecord(value) ?? {};
  return {
    id: text(raw.id),
    transactionNumber: text(raw.transactionNumber),
    createdAt: text(raw.createdAt),
    productId: text(raw.productId),
    productName: text(raw.productName),
    quantity: num(raw.quantity),
    reason: text(raw.reason),
    note: optionalText(raw.note),
    officerName: text(raw.officerName),
  };
}

export const inventoryApi = {
  storeStock(
    query: {
      search?: string;
      category?: string;
      limit?: number;
      offset?: number;
      includeHidden?: boolean;
    },
    actor: ActorHeaders
  ): Promise<StoreStockResult> {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category && query.category !== "all") params.set("category", query.category);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    if (query.includeHidden) params.set("includeHidden", "1");
    const qs = params.toString();
    return inventoryRequest<unknown>(
      `/api/inventory/store${qs ? `?${qs}` : ""}`,
      undefined,
      actor
    ).then((payload) => {
      const raw = asRecord(payload) ?? {};
      const rows = Array.isArray(raw.data) ? raw.data : [];
      return {
        data: rows.map(mapStoreItem),
        total: num(raw.total),
        limit: num(raw.limit),
        offset: num(raw.offset),
      };
    });
  },

  adjustStore(
    payload: { productId: string; quantity: number; reason: string; note?: string },
    actor: ActorHeaders
  ) {
    return inventoryRequest(
      "/api/inventory/store/adjust",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      actor
    );
  },

  unlistStore(productId: string, reason: string, actor: ActorHeaders) {
    return inventoryRequest(
      `/api/inventory/store/${encodeURIComponent(productId)}`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      },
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
    return inventoryRequest<unknown>(
      `/api/stock-requests${qs ? `?${qs}` : ""}`,
      undefined,
      actor
    ).then((payload) => {
      const raw = asRecord(payload) ?? {};
      const rows = Array.isArray(raw.data) ? raw.data : [];
      return {
        data: rows.map(mapRequest),
        total: num(raw.total),
        limit: num(raw.limit),
        offset: num(raw.offset),
      };
    });
  },

  createRequest(
    payload: {
      note?: string;
      items: Array<{ productId: string; quantity: number; unit?: string }>;
    },
    actor: ActorHeaders
  ): Promise<StockRequest> {
    return inventoryRequest<unknown>(
      "/api/stock-requests",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      actor
    ).then(mapRequest);
  },

  patchRequest(
    id: string,
    payload: { action: string; reviewNote?: string },
    actor: ActorHeaders
  ): Promise<StockRequest> {
    return inventoryRequest<unknown>(
      `/api/stock-requests/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      actor
    ).then(mapRequest);
  },

  damageHistory(
    query: {
      search?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      offset?: number;
    },
    actor: ActorHeaders
  ): Promise<DamageHistoryResult> {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.startDate) params.set("startDate", query.startDate);
    if (query.endDate) params.set("endDate", query.endDate);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    const qs = params.toString();
    return inventoryRequest<unknown>(
      `/api/inventory/damage${qs ? `?${qs}` : ""}`,
      undefined,
      actor
    ).then((payload) => {
      const raw = asRecord(payload) ?? {};
      const rows = Array.isArray(raw.data) ? raw.data : [];
      return {
        data: rows.map(mapDamage),
        total: num(raw.total),
        limit: num(raw.limit),
        offset: num(raw.offset),
      };
    });
  },
};
