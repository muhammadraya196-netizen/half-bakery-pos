import { useSessionStore } from "@/stores/session-store";
import {
  canViewUsers,
  canMutateUsers,
  canManageUserAccess,
  canViewStoreStock,
  canManageStoreStock,
  canRequestStock,
  canViewStockHistory,
  canViewWarehouse,
  canManageWarehouse,
  canReviewWarehouseRequests,
  canAccessPos,
  canAccessOrders,
  canAccessProducts,
  canAccessDashboard,
  canAccessSettings,
  canAccessSalesReport,
  canAccessStockDamage,
  canSeeSalary,
  canManageEmployees,
  canViewEmployees,
  canAccessHrDashboard,
  canMonitorAttendance,
  canReviewLeave,
  canAccessPayroll,
  canAccessHrReports,
  canAccessSelfHr,
} from "@/lib/rbac";

/** Hook RBAC: hak akses modul berdasarkan role + Access User sesi. */
export function usePermissions() {
  const role = useSessionStore((s) => s.user?.role);
  const userId = useSessionStore((s) => s.user?.id);
  const menuAccess = useSessionStore((s) => s.user?.menuAccess);

  return {
    role,
    userId,
    menuAccess,
    canViewUsers: canViewUsers(role, menuAccess),
    canMutateUsers: canMutateUsers(role),
    canManageUserAccess: canManageUserAccess(role),
    canViewStoreStock: canViewStoreStock(role, menuAccess),
    canManageStoreStock: canManageStoreStock(role, menuAccess),
    canRequestStock: canRequestStock(role, menuAccess),
    canViewStockHistory: canViewStockHistory(role, menuAccess),
    canViewWarehouse: canViewWarehouse(role, menuAccess),
    canManageWarehouse: canManageWarehouse(role, menuAccess),
    canReviewWarehouseRequests: canReviewWarehouseRequests(role, menuAccess),
    canAccessPos: canAccessPos(role, menuAccess),
    canAccessOrders: canAccessOrders(role, menuAccess),
    canAccessProducts: canAccessProducts(role, menuAccess),
    canAccessDashboard: canAccessDashboard(role, menuAccess),
    canAccessSettings: canAccessSettings(role, menuAccess),
    canAccessSalesReport: canAccessSalesReport(role, menuAccess),
    canAccessStockDamage: canAccessStockDamage(role, menuAccess),
    canSeeSalary: canSeeSalary(role),
    canManageEmployees: canManageEmployees(role),
    canViewEmployees: canViewEmployees(role),
    canAccessHrDashboard: canAccessHrDashboard(role),
    canMonitorAttendance: canMonitorAttendance(role),
    canReviewLeave: canReviewLeave(role),
    canAccessPayroll: canAccessPayroll(role),
    canAccessHrReports: canAccessHrReports(role),
    canAccessSelfHr: canAccessSelfHr(role),
  };
}
