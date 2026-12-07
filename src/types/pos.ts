export type MenuCategory = 'Minuman' | 'Makanan';

export type PaymentMethod = 'cash' | 'qris';

export type DiscountType = 'none' | 'member' | 'paket_hemat' | 'group';

export type GroupPickupStatus = 'pending' | 'ready' | 'picked_up';

export type UserRole = 'kasir' | 'owner';

export type ExpenseCategory = 'Bahan Tambahan' | 'Operasional' | 'Gaji & Lainnya';

export interface StoredUserAccount {
  id: string;
  fullName: string;
  username: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  username: string;
  role: UserRole;
}

export interface GroupOrderMeta {
  organizationName: string;
  pickupTime: string;
  buMayaApproved: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number; // Harga dalam Rupiah
  hpp: number; // Harga Pokok Penjualan (Biaya bahan) dalam Rupiah
  dailyStock: number; // Stok awal per hari
  remainingStock: number; // Sisa stok saat ini
  isBestSeller: boolean;
  isActive?: boolean; // Default true jika undefined
}

export type DrinkTempOption = 'Es' | 'Panas';
export type SugarOption = 'Normal' | 'Less Sugar';

export interface CartLine {
  menuId: string;
  qty: number;
  temp?: DrinkTempOption;
  sugar?: SugarOption;
  note?: string;
}

export interface DiscountBreakdown {
  appliedType: DiscountType;
  appliedLabel: string;
  appliedAmount: number;
  memberEligibleAmount: number;
  groupEligibleAmount: number;
  paketHematEligibleAmount: number;
  paketHematPairs: number;
  bothEligible: boolean;
  explanation: string;
}

export interface OrderPricingSummary {
  grossSubtotal: number;
  drinksSubtotal: number;
  foodSubtotal: number;
  drinksCount: number;
  foodCount: number;
  totalHpp: number;
  discount: DiscountBreakdown;
  netTotal: number;
  qrisFee: number;
  projectedGrossProfit: number;
  blendedMarginPct: number;
  isBlendedMarginBelowThreshold: boolean;
}

export interface SaleItemSnapshot {
  menuId: string;
  name: string;
  category: MenuCategory;
  qty: number;
  unitPrice: number;
  unitHpp: number;
  lineRevenueGross: number;
  lineHpp: number;
  temp?: DrinkTempOption;
  sugar?: SugarOption;
  note?: string;
}

export interface SaleRecord {
  id: string;
  orderNumber: string;
  timestamp: string;
  items: SaleItemSnapshot[];
  isMember: boolean;
  paymentMethod: PaymentMethod;
  grossSubtotal: number;
  discountType: DiscountType;
  discountLabel: string;
  discountAmount: number;
  netTotal: number; // Omzet
  totalHpp: number;
  qrisFee: number; // 0.7% ditanggung kedai jika QRIS
  grossProfitAfterQris: number; // netTotal - totalHpp - qrisFee
  cashierName?: string;
  cashierRole?: UserRole;
  isVoided?: boolean;
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
  isGroupOrder?: boolean;
  organizationName?: string;
  pickupTime?: string;
  pickupStatus?: GroupPickupStatus;
  buMayaApproved?: boolean;
}

export interface ExpenseRecord {
  id: string;
  timestamp: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paidFromCashDrawer: boolean;
  recordedBy: string;
}

export interface ShiftCashSettings {
  openingCash: number;
  countedCash: number | null;
}

export interface DailyArchiveRecord {
  id: string;
  dateLabel: string;
  closedAt: string;
  closedBy: string;
  totalTransactions: number;
  voidedTransactions: number;
  totalUnitsSold: number;
  omzet: number;
  totalHpp: number;
  totalDiscounts: number;
  totalCashSales: number;
  totalQrisSales: number;
  totalQrisFee: number;
  grossProfitAfterQris: number;
  totalExpenses: number;
  netOperatingProfit: number;
  openingCash: number;
  expectedCashInDrawer: number;
  countedCash: number | null;
  cashVariance: number | null;
  groupOrderCount: number;
  groupOrderRevenue: number;
  bestSellerNames: string[];
}

export interface MarginMetrics {
  rupiahProfit: number;
  marginPct: number;
  isBelowThreshold: boolean;
}
