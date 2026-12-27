"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { downloadCsv, hrApi, monthRangeMakassar } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { AttendanceRecapRow } from "@/types";

export default function AttendanceRecapPage() {
  const { canMonitorAttendance } = usePermissions();
  const initial = monthRangeMakassar();
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [rows, setRows] = useState<AttendanceRecapRow[]>([]);

  const load = () => {
    hrApi.recap(`?startDate=${start}&endDate=${end}`).then(setRows).catch((err) => toast.error("Gagal memuat rekap", err.message));
  };

  useEffect(() => {
    if (canMonitorAttendance) load();
  }, [canMonitorAttendance, start, end]);

  if (!canMonitorAttendance) {
    return (
      <>
        <Header title="Rekap Absensi" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Rekap Absensi" description="Rekap kehadiran per periode" />
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap gap-3">
          <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="max-w-xs" />
          <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="max-w-xs" />
          <Button variant="outline" onClick={() => downloadCsv(`rekap-absensi-${start}-${end}.csv`, [
            ["Kode", "Nama", "Jabatan", "Hadir", "Terlambat", "Izin", "Sakit", "Cuti", "Alpa", "Menit kerja", "Lembur"],
            ...rows.map((row) => [row.employeeCode, row.fullName, row.position, String(row.presentDays), String(row.lateDays), String(row.permitDays), String(row.sickDays), String(row.leaveDays), String(row.absentDays), String(row.workMinutes), String(row.overtimeMinutes)]),
          ])}>Export CSV</Button>
          <Button variant="outline" onClick={() => window.print()}>Cetak</Button>
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Hadir</TableHead>
                  <TableHead>Terlambat</TableHead>
                  <TableHead>Izin</TableHead>
                  <TableHead>Sakit</TableHead>
                  <TableHead>Cuti</TableHead>
                  <TableHead>Alpa</TableHead>
                  <TableHead>Jam kerja</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.employeeId}>
                    <TableCell>{row.fullName}</TableCell>
                    <TableCell>{row.presentDays}</TableCell>
                    <TableCell>{row.lateDays}</TableCell>
                    <TableCell>{row.permitDays}</TableCell>
                    <TableCell>{row.sickDays}</TableCell>
                    <TableCell>{row.leaveDays}</TableCell>
                    <TableCell>{row.absentDays}</TableCell>
                    <TableCell>{Math.round(row.workMinutes / 60)} jam</TableCell>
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
