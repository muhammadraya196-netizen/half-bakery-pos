import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { stockApi } from "@/lib/api/stock-api";
import { inventoryApi, type ActorHeaders } from "@/lib/api/inventory-api";
import {
  warehouseApi,
  type WarehouseMovementResult,
  type WarehouseOverview,
} from "@/lib/api/warehouse-api";
import { useSessionStore } from "@/stores/session-store";
import type {
  DamageHistoryResult,
  PaginatedResponse,
  Product,
  ProductQuery,
  StockQuery,
  StockRequestResult,
  StockResult,
  StockOverview,
  StoreStockResult,
} from "@/types";

function useActor(): ActorHeaders | null {
  const user = useSessionStore((s) => s.user);
  if (!user) return null;
  return { id: user.id, role: user.role };
}

/** Riwayat pergerakan stok (filter + pagination). */
export function useStockMovements(query: StockQuery) {
  return useQuery<StockResult>({
    queryKey: ["stock", "movements", query],
    queryFn: () => stockApi.movements(query),
    placeholderData: keepPreviousData,
  });
}

/** Katalog produk dari API stok (dropdown stok masuk/keluar). */
export function useStockProducts() {
  return useQuery<Product[]>({
    queryKey: ["stock", "products"],
    queryFn: () => stockApi.products(),
  });
}

/** Katalog POS: stok yang sama dengan dashboard stok. */
export function useStockProductsPaginated(query: ProductQuery) {
  return useQuery<PaginatedResponse<Product>>({
    queryKey: ["stock", "products", "page", query],
    queryFn: () => stockApi.productsPage(query),
    placeholderData: keepPreviousData,
  });
}

/** Ringkasan & info stok per produk (Dashboard Stok). */
export function useStockOverview() {
  return useQuery<StockOverview>({
    queryKey: ["stock", "overview"],
    queryFn: () => stockApi.overview(),
    refetchInterval: 30000,
  });
}

/** Mutasi pembuatan pergerakan stok (masuk / keluar). */
export function useCreateStockMovement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stockApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

/** Daftar Stok Toko (terpisah dari Stok Gudang). */
export function useStoreStock(query: {
  search?: string;
  category?: string;
  limit?: number;
  offset?: number;
}) {
  const actor = useActor();
  const hasHydrated = useSessionStore((s) => s.hasHydrated);
  const token = useSessionStore((s) => s.user?.token);
  const canFetch =
    hasHydrated && Boolean(actor?.id && token && actor.id !== "user-1");
  return useQuery<StoreStockResult>({
    queryKey: ["inventory", "store", query, actor?.id],
    queryFn: () => inventoryApi.storeStock(query, actor!),
    enabled: canFetch,
    placeholderData: keepPreviousData,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useStockRequests(query: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  const actor = useActor();
  return useQuery<StockRequestResult>({
    queryKey: ["inventory", "requests", query, actor?.id],
    queryFn: () => inventoryApi.listRequests(query, actor!),
    enabled: Boolean(actor),
    placeholderData: keepPreviousData,
  });
}

export function useDamageHistory(query: {
  search?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}) {
  const actor = useActor();
  return useQuery<DamageHistoryResult>({
    queryKey: ["inventory", "damage", query, actor?.id],
    queryFn: () => inventoryApi.damageHistory(query, actor!),
    enabled: Boolean(actor),
    placeholderData: keepPreviousData,
  });
}

export function useCreateStockRequest() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      note?: string;
      items: Array<{ productId: string; quantity: number; unit?: string }>;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return inventoryApi.createRequest(payload, actor);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function usePatchStockRequest() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: { id: string; action: string; reviewNote?: string }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return inventoryApi.patchRequest(payload.id, payload, actor);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useUnlistStoreProduct() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: { productId: string; reason: string }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return inventoryApi.unlistStore(payload.productId, payload.reason, actor);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
    },
  });
}

export function useAdjustStoreStock() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      productId: string;
      quantity: number;
      reason: string;
      note?: string;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return inventoryApi.adjustStore(payload, actor);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useWarehouseOverview() {
  const actor = useActor();
  return useQuery<WarehouseOverview>({
    queryKey: ["warehouse", "overview", actor?.id],
    queryFn: () => warehouseApi.overview(actor!),
    enabled: Boolean(actor),
    refetchInterval: 30000,
  });
}

export function useWarehouseMovements(query: {
  search?: string;
  activity?: string;
  officerId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}) {
  const actor = useActor();
  return useQuery<WarehouseMovementResult>({
    queryKey: ["warehouse", "movements", query, actor?.id],
    queryFn: () => warehouseApi.movements(query, actor!),
    enabled: Boolean(actor),
    placeholderData: keepPreviousData,
  });
}

export function useWarehouseStock(query: {
  search?: string;
  limit?: number;
  offset?: number;
}) {
  const actor = useActor();
  return useQuery<StoreStockResult>({
    queryKey: ["warehouse", "stock", query, actor?.id],
    queryFn: () => warehouseApi.stock(query, actor!),
    enabled: Boolean(actor),
  });
}

function invalidateWarehouse(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["warehouse"] });
  queryClient.invalidateQueries({ queryKey: ["inventory"] });
  queryClient.invalidateQueries({ queryKey: ["stock"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
}

export function useWarehouseStockIn() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      productId: string;
      quantity: number;
      unit?: string;
      source?: string;
      note?: string;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.stockIn(payload, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useWarehouseDamage() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      productId: string;
      quantity: number;
      unit?: string;
      reason: string;
      note?: string;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.damage(payload, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useVoidStoreMovement() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: { id: string; reason: string }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return inventoryApi.voidStoreMovement(payload.id, payload.reason, actor);
    },
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      queryClient.invalidateQueries({ queryKey: ["stock"] });
    },
  });
}

export function useEditWarehouseMovement() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      id: string;
      quantity: number;
      note?: string;
      reason?: string;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.editMovement(payload.id, payload, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useVoidWarehouseMovement() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: { id: string; reason: string }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.voidMovement(payload.id, payload.reason, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useReviewStockRequest() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      id: string;
      action: "approve" | "reject";
      reviewNote?: string;
      items?: Array<{ itemId: string; approvedQuantity: number }>;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.reviewRequest(payload.id, payload, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useShipStockRequest() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (id: string) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.shipRequest(id, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}

export function useReceiveStockRequest() {
  const queryClient = useQueryClient();
  const actor = useActor();
  return useMutation({
    mutationFn: (payload: {
      id: string;
      items?: Array<{ itemId: string; receivedQuantity: number }>;
    }) => {
      if (!actor) throw new Error("Sesi tidak valid");
      return warehouseApi.receiveRequest(payload.id, payload, actor);
    },
    onSuccess: () => invalidateWarehouse(queryClient),
  });
}
