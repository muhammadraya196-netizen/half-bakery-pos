"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { hrApi, formatClock, todayMakassar } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { AttendanceRecord } from "@/types";

export default function AttendanceMonitoringPage() {
  const { canMonitorAttendance, canReviewLeave } = usePermissions();
  const [date, setDate] = useState(todayMakassar());
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [rows, setRows] = useState<AttendanceRecord[]>([]);
  const [target, setTarget] = useState<AttendanceRecord | null>(null);
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState("checked_out");
  const [corrections, setCorrections] = useState<Array<Record<string, unknown>>>([]);

  const load = async () => {
    try {
      setSummary(await hrApi.monitoring(date));
      setRows(await hrApi.attendance(`?startDate=${date}&endDate=${date}`));
      setCorrections(await hrApi.corrections());
    } catch (err) {
      toast.error("Gagal memuat monitoring", err instanceof Error ? err.message : "Terjadi kesalahan");
    }
  };

  useEffect(() => {
    if (canMonitorAttendance) load();
  }, [canMonitorAttendance, date]);

  if (!canMonitorAttendance) {
    return (
      <>
        <Header title="Monitoring Absensi" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Monitoring Absensi" description="Pantau kehadiran karyawan hari ini" />
      <div className="space-y-4 p-6">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="max-w-xs" />
        <div className="grid gap-3 sm:grid-cols-4">
          {([
            ["Terjadwal", summary.scheduled],
            ["Sudah masuk", summary.checkedIn],
            ["Belum masuk", summary.notCheckedIn],
            ["Terlambat", summary.late],
            ["Sedang bekerja", summary.working],
            ["Sudah pulang", summary.checkedOut],
            ["Izin/cuti", summary.leave],
            ["Sakit", summary.sick],
          ] as Array<[string, unknown]>).map(([label, value]) => (
            <Card key={String(label)}><CardHeader className="pb-2"><CardTitle className="text-sm">{label}</CardTitle></CardHeader><CardContent className="text-xl font-semibold">{String(value ?? 0)}</CardContent></Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Masuk</TableHead>
                  <TableHead>Pulang</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Lembur</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.employeeName}</TableCell>
                    <TableCell>{formatClock(row.checkInAt)}</TableCell>
                    <TableCell>{formatClock(row.checkOutAt)}</TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell>{row.overtimeMinutes} mnt {row.overtimeApproved ? "· disetujui" : ""}</TableCell>
                    <TableCell className="space-x-2">
                      {canReviewLeave && row.overtimeMinutes > 0 && !row.overtimeApproved && (
                        <Button size="sm" variant="outline" onClick={async () => {
                          try {
                            await hrApi.approveOvertime(row.id);
                            toast.success("Lembur disetujui");
                            load();
                          } catch (err) {
                            toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                          }
                        }}>Setujui lembur</Button>
                      )}
                      {canReviewLeave && <Button size="sm" variant="outline" onClick={() => { setTarget(row); setStatus(row.status); setReason(""); }}>Koreksi</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Pengajuan koreksi absensi</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {corrections.length === 0 && <p className="text-muted-foreground">Tidak ada pengajuan koreksi.</p>}
            {corrections.map((item) => (
              <div key={String(item.id)} className="flex flex-wrap items-center justify-between gap-2 border-b py-2">
                <span>{String(item.employeeName)} · {String(item.reason)} · {String(item.status)}</span>
                {item.status === "pending" && (
                  <div className="space-x-2">
                    <Button size="sm" onClick={async () => {
                      try {
                        await hrApi.reviewCorrection(String(item.id), { status: "approved", note: "Disetujui" });
                        toast.success("Koreksi disetujui");
                        load();
                      } catch (err) {
                        toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                      }
                    }}>Setujui</Button>
                    <Button size="sm" variant="outline" onClick={async () => {
                      try {
                        await hrApi.reviewCorrection(String(item.id), { status: "rejected", note: "Ditolak" });
                        toast.success("Koreksi ditolak");
                        load();
                      } catch (err) {
                        toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                      }
                    }}>Tolak</Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Dialog open={Boolean(target)} onOpenChange={() => setTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Ajukan koreksi absensi</DialogTitle></DialogHeader>
          <Input placeholder="Alasan koreksi" value={reason} onChange={(e) => setReason(e.target.value)} />
          <select className="h-10 w-full rounded-md border px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["present", "late", "working", "checked_out", "permit", "sick", "leave", "urgent", "absent"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <DialogFooter>
            <Button onClick={async () => {
              if (!target) return;
              try {
                await hrApi.requestCorrection(target.id, { reason, status });
                toast.success("Pengajuan koreksi dikirim untuk persetujuan");
                setTarget(null);
                load();
              } catch (err) {
                toast.error("Gagal koreksi", err instanceof Error ? err.message : "Terjadi kesalahan");
              }
            }}>Kirim pengajuan koreksi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
