import { getAuthHeaders } from "@/lib/auth-headers";
import type {
  Order,
  PaginatedResponse,
  Product,
  ProductQuery,
  StockMovement,
  StockMovementInput,
  StockOverview,
  StockQuery,
  StockResult,
  StockOutReason,
  StockStatus,
} from "@/types";

/**
 * Same-origin ke proxy Next.js → API Go.
 * Browser tidak memanggil :8080 langsung, sehingga POS, produk, stok,
 * dan penjualan memakai sumber data operasional yang sama.
 */
export const STOCK_API_BASE = "";

export function buildStockQueryString(query: StockQuery): string {
  const params = new URLSearchParams();

  if (query.startDate) params.set("startDate", query.startDate);
  if (query.endDate) params.set("endDate", query.endDate);
  if (query.search) params.set("search", query.search);
  if (query.productId && query.productId !== "all")
    params.set("productId", query.productId);
  if (query.supplier && query.supplier !== "all")
    params.set("supplier", query.supplier);
  if (query.type && query.type !== "all") params.set("type", query.type);
  if (typeof query.limit === "number") params.set("limit", String(query.limit));
  if (typeof query.offset === "number")
    params.set("offset", String(query.offset));

  return params.toString();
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

function optionalNumber(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Satu baris mutasi sesuai JSON `movementJSON` di API. */
export function mapStockMovement(value: unknown): StockMovement {
  const raw = asRecord(value) ?? {};
  const type = raw.type === "out" ? "out" : "in";
  return {
    id: text(raw.id),
    transactionNumber: text(raw.transactionNumber),
    type,
    productId: text(raw.productId),
    productName: text(raw.productName),
    category: text(raw.category),
    supplier: optionalText(raw.supplier),
    unit: optionalText(raw.unit),
    quantityIn: num(raw.quantityIn),
    quantityOut: num(raw.quantityOut),
    stockBefore: num(raw.stockBefore),
    stockAfter: num(raw.stockAfter),
    purchasePrice: optionalNumber(raw.purchasePrice),
    totalPrice: optionalNumber(raw.totalPrice),
    reason: optionalText(raw.reason) as StockOutReason | undefined,
    note: optionalText(raw.note),
    officerId: text(raw.officerId),
    officerName: text(raw.officerName),
    createdAt: text(raw.createdAt),
  };
}

export function mapStockOverview(value: unknown): StockOverview {
  const raw = asRecord(value) ?? {};
  const summary = asRecord(raw.summary) ?? {};
  const products = Array.isArray(raw.products) ? raw.products : [];
  return {
    summary: {
      totalProducts: num(summary.totalProducts),
      totalStock: num(summary.totalStock),
      totalStockInToday: num(summary.totalStockInToday),
      totalStockOutToday: num(summary.totalStockOutToday),
      lowStockCount: num(summary.lowStockCount),
      outOfStockCount: num(summary.outOfStockCount),
    },
    products: products.map((item) => {
      const product = asRecord(item) ?? {};
      const status = text(product.status);
      const stockStatus: StockStatus =
        status === "out" || status === "low" || status === "safe" ? status : "safe";
      return {
        productId: text(product.productId),
        name: text(product.name),
        category: text(product.category),
        currentStock: num(product.currentStock),
        totalIn: num(product.totalIn),
        totalOut: num(product.totalOut),
        minStock: num(product.minStock),
        status: stockStatus,
      };
    }),
  };
}

export function mapStockResult(value: unknown, query: StockQuery): StockResult {
  const raw = asRecord(value);
  const rows = Array.isArray(value)
    ? value
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  return {
    data: rows.map(mapStockMovement),
    total: raw ? num(raw.total) : rows.length,
    limit: raw && raw.limit != null ? num(raw.limit) : (query.limit ?? rows.length),
    offset: raw && raw.offset != null ? num(raw.offset) : (query.offset ?? 0),
  };
}

/** Produk katalog API, dipakai dropdown stok masuk/keluar. */
export function mapStockProduct(value: unknown): Product {
  const raw = asRecord(value) ?? {};
  const badge = raw.badge === "new" || raw.badge === "limited" ? raw.badge : undefined;
  return {
    id: text(raw.id),
    name: text(raw.name),
    description: text(raw.description),
    price: num(raw.price),
    stock: num(raw.stock),
    category: text(raw.category),
    image: optionalText(raw.image),
    sku: text(raw.sku),
    rating: optionalNumber(raw.rating),
    isBestSeller: Boolean(raw.isBestSeller),
    isCustomerFavorite: Boolean(raw.isCustomerFavorite),
    badge,
    minStock: optionalNumber(raw.minStock),
    ...(raw.warehouseStock != null
      ? { warehouseStock: num(raw.warehouseStock) }
      : {}),
    createdAt: text(raw.createdAt),
    updatedAt: text(raw.updatedAt),
  };
}

async function stockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: HeadersInit = {
    ...(init?.headers ?? {}),
    ...getAuthHeaders(),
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
  return response.json() as Promise<T>;
}

interface ApiUser {
  id: string;
  name: string;
  email: string;
}

async function listApiUsers(): Promise<ApiUser[]> {
  const payload = await stockRequest<unknown>("/api/users?limit=100&offset=0");
  const raw = asRecord(payload);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  return rows.map((item) => {
    const user = asRecord(item) ?? {};
    return {
      id: text(user.id),
      name: text(user.name),
      email: text(user.email),
    };
  });
}

/** Samakan petugas form dengan user yang benar-benar ada di API. */
async function resolveOfficer(input: StockMovementInput): Promise<{
  officerId: string;
  officerName: string;
}> {
  const users = await listApiUsers();
  const email = input.officerEmail?.trim().toLowerCase();
  const match =
    users.find((user) => user.id === input.officerId) ??
    (email ? users.find((user) => user.email.toLowerCase() === email) : undefined) ??
    users.find((user) => user.name === input.officerName);
  if (!match) {
    throw new Error("Petugas tidak ditemukan");
  }
  return { officerId: match.id, officerName: match.name };
}

async function findSavedOrder(id: string, orderNumber: string): Promise<{
  id: string;
  orderNumber: string;
  cashierId: string;
  cashierName: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  changeAmount: number;
  cashReceived?: number;
  createdAt: string;
} | null> {
  const payload = await stockRequest<unknown>(
    `/api/orders?search=${encodeURIComponent(orderNumber)}&limit=10&offset=0`
  );
  const raw = asRecord(payload);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  for (const item of rows) {
    const order = asRecord(item);
    if (!order || text(order.id) !== id) continue;
    return {
      id: text(order.id),
      orderNumber: text(order.orderNumber),
      cashierId: text(order.cashierId),
      cashierName: text(order.cashierName),
      subtotal: num(order.subtotal),
      tax: num(order.tax),
      discount: num(order.discount),
      total: num(order.total),
      changeAmount: num(order.changeAmount),
      cashReceived: optionalNumber(order.cashReceived),
      createdAt: text(order.createdAt),
    };
  }
  return null;
}

function mapProductList(payload: unknown): Product[] {
  const raw = asRecord(payload);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  return rows.map(mapStockProduct);
}

/** Stock API layer (terpisah dari hook & UI). */
export const stockApi = {
  movements(query: StockQuery): Promise<StockResult> {
    const qs = buildStockQueryString(query);
    return stockRequest<unknown>(`/api/stock${qs ? `?${qs}` : ""}`).then((payload) =>
      mapStockResult(payload, query)
    );
  },

  overview(): Promise<StockOverview> {
    return stockRequest<unknown>("/api/stock/overview").then(mapStockOverview);
  },

  products(): Promise<Product[]> {
    return stockRequest<unknown>("/api/products").then(mapProductList);
  },

  productsPage(query: ProductQuery): Promise<PaginatedResponse<Product>> {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category && query.category !== "all") params.set("category", query.category);
    if (typeof query.limit === "number") params.set("limit", String(query.limit));
    if (typeof query.offset === "number") params.set("offset", String(query.offset));
    const qs = params.toString();
    return stockRequest<unknown>(`/api/products${qs ? `?${qs}` : ""}`).then((payload) => {
      const raw = asRecord(payload);
      const rows = mapProductList(payload);
      return {
        data: rows,
        total: raw && raw.total != null ? num(raw.total) : rows.length,
        limit: raw && raw.limit != null ? num(raw.limit) : (query.limit ?? rows.length),
        offset: raw && raw.offset != null ? num(raw.offset) : (query.offset ?? 0),
      };
    });
  },

  async createOrder(
    payload: Omit<Order, "id" | "orderNumber" | "createdAt" | "status"> & {
      cashierEmail?: string;
    }
  ): Promise<Order> {
    const cashier = await resolveOfficer({
      type: "out",
      productId: payload.items[0]?.productId ?? "",
      quantity: 1,
      officerId: payload.cashierId,
      officerName: payload.cashierName,
      officerEmail: payload.cashierEmail,
    });
    const items = payload.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: Math.round(item.quantity),
      price: Math.round(item.price),
    }));
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(payload.tax);
    const discount = Math.round(payload.discount);
    const total = Math.max(0, subtotal + tax - discount);
    const payments = (payload.payments ?? []).map((line) => ({
      method: line.method,
      amount: Math.round(line.amount),
      ...(line.cashReceived !== undefined
        ? { cashReceived: Math.round(line.cashReceived) }
        : {}),
    }));
    if (payments.length === 1) {
      payments[0].amount = total;
    } else if (payments.length > 1) {
      const paid = payments.reduce((sum, line) => sum + line.amount, 0);
      payments[payments.length - 1].amount += total - paid;
    }
    const cashReceived =
      payload.cashReceived === undefined ? undefined : Math.round(payload.cashReceived);
    const changeAmount =
      payments.length === 1 && payments[0].method === "cash"
        ? Math.max(0, (payments[0].cashReceived ?? payments[0].amount) - total)
        : Math.max(0, Math.round(payload.changeAmount ?? 0));

    const created = await stockRequest<unknown>("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        subtotal,
        tax,
        discount,
        total,
        paymentMethod: payload.paymentMethod,
        payments,
        cashierId: cashier.officerId,
        cashierName: cashier.officerName,
        customerName: payload.customerName,
        notes: payload.notes,
        ...(cashReceived !== undefined ? { cashReceived } : {}),
        changeAmount,
      }),
    });
    const raw = asRecord(created) ?? {};
    const id = text(raw.id);
    const orderNumber = text(raw.orderNumber);
    if (!id || !orderNumber) {
      throw new Error("Order belum tersimpan di database");
    }
    const saved = await findSavedOrder(id, orderNumber);
    if (!saved) {
      throw new Error("Order belum tersimpan di database");
    }
    return {
      ...payload,
      id: saved.id,
      orderNumber: saved.orderNumber,
      status: "completed",
      cashierId: saved.cashierId || cashier.officerId,
      cashierName: saved.cashierName || cashier.officerName,
      subtotal: saved.subtotal,
      tax: saved.tax,
      discount: saved.discount,
      total: saved.total,
      changeAmount: saved.changeAmount,
      cashReceived: saved.cashReceived,
      createdAt: saved.createdAt,
    };
  },

  async create(payload: StockMovementInput): Promise<StockMovement> {
    const officer = await resolveOfficer(payload);
    const body = {
      type: payload.type,
      productId: payload.productId,
      supplier: payload.supplier,
      unit: payload.unit,
      quantity: payload.quantity,
      purchasePrice: payload.purchasePrice,
      reason: payload.reason,
      note: payload.note,
      officerId: officer.officerId,
      officerName: officer.officerName,
    };
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      "X-User-Id": officer.officerId,
    };
    if (payload.officerRole) {
      headers["X-User-Role"] = payload.officerRole;
    }
    const created = await stockRequest<unknown>("/api/stock", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    return mapStockMovement(created);
  },
};
