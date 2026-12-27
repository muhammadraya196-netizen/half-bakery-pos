import { STOCK_API_BASE } from "@/lib/api/stock-api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type { Order, OrderItem, OrderPayment, OrderStatus, PaymentMethod, SalesQuery, SalesResult } from "@/types";
import { PAYMENT_METHOD_VALUES } from "@/types";

/** Bangun query string dari SalesQuery (hanya field terisi). */
export function buildSalesQueryString(query: SalesQuery): string {
  const params = new URLSearchParams();

  if (query.startDate) params.set("startDate", query.startDate);
  if (query.endDate) params.set("endDate", query.endDate);
  if (query.search) params.set("search", query.search);
  if (query.status && query.status !== "all")
    params.set("status", query.status);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortDir) params.set("sortDir", query.sortDir);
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

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function paymentMethod(value: unknown): PaymentMethod {
  const method = text(value);
  return PAYMENT_METHOD_VALUES.includes(method as PaymentMethod)
    ? (method as PaymentMethod)
    : "cash";
}

function orderStatus(value: unknown): OrderStatus {
  const status = text(value);
  if (
    status === "pending" ||
    status === "completed" ||
    status === "cancelled" ||
    status === "refunded"
  ) {
    return status;
  }
  return "completed";
}

function mapOrder(value: unknown): Order {
  const raw = asRecord(value) ?? {};
  const items = Array.isArray(raw.items) ? raw.items : [];
  const payments = Array.isArray(raw.payments) ? raw.payments : [];
  return {
    id: text(raw.id),
    orderNumber: text(raw.orderNumber),
    items: items.map((item): OrderItem => {
      const row = asRecord(item) ?? {};
      const components = Array.isArray(row.bundleComponents) ? row.bundleComponents : [];
      return {
        productId: text(row.productId),
        productName: text(row.productName),
        quantity: num(row.quantity),
        price: num(row.price),
        subtotal: num(row.subtotal),
        ...(components.length > 0
          ? {
              bundleComponents: components.map((part) => {
                const component = asRecord(part) ?? {};
                return {
                  productId: text(component.productId),
                  productName: text(component.productName),
                  quantity: num(component.quantity),
                };
              }),
            }
          : {}),
      };
    }),
    subtotal: num(raw.subtotal),
    tax: num(raw.tax),
    discount: num(raw.discount),
    total: num(raw.total),
    paymentMethod: paymentMethod(raw.paymentMethod),
    payments: payments.map((item): OrderPayment => {
      const row = asRecord(item) ?? {};
      const received = row.cashReceived;
      return {
        method: paymentMethod(row.method),
        amount: num(row.amount),
        ...(received == null ? {} : { cashReceived: num(received) }),
      };
    }),
    status: orderStatus(raw.status),
    cashierId: text(raw.cashierId),
    cashierName: text(raw.cashierName),
    customerName: raw.customerName == null ? undefined : text(raw.customerName),
    notes: raw.notes == null ? undefined : text(raw.notes),
    cashReceived: raw.cashReceived == null ? undefined : num(raw.cashReceived),
    changeAmount: num(raw.changeAmount),
    createdAt: text(raw.createdAt),
  };
}

function rowsOf(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const raw = asRecord(payload);
  return Array.isArray(raw?.data) ? raw.data : [];
}

async function getOrders(path: string): Promise<unknown> {
  const response = await fetch(`${STOCK_API_BASE}${path}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    const message =
      error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : "";
    throw new Error(message || `HTTP ${response.status}`);
  }
  return response.json();
}

function summarize(orders: Order[]) {
  const totalSales = orders.reduce((sum, order) => sum + order.total, 0);
  const totalDiscount = orders.reduce((sum, order) => sum + order.discount, 0);
  const transactionCount = orders.length;
  const totalItemsSold = orders.reduce(
    (sum, order) => sum + order.items.reduce((qty, item) => qty + item.quantity, 0),
    0
  );
  const methodMap = new Map<PaymentMethod, { amount: number; count: number }>();
  for (const order of orders) {
    const payments =
      order.payments && order.payments.length > 0
        ? order.payments
        : [{ method: order.paymentMethod, amount: order.total }];
    for (const line of payments) {
      const current = methodMap.get(line.method) ?? { amount: 0, count: 0 };
      current.amount += line.amount;
      current.count += 1;
      methodMap.set(line.method, current);
    }
  }
  return {
    totalSales,
    transactionCount,
    totalItemsSold,
    averageTransaction: transactionCount > 0 ? totalSales / transactionCount : 0,
    totalDiscount,
    paymentMethodTotals: Array.from(methodMap.entries())
      .map(([method, value]) => ({ method, amount: value.amount, count: value.count }))
      .sort((a, b) => b.amount - a.amount),
  };
}

/**
 * Daftar Penjualan membaca order yang disimpan POS di API Go.
 * Endpoint tetap /api/orders.
 */
export const salesApi = {
  async query(query: SalesQuery): Promise<SalesResult> {
    const filter = buildSalesQueryString({
      ...query,
      limit: undefined,
      offset: undefined,
    });
    const payload = await getOrders(`/api/orders${filter ? `?${filter}` : ""}`);
    const orders = rowsOf(payload).map(mapOrder);
    const limit = query.limit ?? orders.length;
    const offset = query.offset ?? 0;
    return {
      data: orders.slice(offset, offset + limit),
      total: orders.length,
      limit,
      offset,
      summary: summarize(orders),
    };
  },
};
