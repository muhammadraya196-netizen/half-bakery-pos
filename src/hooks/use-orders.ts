import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { stockApi } from "@/lib/api/stock-api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type { Order } from "@/types";

function asOrderList(payload: unknown): Order[] {
  if (Array.isArray(payload)) return payload as Order[];
  if (payload && typeof payload === "object" && Array.isArray((payload as { data?: Order[] }).data)) {
    return (payload as { data: Order[] }).data;
  }
  return [];
}

export function useOrders(status?: string) {
  const query = status && status !== "all" ? `?status=${status}` : "";
  return useQuery({
    queryKey: ["orders", status],
    queryFn: async () => {
      const response = await fetch(`/api/orders${query}`, {
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: "Request failed" }));
        throw new Error(error.message || `HTTP ${response.status}`);
      }
      return asOrderList(await response.json());
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Omit<Order, "id" | "orderNumber" | "createdAt" | "status"> & {
        cashierEmail?: string;
      }
    ) => stockApi.createOrder(data),
    onSuccess: () => {
      // Refresh daftar penjualan, dashboard, stok produk, dan keranjang terkait.
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
    },
  });
}
