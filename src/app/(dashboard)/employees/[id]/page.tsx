"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { formatShiftLabel, hrApi } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { Employee, WorkShift } from "@/types";

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>();
  const { canViewEmployees, canManageEmployees, canSeeSalary } = usePermissions();
  const [item, setItem] = useState<Employee | null>(null);
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [components, setComponents] = useState<Array<Record<string, unknown>>>([]);
  const [comp, setComp] = useState({ name: "", kind: "allowance", amount: 0 });

  useEffect(() => {
    if (!canViewEmployees) return;
    hrApi.employee(params.id).then(setItem).catch((err) => toast.error("Gagal memuat", err.message));
    hrApi.shifts().then(setShifts).catch(() => undefined);
    if (canSeeSalary) hrApi.salaryComponents(params.id).then(setComponents).catch(() => undefined);
  }, [canViewEmployees, canSeeSalary, params.id]);

  if (!canViewEmployees) {
    return (
      <>
        <Header title="Detail Karyawan" />
        <div className="p-6"><AccessDenied /></div>
      </>
    );
  }

  const save = async () => {
    if (!item) return;
    try {
      const updated = await hrApi.updateEmployee(item.id, {
        fullName: item.fullName,
        position: item.position,
        employeeCode: item.employeeCode,
        hireDate: item.hireDate,
        employmentStatus: item.employmentStatus,
        payMethod: item.payMethod,
        phone: item.phone,
        email: item.email,
        baseSalary: canSeeSalary ? item.baseSalary : undefined,
        dailyRate: canSeeSalary ? item.dailyRate : undefined,
        hourlyRate: canSeeSalary ? item.hourlyRate : undefined,
        shiftId: item.shiftId,
      });
      setItem(updated);
      toast.success("Data karyawan disimpan");
    } catch (err) {
      toast.error("Gagal menyimpan", err instanceof Error ? err.message : "Terjadi kesalahan");
    }
  };

  if (!item) {
    return (
      <>
        <Header title="Detail Karyawan" />
        <div className="p-6 text-sm text-muted-foreground">Memuat...</div>
      </>
    );
  }

  return (
    <>
      <Header title={item.fullName} description={item.employeeCode} />
      <div className="grid gap-6 p-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Profil</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label>Nama</Label><Input value={item.fullName} disabled={!canManageEmployees} onChange={(e) => setItem({ ...item, fullName: e.target.value })} /></div>
            <div><Label>Jabatan</Label><Input value={item.position} disabled={!canManageEmployees} onChange={(e) => setItem({ ...item, position: e.target.value })} /></div>
            <div>
              <Label>Shift</Label>
              {canManageEmployees ? (
                <select
                  className="mt-1 h-10 w-full rounded-md border px-3 text-sm"
                  value={item.shiftId || ""}
                  onChange={(e) => {
                    const shift = shifts.find((row) => row.id === e.target.value);
                    setItem({
                      ...item,
                      shiftId: e.target.value,
                      shiftName: shift?.name || item.shiftName,
                      shiftStartTime: shift?.startTime || item.shiftStartTime,
                      shiftEndTime: shift?.endTime || item.shiftEndTime,
                      shiftBreakMinutes: shift?.breakMinutes ?? item.shiftBreakMinutes,
                    });
                  }}
                >
                  {shifts.filter((shift) => shift.isActive || shift.id === item.shiftId).map((shift) => (
                    <option key={shift.id} value={shift.id}>
                      {formatShiftLabel(shift.name, shift.startTime, shift.endTime)}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-1 text-sm">{formatShiftLabel(item.shiftName, item.shiftStartTime, item.shiftEndTime)}</p>
              )}
              {item.shiftBreakMinutes != null && (
                <p className="mt-1 text-xs text-muted-foreground">Istirahat {item.shiftBreakMinutes} menit</p>
              )}
            </div>
            <div><Label>Status</Label>
              <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" disabled={!canManageEmployees} value={item.employmentStatus} onChange={(e) => setItem({ ...item, employmentStatus: e.target.value as Employee["employmentStatus"] })}>
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
            {canSeeSalary && (
              <>
                <div><Label>Metode gaji</Label>
                  <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" disabled={!canManageEmployees} value={item.payMethod} onChange={(e) => setItem({ ...item, payMethod: e.target.value as Employee["payMethod"] })}>
                    <option value="monthly">Bulanan</option>
                    <option value="daily">Harian</option>
                    <option value="hourly">Per jam</option>
                  </select>
                </div>
                <div><Label>Gaji pokok</Label><Input type="number" disabled={!canManageEmployees} value={item.baseSalary || 0} onChange={(e) => setItem({ ...item, baseSalary: Number(e.target.value) })} /></div>
                <div><Label>Tarif harian</Label><Input type="number" disabled={!canManageEmployees} value={item.dailyRate || 0} onChange={(e) => setItem({ ...item, dailyRate: Number(e.target.value) })} /></div>
                <div><Label>Tarif per jam</Label><Input type="number" disabled={!canManageEmployees} value={item.hourlyRate || 0} onChange={(e) => setItem({ ...item, hourlyRate: Number(e.target.value) })} /></div>
              </>
            )}
            {canManageEmployees && <Button onClick={save}>Simpan</Button>}
          </CardContent>
        </Card>
        {canSeeSalary && (
          <Card>
            <CardHeader><CardTitle>Komponen gaji</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {components.map((row) => (
                <div key={String(row.id)} className="flex justify-between text-sm border-b py-2">
                  <span>{String(row.name)} · {String(row.kind)}</span>
                  <span>{formatCurrency(Number(row.amount || 0))}</span>
                </div>
              ))}
              {canManageEmployees && (
                <div className="space-y-2 pt-2">
                  <Input placeholder="Nama komponen" value={comp.name} onChange={(e) => setComp({ ...comp, name: e.target.value })} />
                  <select className="h-10 w-full rounded-md border px-3 text-sm" value={comp.kind} onChange={(e) => setComp({ ...comp, kind: e.target.value })}>
                    <option value="allowance">Tunjangan</option>
                    <option value="incentive">Insentif</option>
                    <option value="deduction">Potongan</option>
                  </select>
                  <Input type="number" value={comp.amount} onChange={(e) => setComp({ ...comp, amount: Number(e.target.value) })} />
                  <Button onClick={async () => {
                    try {
                      await hrApi.addSalaryComponent(item.id, comp);
                      setComponents(await hrApi.salaryComponents(item.id));
                      toast.success("Komponen ditambahkan");
                    } catch (err) {
                      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan");
                    }
                  }}>Tambah komponen</Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
