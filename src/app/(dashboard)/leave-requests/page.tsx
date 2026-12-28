"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePermissions } from "@/hooks/use-permissions";
import { currentPayrollMonthMakassar, hrApi } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { LeaveRequest } from "@/types";

const LEAVE_TYPES: Array<[LeaveRequest["requestType"], string]> = [
  ["permit", "Izin pribadi"],
  ["sick", "Sakit"],
  ["leave", "Cuti tahunan"],
  ["maternity", "Cuti melahirkan"],
  ["important", "Cuti alasan penting"],
  ["urgent", "Mendesak"],
  ["other", "Lainnya"],
];

function typeLabel(value: string) {
  return LEAVE_TYPES.find(([id]) => id === value)?.[1] || value;
}

export default function LeaveRequestsPage() {
  const { canReviewLeave } = usePermissions();
  const current = currentPayrollMonthMakassar();
  const [rows, setRows] = useState<LeaveRequest[]>([]);
  const [balance, setBalance] = useState<Record<string, unknown> | null>(null);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState({
    requestType: "permit",
    startDate: "",
    endDate: "",
    reason: "",
    attachmentUrl: "",
  });
  const [dayCount, setDayCount] = useState(0);
  const [payClass, setPayClass] = useState("Dibayar");

  useEffect(() => {
    if (!form.startDate || !form.endDate) {
      setDayCount(0);
      return;
    }
    let cancelled = false;
    hrApi.leaveDayCount(form.startDate, form.endDate, form.requestType)
      .then((data) => {
        if (cancelled) return;
        setDayCount(Number(data.dayCount || 0));
        setPayClass(String(data.payClass || "Tidak dibayar"));
      })
      .catch(() => {
        if (cancelled) return;
        setDayCount(0);
        setPayClass("Tidak dibayar");
      });
    return () => {
      cancelled = true;
    };
  }, [form.startDate, form.endDate, form.requestType]);

  const load = () => {
    const query = canReviewLeave ? "" : "?mine=1";
    hrApi.leaves(query).then(setRows).catch((err) => toast.error("Gagal memuat pengajuan", err.message));
    hrApi.payrollEmployeeDetail("me", current.year, current.month)
      .then((data) => setBalance((data.leaveBalance as Record<string, unknown>) || null))
      .catch(() => setBalance(null));
    if (canReviewLeave) {
      hrApi.leaveSummary().then(setSummary).catch(() => setSummary(null));
    }
  };

  useEffect(() => {
    load();
  }, [canReviewLeave, current.year, current.month]);

  return (
    <>
      <Header title="Izin & Cuti" description="Ajukan izin, sakit, cuti, atau keperluan lain sesuai ketentuan" />
      <div className="space-y-6 p-6">
        {balance && (
          <Card>
            <CardHeader><CardTitle>Saldo cuti tahunan</CardTitle></CardHeader>
            <CardContent className="text-sm">
              Hak {String(balance.entitlement ?? 0)} hari · terpakai {String(balance.used ?? 0)} · sisa {String(balance.remaining ?? 0)}
              <p className="mt-1 text-muted-foreground">{String(balance.rule || "")}</p>
            </CardContent>
          </Card>
        )}
        {canReviewLeave && summary && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {([
              ["Menunggu persetujuan", summary.pending],
              ["Izin disetujui", summary.approvedPermit],
              ["Cuti disetujui", summary.approvedLeave],
              ["Ditolak", summary.rejected],
            ] as Array<[string, unknown]>).map(([label, value]) => (
              <Card key={String(label)}>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
                <CardContent className="text-2xl font-semibold">{String(value ?? 0)}</CardContent>
              </Card>
            ))}
          </div>
        )}
        <Card>
          <CardHeader><CardTitle>Ajukan permohonan</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Jenis</Label>
              <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={form.requestType} onChange={(e) => setForm({ ...form, requestType: e.target.value })}>
                {LEAVE_TYPES.map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </div>
            <div><Label>Alasan</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            <div><Label>Mulai</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>Selesai</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
            <div><Label>Jumlah hari kerja</Label><Input value={String(dayCount)} readOnly /></div>
            <div><Label>Klasifikasi pembayaran</Label><Input value={payClass} readOnly /></div>
            <div><Label>Lampiran dokumen (tautan)</Label><Input value={form.attachmentUrl} onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })} placeholder="Opsional, wajib jika kebijakan meminta" /></div>
            <Button onClick={async () => {
              try {
                await hrApi.createLeave(form);
                toast.success("Pengajuan dikirim");
                setForm({ requestType: "permit", startDate: "", endDate: "", reason: "", attachmentUrl: "" });
                load();
              } catch (err) {
                toast.error("Gagal mengajukan", err instanceof Error ? err.message : "Terjadi kesalahan");
              }
            }}>Kirim pengajuan</Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Hari kerja</TableHead>
                  <TableHead>Pembayaran</TableHead>
                  <TableHead>Alasan</TableHead>
                  <TableHead>Lampiran</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.employeeName}</TableCell>
                    <TableCell>{typeLabel(row.requestType)}</TableCell>
                    <TableCell>{row.startDate} s/d {row.endDate}</TableCell>
                    <TableCell>{row.dayCount ?? "-"}</TableCell>
                    <TableCell>{row.payClass || "-"}</TableCell>
                    <TableCell>{row.reason}</TableCell>
                    <TableCell>{row.attachmentUrl ? <a className="text-primary underline" href={row.attachmentUrl} target="_blank" rel="noreferrer">Lihat</a> : "-"}</TableCell>
                    <TableCell><Badge>{row.status}</Badge></TableCell>
                    <TableCell className="space-x-2">
                      {canReviewLeave && row.status === "pending" && (
                        <>
                          <Button size="sm" onClick={async () => {
                            try {
                              await hrApi.reviewLeave(row.id, { status: "approved", note: "Disetujui" });
                              toast.success("Pengajuan disetujui");
                              load();
                            } catch (err) {
                              toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                            }
                          }}>Setujui</Button>
                          <Button size="sm" variant="outline" onClick={async () => {
                            try {
                              await hrApi.reviewLeave(row.id, { status: "rejected", note: "Ditolak" });
                              toast.success("Pengajuan ditolak");
                              load();
                            } catch (err) {
                              toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                            }
                          }}>Tolak</Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        {canReviewLeave && Array.isArray(summary?.balances) && (
          <Card>
            <CardHeader><CardTitle>Saldo cuti karyawan</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Hak</TableHead>
                    <TableHead>Terpakai</TableHead>
                    <TableHead>Sisa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(summary?.balances as Array<Record<string, unknown>>).map((item) => (
                    <TableRow key={String(item.employeeId)}>
                      <TableCell>{String(item.employeeName)}</TableCell>
                      <TableCell>{String(item.entitlement)}</TableCell>
                      <TableCell>{String(item.used)}</TableCell>
                      <TableCell>{String(item.remaining)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
