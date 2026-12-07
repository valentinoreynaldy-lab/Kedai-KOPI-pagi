import {
  GROUP_DRINK_DISCOUNT_RATE,
  GROUP_ORDER_MIN_DRINKS,
  MARGIN_MIN_THRESHOLD_PCT,
  MEMBER_DRINK_DISCOUNT_RATE,
  PAKET_HEMAT_DISCOUNT_PER_PAIR,
  QRIS_FEE_RATE,
} from '../data/initialMenu';
import {
  CartLine,
  DiscountBreakdown,
  ExpenseRecord,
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

export function formatItemVariantLabel(item: {
  temp?: string;
  sugar?: string;
  note?: string;
}): string {
  const parts: string[] = [];
  if (item.temp) parts.push(item.temp);
  if (item.sugar && item.sugar !== 'Normal') parts.push(item.sugar);
  if (item.note && item.note.trim().length > 0) parts.push(item.note.trim());
  return parts.join(' · ');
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
  isMember: boolean,
  isGroupOrder = false
): DiscountBreakdown {
  const memberEligibleAmount = isMember
    ? Math.round(drinksSubtotal * MEMBER_DRINK_DISCOUNT_RATE)
    : 0;
  const groupEligibleAmount =
    isGroupOrder && drinksCount >= GROUP_ORDER_MIN_DRINKS
      ? Math.round(drinksSubtotal * GROUP_DRINK_DISCOUNT_RATE)
      : 0;
  const paketHematPairs = Math.min(drinksCount, foodCount);
  const paketHematEligibleAmount = paketHematPairs * PAKET_HEMAT_DISCOUNT_PER_PAIR;

  const eligibleCount =
    (memberEligibleAmount > 0 ? 1 : 0) +
    (groupEligibleAmount > 0 ? 1 : 0) +
    (paketHematEligibleAmount > 0 ? 1 : 0);
  const bothEligible = eligibleCount > 1;

  if (
    memberEligibleAmount === 0 &&
    groupEligibleAmount === 0 &&
    paketHematEligibleAmount === 0
  ) {
    let explanation =
      'Pasangkan 1 minuman + 1 makanan untuk Paket Hemat (-Rp 3.000) atau aktifkan Member Kampus.';
    if (isGroupOrder && drinksCount < GROUP_ORDER_MIN_DRINKS) {
      const remaining = GROUP_ORDER_MIN_DRINKS - drinksCount;
      explanation = `Kurang ${remaining} minuman lagi untuk Diskon Grup 10% (min. ${GROUP_ORDER_MIN_DRINKS} minuman).`;
    } else if (isMember) {
      explanation =
        'Tambah minuman untuk diskon Member 10%, atau pasangkan 1 minuman + 1 makanan untuk Paket Hemat.';
    }

    return {
      appliedType: 'none',
      appliedLabel: 'Tanpa Diskon',
      appliedAmount: 0,
      memberEligibleAmount: 0,
      groupEligibleAmount: 0,
      paketHematEligibleAmount: 0,
      paketHematPairs,
      bothEligible: false,
      explanation,
    };
  }

  // Pick the largest single discount (never stack)
  if (
    paketHematEligibleAmount > 0 &&
    paketHematEligibleAmount >= groupEligibleAmount &&
    paketHematEligibleAmount >= memberEligibleAmount
  ) {
    const comparedLabel =
      groupEligibleAmount > 0
        ? `Diskon Grup 10% (${formatRupiah(groupEligibleAmount)})`
        : `Member Kampus (${formatRupiah(memberEligibleAmount)})`;

    return {
      appliedType: 'paket_hemat',
      appliedLabel: `Paket Hemat (${paketHematPairs} pasang × Rp 3.000)`,
      appliedAmount: paketHematEligibleAmount,
      memberEligibleAmount,
      groupEligibleAmount,
      paketHematEligibleAmount,
      paketHematPairs,
      bothEligible,
      explanation: bothEligible
        ? `Diskon tidak digabung. Dipilih Paket Hemat (${formatRupiah(paketHematEligibleAmount)}) karena lebih besar/setara dengan ${comparedLabel}.`
        : `Otomatis aktif untuk ${paketHematPairs} pasang minuman + makanan.`,
    };
  }

  if (groupEligibleAmount > 0 && groupEligibleAmount >= memberEligibleAmount) {
    const explanation =
      paketHematEligibleAmount > 0
        ? `Diskon tidak digabung. Dipilih Diskon Grup 10% (${formatRupiah(groupEligibleAmount)}) karena lebih besar dari Paket Hemat (${formatRupiah(paketHematEligibleAmount)}).`
        : isMember
        ? 'Diskon tidak digabung. Dipilih Diskon Grup 10% khusus total item minuman.'
        : 'Diskon Grup 10% berlaku khusus untuk total item minuman.';

    return {
      appliedType: 'group',
      appliedLabel: 'Diskon Grup 10% (Minuman)',
      appliedAmount: groupEligibleAmount,
      memberEligibleAmount,
      groupEligibleAmount,
      paketHematEligibleAmount,
      paketHematPairs,
      bothEligible,
      explanation,
    };
  }

  return {
    appliedType: 'member',
    appliedLabel: 'Member Kampus (10% Minuman)',
    appliedAmount: memberEligibleAmount,
    memberEligibleAmount,
    groupEligibleAmount,
    paketHematEligibleAmount,
    paketHematPairs,
    bothEligible,
    explanation: bothEligible
      ? `Diskon tidak digabung. Dipilih Member Kampus (${formatRupiah(memberEligibleAmount)}) karena lebih besar dari Paket Hemat (${formatRupiah(paketHematEligibleAmount)}).`
      : 'Diskon 10% berlaku khusus untuk total item minuman.',
  };
}

export function calculateOrderPricing(
  cart: CartLine[],
  menu: MenuItem[],
  isMember: boolean,
  paymentMethod: PaymentMethod,
  isGroupOrder = false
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
  const discount = calculateDiscount(
    drinksSubtotal,
    drinksCount,
    foodCount,
    isMember,
    isGroupOrder
  );
  const netTotal = Math.max(0, grossSubtotal - discount.appliedAmount);
  const qrisFee = paymentMethod === 'qris' ? Math.round(netTotal * QRIS_FEE_RATE) : 0;
  const projectedGrossProfit = netTotal - totalHpp - qrisFee;
  const blendedMarginPct = netTotal > 0 ? ((netTotal - totalHpp) / netTotal) * 100 : 0;
  const isBlendedMarginBelowThreshold =
    netTotal > 0 && blendedMarginPct < MARGIN_MIN_THRESHOLD_PCT;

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
    blendedMarginPct,
    isBlendedMarginBelowThreshold,
  };
}

export interface EndOfDayStats {
  totalTransactions: number;
  voidedTransactions: number;
  totalUnitsSold: number;
  omzet: number;
  totalHpp: number;
  totalDiscounts: number;
  totalQrisSales: number;
  totalQrisFee: number;
  totalCashSales: number;
  grossProfitAfterQris: number;
  totalExpenses: number;
  cashDrawerExpenses: number;
  netOperatingProfit: number;
  buMayaApprovedCount: number;
  groupOrderCount: number;
  groupDiscountTotal: number;
  groupOrderRevenue: number;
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

export function computeEndOfDayStats(
  sales: SaleRecord[],
  menu: MenuItem[],
  expenses: ExpenseRecord[] = []
): EndOfDayStats {
  let activeTransactions = 0;
  let voidedTransactions = 0;
  let totalUnitsSold = 0;
  let omzet = 0;
  let totalHpp = 0;
  let totalDiscounts = 0;
  let totalQrisSales = 0;
  let totalQrisFee = 0;
  let totalCashSales = 0;
  let buMayaApprovedCount = 0;
  let groupOrderCount = 0;
  let groupDiscountTotal = 0;
  let groupOrderRevenue = 0;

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
    if (sale.isVoided) {
      voidedTransactions += 1;
      continue;
    }

    activeTransactions += 1;
    omzet += sale.netTotal;
    totalHpp += sale.totalHpp;
    totalDiscounts += sale.discountAmount;
    totalQrisFee += sale.qrisFee;

    if (sale.buMayaApproved) {
      buMayaApprovedCount += 1;
    }

    if (sale.isGroupOrder) {
      groupOrderCount += 1;
      groupDiscountTotal += sale.discountAmount;
      groupOrderRevenue += sale.netTotal;
    }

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

  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const cashDrawerExpenses = expenses
    .filter((exp) => exp.paidFromCashDrawer)
    .reduce((sum, exp) => sum + exp.amount, 0);

  const itemBreakdown = Array.from(perItemMap.values()).sort(
    (a, b) => b.unitsSold - a.unitsSold || b.itemGrossProfit - a.itemGrossProfit
  );

  const maxUnits =
    itemBreakdown.length > 0 ? Math.max(...itemBreakdown.map((i) => i.unitsSold)) : 0;
  const bestSellingMenus =
    maxUnits > 0 ? itemBreakdown.filter((i) => i.unitsSold === maxUnits) : [];

  const maxProfit =
    itemBreakdown.length > 0
      ? Math.max(...itemBreakdown.map((i) => i.itemGrossProfit))
      : 0;
  const mostProfitableMenus =
    maxProfit > 0 ? itemBreakdown.filter((i) => i.itemGrossProfit === maxProfit) : [];

  const lowStockItems = menu
    .filter((m) => m.isActive !== false)
    .map((m) => ({
      ...m,
      stockPct: m.dailyStock > 0 ? (m.remainingStock / m.dailyStock) * 100 : 0,
    }))
    .filter((m) => m.stockPct < 20)
    .sort((a, b) => a.stockPct - b.stockPct);

  const grossProfitAfterQris = omzet - totalHpp - totalQrisFee;
  const netOperatingProfit = grossProfitAfterQris - totalExpenses;

  return {
    totalTransactions: activeTransactions,
    voidedTransactions,
    totalUnitsSold,
    omzet,
    totalHpp,
    totalDiscounts,
    totalQrisSales,
    totalQrisFee,
    totalCashSales,
    grossProfitAfterQris,
    totalExpenses,
    cashDrawerExpenses,
    netOperatingProfit,
    buMayaApprovedCount,
    groupOrderCount,
    groupDiscountTotal,
    groupOrderRevenue,
    bestSellingMenus,
    mostProfitableMenus,
    itemBreakdown,
    lowStockItems,
  };
}

export function buildShiftCsvContent(
  stats: EndOfDayStats,
  sales: SaleRecord[],
  expenses: ExpenseRecord[],
  openingCash: number,
  countedCash: number | null
): string {
  const esc = (val: string | number) => {
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines: string[] = [];
  lines.push(['Laporan Shift Kedai Kopi Pagi', new Date().toLocaleString('id-ID')].map(esc).join(','));
  lines.push('');
  lines.push(['Metrik Ringkasan', 'Nilai'].map(esc).join(','));
  lines.push(['Transaksi Aktif', stats.totalTransactions].map(esc).join(','));
  lines.push(['Transaksi Dibatalkan (Void)', stats.voidedTransactions].map(esc).join(','));
  lines.push(['Total Porsi Terjual', stats.totalUnitsSold].map(esc).join(','));
  lines.push(['Omzet Bersih', stats.omzet].map(esc).join(','));
  lines.push(['Penjualan Tunai', stats.totalCashSales].map(esc).join(','));
  lines.push(['Penjualan QRIS', stats.totalQrisSales].map(esc).join(','));
  lines.push(['Total Diskon', stats.totalDiscounts].map(esc).join(','));
  lines.push(['Total HPP Bahan', stats.totalHpp].map(esc).join(','));
  lines.push(['Fee QRIS (0.7%)', stats.totalQrisFee].map(esc).join(','));
  lines.push(['Laba Kotor Bersih', stats.grossProfitAfterQris].map(esc).join(','));
  lines.push(['Pengeluaran Operasional', stats.totalExpenses].map(esc).join(','));
  lines.push(['Laba Bersih Akhir', stats.netOperatingProfit].map(esc).join(','));
  lines.push(['Kas Awal Laci', openingCash].map(esc).join(','));
  const expectedCash = openingCash + stats.totalCashSales - stats.cashDrawerExpenses;
  lines.push(['Kas Tunai Seharusnya', expectedCash].map(esc).join(','));
  if (countedCash !== null) {
    lines.push(['Kas Fisik Terhitung', countedCash].map(esc).join(','));
    lines.push(['Selisih Kas', countedCash - expectedCash].map(esc).join(','));
  }

  lines.push('');
  lines.push(
    ['No Order', 'Waktu', 'Kasir', 'Status', 'Item', 'Diskon', 'Metode', 'Omzet', 'HPP', 'Fee QRIS', 'Laba']
      .map(esc)
      .join(',')
  );
  for (const s of sales) {
    lines.push(
      [
        `#${s.orderNumber}`,
        new Date(s.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        s.cashierName || '-',
        s.isVoided ? `VOID (${s.voidReason || 'Dibatalkan'})` : 'Aktif',
        s.items
          .map((i) => {
            const variant = formatItemVariantLabel(i);
            return variant ? `${i.qty}x ${i.name} (${variant})` : `${i.qty}x ${i.name}`;
          })
          .join('; '),
        s.discountAmount > 0 ? `${s.discountLabel} (-${s.discountAmount})` : '-',
        s.paymentMethod === 'qris' ? 'QRIS' : 'Tunai',
        s.isVoided ? 0 : s.netTotal,
        s.isVoided ? 0 : s.totalHpp,
        s.isVoided ? 0 : s.qrisFee,
        s.isVoided ? 0 : s.grossProfitAfterQris,
      ]
        .map(esc)
        .join(',')
    );
  }

  if (expenses.length > 0) {
    lines.push('');
    lines.push(['Pengeluaran Operasional', 'Kategori', 'Sumber Kas', 'Nominal', 'Dicatat Oleh'].map(esc).join(','));
    for (const exp of expenses) {
      lines.push(
        [
          exp.title,
          exp.category,
          exp.paidFromCashDrawer ? 'Dari Laci Tunai' : 'Non-Laci',
          exp.amount,
          exp.recordedBy,
        ]
          .map(esc)
          .join(',')
      );
    }
  }

  return lines.join('\n');
}
