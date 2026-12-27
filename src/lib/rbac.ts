import type { UserRole } from "@/types";
import { hasMenuAccess, type MenuKey } from "@/lib/menu-access";

/**
 * Role-Based Access Control + Access User (menu_access).
 * Role = default; menuAccess = override per user.
 */

const ADMIN_ROLES: UserRole[] = ["admin", "manager"];
const STOCK_SUPERVISOR_ROLES: UserRole[] = ["admin", "manager", "supervisor"];
const WAREHOUSE_PIC_ROLES: UserRole[] = ["admin", "pic_gudang"];

function menuOk(
  role: UserRole | undefined,
  menuAccess: string[] | undefined,
  key: MenuKey
): boolean {
  if (!role) return false;
  return hasMenuAccess(menuAccess, key, role);
}

/** Boleh membuka & melihat daftar user. */
export function canViewUsers(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "users");
}

/** Boleh membuat / mengubah / menghapus user (Admin saja). */
export function canMutateUsers(role?: UserRole): boolean {
  if (!role) return false;
  return role === "admin";
}

/** Boleh mengubah role / Access User / status (Admin saja). */
export function canManageUserAccess(role?: UserRole): boolean {
  return canMutateUsers(role);
}

export function canViewStoreStock(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "stock_store");
}

export function canManageStoreStock(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  return (
    STOCK_SUPERVISOR_ROLES.includes(role) &&
    menuOk(role, menuAccess, "stock_store")
  );
}

/**
 * Request Stok ke Gudang: hanya Supervisor (dan Admin/Manager).
 * Kasir tidak boleh meskipun menu_access diutak-atik.
 */
export function canRequestStock(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  if (!role) return false;
  if (role === "cashier" || role === "pic_gudang" || role === "finance") {
    return false;
  }
  if (role === "admin") return true;
  return (
    STOCK_SUPERVISOR_ROLES.includes(role) &&
    menuOk(role, menuAccess, "stock_request")
  );
}

/**
 * Riwayat pergerakan stok: Supervisor/Admin/PIC — bukan Kasir.
 * Kasir cukup melihat stok terkini di Stok Toko & POS.
 */
export function canViewStockHistory(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  if (!role) return false;
  if (role === "cashier") return false;
  if (role === "admin") return true;
  return (
    canManageStoreStock(role, menuAccess) ||
    canViewWarehouse(role, menuAccess) ||
    menuOk(role, menuAccess, "stock_report") ||
    menuOk(role, menuAccess, "stock_damage")
  );
}

export function canViewWarehouse(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return (
    menuOk(role, menuAccess, "stock_warehouse") ||
    menuOk(role, menuAccess, "stock_warehouse_recap")
  );
}

export function canManageWarehouse(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  return (
    WAREHOUSE_PIC_ROLES.includes(role) &&
    menuOk(role, menuAccess, "stock_warehouse")
  );
}

export function canReviewWarehouseRequests(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return canManageWarehouse(role, menuAccess);
}

export function canAccessPos(role?: UserRole, menuAccess?: string[]): boolean {
  return menuOk(role, menuAccess, "pos");
}

export function canAccessOrders(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "orders");
}

export function canAccessProducts(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "products");
}

export function canAccessDashboard(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "dashboard");
}

export function canAccessSettings(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "settings");
}

export function canAccessSalesReport(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "sales_report");
}

export function canAccessStockDamage(
  role?: UserRole,
  menuAccess?: string[]
): boolean {
  return menuOk(role, menuAccess, "stock_damage");
}

/** @deprecated prefer menu-aware helpers */
export function isAdminLike(role?: UserRole): boolean {
  if (!role) return false;
  return ADMIN_ROLES.includes(role);
}

export function canSeeSalary(role?: UserRole): boolean {
  return role === "admin" || role === "manager" || role === "finance";
}

export function canManageEmployees(role?: UserRole): boolean {
  return role === "admin" || role === "manager";
}

export function canViewEmployees(role?: UserRole): boolean {
  return (
    role === "admin" ||
    role === "manager" ||
    role === "supervisor" ||
    role === "finance"
  );
}

export function canAccessHrDashboard(role?: UserRole): boolean {
  return canViewEmployees(role);
}

export function canMonitorAttendance(role?: UserRole): boolean {
  return canViewEmployees(role);
}

export function canReviewLeave(role?: UserRole): boolean {
  return role === "admin" || role === "manager" || role === "supervisor";
}

export function canAccessPayroll(role?: UserRole): boolean {
  return canSeeSalary(role);
}

export function canAccessHrReports(role?: UserRole): boolean {
  return role === "admin" || role === "manager" || role === "finance";
}

export function canAccessSelfHr(role?: UserRole): boolean {
  return Boolean(role);
}
