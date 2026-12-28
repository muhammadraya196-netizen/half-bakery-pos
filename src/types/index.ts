export type UserRole =
  | "admin"
  | "finance"
  | "cashier"
  | "manager"
  | "supervisor"
  | "pic_gudang";

export type UserStatus = "active" | "inactive";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  username?: string;
  phone?: string;
  status?: UserStatus;
  menuAccess?: string[];
  token?: string;
  createdAt?: string;
  lastLogin?: string;
}

/** Data user lengkap untuk modul Manajemen User (tanpa password). */
export interface ManagedUser {
  id: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string;
  menuAccess?: string[];
  createdAt: string;
  lastLogin?: string;
}

export interface UserActivity {
  id: string;
  userId: string;
  action: string;
  createdAt: string;
}

export interface UserQuery {
  search?: string;
  role?: UserRole | "all";
  status?: UserStatus | "all";
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface UserResult {
  data: ManagedUser[];
  total: number;
  limit: number;
  offset: number;
}

/** Payload pembuatan user (termasuk password, dikirim ke backend). */
export interface CreateUserPayload {
  name: string;
  username: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string;
  menuAccess?: string[];
}

/** Payload update user (password opsional). */
export interface UpdateUserPayload {
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar?: string;
  menuAccess?: string[];
}

/** Satu produk katalog di dalam paket promo bundling. */
export interface BundleComponent {
  productId: string;
  productName: string;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image?: string;
  sku: string;
  rating?: number;
  isBestSeller?: boolean;
  isCustomerFavorite?: boolean;
  /** Item promo bundling. Hanya diisi pada data demo bundling di kasir. */
  isPromoBundling?: boolean;
  /** Isi paket untuk tampilan, mis. "1 Coffee". */
  bundleItems?: string[];
  /** Produk katalog yang dikonsumsi paket ini. */
  bundleComponents?: BundleComponent[];
  /** Harga sebelum diskon bundle. Tidak mengubah harga produk katalog. */
  originalPrice?: number;
  /** Selisih harga normal dan harga bundle. */
  savings?: number;
  promoLabel?: string;
  badge?: "new" | "limited";
  minStock?: number;
  /** Stok Gudang — tidak dipakai POS; hanya referensi inventory. */
  warehouseStock?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = "pending" | "completed" | "cancelled" | "refunded";

/** Metode pembayaran kasir. `card` tetap berarti E-Wallet (data lama). */
export const PAYMENT_METHOD_VALUES = [
  "cash",
  "debit",
  "credit",
  "card",
  "qris",
  "transfer",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHOD_VALUES)[number];

/** Satu baris pembayaran dalam satu transaksi (split payment). */
export interface OrderPayment {
  method: PaymentMethod;
  /** Nominal yang dihitung ke tagihan. */
  amount: number;
  /** Uang diterima. Hanya untuk tunai, boleh lebih besar dari `amount` (kembalian). */
  cashReceived?: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
  /** Isi paket. Kosong pada produk biasa. */
  bundleComponents?: BundleComponent[];
}

export interface Order {
  id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  /** Metode pertama. Transaksi lama hanya punya field ini. */
  paymentMethod: PaymentMethod;
  /** Seluruh pembayaran. Kosong pada transaksi lama (satu metode). */
  payments?: OrderPayment[];
  status: OrderStatus;
  cashierId: string;
  cashierName: string;
  customerName?: string;
  notes?: string;
  cashReceived?: number;
  changeAmount?: number;
  createdAt: string;
}

export interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  averageOrderValue: number;
  revenueGrowth: number;
  ordersGrowth: number;
  // Metrik harian (dihitung realtime dari transaksi nyata hari ini)
  todaySales: number;
  todayOrderCount: number;
  todayItemsSold: number;
  todayAverageSale: number;
  salesByDay: { date: string; revenue: number; orders: number }[];
  salesByCategory: { category: string; revenue: number; count: number }[];
  topProducts: { name: string; sold: number; revenue: number }[];
}

export type ProductStatus = "all" | "active" | "inactive";

/** Parameter query untuk list produk (backend filter + limit + offset). */
export interface ProductQuery {
  search?: string;
  category?: string;
  status?: ProductStatus;
  minPrice?: number;
  maxPrice?: number;
  minStock?: number;
  limit?: number;
  offset?: number;
}

/** Envelope respons paginasi generik. */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

// ── Sales / Daftar Penjualan ──
export type SalesPeriod =
  | "today"
  | "yesterday"
  | "last7days"
  | "last30days"
  | "thisWeek"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export type SalesSortBy = "date" | "total";
export type SortDirection = "asc" | "desc";

/** Parameter query Daftar Penjualan (backend filter + limit + offset). */
export interface SalesQuery {
  startDate?: string; // YYYY-MM-DD (timezone Indonesia)
  endDate?: string; // YYYY-MM-DD (timezone Indonesia)
  search?: string;
  status?: string;
  sortBy?: SalesSortBy;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
}

/** Ringkasan penjualan, dihitung dari seluruh transaksi sesuai filter aktif. */
export interface SalesSummary {
  totalSales: number;
  transactionCount: number;
  totalItemsSold: number;
  averageTransaction: number;
  totalDiscount: number;
  paymentMethodTotals: { method: PaymentMethod; amount: number; count: number }[];
}

/** Envelope respons Daftar Penjualan (paginasi + ringkasan). */
export interface SalesResult {
  data: Order[];
  total: number;
  limit: number;
  offset: number;
  summary: SalesSummary;
}

// ── Manajemen Stok ──
export type StockMovementType = "in" | "out";

export type StockOutReason =
  | "Penjualan"
  | "Produk Rusak"
  | "Kadaluarsa"
  | "Sampel"
  | "Retur"
  | "Lainnya"
  | "Produk Kedaluwarsa"
  | "Kemasan Rusak"
  | "Produk Tidak Layak Jual"
  | "Kerusakan Lainnya"
  | "Transfer Gudang ke Toko"
  | "Penyesuaian Stok Toko"
  | "Penyesuaian Stok Gudang";

export type StockStatus = "safe" | "low" | "out";

export type StoreStockStatusLabel = "Tersedia" | "Stok Menipis" | "Habis";

export interface StoreStockItem {
  productId: string;
  name: string;
  category: string;
  sku: string;
  storeStock: number;
  warehouseStock: number;
  minStock: number;
  unit: string;
  status: StockStatus;
  statusLabel: StoreStockStatusLabel | string;
  storeListed: boolean;
  updatedAt: string;
  /** Harga jual (opsional; dilengkapi dari katalog produk). */
  price?: number;
  /** Gambar produk (opsional). */
  image?: string;
  /** Akumulasi masuk/keluar dari riwayat (opsional). */
  totalIn?: number;
  totalOut?: number;
}

export interface StoreStockResult {
  data: StoreStockItem[];
  total: number;
  limit: number;
  offset: number;
}

export type StockRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "processing"
  | "awaiting_shipment"
  | "shipped"
  | "received"
  | "completed"
  | "cancelled";

export interface StockRequestItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  approvedQuantity?: number;
  shippedQuantity?: number;
  receivedQuantity?: number;
  warehouseStock?: number;
  unit: string;
}

export interface StockRequest {
  id: string;
  requestNumber: string;
  status: StockRequestStatus;
  statusLabel: string;
  requestedBy: string;
  requestedByName: string;
  reviewedBy?: string;
  reviewedByName?: string;
  note?: string;
  reviewNote?: string;
  reviewedAt?: string;
  shippedAt?: string;
  receivedAt?: string;
  shippedByName?: string;
  receivedByName?: string;
  items: StockRequestItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StockRequestResult {
  data: StockRequest[];
  total: number;
  limit: number;
  offset: number;
}

export interface DamageHistoryItem {
  id: string;
  transactionNumber: string;
  createdAt: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  note?: string;
  officerName: string;
}

export interface DamageHistoryResult {
  data: DamageHistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

/** Satu baris audit pergerakan stok. Bersifat append-only (tidak dapat diedit). */
export interface StockMovement {
  id: string;
  transactionNumber: string;
  type: StockMovementType;
  productId: string;
  productName: string;
  category: string;
  supplier?: string;
  unit?: string;
  quantityIn: number;
  quantityOut: number;
  stockBefore: number;
  stockAfter: number;
  purchasePrice?: number;
  totalPrice?: number;
  reason?: StockOutReason;
  note?: string;
  officerId: string;
  officerName: string;
  createdAt: string;
}

/** Payload pembuatan pergerakan stok (dari form). */
export interface StockMovementInput {
  type: StockMovementType;
  productId: string;
  supplier?: string;
  unit?: string;
  quantity: number;
  purchasePrice?: number;
  reason?: StockOutReason;
  note?: string;
  officerId: string;
  officerName: string;
  /** Dipakai untuk mencocokkan petugas dengan user di API. */
  officerEmail?: string;
  /** Role sesi untuk RBAC backend (X-User-Role). */
  officerRole?: UserRole;
}

export interface StockQuery {
  startDate?: string;
  endDate?: string;
  search?: string;
  productId?: string;
  supplier?: string;
  type?: StockMovementType | "all";
  limit?: number;
  offset?: number;
}

export interface StockResult {
  data: StockMovement[];
  total: number;
  limit: number;
  offset: number;
}

/** Ringkasan kartu Dashboard Stok. */
export interface StockSummary {
  totalProducts: number;
  totalStock: number;
  totalStockInToday: number;
  totalStockOutToday: number;
  lowStockCount: number;
  outOfStockCount: number;
}

/** Info stok per produk untuk Dashboard Produk. */
export interface ProductStockInfo {
  productId: string;
  name: string;
  category: string;
  currentStock: number;
  totalIn: number;
  totalOut: number;
  minStock: number;
  status: StockStatus;
}

export interface StockOverview {
  summary: StockSummary;
  products: ProductStockInfo[];
}

export interface Employee {
  id: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  position: string;
  phone?: string | null;
  email?: string | null;
  hireDate: string;
  employmentStatus: "active" | "inactive";
  payMethod: "monthly" | "daily" | "hourly";
  userRole: string;
  username: string;
  baseSalary?: number | null;
  dailyRate?: number | null;
  hourlyRate?: number | null;
  shiftId?: string | null;
  shiftName?: string | null;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  shiftBreakMinutes?: number | null;
}

export interface UnlinkedUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
}

export interface WorkShift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  crossesMidnight: boolean;
  isActive: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  workDate: string;
  shiftId?: string | null;
  shiftName?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  status: string;
  lateMinutes: number;
  workMinutes?: number | null;
  presenceMinutes?: number | null;
  breakMinutes: number;
  overtimeMinutes: number;
  overtimeApproved: boolean;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  requestType: "permit" | "sick" | "leave" | "urgent" | "maternity" | "important" | "other";
  dayCount?: number;
  payClass?: string;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentUrl?: string | null;
  status: "pending" | "approved" | "rejected";
  reviewedByName?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface PayrollPeriod {
  id: string;
  periodStart: string;
  periodEnd: string;
  status: "DRAFT" | "REVIEW" | "APPROVED" | "PAID";
  generatedAt?: string | null;
  approvedAt?: string | null;
  paidAt?: string | null;
}

export interface PayrollDetail {
  id: string;
  periodId: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  position?: string;
  payMethod: string;
  baseSalary: number;
  allowances: number;
  incentives: number;
  overtimePay: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  scheduledDays: number;
  presentDays: number;
  lateDays: number;
  leaveDays: number;
  absentDays: number;
  workMinutes: number;
  overtimeMinutes: number;
  periodStart: string;
  periodEnd: string;
  periodStatus: string;
  paymentStatus?: string;
}

export interface PayrollAccumulation {
  year: number;
  month: number;
  periodLabel: string;
  calendarStart: string;
  calendarEnd: string;
  periodStart: string;
  periodEnd: string;
  periodId: string;
  source: "stored" | "preview";
  status: string;
  statusLabel: string;
  employeeCount: number;
  totalBaseSalary: number;
  totalAllowances: number;
  totalIncentives: number;
  totalOvertimePay: number;
  totalDeductions: number;
  totalGross: number;
  totalNet: number;
  totalPaid: number;
  totalUnpaid: number;
  policy: Record<string, unknown>;
  employees: PayrollDetail[];
  periods: PayrollPeriod[];
}

export interface AttendanceRecapRow {
  employeeId: string;
  fullName: string;
  position: string;
  employeeCode: string;
  presentDays: number;
  lateDays: number;
  permitDays: number;
  sickDays: number;
  leaveDays: number;
  absentDays: number;
  workMinutes: number;
  overtimeMinutes: number;
  startDate: string;
  endDate: string;
}

