"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/pos/product-grid";
import { CartPanel } from "@/components/pos/cart-panel";
import { PromoBanner } from "@/components/pos/promo-banner";
import { ProductPagination } from "@/components/products/product-pagination";
import { useStockProducts, useStockProductsPaginated } from "@/hooks/use-stock";
import { CATEGORIES, PROMO_BUNDLING_PRODUCTS } from "@/lib/mock-data";
import { availableBundleSets } from "@/lib/promo/bundling";
import { useCartStore } from "@/stores/cart-store";
import { usePromoStore } from "@/stores/promo-store";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

const PAGE_SIZE = 18;

const PROMO_BUNDLING_FILTER = "promo-bundling";

function matchesBundleSearch(product: Product, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    product.name,
    product.description,
    product.sku,
    product.promoLabel,
    ...(product.bundleItems ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export default function POSPage() {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const clearCart = useCartStore((state) => state.clearCart);
  const isPromoBundling = category === PROMO_BUNDLING_FILTER;
  const offset = (page - 1) * PAGE_SIZE;

  // Setiap kali halaman POS dibuka, keranjang dikosongkan sebelum tampil.
  useLayoutEffect(() => {
    clearCart();
    usePromoStore.getState().clearPromo();
  }, [clearCart]);

  const query = useMemo(
    () => ({
      category:
        !isPromoBundling && category !== "all" ? category : undefined,
      search: !isPromoBundling && search ? search : undefined,
      limit: PAGE_SIZE,
      offset: isPromoBundling ? 0 : offset,
    }),
    [isPromoBundling, category, search, offset]
  );

  const { data, isLoading, isFetching, isPlaceholderData, isError, error, refetch } =
    useStockProductsPaginated(query);
  const { data: catalog, isLoading: catalogLoading, isError: catalogError } = useStockProducts();
  const refreshProducts = useCartStore((state) => state.refreshProducts);
  const cartItems = useCartStore((state) => state.items);
  const syncItemStock = useCartStore((state) => state.syncItemStock);

  const bundleMatches = PROMO_BUNDLING_PRODUCTS.filter((product) =>
    matchesBundleSearch(product, search)
  ).map((bundle) => ({
    ...bundle,
    stock: availableBundleSets(bundle, catalog ?? [], cartItems),
  }));

  useEffect(() => {
    if (!catalog) return;
    refreshProducts(catalog);
  }, [catalog, refreshProducts]);

  useEffect(() => {
    if (catalogLoading || !catalog) return;
    for (const bundle of PROMO_BUNDLING_PRODUCTS) {
      const line = cartItems.find((item) => item.product.id === bundle.id);
      if (!line) continue;
      const stock = availableBundleSets(bundle, catalog, cartItems);
      if (line.product.stock !== stock || line.quantity > stock) {
        syncItemStock(bundle.id, stock);
      }
    }
  }, [catalog, catalogLoading, cartItems, syncItemStock]);
  const visibleProducts = isPromoBundling
    ? bundleMatches.slice(offset, offset + PAGE_SIZE)
    : (data?.data ?? []);
  const total = isPromoBundling ? bundleMatches.length : (data?.total ?? 0);

  const selectCategory = (next: string) => {
    setCategory(next);
    setPage(1);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  return (
    <>
      <Header title="Kasir (POS)" description="Proses transaksi penjualan" />
      <div className="flex h-[calc(100vh-4rem)] min-h-0 flex-col overflow-hidden lg:flex-row">
        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3 lg:p-4">
          <PromoBanner />
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari produk, SKU, atau kategori..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-9 pl-9"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Cari
            </Button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            <Button
              variant={category === "all" ? "default" : "outline"}
              size="sm"
              className="h-7 rounded-lg px-2.5 text-xs"
              onClick={() => selectCategory("all")}
            >
              Semua
            </Button>
            {CATEGORIES.map((cat) => (
              <Button
                key={cat}
                variant={category === cat ? "default" : "outline"}
                size="sm"
                className={cn("h-7 rounded-lg px-2.5 text-xs", category === cat && "bg-primary")}
                onClick={() => selectCategory(cat)}
              >
                {cat}
              </Button>
            ))}
            <Button
              variant={isPromoBundling ? "default" : "outline"}
              size="sm"
              className={cn("h-7 rounded-lg px-2.5 text-xs", isPromoBundling && "bg-primary")}
              onClick={() => selectCategory(PROMO_BUNDLING_FILTER)}
            >
              Promo Bundling
            </Button>
          </div>

          <div
            className={cn(
              "space-y-4 transition-opacity duration-200",
              !isPromoBundling && isPlaceholderData && isFetching && "opacity-60"
            )}
          >
            {(isError || catalogError) && !isPromoBundling ? (
              <div className="py-12 text-center">
                <p className="font-medium">Gagal memuat produk</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {error instanceof Error ? error.message : "Periksa koneksi API."}
                </p>
                <Button className="mt-4" variant="outline" onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
            ) : (
            <ProductGrid
              products={visibleProducts}
              isLoading={isPromoBundling ? catalogLoading : isLoading}
              emptyTitle={
                isPromoBundling
                  ? "Tidak ada promo bundling tersedia."
                  : undefined
              }
              emptyDescription={isPromoBundling ? "" : undefined}
            />
            )}
            {total > PAGE_SIZE && (
              <ProductPagination
                total={total}
                limit={PAGE_SIZE}
                offset={offset}
                currentPage={page}
                onPageChange={setPage}
              />
            )}
          </div>
        </div>

        <div className="flex h-[min(48vh,100%)] min-h-0 w-full shrink-0 flex-col overflow-hidden border-t bg-muted/30 p-2 sm:p-3 lg:h-full lg:w-[23rem] lg:border-l lg:border-t-0 xl:w-[26rem]">
          <CartPanel />
        </div>
      </div>
    </>
  );
}
