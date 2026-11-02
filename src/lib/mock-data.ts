import type { Product, Order, AnalyticsData } from "@/types";
import { BAKERY_CATEGORIES } from "@/lib/bakery-data";

export const CATEGORIES = [...BAKERY_CATEGORIES];

/** Paket promo kasir. Kosong sampai diisi dari API. */
export const PROMO_BUNDLING_PRODUCTS: Product[] = [];

export const mockProducts: Product[] = [];

export const mockOrders: Order[] = [];

export const mockAnalytics: AnalyticsData = {
  totalRevenue: 0,
  totalOrders: 0,
  totalProducts: 0,
  averageOrderValue: 0,
  revenueGrowth: 0,
  ordersGrowth: 0,
  todaySales: 0,
  todayOrderCount: 0,
  todayItemsSold: 0,
  todayAverageSale: 0,
  salesByDay: [],
  salesByCategory: [],
  topProducts: [],
};

export const mockUsers = [
  {
    id: "user-1",
    name: "Admin HALF Bakery",
    username: "admin",
    email: "admin@halfpos.com",
    phone: "081234567001",
    password: "admin123",
    role: "admin" as const,
    status: "active" as const,
    createdAt: "2026-01-10T08:00:00Z",
    lastLogin: "2026-06-29T01:00:00Z",
  },
];
