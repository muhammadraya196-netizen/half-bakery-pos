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
import { hrApi } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { LeaveRequest } from "@/types";

export default function LeaveRequestsPage() {
  const { canReviewLeave } = usePermissions();
  const [rows, setRows] = useState<LeaveRequest[]>([]);
  const [form, setForm] = useState({ requestType: "permit", startDate: "", endDate: "", reason: "" });

  const load = () => {
    const query = canReviewLeave ? "" : "?mine=1";
    hrApi.leaves(query).then(setRows).catch((err) => toast.error("Gagal memuat pengajuan", err.message));
  };

  useEffect(() => {
    load();
  }, [canReviewLeave]);

  return (
    <>
      <Header title="Izin & Cuti" description="Ajukan izin, sakit, cuti, atau keperluan mendesak" />
      <div className="space-y-6 p-6">
        <Card>
          <CardHeader><CardTitle>Ajukan permohonan</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Jenis</Label>
              <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={form.requestType} onChange={(e) => setForm({ ...form, requestType: e.target.value })}>
                <option value="permit">Izin</option>
                <option value="sick">Sakit</option>
                <option value="leave">Cuti</option>
                <option value="urgent">Mendesak</option>
              </select>
            </div>
            <div><Label>Alasan</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            <div><Label>Mulai</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>Selesai</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
            <Button onClick={async () => {
              try {
                await hrApi.createLeave(form);
                toast.success("Pengajuan dikirim");
                setForm({ requestType: "permit", startDate: "", endDate: "", reason: "" });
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
                  <TableHead>Alasan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.employeeName}</TableCell>
                    <TableCell>{row.requestType}</TableCell>
                    <TableCell>{row.startDate} s/d {row.endDate}</TableCell>
                    <TableCell>{row.reason}</TableCell>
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
      </div>
    </>
  );
}
