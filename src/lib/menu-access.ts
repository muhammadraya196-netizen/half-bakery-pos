import type { UserRole } from "@/types";

/** Kunci menu yang dapat diatur Admin (Access User). */
export const ALL_MENU_KEYS = [
  "dashboard",
  "pos",
  "orders",
  "products",
  "categories",
  "stock_store",
  "stock_request",
  "stock_warehouse",
  "stock_warehouse_recap",
  "stock_damage",
  "sales_report",
  "stock_report",
  "users",
  "settings",
] as const;

export type MenuKey = (typeof ALL_MENU_KEYS)[number];

export const MENU_LABELS: Record<MenuKey, string> = {
  dashboard: "Dashboard",
  pos: "POS / Kasir",
  orders: "Order",
  products: "Produk",
  categories: "Kategori",
  stock_store: "Stok Toko",
  stock_request: "Request Stok",
  stock_warehouse: "Stok Gudang",
  stock_warehouse_recap: "Rekap Stok Gudang",
  stock_damage: "Stok Rusak",
  sales_report: "Laporan Penjualan",
  stock_report: "Laporan Stok",
  users: "Management User",
  settings: "Pengaturan Sistem",
};

/** Default Access User per role. */
export function defaultMenuAccess(role: UserRole): MenuKey[] {
  switch (role) {
    case "admin":
      return [...ALL_MENU_KEYS];
    case "manager":
      return ["dashboard", "orders", "sales_report", "stock_report", "settings"];
    case "finance":
      return ["orders", "sales_report", "settings"];
    case "supervisor":
      return [
        "dashboard",
        "pos",
        "orders",
        "products",
        "stock_store",
        "stock_request",
        "stock_damage",
        "stock_report",
        "settings",
      ];
    case "pic_gudang":
      return [
        "dashboard",
        "stock_warehouse",
        "stock_warehouse_recap",
        "stock_damage",
        "stock_request",
        "settings",
      ];
    case "cashier":
      return ["dashboard", "pos", "orders", "products", "stock_store"];
    default:
      return ["dashboard"];
  }
}

export function hasMenuAccess(
  access: string[] | undefined,
  key: MenuKey,
  role?: UserRole
): boolean {
  if (role === "admin") return true;
  if (!access || access.length === 0) {
    return defaultMenuAccess(role ?? "cashier").includes(key);
  }
  return access.includes(key);
}

export function summarizeMenuAccess(access: string[] | undefined, role?: UserRole): string {
  const menus = access && access.length > 0 ? access : defaultMenuAccess(role ?? "cashier");
  if (menus.length === 0) return "Tidak ada akses";
  if (menus.length >= ALL_MENU_KEYS.length) return "Semua menu";
  return `${menus.length} menu`;
}
