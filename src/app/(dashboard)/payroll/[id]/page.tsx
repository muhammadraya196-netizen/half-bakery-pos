"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { downloadCsv, hrApi } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { PayrollDetail, PayrollPeriod } from "@/types";

export default function PayrollDetailPage() {
  const params = useParams<{ id: string }>();
  const { canAccessPayroll } = usePermissions();
  const [period, setPeriod] = useState<PayrollPeriod | null>(null);
  const [details, setDetails] = useState<PayrollDetail[]>([]);

  const load = async () => {
    const data = await hrApi.payrollDetail(params.id);
    setPeriod(data.period);
    setDetails(data.details);
  };

  useEffect(() => {
    if (!canAccessPayroll) return;
    load().catch((err) => toast.error("Gagal memuat payroll", err.message));
  }, [canAccessPayroll, params.id]);

  if (!canAccessPayroll) {
    return (
      <>
        <Header title="Detail Payroll" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Detail Payroll" description={period ? `${period.periodStart} s/d ${period.periodEnd}` : ""} />
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          {period && <Badge>{period.status}</Badge>}
          {period && (period.status === "DRAFT" || period.status === "REVIEW") && (
            <Button onClick={async () => {
              try {
                await hrApi.approvePayroll(params.id);
                toast.success("Payroll disetujui");
                load();
              } catch (err) {
                toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
              }
            }}>Setujui</Button>
          )}
          {period?.status === "APPROVED" && (
            <Button onClick={async () => {
              try {
                await hrApi.payPayroll(params.id, { method: "transfer", note: "Pembayaran payroll" });
                toast.success("Pembayaran dicatat");
                load();
              } catch (err) {
                toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
              }
            }}>Tandai dibayar</Button>
          )}
          <Button variant="outline" onClick={() => downloadCsv(`payroll-${params.id}.csv`, [
            ["Kode", "Nama", "Gaji", "Tunjangan", "Lembur", "Potongan", "Bersih"],
            ...details.map((row) => [row.employeeCode, row.employeeName, String(row.baseSalary), String(row.allowances), String(row.overtimePay), String(row.deductions), String(row.netPay)]),
          ])}>Export CSV</Button>
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Hadir</TableHead>
                  <TableHead>Gaji</TableHead>
                  <TableHead>Lembur</TableHead>
                  <TableHead>Potongan</TableHead>
                  <TableHead>Bersih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.employeeName}</TableCell>
                    <TableCell>{row.presentDays}</TableCell>
                    <TableCell>{formatCurrency(row.baseSalary)}</TableCell>
                    <TableCell>{formatCurrency(row.overtimePay)}</TableCell>
                    <TableCell>{formatCurrency(row.deductions)}</TableCell>
                    <TableCell>{formatCurrency(row.netPay)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
