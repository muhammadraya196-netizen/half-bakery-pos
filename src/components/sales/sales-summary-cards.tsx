"use client";

import {
  DollarSign,
  Receipt,
  Package,
  Percent,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { paymentLabel } from "@/lib/payment";
import type { SalesSummary } from "@/types";

interface SalesSummaryCardsProps {
  summary: SalesSummary;
  isLoading?: boolean;
}

export function SalesSummaryCards({ summary, isLoading }: SalesSummaryCardsProps) {
  const cards: { title: string; value: string; icon: LucideIcon }[] = [
    {
      title: "Total Order",
      value: summary.transactionCount.toString(),
      icon: Receipt,
    },
    {
      title: "Total Produk Terjual",
      value: summary.totalItemsSold.toString(),
      icon: Package,
    },
    {
      title: "Total Omzet",
      value: formatCurrency(summary.totalSales),
      icon: DollarSign,
    },
    {
      title: "Total Diskon",
      value: formatCurrency(summary.totalDiscount),
      icon: Percent,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-7 w-24 animate-pulse rounded bg-muted" />
                ) : (
                  <div className="text-2xl font-bold">{card.value}</div>
                )}
                <p className="mt-2 text-[11px] leading-snug text-muted-foreground/70">
                  Mengikuti periode &amp; filter aktif (WITA)
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Omzet per Metode Pembayaran
          </CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-16 animate-pulse rounded bg-muted" />
          ) : summary.paymentMethodTotals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada transaksi pada periode ini.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {summary.paymentMethodTotals.map((row) => (
                <div
                  key={row.method}
                  className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{paymentLabel[row.method]}</p>
                    <p className="text-xs text-muted-foreground">{row.count} transaksi</p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatCurrency(row.amount)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
