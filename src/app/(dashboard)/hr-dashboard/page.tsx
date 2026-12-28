"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { hrApi, formatClock } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import type { AttendanceRecord, LeaveRequest } from "@/types";

export default function HrDashboardPage() {
  const { canAccessHrDashboard, canSeeSalary } = usePermissions();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [leaveSummary, setLeaveSummary] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canAccessHrDashboard) return;
    hrApi.dashboard().then(setData).catch((err) => setError(err.message));
    hrApi.leaveSummary().then(setLeaveSummary).catch(() => setLeaveSummary(null));
  }, [canAccessHrDashboard]);

  if (!canAccessHrDashboard) {
    return (
      <>
        <Header title="Dashboard HR" description="Ringkasan kehadiran dan payroll" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  const recent = (data?.recentAttendance as AttendanceRecord[]) || [];
  const leaves = (data?.pendingLeaves as LeaveRequest[]) || [];
  const cards: Array<[string, unknown]> = [
    ["Karyawan aktif", data?.activeEmployees],
    ["Hadir hari ini", data?.presentToday],
    ["Terlambat", data?.lateToday],
    ["Belum absen", data?.notCheckedIn],
    ["Sedang bekerja", data?.workingNow],
    ["Izin pending", data?.pendingLeave],
    ["Payroll pending", data?.pendingPayroll],
    ["Payroll dibayar", data?.paidPayroll],
  ];

  return (
    <>
      <Header title="Dashboard HR" description="Ringkasan kehadiran, izin, dan payroll" />
      <div className="space-y-6 p-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([label, value]) => (
            <Card key={String(label)}>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold">{String(value ?? "-")}</CardContent>
            </Card>
          ))}
        </div>
        {leaveSummary && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {([
              ["Izin menunggu", leaveSummary.pending],
              ["Izin disetujui", leaveSummary.approvedPermit],
              ["Cuti disetujui", leaveSummary.approvedLeave],
              ["Pengajuan ditolak", leaveSummary.rejected],
            ] as Array<[string, unknown]>).map(([label, value]) => (
              <Card key={String(label)}>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
                <CardContent className="text-2xl font-semibold">{String(value ?? 0)}</CardContent>
              </Card>
            ))}
          </div>
        )}
        {canSeeSalary && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Estimasi gaji pokok</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold">{formatCurrency(Number(data?.estimatedPayroll || 0))}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Payroll sudah dibayar</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold">{formatCurrency(Number(data?.paidPayrollAmount || 0))}</CardContent>
            </Card>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Absensi hari ini</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {recent.length === 0 && <p className="text-muted-foreground">Belum ada absensi hari ini.</p>}
              {recent.map((item) => (
                <div key={item.id} className="flex justify-between border-b py-2">
                  <span>{item.employeeName}</span>
                  <span>{formatClock(item.checkInAt)} · {item.status}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Pengajuan pending</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {leaves.length === 0 && <p className="text-muted-foreground">Tidak ada pengajuan pending.</p>}
              {leaves.map((item) => (
                <div key={item.id} className="flex justify-between border-b py-2">
                  <span>{item.employeeName}</span>
                  <span>{item.requestType} · {item.startDate}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        {Array.isArray(leaveSummary?.balances) && (
          <Card>
            <CardHeader><CardTitle>Saldo cuti karyawan</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {(leaveSummary?.balances as Array<Record<string, unknown>>).map((item) => (
                <div key={String(item.employeeId)} className="flex justify-between border-b py-2">
                  <span>{String(item.employeeName)}</span>
                  <span>sisa {String(item.remaining)} / {String(item.entitlement)} hari</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
