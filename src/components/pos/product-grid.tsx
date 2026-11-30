"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/bakery/product-image";
import { formatCurrency, cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { toast } from "@/stores/toast-store";
import type { Product } from "@/types";

interface ProductGridProps {
  products: Product[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

function stockLabel(
  stock: number,
  minStock = 10
): { text: string; variant: "secondary" | "warning" | "destructive" } {
  if (stock <= 0) return { text: "Habis", variant: "destructive" };
  if (stock <= minStock) return { text: `Stok ${stock}`, variant: "warning" };
  return { text: `Stok ${stock}`, variant: "secondary" };
}

export function ProductGrid({
  products,
  isLoading,
  emptyTitle = "Tidak ada produk",
  emptyDescription = "Coba ubah filter atau kata kunci pencarian",
}: ProductGridProps) {
  const addItem = useCartStore((s) => s.addItem);

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
        {Array.from({ length: 12 }).map((_, i) => (
          <Card key={i} className="animate-pulse overflow-hidden rounded-xl">
            <CardContent className="p-0">
              <div className="aspect-square bg-muted" />
              <div className="space-y-1.5 p-2">
                <div className="h-3 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p className="text-base font-medium">{emptyTitle}</p>
        {emptyDescription ? <p className="mt-1 text-sm">{emptyDescription}</p> : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
      {products.map((product) => {
        const available = product.stock > 0;
        const stock = stockLabel(product.stock, product.minStock ?? 10);
        const tryAdd = () => {
          if (!available) {
            toast.error("Stok habis", `${product.name} tidak tersedia di Stok Toko.`);
            return;
          }
          const items = useCartStore.getState().items;
          const existing = items.find((i) => i.product.id === product.id);
          if (existing && existing.quantity >= product.stock) {
            toast.error(
              "Stok tidak cukup",
              `Maksimal ${product.stock} untuk ${product.name}.`
            );
            return;
          }
          addItem(product);
        };
        return (
          <Card
            key={product.id}
            className={cn(
              "group overflow-hidden rounded-xl border-border/50 transition-all",
              available
                ? "cursor-pointer hover:shadow-bakery"
                : "cursor-not-allowed opacity-60"
            )}
            onClick={tryAdd}
          >
            <CardContent className="p-0">
              <div className="relative aspect-square overflow-hidden bg-cream/30">
                <ProductImage
                  name={product.name}
                  category={product.category}
                  src={product.image}
                  alt={product.name}
                  sizes="120px"
                  className="transition-transform group-hover:scale-105"
                />
                <Badge
                  variant={stock.variant}
                  className="absolute bottom-1 left-1 z-10 px-1.5 py-0 text-[9px]"
                >
                  {stock.text}
                </Badge>
              </div>
              <div className="space-y-1 p-2">
                <h3 className="line-clamp-2 text-xs font-medium leading-snug">
                  {product.name}
                </h3>
                <p className="truncate text-[10px] text-muted-foreground">
                  {product.isPromoBundling && product.bundleItems
                    ? product.bundleItems.join(" · ")
                    : product.category}
                </p>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold text-primary">
                    {formatCurrency(product.price)}
                  </span>
                  <Button
                    size="icon"
                    className="h-7 w-7 shrink-0 rounded-lg"
                    disabled={!available}
                    aria-label={`Tambah ${product.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      tryAdd();
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
