"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hrApi, formatClock, formatShiftLabel, monthRangeMakassar } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { AttendanceRecord } from "@/types";

export default function MyAttendancePage() {
  const [today, setToday] = useState<Record<string, unknown> | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const me = await hrApi.myAttendance();
      setToday(me);
      const range = monthRangeMakassar();
      const rows = await hrApi.attendance(`?mine=1&startDate=${range.start}&endDate=${range.end}`);
      setHistory(rows);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat absensi");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const attendance = today?.attendance as AttendanceRecord | null;
  const schedule = today?.schedule as Record<string, unknown> | undefined;
  const employee = today?.employee as Record<string, unknown> | undefined;

  const run = async (action: "in" | "out") => {
    setBusy(true);
    try {
      if (action === "in") await hrApi.checkIn();
      else await hrApi.checkOut();
      toast.success(action === "in" ? "Check-in berhasil" : "Check-out berhasil");
      await load();
    } catch (err) {
      toast.error("Absensi gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header title="Absensi Saya" description="Check-in dan check-out memakai waktu server Asia/Makassar" />
      <div className="space-y-6 p-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Card>
          <CardHeader><CardTitle>Hari ini · {String(today?.workDate || "-")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{String(employee?.fullName || "")} · {formatShiftLabel(String(schedule?.shiftName || ""), String(schedule?.startTime || ""), String(schedule?.endTime || ""))}</p>
            <div className="flex flex-wrap gap-4 text-sm">
              <span>Check-in: {formatClock(attendance?.checkInAt)}</span>
              <span>Check-out: {formatClock(attendance?.checkOutAt)}</span>
              <Badge>{attendance?.status || "belum absen"}</Badge>
            </div>
            <div className="flex gap-3">
              <Button disabled={busy || Boolean(attendance?.checkInAt)} onClick={() => run("in")}>Check In</Button>
              <Button variant="outline" disabled={busy || !attendance?.checkInAt || Boolean(attendance?.checkOutAt)} onClick={() => run("out")}>Check Out</Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Riwayat bulan ini</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Masuk</TableHead>
                  <TableHead>Pulang</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Terlambat</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.workDate}</TableCell>
                    <TableCell>{formatClock(row.checkInAt)}</TableCell>
                    <TableCell>{formatClock(row.checkOutAt)}</TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell>{row.lateMinutes} mnt</TableCell>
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
