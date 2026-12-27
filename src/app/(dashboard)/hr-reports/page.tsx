"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { downloadCsv, hrApi } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";

export default function HrReportsPage() {
  const { canAccessHrReports } = usePermissions();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (!canAccessHrReports) return;
    hrApi.reports().then(setRows).catch((err) => toast.error("Gagal memuat laporan", err.message));
  }, [canAccessHrReports]);

  if (!canAccessHrReports) {
    return (
      <>
        <Header title="Laporan HR" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Laporan HR" description="Jejak audit perubahan HR dan payroll" />
      <div className="space-y-4 p-6">
        <Button variant="outline" onClick={() => downloadCsv("laporan-hr.csv", [
          ["Waktu", "Aktor", "Aksi", "Entitas", "ID"],
          ...rows.map((row) => [String(row.createdAt || ""), String(row.actorName || ""), String(row.action || ""), String(row.entityType || ""), String(row.entityId || "")]),
        ])}>Export CSV</Button>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aktor</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>Entitas</TableHead>
                  <TableHead>Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={String(row.id)}>
                    <TableCell>{String(row.actorName)}</TableCell>
                    <TableCell>{String(row.action)}</TableCell>
                    <TableCell>{String(row.entityType)}</TableCell>
                    <TableCell>{String(row.createdAt)}</TableCell>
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
