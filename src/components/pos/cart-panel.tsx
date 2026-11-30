"use client";

import { useState } from "react";
import {
  Minus,
  Plus,
  Trash2,
  Banknote,
  QrCode,
  Building,
  Wallet,
  CreditCard,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CurrencyInput } from "@/components/pos/currency-input";
import { formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { useSessionStore } from "@/stores/session-store";
import { useCreateOrder } from "@/hooks/use-orders";
import type { PaymentMethod } from "@/types";
import { PAYMENT_METHODS, summarizePayments } from "@/lib/payment";
import { cn } from "@/lib/utils";

const paymentIcons: Record<PaymentMethod, React.ReactNode> = {
  cash: <Banknote className="h-3.5 w-3.5" />,
  debit: <CreditCard className="h-3.5 w-3.5" />,
  credit: <CreditCard className="h-3.5 w-3.5" />,
  card: <Wallet className="h-3.5 w-3.5" />,
  qris: <QrCode className="h-3.5 w-3.5" />,
  transfer: <Building className="h-3.5 w-3.5" />,
};

const QUICK_AMOUNTS = [50000, 100000, 200000, 300000, 500000];

export function CartPanel() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(true);

  const {
    items,
    discount,
    customerName,
    notes,
    payments,
    removeItem,
    updateQuantity,
    setDiscount,
    setCustomerName,
    setNotes,
    addPayment,
    updatePayment,
    removePayment,
    setCashReceived,
    clearCart,
    getSubtotal,
    getTax,
    getTotal,
    getItemCount,
    canCheckout,
  } = useCartStore();

  const user = useSessionStore((s) => s.user);
  const createOrder = useCreateOrder();

  const subtotal = getSubtotal();
  const tax = getTax();
  const total = getTotal();
  const payment = summarizePayments(payments, total);
  const changeAmount = payment.changeAmount;
  const isSplit = payments.length > 1;
  const single = payments[0];
  const isSingleCash = !isSplit && single?.method === "cash";
  const isInsufficient =
    isSingleCash && payment.remaining > 0 && (single?.cashReceived ?? 0) > 0;

  const paymentSummaryLabel = isSplit
    ? `${payments.length} metode`
    : (PAYMENT_METHODS.find((m) => m.value === single?.method)?.label ??
      "Pembayaran");

  const handleCheckout = async () => {
    if (!canCheckout() || !user || !payment.canCheckout) return;

    setIsProcessing(true);
    setSuccessMessage("");

    try {
      const order = await createOrder.mutateAsync({
        items: items.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
          subtotal: item.product.price * item.quantity,
          ...(item.product.bundleComponents?.length
            ? { bundleComponents: item.product.bundleComponents }
            : {}),
        })),
        subtotal,
        tax,
        discount,
        total,
        paymentMethod: payment.paymentMethod,
        payments: payment.resolved,
        cashierId: user.id,
        cashierName: user.name,
        cashierEmail: user.email,
        customerName: customerName || undefined,
        notes: notes || undefined,
        ...(payment.cashReceived !== undefined && {
          cashReceived: payment.cashReceived,
        }),
        changeAmount: payment.changeAmount,
      });

      if (!order.id || !order.orderNumber) {
        throw new Error("Order belum tersimpan di database");
      }
      clearCart();
      const changeText = order.changeAmount
        ? ` Kembalian ${formatCurrency(order.changeAmount)}.`
        : "";
      setSuccessMessage(
        `Pesanan ${order.orderNumber} tersimpan di database.${changeText}`
      );
      setTimeout(() => setSuccessMessage(""), 5000);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memproses pesanan. Silakan coba lagi.";
      alert(message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border-border/60 bg-white shadow-bakery">
      <CardHeader className="shrink-0 space-y-0 border-b border-border/50 bg-cream/40 px-3 py-2">
        <CardTitle className="flex items-center justify-between font-display text-[15px] leading-none text-bakery-dark">
          <span>Keranjang</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
            {getItemCount()} item
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        {successMessage && (
          <div className="mx-2.5 mt-2 shrink-0 rounded-md bg-emerald-50 px-2 py-1.5 text-[11px] leading-snug text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
            {successMessage}
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-muted-foreground">
            <p className="text-sm font-medium text-bakery-dark/70">
              Keranjang kosong
            </p>
            <p className="mt-1 text-center text-[11px]">
              Pilih produk dari katalog untuk memulai transaksi
            </p>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <ul className="divide-y divide-border/50">
              {items.map((item) => (
                <li
                  key={item.product.id}
                  className="flex h-11 items-center gap-1.5 px-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-xs font-medium leading-4 text-bakery-dark"
                      title={item.product.name}
                    >
                      {item.product.name}
                    </p>
                    <p className="text-[10px] leading-3 text-muted-foreground tabular-nums">
                      {formatCurrency(item.product.price)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6 rounded-md border-border/70 bg-cream/30"
                      aria-label={`Kurangi ${item.product.name}`}
                      onClick={() =>
                        updateQuantity(item.product.id, item.quantity - 1)
                      }
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-5 text-center text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6 rounded-md border-border/70 bg-cream/30"
                      aria-label={`Tambah ${item.product.name}`}
                      onClick={() =>
                        updateQuantity(item.product.id, item.quantity + 1)
                      }
                      disabled={item.quantity >= item.product.stock}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  <span className="w-[4.5rem] shrink-0 text-right text-xs font-semibold tabular-nums text-bakery-dark">
                    {formatCurrency(item.product.price * item.quantity)}
                  </span>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0 rounded-md text-destructive/80 hover:text-destructive"
                    aria-label={`Hapus ${item.product.name}`}
                    onClick={() => removeItem(item.product.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex shrink-0 flex-col gap-1.5 border-t border-border/60 bg-cream/25 p-2">
        <div className="grid w-full grid-cols-2 gap-1.5">
          <div className="space-y-0.5">
            <Label
              htmlFor="customer"
              className="text-[10px] font-medium text-muted-foreground"
            >
              Nama Pelanggan
            </Label>
            <Input
              id="customer"
              placeholder="Opsional"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="h-7 rounded-md border-border/70 bg-white text-xs"
            />
          </div>
          <div className="space-y-0.5">
            <Label
              htmlFor="discount"
              className="text-[10px] font-medium text-muted-foreground"
            >
              Diskon (Rp)
            </Label>
            <Input
              id="discount"
              type="number"
              min={0}
              value={discount || ""}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
              className="h-7 rounded-md border-border/70 bg-white text-xs"
            />
          </div>
        </div>

        <div className="w-full overflow-hidden rounded-md border border-primary/15 bg-white">
          <button
            type="button"
            onClick={() => setPaymentOpen((open) => !open)}
            className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors hover:bg-cream/40"
            aria-expanded={paymentOpen}
          >
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Pembayaran
              </p>
              <p className="truncate text-xs font-medium text-bakery-dark">
                {paymentSummaryLabel}
                {isSingleCash && (single?.cashReceived ?? 0) > 0
                  ? ` · Dibayar ${formatCurrency(single?.cashReceived ?? 0)}`
                  : ""}
              </p>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                paymentOpen && "rotate-180"
              )}
            />
          </button>

          {paymentOpen && (
            <div className="space-y-1.5 border-t border-border/50 px-2 pb-2 pt-1.5">
              <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                {payments.map((line, index) => {
                  const showAmount = isSplit || line.method !== "cash";
                  const amountValue =
                    !isSplit && line.method !== "cash" && line.amount === 0
                      ? total
                      : line.amount;
                  const cashChange = Math.max(
                    0,
                    line.cashReceived - line.amount
                  );

                  return (
                    <div
                      key={line.id}
                      className="space-y-1.5 rounded-md border border-border/60 bg-cream/20 p-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-[10px] text-muted-foreground">
                          Metode{isSplit ? ` ${index + 1}` : ""}
                        </Label>
                        {isSplit && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 shrink-0 rounded-md text-destructive"
                            onClick={() => removePayment(line.id)}
                            aria-label="Hapus pembayaran"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>

                      <Select
                        value={line.method}
                        onValueChange={(value) =>
                          updatePayment(line.id, {
                            method: value as PaymentMethod,
                          })
                        }
                      >
                        <SelectTrigger className="h-7 w-full rounded-md text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PAYMENT_METHODS.map((method) => (
                            <SelectItem key={method.value} value={method.value}>
                              <span className="flex items-center gap-2">
                                {paymentIcons[method.value]}
                                {method.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {showAmount && (
                        <div className="space-y-0.5">
                          <Label className="text-[10px] text-muted-foreground">
                            Jumlah
                          </Label>
                          <CurrencyInput
                            value={amountValue}
                            onChange={(value) =>
                              updatePayment(line.id, { amount: value })
                            }
                            placeholder="Masukkan nominal"
                            className="h-7 rounded-md text-xs"
                          />
                        </div>
                      )}

                      {line.method === "cash" && isSplit && (
                        <div className="space-y-0.5">
                          <Label className="text-[10px] text-muted-foreground">
                            Uang Diterima
                          </Label>
                          <CurrencyInput
                            value={line.cashReceived}
                            onChange={(value) =>
                              updatePayment(line.id, { cashReceived: value })
                            }
                            placeholder="Uang diterima"
                            className="h-7 rounded-md text-xs"
                          />
                          <div className="flex justify-between text-[11px] text-emerald-700">
                            <span>Kembalian</span>
                            <span className="font-semibold tabular-nums">
                              {formatCurrency(cashChange)}
                            </span>
                          </div>
                        </div>
                      )}

                      {line.method === "cash" && !isSplit && (
                        <div className="space-y-1">
                          <Label
                            htmlFor="cash-received"
                            className="text-[10px] font-semibold text-muted-foreground"
                          >
                            Uang Dibayar (Rp)
                          </Label>
                          <CurrencyInput
                            id="cash-received"
                            value={line.cashReceived}
                            onChange={setCashReceived}
                            placeholder="Masukkan nominal pembayaran"
                            className="h-7 rounded-md text-xs"
                          />
                          <div className="flex flex-wrap gap-1">
                            {QUICK_AMOUNTS.map((amount) => (
                              <Button
                                key={amount}
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-6 rounded-md px-2 text-[10px] font-medium"
                                onClick={() => setCashReceived(amount)}
                              >
                                {formatCurrency(amount)}
                              </Button>
                            ))}
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="h-6 rounded-md px-2 text-[10px] font-semibold"
                              onClick={() => setCashReceived(total)}
                            >
                              Uang Pas
                            </Button>
                          </div>
                          {isInsufficient && (
                            <div className="rounded-md bg-destructive/10 px-2 py-1.5 text-[11px]">
                              <p className="font-medium text-destructive">
                                Nominal pembayaran kurang
                              </p>
                              <div className="mt-0.5 flex justify-between text-destructive/90">
                                <span>Kekurangan</span>
                                <span className="font-semibold tabular-nums">
                                  {formatCurrency(payment.remaining)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="outline"
                className="h-7 w-full rounded-md text-[11px]"
                onClick={addPayment}
              >
                + Tambah Pembayaran
              </Button>

              <Input
                placeholder="Catatan (opsional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-7 rounded-md border-border/70 bg-cream/20 text-xs"
              />
            </div>
          )}
        </div>

        {!paymentOpen && (
          <Input
            placeholder="Catatan (opsional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-7 w-full rounded-md border-border/70 bg-white text-xs"
          />
        )}

        <Separator className="bg-border/60" />

        <div className="w-full space-y-0.5 rounded-md border border-border/50 bg-white px-2.5 py-1.5">
          <div className="flex justify-between text-[11px]">
            <span className="text-muted-foreground">Subtotal + pajak</span>
            <span className="tabular-nums">
              {formatCurrency(subtotal + tax)}
            </span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-[11px] text-emerald-600">
              <span>Diskon</span>
              <span className="tabular-nums">-{formatCurrency(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-bakery-dark">
            <span>Total</span>
            <span className="tabular-nums text-primary">
              {formatCurrency(total)}
            </span>
          </div>
          {changeAmount > 0 && (
            <div className="flex justify-between text-[11px] text-emerald-700">
              <span>Kembalian</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(changeAmount)}
              </span>
            </div>
          )}
          {payment.overpayMessage && (
            <p className="text-[11px] font-medium text-destructive">
              {payment.overpayMessage}
            </p>
          )}
          {payment.invalidMessage && (
            <p className="text-[11px] font-medium text-destructive">
              {payment.invalidMessage}
            </p>
          )}
        </div>

        <div className="flex w-full gap-1.5">
          <Button
            variant="outline"
            className="h-8 flex-1 rounded-md text-xs"
            onClick={clearCart}
            disabled={items.length === 0}
          >
            Reset
          </Button>
          <Button
            className="h-8 flex-1 rounded-md text-xs font-semibold shadow-bakery"
            onClick={handleCheckout}
            disabled={!canCheckout() || isProcessing}
          >
            {isProcessing ? "Memproses..." : "Bayar"}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
