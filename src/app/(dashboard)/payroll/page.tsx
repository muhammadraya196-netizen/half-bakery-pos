"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { hrApi, monthRangeMakassar } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { PayrollPeriod } from "@/types";

export default function PayrollPage() {
  const { canAccessPayroll } = usePermissions();
  const range = monthRangeMakassar();
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const [rows, setRows] = useState<PayrollPeriod[]>([]);
  const [policy, setPolicy] = useState<Record<string, unknown> | null>(null);

  const load = async () => {
    setRows(await hrApi.payroll());
    setPolicy(await hrApi.payrollPolicy());
  };

  useEffect(() => {
    if (!canAccessPayroll) return;
    load().catch((err) => toast.error("Gagal memuat payroll", err.message));
  }, [canAccessPayroll]);

  if (!canAccessPayroll) {
    return (
      <>
        <Header title="Payroll" />
        <div className="p-6"><AccessDenied message="Payroll hanya untuk Admin dan Finance." /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Payroll" description="Hitung, tinjau, setujui, dan catat pembayaran gaji" />
      <div className="space-y-6 p-6">
        <Card>
          <CardHeader><CardTitle>Generate periode</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="max-w-xs" />
            <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="max-w-xs" />
            <Button onClick={async () => {
              try {
                await hrApi.generatePayroll({ periodStart: start, periodEnd: end });
                toast.success("Payroll dihitung");
                load();
              } catch (err) {
                toast.error("Gagal generate", err instanceof Error ? err.message : "Terjadi kesalahan");
              }
            }}>Hitung payroll</Button>
          </CardContent>
        </Card>
        {policy && (
          <Card>
            <CardHeader><CardTitle>Kebijakan</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Zona waktu {String(policy.timezone)} · pembagi bulanan {String(policy.monthlyDivisor)} hari kalender · lembur wajib disetujui: {policy.overtimeRequiresApproval ? "ya" : "tidak"} · potongan alpa otomatis: {policy.deductUnpaidAbsence ? "ya" : "tidak"}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.periodStart} s/d {row.periodEnd}</TableCell>
                    <TableCell><Badge>{row.status}</Badge></TableCell>
                    <TableCell><Link className="text-primary text-sm" href={`/payroll/${row.id}`}>Detail</Link></TableCell>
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
