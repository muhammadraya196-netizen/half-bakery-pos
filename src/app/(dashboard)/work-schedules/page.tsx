"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { formatShiftLabel, hrApi, todayMakassar } from "@/lib/api/hr-api";
import { toast } from "@/stores/toast-store";
import type { Employee, WorkShift } from "@/types";

const emptyShiftForm = {
  id: "",
  name: "",
  startTime: "08:00",
  endTime: "17:00",
  breakMinutes: 60,
  isActive: true,
};

export default function WorkSchedulesPage() {
  const { canMonitorAttendance, canManageEmployees, canAccessSelfHr } = usePermissions();
  const canView = canMonitorAttendance || canAccessSelfHr;
  const [date, setDate] = useState(todayMakassar());
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shiftForm, setShiftForm] = useState(emptyShiftForm);
  const [schedForm, setSchedForm] = useState({ employeeId: "", workDate: todayMakassar(), shiftId: "shift-default-pagi", dayOff: false });

  const load = async () => {
    const query = canMonitorAttendance
      ? `?startDate=${date}&endDate=${date}`
      : `?mine=1&startDate=${date}&endDate=${date}`;
    setRows(await hrApi.schedules(query));
    setShifts(await hrApi.shifts());
    if (canMonitorAttendance) setEmployees(await hrApi.employees());
  };

  useEffect(() => {
    if (!canView) return;
    load().catch((err) => toast.error("Gagal memuat jadwal", err.message));
  }, [canView, date, canMonitorAttendance]);

  if (!canView) {
    return (
      <>
        <Header title="Jadwal Kerja" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  return (
    <>
      <Header title="Jadwal Kerja" description="Shift dan jadwal harian karyawan" />
      <div className="space-y-6 p-6">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="max-w-xs" />
        {canManageEmployees && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{shiftForm.id ? "Ubah shift" : "Tambah shift"}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Nama shift</Label>
                  <Input placeholder="Shift Pagi" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label>Jam mulai</Label>
                    <Input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} />
                  </div>
                  <div>
                    <Label>Jam selesai</Label>
                    <Input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} />
                  </div>
                  <div>
                    <Label>Istirahat (menit)</Label>
                    <Input type="number" min={0} value={shiftForm.breakMinutes} onChange={(e) => setShiftForm({ ...shiftForm, breakMinutes: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={async () => {
                    try {
                      await hrApi.saveShift({
                        name: shiftForm.name,
                        startTime: shiftForm.startTime,
                        endTime: shiftForm.endTime,
                        breakMinutes: Number(shiftForm.breakMinutes) || 0,
                        isActive: shiftForm.isActive,
                        crossesMidnight: shiftForm.endTime <= shiftForm.startTime,
                      }, shiftForm.id || undefined);
                      toast.success("Shift disimpan");
                      setShiftForm(emptyShiftForm);
                      load();
                    } catch (err) {
                      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                    }
                  }}>Simpan shift</Button>
                  {shiftForm.id && (
                    <Button variant="outline" onClick={() => setShiftForm(emptyShiftForm)}>Batal</Button>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Atur jadwal harian</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <select className="h-10 w-full rounded-md border px-3 text-sm" value={schedForm.employeeId} onChange={(e) => setSchedForm({ ...schedForm, employeeId: e.target.value })}>
                  <option value="">Pilih karyawan</option>
                  {employees.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}
                </select>
                <Input type="date" value={schedForm.workDate} onChange={(e) => setSchedForm({ ...schedForm, workDate: e.target.value })} />
                <select className="h-10 w-full rounded-md border px-3 text-sm" value={schedForm.shiftId} onChange={(e) => setSchedForm({ ...schedForm, shiftId: e.target.value })}>
                  {shifts.filter((shift) => shift.isActive).map((shift) => (
                    <option key={shift.id} value={shift.id}>{formatShiftLabel(shift.name, shift.startTime, shift.endTime)}</option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={schedForm.dayOff} onChange={(e) => setSchedForm({ ...schedForm, dayOff: e.target.checked })} /> Hari libur</label>
                <Button onClick={async () => {
                  try {
                    await hrApi.saveSchedule(schedForm);
                    toast.success("Jadwal disimpan");
                    load();
                  } catch (err) {
                    toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                  }
                }}>Simpan jadwal</Button>
              </CardContent>
            </Card>
          </div>
        )}
        <Card>
          <CardHeader><CardTitle>Daftar shift</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shift</TableHead>
                  <TableHead>Istirahat</TableHead>
                  <TableHead>Status</TableHead>
                  {canManageEmployees && <TableHead></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shifts.map((shift) => (
                  <TableRow key={shift.id}>
                    <TableCell className="whitespace-nowrap">{formatShiftLabel(shift.name, shift.startTime, shift.endTime)}</TableCell>
                    <TableCell>{shift.breakMinutes} menit</TableCell>
                    <TableCell>{shift.isActive ? "Aktif" : "Nonaktif"}</TableCell>
                    {canManageEmployees && (
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => setShiftForm({
                          id: shift.id,
                          name: shift.name,
                          startTime: shift.startTime,
                          endTime: shift.endTime,
                          breakMinutes: shift.breakMinutes,
                          isActive: shift.isActive,
                        })}>Ubah</Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Jadwal {date}</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Karyawan</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Libur</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, idx) => (
                  <TableRow key={`${row.employeeId}-${idx}`}>
                    <TableCell>{String(row.employeeName)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatShiftLabel(String(row.shiftName || ""), String(row.startTime || ""), String(row.endTime || ""))}
                    </TableCell>
                    <TableCell>{row.dayOff ? "Ya" : "Tidak"}</TableCell>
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
