import { mapStockProduct, STOCK_API_BASE } from "@/lib/api/stock-api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type { Product, ProductQuery, PaginatedResponse } from "@/types";
import type { ProductFormData } from "@/lib/validations/product";

/** Bangun query string dari ProductQuery (hanya field yang terisi). */
export function buildProductQueryString(query: ProductQuery): string {
  const params = new URLSearchParams();

  if (query.search) params.set("search", query.search);
  if (query.category && query.category !== "all")
    params.set("category", query.category);
  if (query.status && query.status !== "all")
    params.set("status", query.status);
  if (typeof query.minPrice === "number")
    params.set("minPrice", String(query.minPrice));
  if (typeof query.maxPrice === "number")
    params.set("maxPrice", String(query.maxPrice));
  if (typeof query.minStock === "number")
    params.set("minStock", String(query.minStock));
  if (typeof query.limit === "number") params.set("limit", String(query.limit));
  if (typeof query.offset === "number")
    params.set("offset", String(query.offset));

  return params.toString();
}

async function productRequest<T>(path: string, init?: RequestInit): Promise<T> {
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
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function asProductArray(payload: unknown): Product[] {
  if (Array.isArray(payload)) return payload.map(mapStockProduct);
  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as PaginatedResponse<Product>).data)
  ) {
    return (payload as PaginatedResponse<Product>).data.map(mapStockProduct);
  }
  return [];
}

function asPaginated(
  payload: unknown,
  query: ProductQuery
): PaginatedResponse<Product> {
  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as PaginatedResponse<Product>).data)
  ) {
    const page = payload as PaginatedResponse<Product>;
    return {
      data: page.data.map(mapStockProduct),
      total: page.total ?? page.data.length,
      limit: page.limit ?? query.limit ?? page.data.length,
      offset: page.offset ?? query.offset ?? 0,
    };
  }

  const list = asProductArray(payload);
  const limit = query.limit ?? list.length;
  const offset = query.offset ?? 0;
  return {
    data: list.slice(offset, offset + limit),
    total: list.length,
    limit,
    offset,
  };
}

/**
 * Layer Product API → API Go di NEXT_PUBLIC_API_URL.
 * Tidak memakai mock data / route Next.js lokal.
 */
export const productApi = {
  /** List penuh (array) — kompatibel dengan pemakaian lama (POS, menu). */
  async list(query: ProductQuery = {}): Promise<Product[]> {
    const qs = buildProductQueryString({
      ...query,
      limit: undefined,
      offset: undefined,
    });
    const payload = await productRequest<unknown>(
      `/api/products${qs ? `?${qs}` : ""}`
    );
    return asProductArray(payload);
  },

  /** List paginasi (envelope) — wajib menyertakan limit. */
  async paginated(query: ProductQuery): Promise<PaginatedResponse<Product>> {
    const qs = buildProductQueryString(query);
    const payload = await productRequest<unknown>(
      `/api/products${qs ? `?${qs}` : ""}`
    );
    return asPaginated(payload, query);
  },

  async create(data: ProductFormData): Promise<Product> {
    const created = await productRequest<unknown>("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return mapStockProduct(created);
  },

  async update(
    id: string,
    data: Partial<ProductFormData> & { minStock?: number; image?: string }
  ): Promise<Product> {
    const updated = await productRequest<unknown>(`/api/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return mapStockProduct(updated);
  },

  remove(id: string): Promise<unknown> {
    return productRequest(`/api/products/${id}`, { method: "DELETE" });
  },
};
