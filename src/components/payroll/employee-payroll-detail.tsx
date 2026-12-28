"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { currentPayrollMonthMakassar, formatClock, hrApi } from "@/lib/api/hr-api";
import { downloadPayslipPdf } from "@/lib/payslip-pdf";
import { formatCurrency } from "@/lib/utils";

type Detail = Record<string, unknown>;

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function text(value: unknown, fallback = "-"): string {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

function num(value: unknown): number {
  return Number(value || 0);
}

function componentAmount(components: Array<Record<string, unknown>>, kind: string, keywords: string[]): number {
  return components
    .filter((item) => item.kind === kind && keywords.some((word) => String(item.name || "").toLowerCase().includes(word)))
    .reduce((sum, item) => sum + num(item.amount), 0);
}

function statusVariant(label: string): "default" | "secondary" | "destructive" | "outline" {
  if (label === "Hadir") return "default";
  if (label === "Tidak hadir") return "destructive";
  if (label === "Terlambat" || label === "Menunggu verifikasi") return "outline";
  return "secondary";
}

export function EmployeePayrollDetail({ employeeId }: { employeeId: string }) {
  const current = currentPayrollMonthMakassar();
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month);
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [selectedAttendance, setSelectedAttendance] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextYear = Number(params.get("year") || current.year);
    const nextMonth = Number(params.get("month") || current.month);
    setYear(nextYear);
    setMonth(nextMonth);
  }, [current.year, current.month]);

  useEffect(() => {
    setError("");
    hrApi.payrollEmployeeDetail(employeeId, year, month)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [employeeId, year, month]);

  const employee = (data?.employee as Record<string, unknown>) || {};
  const period = (data?.period as Record<string, unknown>) || {};
  const pay = (data?.pay as Record<string, unknown>) || {};
  const summary = (data?.attendanceSummary as Record<string, unknown>) || {};
  const attendance = (data?.attendance as Array<Record<string, unknown>>) || [];
  const leaves = (data?.leaves as Array<Record<string, unknown>>) || [];
  const balance = (data?.leaveBalance as Record<string, unknown>) || {};
  const components = (data?.components as Array<Record<string, unknown>>) || [];
  const history = (data?.payslipHistory as Array<Record<string, unknown>>) || [];
  const issued = Boolean(data?.issued);

  const slipLines = useMemo(() => {
    const jabatan = componentAmount(components, "allowance", ["jabatan"]);
    const makan = componentAmount(components, "allowance", ["makan"]);
    const transport = componentAmount(components, "allowance", ["transport"]);
    const shift = componentAmount(components, "allowance", ["shift"]);
    const pinjaman = componentAmount(components, "deduction", ["pinjam"]);
    const bpjs = componentAmount(components, "deduction", ["bpjs"]);
    return { jabatan, makan, transport, shift, pinjaman, bpjs };
  }, [components]);

  const printSlip = () => window.print();
  const downloadSlip = () => {
    downloadPayslipPdf(`slip-${text(employee.employeeCode, "karyawan")}.pdf`, [
      "HALF Bakery - Slip Gaji",
      `Nama: ${text(employee.fullName)}`,
      `ID: ${text(employee.employeeCode)}`,
      `Jabatan: ${text(employee.position)}`,
      `Departemen: ${text(employee.department)}`,
      `Periode: ${text(period.start)} s/d ${text(period.end)}`,
      `Gaji pokok: ${formatCurrency(num(pay.baseSalary))}`,
      `Tunjangan: ${formatCurrency(num(pay.allowances))}`,
      `Lembur: ${formatCurrency(num(pay.overtimePay))}`,
      `Bonus: ${formatCurrency(num(pay.incentives))}`,
      `Potongan: ${formatCurrency(num(pay.deductions))}`,
      `Gaji kotor: ${formatCurrency(num(pay.grossPay))}`,
      `Gaji bersih: ${formatCurrency(num(pay.netPay))}`,
      issued ? "Status: Slip final" : "Status: Belum diterbitkan",
    ]);
  };

  const years = [current.year - 1, current.year, current.year + 1];

  return (
    <>
      <Header title="Detail Gaji" description="Absensi, izin, dan slip gaji pada periode yang sama" />
      <div className="space-y-6 p-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">{text(employee.fullName)}</h2>
            <p className="text-sm text-muted-foreground">
              {text(employee.employeeCode)} · {text(period.label)} · {text(period.start)} s/d {text(period.end)}
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={String(month)} onValueChange={(value) => setMonth(Number(value))}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Bulan" /></SelectTrigger>
              <SelectContent>
                {MONTHS.map((label, index) => (
                  <SelectItem key={label} value={String(index + 1)}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
              <SelectTrigger className="w-28"><SelectValue placeholder="Tahun" /></SelectTrigger>
              <SelectContent>
                {years.map((item) => (
                  <SelectItem key={item} value={String(item)}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Tabs defaultValue="ringkasan">
          <TabsList className="flex h-auto flex-wrap">
            <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
            <TabsTrigger value="absensi">Absensi</TabsTrigger>
            <TabsTrigger value="izin">Izin & Cuti</TabsTrigger>
            <TabsTrigger value="slip">Slip Gaji</TabsTrigger>
          </TabsList>

          <TabsContent value="ringkasan" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>Informasi karyawan</CardTitle></CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p>Nama lengkap: {text(employee.fullName)}</p>
                  <p>ID karyawan: {text(employee.employeeCode)}</p>
                  <p>Jabatan: {text(employee.position)}</p>
                  <p>Departemen: {text(employee.department)}</p>
                  <p>Shift kerja: {text(employee.shift)}</p>
                  <p>Periode penggajian: {text(period.start)} s/d {text(period.end)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Ringkasan penghasilan</CardTitle></CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p>Gaji pokok: {formatCurrency(num(pay.baseSalary))}</p>
                  <p>Tunjangan: {formatCurrency(num(pay.allowances))}</p>
                  <p>Lembur: {formatCurrency(num(pay.overtimePay))}</p>
                  <p>Bonus: {formatCurrency(num(pay.incentives))}</p>
                  <p>Potongan: {formatCurrency(num(pay.deductions))}</p>
                  <p className="font-semibold">Gaji bersih: {formatCurrency(num(pay.netPay))}</p>
                </CardContent>
              </Card>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {([
                ["Hari kerja terjadwal", summary.scheduledDays],
                ["Kehadiran", summary.presentDays],
                ["Keterlambatan", summary.lateDays],
                ["Ketidakhadiran", summary.absentDays],
                ["Izin", summary.permitDays],
                ["Cuti", summary.leaveDays],
                ["Jam kerja", `${Math.round(num(summary.workMinutes) / 60)} jam`],
                ["Jam lembur", `${Math.round(num(summary.overtimeMinutes) / 60)} jam`],
              ] as Array<[string, unknown]>).map(([label, value]) => (
                <Card key={String(label)}>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
                  <CardContent className="text-xl font-semibold">{text(value, "0")}</CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="absensi">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Shift</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <TableHead>Jam kerja</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Keterangan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendance.map((row) => (
                      <TableRow key={`${text(row.workDate)}-${text(row.id)}`} className="cursor-pointer" onClick={() => setSelectedAttendance(row)}>
                        <TableCell>{text(row.workDate)}</TableCell>
                        <TableCell>{text(row.shiftName)}</TableCell>
                        <TableCell>{formatClock(row.checkInAt as string | null)}</TableCell>
                        <TableCell>{formatClock(row.checkOutAt as string | null)}</TableCell>
                        <TableCell>{row.workMinutes == null ? "-" : `${row.workMinutes} mnt`}</TableCell>
                        <TableCell><Badge variant={statusVariant(text(row.statusLabel))}>{text(row.statusLabel)}</Badge></TableCell>
                        <TableCell>{text(row.note)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="izin" className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Saldo cuti tahunan</CardTitle></CardHeader>
              <CardContent className="text-sm">
                Hak {text(balance.entitlement, "0")} hari · terpakai {text(balance.used, "0")} · sisa {text(balance.remaining, "0")}
                <p className="mt-1 text-muted-foreground">{text(balance.rule)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Hari kerja</TableHead>
                      <TableHead>Pembayaran</TableHead>
                      <TableHead>Alasan</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaves.map((row) => (
                      <TableRow key={text(row.id)}>
                        <TableCell>{text(row.requestTypeLabel)}</TableCell>
                        <TableCell>{text(row.startDate)} s/d {text(row.endDate)}</TableCell>
                        <TableCell>{text(row.dayCount, "0")}</TableCell>
                        <TableCell>{text(row.payClass)}</TableCell>
                        <TableCell>{text(row.reason)}</TableCell>
                        <TableCell><Badge>{text(row.status)}</Badge></TableCell>
                      </TableRow>
                    ))}
                    {leaves.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Tidak ada pengajuan pada periode ini.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="slip" className="space-y-4">
            <Card id="slip-gaji">
              <CardHeader><CardTitle>Slip Gaji</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {!issued && <p className="text-muted-foreground">Slip final diterbitkan setelah payroll disetujui. Angka di bawah adalah hasil perhitungan periode ini.</p>}
                {issued && <p className="text-muted-foreground">Slip final. Perubahan hanya melalui revisi payroll yang tercatat.</p>}
                <p>Nama: {text(employee.fullName)}</p>
                <p>ID karyawan: {text(employee.employeeCode)}</p>
                <p>Jabatan: {text(employee.position)}</p>
                <p>Departemen: {text(employee.department)}</p>
                <p>Periode: {text(period.start)} s/d {text(period.end)}</p>
                <p>Gaji pokok: {formatCurrency(num(pay.baseSalary))}</p>
                <p>Tunjangan jabatan: {formatCurrency(slipLines.jabatan)}</p>
                <p>Tunjangan makan: {formatCurrency(slipLines.makan)}</p>
                <p>Tunjangan transportasi: {formatCurrency(slipLines.transport)}</p>
                <p>Tunjangan shift: {formatCurrency(slipLines.shift)}</p>
                <p>Tunjangan tercatat: {formatCurrency(num(pay.allowances))}</p>
                <p>Upah lembur: {formatCurrency(num(pay.overtimePay))}</p>
                <p>Bonus atau insentif: {formatCurrency(num(pay.incentives))}</p>
                <p>Potongan pinjaman: {formatCurrency(slipLines.pinjaman)}</p>
                <p>BPJS / potongan wajib: {formatCurrency(slipLines.bpjs)}</p>
                <p>Potongan tercatat: {formatCurrency(num(pay.deductions))}</p>
                <p>Total penghasilan kotor: {formatCurrency(num(pay.grossPay))}</p>
                <p>Total potongan: {formatCurrency(num(pay.deductions))}</p>
                <p className="font-semibold">Gaji bersih: {formatCurrency(num(pay.netPay))}</p>
                <div className="flex gap-2 pt-2 print:hidden">
                  <Button variant="outline" onClick={printSlip}>Cetak slip gaji</Button>
                  <Button onClick={downloadSlip}>Unduh PDF</Button>
                </div>
              </CardContent>
            </Card>
            <Card className="print:hidden">
              <CardHeader><CardTitle>Riwayat slip gaji</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {history.length === 0 && <p className="text-muted-foreground">Belum ada slip yang diterbitkan.</p>}
                {history.map((row) => (
                  <button
                    key={text(row.id)}
                    type="button"
                    className="block text-left"
                    onClick={() => {
                      const start = text(row.periodStart);
                      setYear(Number(start.slice(0, 4)));
                      setMonth(Number(start.slice(5, 7)));
                    }}
                  >
                    {text(row.periodStart)} s/d {text(row.periodEnd)} · {formatCurrency(num(row.netPay))} · {text(row.status)}
                  </button>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <Dialog open={Boolean(selectedAttendance)} onOpenChange={() => setSelectedAttendance(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Detail absensi</DialogTitle></DialogHeader>
          {selectedAttendance && (
            <div className="space-y-1 text-sm">
              <p>Tanggal jadwal: {text(selectedAttendance.workDate)}</p>
              <p>Shift: {text(selectedAttendance.shiftName)}</p>
              <p>Check in: {formatClock(selectedAttendance.checkInAt as string | null)}</p>
              <p>Check out: {formatClock(selectedAttendance.checkOutAt as string | null)}</p>
              <p>Jam kerja: {selectedAttendance.workMinutes == null ? "-" : `${selectedAttendance.workMinutes} menit`}</p>
              <p>Status: {text(selectedAttendance.statusLabel)}</p>
              <p>Keterangan: {text(selectedAttendance.note)}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
