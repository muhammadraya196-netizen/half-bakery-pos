"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccessDenied } from "@/components/users/access-denied";
import { usePermissions } from "@/hooks/use-permissions";
import { currentPayrollMonthMakassar, downloadCsv, hrApi, monthEndDate } from "@/lib/api/hr-api";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { PayrollAccumulation } from "@/types";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export default function PayrollPage() {
  const router = useRouter();
  const { canAccessPayroll } = usePermissions();
  const current = currentPayrollMonthMakassar();
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month);
  const [data, setData] = useState<PayrollAccumulation | null>(null);
  const [search, setSearch] = useState("");
  const [payFilter, setPayFilter] = useState("all");
  const [busy, setBusy] = useState(false);

  const load = async (nextYear = year, nextMonth = month) => {
    const result = await hrApi.payrollAccumulation(nextYear, nextMonth);
    setData(result);
  };

  useEffect(() => {
    if (!canAccessPayroll) return;
    load().catch((err) => toast.error("Gagal memuat penggajian", err.message));
  }, [canAccessPayroll, year, month]);

  const rows = useMemo(() => {
    const list = data?.employees || [];
    return list.filter((row) => {
      const q = search.trim().toLowerCase();
      const matchName = !q || row.employeeName.toLowerCase().includes(q) || row.employeeCode.toLowerCase().includes(q);
      const status = row.paymentStatus || (data?.status === "PAID" ? "Dibayar" : "Belum dibayar");
      const matchPay = payFilter === "all" || status === payFilter;
      return matchName && matchPay;
    });
  }, [data, search, payFilter]);

  if (!canAccessPayroll) {
    return (
      <>
        <Header title="Penggajian" />
        <div className="p-6"><AccessDenied message="Penggajian hanya untuk Admin, Manager, dan Finance." /></div>
      </>
    );
  }

  const years = [current.year - 1, current.year, current.year + 1];
  const periodText = data ? `${data.periodStart} s/d ${data.periodEnd}` : "";
  const canCalculate = data?.source === "preview" || data?.status === "DRAFT" || data?.status === "REVIEW";
  const canApprove = Boolean(data?.periodId) && (data?.status === "DRAFT" || data?.status === "REVIEW");
  const canPay = Boolean(data?.periodId) && data?.status === "APPROVED";

  const cards: Array<[string, string]> = data
    ? [
        ["Total karyawan", String(data.employeeCount)],
        ["Total gaji pokok", formatCurrency(data.totalBaseSalary)],
        ["Total tunjangan", formatCurrency(data.totalAllowances)],
        ["Total bonus / insentif", formatCurrency(data.totalIncentives)],
        ["Total upah lembur", formatCurrency(data.totalOvertimePay)],
        ["Total potongan", formatCurrency(data.totalDeductions)],
        ["Estimasi gaji bersih", formatCurrency(data.totalNet)],
        ["Gaji sudah dibayarkan", formatCurrency(data.totalPaid)],
        ["Gaji belum dibayarkan", formatCurrency(data.totalUnpaid)],
      ]
    : [];

  return (
    <>
      <Header title="Penggajian" description="Akumulasi gaji seluruh karyawan pada periode yang dipilih" />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Periode</p>
            <h2 className="text-2xl font-semibold">{data?.periodLabel || `${MONTHS[month - 1]} ${year}`}</h2>
            <p className="text-sm text-muted-foreground">
              {periodText}
              {data?.source === "preview" ? " · pratinjau dari data aktual, belum disimpan" : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Total akumulasi gaji seluruh karyawan</p>
            <p className="text-3xl font-semibold">{formatCurrency(data?.totalNet || 0)}</p>
            {data && <Badge className="mt-2">{data.statusLabel}</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Select value={String(month)} onValueChange={(value) => setMonth(Number(value))}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Bulan" /></SelectTrigger>
            <SelectContent>
              {MONTHS.map((label, index) => (
                <SelectItem key={label} value={String(index + 1)}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger className="w-32"><SelectValue placeholder="Tahun" /></SelectTrigger>
            <SelectContent>
              {years.map((item) => (
                <SelectItem key={item} value={String(item)}>{item}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {canCalculate && (
            <Button disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                const start = `${year}-${String(month).padStart(2, "0")}-01`;
                await hrApi.generatePayroll({ periodStart: start, periodEnd: monthEndDate(year, month) });
                toast.success("Perhitungan payroll disimpan");
                await load();
              } catch (err) {
                toast.error("Gagal menghitung", err instanceof Error ? err.message : "Terjadi kesalahan");
              } finally {
                setBusy(false);
              }
            }}>Hitung payroll</Button>
          )}
          {canApprove && data?.periodId && (
            <Button disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                await hrApi.approvePayroll(data.periodId);
                toast.success("Payroll disetujui");
                await load();
              } catch (err) {
                toast.error("Gagal menyetujui", err instanceof Error ? err.message : "Terjadi kesalahan");
              } finally {
                setBusy(false);
              }
            }}>Setujui</Button>
          )}
          {canPay && data?.periodId && (
            <Button disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                await hrApi.payPayroll(data.periodId, { method: "transfer", note: `Pembayaran ${data.periodLabel}` });
                toast.success("Pembayaran dicatat");
                await load();
              } catch (err) {
                toast.error("Gagal mencatat pembayaran", err instanceof Error ? err.message : "Terjadi kesalahan");
              } finally {
                setBusy(false);
              }
            }}>Catat pembayaran</Button>
          )}
          <Button variant="outline" onClick={() => downloadCsv(`penggajian-${year}-${String(month).padStart(2, "0")}.csv`, [
            ["Nama", "Jabatan", "Gaji pokok", "Tunjangan", "Bonus", "Lembur", "Potongan", "Gaji bersih", "Status"],
            ...rows.map((row) => [
              row.employeeName,
              row.position || "-",
              String(row.baseSalary),
              String(row.allowances),
              String(row.incentives),
              String(row.overtimePay),
              String(row.deductions),
              String(row.netPay),
              row.paymentStatus || "Belum dibayar",
            ]),
          ])}>Ekspor laporan</Button>
          {data?.periodId && (
            <Button variant="outline" asChild>
              <Link href={`/payroll/${data.periodId}`}>Detail periode</Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([label, value]) => (
            <Card key={label}>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold">{value}</CardContent>
            </Card>
          ))}
        </div>

        {data?.policy && (
          <Card>
            <CardHeader><CardTitle>Kebijakan perhitungan</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Zona waktu {String(data.policy.timezone)} · pembagi {String(data.policy.monthlyDivisor)} hari ·
              lembur wajib disetujui: {data.policy.overtimeRequiresApproval ? "ya" : "tidak"} ·
              potongan alpa otomatis: {data.policy.deductUnpaidAbsence ? "ya" : "tidak"} ·
              potongan izin/cuti tidak dibayar: {data.policy.deductUnpaidLeave ? "ya" : "tidak"} ·
              jenis dibayar: {Array.isArray(data.policy.paidLeaveTypes) ? data.policy.paidLeaveTypes.join(", ") : "-"} ·
              keterlambatan tidak memotong gaji secara otomatis.
              Absensi, izin, cuti, dan lembur periode ini ikut dibaca saat perhitungan.
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Rincian gaji karyawan</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                placeholder="Cari nama karyawan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-56"
              />
              <Select value={payFilter} onValueChange={setPayFilter}>
                <SelectTrigger className="w-44"><SelectValue placeholder="Status bayar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua status</SelectItem>
                  <SelectItem value="Belum dibayar">Belum dibayar</SelectItem>
                  <SelectItem value="Dibayar">Dibayar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama karyawan</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Gaji pokok</TableHead>
                  <TableHead>Tunjangan</TableHead>
                  <TableHead>Lembur</TableHead>
                  <TableHead>Potongan</TableHead>
                  <TableHead>Gaji bersih</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.employeeId}
                    className="cursor-pointer"
                    onClick={() => router.push(`/payroll/karyawan/${row.employeeId}?year=${year}&month=${month}`)}
                  >
                    <TableCell className="font-medium">{row.employeeName}</TableCell>
                    <TableCell>{row.position || "-"}</TableCell>
                    <TableCell>{formatCurrency(row.baseSalary)}</TableCell>
                    <TableCell>{formatCurrency(row.allowances + row.incentives)}</TableCell>
                    <TableCell>{formatCurrency(row.overtimePay)}</TableCell>
                    <TableCell>{formatCurrency(row.deductions)}</TableCell>
                    <TableCell>{formatCurrency(row.netPay)}</TableCell>
                    <TableCell>
                      <Badge variant={row.paymentStatus === "Dibayar" ? "default" : "secondary"}>
                        {row.paymentStatus || "Belum dibayar"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          router.push(`/payroll/karyawan/${row.employeeId}?year=${year}&month=${month}`);
                        }}
                      >
                        Detail gaji
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">Tidak ada data karyawan untuk filter ini.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
