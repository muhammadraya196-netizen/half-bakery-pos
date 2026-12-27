"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hrApi } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import type { PayrollDetail } from "@/types";

export default function MyPayslipsPage() {
  const [rows, setRows] = useState<PayrollDetail[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<PayrollDetail | null>(null);

  useEffect(() => {
    hrApi.myPayslips().then(setRows).catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <Header title="Slip Gaji Saya" description="Slip hanya tampil setelah payroll disetujui" />
      <div className="space-y-4 p-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {rows.length === 0 && !error && <p className="text-sm text-muted-foreground">Belum ada slip gaji.</p>}
        {rows.map((row) => (
          <Card key={row.id}>
            <CardHeader><CardTitle>{row.periodStart} s/d {row.periodEnd}</CardTitle></CardHeader>
            <CardContent className="flex items-center justify-between">
              <span>{formatCurrency(row.netPay)} · {row.periodStatus}</span>
              <Button variant="outline" onClick={() => setSelected(row)}>Lihat slip</Button>
            </CardContent>
          </Card>
        ))}
        {selected && (
          <Card>
            <CardHeader><CardTitle>Slip gaji {selected.employeeName}</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>Periode: {selected.periodStart} s/d {selected.periodEnd}</p>
              <p>Gaji pokok: {formatCurrency(selected.baseSalary)}</p>
              <p>Tunjangan: {formatCurrency(selected.allowances)}</p>
              <p>Insentif: {formatCurrency(selected.incentives)}</p>
              <p>Lembur: {formatCurrency(selected.overtimePay)}</p>
              <p>Potongan: {formatCurrency(selected.deductions)}</p>
              <p className="font-semibold">Gaji bersih: {formatCurrency(selected.netPay)}</p>
              <Button variant="outline" onClick={() => window.print()}>Cetak slip</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
