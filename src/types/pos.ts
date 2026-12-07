export type MenuCategory = 'Minuman' | 'Makanan';

export type PaymentMethod = 'cash' | 'qris';

export type DiscountType = 'none' | 'member' | 'paket_hemat' | 'group';

export type GroupPickupStatus = 'pending' | 'ready' | 'picked_up';

export type UserRole = 'kasir' | 'owner';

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
}

export interface CartLine {
  menuId: string;
  qty: number;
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
  isGroupOrder?: boolean;
  organizationName?: string;
  pickupTime?: string;
  pickupStatus?: GroupPickupStatus;
  buMayaApproved?: boolean;
}

export interface MarginMetrics {
  rupiahProfit: number;
  marginPct: number;
  isBelowThreshold: boolean;
}
