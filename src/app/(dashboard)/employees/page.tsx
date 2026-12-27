"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { formatShiftLabel, hrApi } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { Employee, UnlinkedUser, WorkShift } from "@/types";

export default function EmployeesPage() {
  const { canViewEmployees, canManageEmployees, canSeeSalary } = usePermissions();
  const [items, setItems] = useState<Employee[]>([]);
  const [users, setUsers] = useState<UnlinkedUser[]>([]);
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    userId: "",
    fullName: "",
    employeeCode: "",
    position: "",
    hireDate: "",
    payMethod: "monthly",
    baseSalary: 0,
    shiftId: "shift-default-pagi",
  });

  const load = () => {
    const q = search ? `?search=${encodeURIComponent(search)}` : "";
    hrApi.employees(q).then(setItems).catch((err) => toast.error("Gagal memuat karyawan", err.message));
  };

  useEffect(() => {
    if (!canViewEmployees) return;
    load();
    hrApi.shifts().then(setShifts).catch(() => undefined);
    if (canManageEmployees) hrApi.unlinkedUsers().then(setUsers).catch(() => undefined);
  }, [canViewEmployees, canManageEmployees, search]);

  if (!canViewEmployees) {
    return (
      <>
        <Header title="Karyawan" description="Data karyawan HALF Bakery" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  const submit = async () => {
    try {
      await hrApi.createEmployee({
        ...form,
        baseSalary: Number(form.baseSalary) || 0,
      });
      toast.success("Karyawan ditambahkan");
      setOpen(false);
      load();
      hrApi.unlinkedUsers().then(setUsers).catch(() => undefined);
    } catch (err) {
      toast.error("Gagal menambah karyawan", err instanceof Error ? err.message : "Terjadi kesalahan");
    }
  };

  return (
    <>
      <Header title="Karyawan" description="Kelola data karyawan yang terhubung ke akun login" />
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap gap-3">
          <Input placeholder="Cari nama atau kode" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          {canManageEmployees && <Button onClick={() => setOpen(true)}>Tambah Karyawan</Button>}
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Status</TableHead>
                  {canSeeSalary && <TableHead>Gaji pokok</TableHead>}
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.employeeCode}</TableCell>
                    <TableCell>{item.fullName}</TableCell>
                    <TableCell>{item.position}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatShiftLabel(item.shiftName, item.shiftStartTime, item.shiftEndTime)}
                    </TableCell>
                    <TableCell><Badge variant={item.employmentStatus === "active" ? "success" : "secondary"}>{item.employmentStatus}</Badge></TableCell>
                    {canSeeSalary && <TableCell>{formatCurrency(item.baseSalary || 0)}</TableCell>}
                    <TableCell><Link className="text-primary text-sm" href={`/employees/${item.id}`}>Detail</Link></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tambah Karyawan</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Akun login</Label>
              <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={form.userId} onChange={(e) => {
                const user = users.find((item) => item.id === e.target.value);
                setForm((prev) => ({ ...prev, userId: e.target.value, fullName: user?.name || prev.fullName }));
              }}>
                <option value="">Pilih akun</option>
                {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role}</option>)}
              </select>
            </div>
            <div><Label>Nama</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div><Label>Kode karyawan</Label><Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} /></div>
            <div><Label>Jabatan</Label><Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></div>
            <div><Label>Tanggal mulai</Label><Input type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} /></div>
            <div>
              <Label>Shift</Label>
              <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={form.shiftId} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
                {shifts.filter((shift) => shift.isActive).map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {formatShiftLabel(shift.name, shift.startTime, shift.endTime)}
                  </option>
                ))}
              </select>
            </div>
            {canSeeSalary && <div><Label>Gaji pokok</Label><Input type="number" value={form.baseSalary} onChange={(e) => setForm({ ...form, baseSalary: Number(e.target.value) })} /></div>}
          </div>
          <DialogFooter><Button onClick={submit}>Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
