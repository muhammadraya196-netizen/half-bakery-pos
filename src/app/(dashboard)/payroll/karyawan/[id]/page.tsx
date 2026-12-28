"use client";

import { useParams } from "next/navigation";
import { EmployeePayrollDetail } from "@/components/payroll/employee-payroll-detail";

export default function PayrollEmployeePage() {
  const params = useParams<{ id: string }>();
  return <EmployeePayrollDetail employeeId={params.id} />;
}
