import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { stockApi } from "@/lib/api/stock-api";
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
    queryFn: async () => asOrderList(await api.get<unknown>(`/api/orders${query}`)),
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
