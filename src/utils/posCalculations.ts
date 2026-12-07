import {
  MARGIN_MIN_THRESHOLD_PCT,
  MEMBER_DRINK_DISCOUNT_RATE,
  PAKET_HEMAT_DISCOUNT_PER_PAIR,
  QRIS_FEE_RATE,
} from '../data/initialMenu';
import {
  CartLine,
  DiscountBreakdown,
  MarginMetrics,
  MenuItem,
  OrderPricingSummary,
  PaymentMethod,
  SaleRecord,
} from '../types/pos';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function calculateItemMargin(price: number, hpp: number): MarginMetrics {
  const rupiahProfit = price - hpp;
  const marginPct = price > 0 ? (rupiahProfit / price) * 100 : 0;
  return {
    rupiahProfit,
    marginPct,
    isBelowThreshold: marginPct < MARGIN_MIN_THRESHOLD_PCT,
  };
}

export function calculateDiscount(
  drinksSubtotal: number,
  drinksCount: number,
  foodCount: number,
  isMember: boolean
): DiscountBreakdown {
  const memberEligibleAmount = isMember
    ? Math.round(drinksSubtotal * MEMBER_DRINK_DISCOUNT_RATE)
    : 0;
  const paketHematPairs = Math.min(drinksCount, foodCount);
  const paketHematEligibleAmount = paketHematPairs * PAKET_HEMAT_DISCOUNT_PER_PAIR;
  const bothEligible = memberEligibleAmount > 0 && paketHematEligibleAmount > 0;

  if (memberEligibleAmount === 0 && paketHematEligibleAmount === 0) {
    return {
      appliedType: 'none',
      appliedLabel: 'Tanpa Diskon',
      appliedAmount: 0,
      memberEligibleAmount: 0,
      paketHematEligibleAmount: 0,
      paketHematPairs,
      bothEligible: false,
      explanation: isMember
        ? 'Tambah minuman untuk diskon Member 10%, atau pasangkan 1 minuman + 1 makanan untuk Paket Hemat.'
        : 'Pasangkan 1 minuman + 1 makanan untuk Paket Hemat (-Rp 3.000) atau aktifkan Member Kampus.',
    };
  }

  if (bothEligible) {
    if (paketHematEligibleAmount >= memberEligibleAmount) {
      return {
        appliedType: 'paket_hemat',
        appliedLabel: `Paket Hemat (${paketHematPairs} pasang × Rp 3.000)`,
        appliedAmount: paketHematEligibleAmount,
        memberEligibleAmount,
        paketHematEligibleAmount,
        paketHematPairs,
        bothEligible: true,
        explanation: `Keduanya memenuhi syarat, tetapi diskon tidak digabung. Dipilih Paket Hemat (${formatRupiah(paketHematEligibleAmount)}) karena lebih besar/setara dengan Member Kampus (${formatRupiah(memberEligibleAmount)}).`,
      };
    }

    return {
      appliedType: 'member',
      appliedLabel: 'Member Kampus (10% Minuman)',
      appliedAmount: memberEligibleAmount,
      memberEligibleAmount,
      paketHematEligibleAmount,
      paketHematPairs,
      bothEligible: true,
      explanation: `Keduanya memenuhi syarat, tetapi diskon tidak digabung. Dipilih Member Kampus (${formatRupiah(memberEligibleAmount)}) karena lebih besar dari Paket Hemat (${formatRupiah(paketHematEligibleAmount)}).`,
    };
  }

  if (paketHematEligibleAmount > 0) {
    return {
      appliedType: 'paket_hemat',
      appliedLabel: `Paket Hemat (${paketHematPairs} pasang × Rp 3.000)`,
      appliedAmount: paketHematEligibleAmount,
      memberEligibleAmount: 0,
      paketHematEligibleAmount,
      paketHematPairs,
      bothEligible: false,
      explanation: `Otomatis aktif untuk ${paketHematPairs} pasang minuman + makanan.`,
    };
  }

  return {
    appliedType: 'member',
    appliedLabel: 'Member Kampus (10% Minuman)',
    appliedAmount: memberEligibleAmount,
    memberEligibleAmount,
    paketHematEligibleAmount: 0,
    paketHematPairs: 0,
    bothEligible: false,
    explanation: 'Diskon 10% berlaku khusus untuk total item minuman.',
  };
}

export function calculateOrderPricing(
  cart: CartLine[],
  menu: MenuItem[],
  isMember: boolean,
  paymentMethod: PaymentMethod
): OrderPricingSummary {
  const menuById = new Map(menu.map((m) => [m.id, m]));

  let drinksSubtotal = 0;
  let foodSubtotal = 0;
  let drinksCount = 0;
  let foodCount = 0;
  let totalHpp = 0;

  for (const line of cart) {
    const item = menuById.get(line.menuId);
    if (!item || line.qty <= 0) continue;
    const lineTotal = item.price * line.qty;
    totalHpp += item.hpp * line.qty;
    if (item.category === 'Minuman') {
      drinksSubtotal += lineTotal;
      drinksCount += line.qty;
    } else {
      foodSubtotal += lineTotal;
      foodCount += line.qty;
    }
  }

  const grossSubtotal = drinksSubtotal + foodSubtotal;
  const discount = calculateDiscount(drinksSubtotal, drinksCount, foodCount, isMember);
  const netTotal = Math.max(0, grossSubtotal - discount.appliedAmount);
  const qrisFee = paymentMethod === 'qris' ? Math.round(netTotal * QRIS_FEE_RATE) : 0;
  const projectedGrossProfit = netTotal - totalHpp - qrisFee;

  return {
    grossSubtotal,
    drinksSubtotal,
    foodSubtotal,
    drinksCount,
    foodCount,
    totalHpp,
    discount,
    netTotal,
    qrisFee,
    projectedGrossProfit,
  };
}

export interface EndOfDayStats {
  totalTransactions: number;
  totalUnitsSold: number;
  omzet: number;
  totalHpp: number;
  totalDiscounts: number;
  totalQrisSales: number;
  totalQrisFee: number;
  totalCashSales: number;
  grossProfitAfterQris: number;
  bestSellingMenus: Array<{
    menuId: string;
    name: string;
    category: string;
    unitsSold: number;
    grossRevenue: number;
    itemGrossProfit: number;
  }>;
  mostProfitableMenus: Array<{
    menuId: string;
    name: string;
    category: string;
    unitsSold: number;
    grossRevenue: number;
    itemGrossProfit: number;
  }>;
  itemBreakdown: Array<{
    menuId: string;
    name: string;
    category: string;
    unitsSold: number;
    grossRevenue: number;
    totalHpp: number;
    itemGrossProfit: number;
  }>;
  lowStockItems: Array<MenuItem & { stockPct: number }>;
}

export function computeEndOfDayStats(sales: SaleRecord[], menu: MenuItem[]): EndOfDayStats {
  let totalUnitsSold = 0;
  let omzet = 0;
  let totalHpp = 0;
  let totalDiscounts = 0;
  let totalQrisSales = 0;
  let totalQrisFee = 0;
  let totalCashSales = 0;

  const perItemMap = new Map<
    string,
    {
      menuId: string;
      name: string;
      category: string;
      unitsSold: number;
      grossRevenue: number;
      totalHpp: number;
      itemGrossProfit: number;
    }
  >();

  for (const sale of sales) {
    omzet += sale.netTotal;
    totalHpp += sale.totalHpp;
    totalDiscounts += sale.discountAmount;
    totalQrisFee += sale.qrisFee;

    if (sale.paymentMethod === 'qris') {
      totalQrisSales += sale.netTotal;
    } else {
      totalCashSales += sale.netTotal;
    }

    for (const item of sale.items) {
      totalUnitsSold += item.qty;
      const existing = perItemMap.get(item.menuId) ?? {
        menuId: item.menuId,
        name: item.name,
        category: item.category,
        unitsSold: 0,
        grossRevenue: 0,
        totalHpp: 0,
        itemGrossProfit: 0,
      };
      existing.unitsSold += item.qty;
      existing.grossRevenue += item.lineRevenueGross;
      existing.totalHpp += item.lineHpp;
      existing.itemGrossProfit += (item.unitPrice - item.unitHpp) * item.qty;
      perItemMap.set(item.menuId, existing);
    }
  }

  const itemBreakdown = Array.from(perItemMap.values()).sort(
    (a, b) => b.unitsSold - a.unitsSold || b.itemGrossProfit - a.itemGrossProfit
  );

  const maxUnits = itemBreakdown.length > 0 ? Math.max(...itemBreakdown.map((i) => i.unitsSold)) : 0;
  const bestSellingMenus =
    maxUnits > 0 ? itemBreakdown.filter((i) => i.unitsSold === maxUnits) : [];

  const maxProfit =
    itemBreakdown.length > 0 ? Math.max(...itemBreakdown.map((i) => i.itemGrossProfit)) : 0;
  const mostProfitableMenus =
    maxProfit > 0 ? itemBreakdown.filter((i) => i.itemGrossProfit === maxProfit) : [];

  const lowStockItems = menu
    .map((m) => ({
      ...m,
      stockPct: m.dailyStock > 0 ? (m.remainingStock / m.dailyStock) * 100 : 0,
    }))
    .filter((m) => m.stockPct < 20)
    .sort((a, b) => a.stockPct - b.stockPct);

  const grossProfitAfterQris = omzet - totalHpp - totalQrisFee;

  return {
    totalTransactions: sales.length,
    totalUnitsSold,
    omzet,
    totalHpp,
    totalDiscounts,
    totalQrisSales,
    totalQrisFee,
    totalCashSales,
    grossProfitAfterQris,
    bestSellingMenus,
    mostProfitableMenus,
    itemBreakdown,
    lowStockItems,
  };
}
