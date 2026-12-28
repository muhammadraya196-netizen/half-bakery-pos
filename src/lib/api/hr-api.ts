import { getAuthHeaders } from "@/lib/auth-headers";

async function hrFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = {
    ...getAuthHeaders(),
    ...(init.body ? { "Content-Type": "application/json" } : {}),
    ...(init.headers || {}),
  };
  const res = await fetch(path, { ...init, headers, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.message === "string" ? data.message : "Permintaan HR gagal"
    );
  }
  return data as T;
}

export const hrApi = {
  dashboard: () => hrFetch<Record<string, unknown>>("/api/hr-dashboard"),
  reports: () => hrFetch<Array<Record<string, unknown>>>("/api/hr-reports"),
  employees: (query = "") => hrFetch<import("@/types").Employee[]>(`/api/employees${query}`),
  unlinkedUsers: () => hrFetch<import("@/types").UnlinkedUser[]>("/api/employees/unlinked-users"),
  employee: (id: string) => hrFetch<import("@/types").Employee>(`/api/employees/${id}`),
  createEmployee: (body: unknown) =>
    hrFetch<import("@/types").Employee>("/api/employees", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateEmployee: (id: string, body: unknown) =>
    hrFetch<import("@/types").Employee>(`/api/employees/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  salaryComponents: (id: string) =>
    hrFetch<Array<Record<string, unknown>>>(`/api/employees/${id}/salary-components`),
  addSalaryComponent: (id: string, body: unknown) =>
    hrFetch(`/api/employees/${id}/salary-components`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  myAttendance: () => hrFetch<Record<string, unknown>>("/api/attendance/me"),
  checkIn: () =>
    hrFetch<import("@/types").AttendanceRecord>("/api/attendance/check-in", { method: "POST" }),
  checkOut: () =>
    hrFetch<import("@/types").AttendanceRecord>("/api/attendance/check-out", { method: "POST" }),
  attendance: (query = "") =>
    hrFetch<import("@/types").AttendanceRecord[]>(`/api/attendance${query}`),
  monitoring: (date?: string) =>
    hrFetch<Record<string, number | string>>(
      `/api/attendance/monitoring${date ? `?date=${date}` : ""}`
    ),
  recap: (query = "") =>
    hrFetch<import("@/types").AttendanceRecapRow[]>(`/api/attendance/recap${query}`),
  adjust: (id: string, body: unknown) =>
    hrFetch(`/api/attendance/${id}/adjust`, { method: "PATCH", body: JSON.stringify(body) }),
  adjustments: (id: string) =>
    hrFetch<Array<Record<string, unknown>>>(`/api/attendance/${id}/adjustments`),
  approveOvertime: (id: string) =>
    hrFetch(`/api/attendance/${id}/overtime`, { method: "POST" }),
  shifts: () => hrFetch<import("@/types").WorkShift[]>("/api/work-shifts"),
  saveShift: (body: unknown, id?: string) =>
    hrFetch(id ? `/api/work-shifts/${id}` : "/api/work-shifts", {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(body),
    }),
  schedules: (query = "") =>
    hrFetch<Array<Record<string, unknown>>>(`/api/work-schedules${query}`),
  saveSchedule: (body: unknown) =>
    hrFetch("/api/work-schedules", { method: "POST", body: JSON.stringify(body) }),
  leaves: (query = "") =>
    hrFetch<import("@/types").LeaveRequest[]>(`/api/leave-requests${query}`),
  leaveDayCount: (startDate: string, endDate: string, requestType: string) =>
    hrFetch<Record<string, unknown>>(
      `/api/leave-requests/day-count?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&requestType=${encodeURIComponent(requestType)}`
    ),
  createLeave: (body: unknown) =>
    hrFetch("/api/leave-requests", { method: "POST", body: JSON.stringify(body) }),
  reviewLeave: (id: string, body: unknown) =>
    hrFetch(`/api/leave-requests/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  payrollPolicy: () => hrFetch<Record<string, unknown>>("/api/payroll/policy"),
  savePayrollPolicy: (body: unknown) =>
    hrFetch("/api/payroll/policy", { method: "PATCH", body: JSON.stringify(body) }),
  payroll: () => hrFetch<import("@/types").PayrollPeriod[]>("/api/payroll"),
  payrollAccumulation: (year: number, month: number) =>
    hrFetch<import("@/types").PayrollAccumulation>(
      `/api/payroll/accumulation?year=${year}&month=${month}`
    ),
  payrollEmployeeDetail: (employeeId: string, year: number, month: number) =>
    hrFetch<Record<string, unknown>>(
      `/api/payroll/employee-detail?employeeId=${encodeURIComponent(employeeId)}&year=${year}&month=${month}`
    ),
  leaveSummary: () => hrFetch<Record<string, unknown>>("/api/leave-summary"),
  requestCorrection: (id: string, body: unknown) =>
    hrFetch(`/api/attendance/${id}/corrections`, { method: "POST", body: JSON.stringify(body) }),
  corrections: () => hrFetch<Array<Record<string, unknown>>>("/api/attendance/corrections"),
  reviewCorrection: (id: string, body: unknown) =>
    hrFetch(`/api/attendance/corrections/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  generatePayroll: (body: unknown) =>
    hrFetch<import("@/types").PayrollPeriod>("/api/payroll/generate", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  payrollDetail: (id: string) =>
    hrFetch<{ period: import("@/types").PayrollPeriod; details: import("@/types").PayrollDetail[] }>(
      `/api/payroll/${id}`
    ),
  approvePayroll: (id: string) =>
    hrFetch(`/api/payroll/${id}/approve`, { method: "PATCH" }),
  payPayroll: (id: string, body: unknown) =>
    hrFetch(`/api/payroll/${id}/payment`, { method: "POST", body: JSON.stringify(body) }),
  myPayslips: () => hrFetch<import("@/types").PayrollDetail[]>("/api/payslips/me"),
  payslip: (id: string) => hrFetch<import("@/types").PayrollDetail>(`/api/payslips/${id}`),
};

export function todayMakassar(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function monthRangeMakassar(): { start: string; end: string } {
  const today = todayMakassar();
  return { start: `${today.slice(0, 8)}01`, end: today };
}

export function currentPayrollMonthMakassar(): { year: number; month: number } {
  const today = todayMakassar();
  return { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) };
}

export function monthEndDate(year: number, month: number): string {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

export function formatShiftClock(value?: string | null): string {
  if (!value) return "";
  return value.slice(0, 5).replace(":", ".");
}

export function formatShiftLabel(
  name?: string | null,
  start?: string | null,
  end?: string | null
): string {
  if (!name) return "-";
  const from = formatShiftClock(start);
  const to = formatShiftClock(end);
  if (!from || !to) return name;
  return `${name} — ${from}–${to}`;
}

export function formatClock(value?: string | null): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
