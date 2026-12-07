import React from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Flame,
  Package,
  Receipt,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { MenuItem, SaleRecord } from '../types/pos';
import {
  computeEndOfDayStats,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';

interface EndOfDayReportScreenProps {
  sales: SaleRecord[];
  menu: MenuItem[];
  onGoToPos: () => void;
  onLoadSampleDay: () => void;
}

export const EndOfDayReportScreen: React.FC<EndOfDayReportScreenProps> = ({
  sales,
  menu,
  onGoToPos,
  onLoadSampleDay,
}) => {
  const stats = computeEndOfDayStats(sales, menu);
  const grossSalesBeforeDiscounts = stats.omzet + stats.totalDiscounts;

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title & Status Pill */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-light-on-surface tracking-tight">
            Laporan Tutup Hari
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Ringkasan omzet, laba kotor setelah biaya QRIS, menu unggulan, dan stok menipis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {sales.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span className="tabular-nums">
                Data Shift · {stats.totalTransactions} Transaksi · {stats.totalUnitsSold} Porsi
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onLoadSampleDay}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-light-primary" />
              Simulasikan Transaksi Contoh
            </button>
          )}

          <button
            type="button"
            onClick={onGoToPos}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary text-xs font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Buka Kasir
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Empty State */}
      {sales.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-10 text-center space-y-3">
          <Receipt className="w-9 h-9 text-light-primary mx-auto" />
          <h2 className="font-headline text-xl font-semibold text-light-on-surface">
            Belum ada transaksi tercatat hari ini
          </h2>
          <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
            Catat pesanan melalui layar Kasir &amp; Diskon dalam 3 tap, atau muat simulasi transaksi contoh untuk meninjau laporan tutup hari.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToPos}
              className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              Mulai Transaksi di Kasir
            </button>
            <button
              type="button"
              onClick={onLoadSampleDay}
              className="px-5 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-sm font-semibold hover:bg-light-surface-container-low cursor-pointer"
            >
              Muat Contoh Transaksi
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Top KPI Grid: 4 Cards */}
          <section
            aria-label="Metrik Utama Tutup Hari"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
          >
            {/* Card 1: Omzet */}
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-light-on-surface-variant">
                  Omzet (Total Pendapatan)
                </h2>
                <Banknote className="w-5 h-5 text-light-primary shrink-0" />
              </header>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-2xl font-bold text-light-on-surface tabular-nums">
                  {formatRupiah(stats.omzet)}
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  Tunai {formatRupiah(stats.totalCashSales)} · QRIS {formatRupiah(stats.totalQrisSales)}
                </p>
              </div>
            </article>

            {/* Card 2: Gross Profit after QRIS fee */}
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-light-on-surface-variant">
                  Laba Kotor Setelah Biaya QRIS
                </h2>
                <Wallet className="w-5 h-5 text-success shrink-0" />
              </header>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-2xl font-bold text-success tabular-nums">
                  {formatRupiah(stats.grossProfitAfterQris)}
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  Laba {formatRupiah(stats.omzet - stats.totalHpp)} − MDR QRIS 0,7% ({formatRupiah(stats.totalQrisFee)})
                </p>
              </div>
            </article>

            {/* Card 3: Best-selling menu */}
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-light-on-surface-variant">
                  Menu Terlaris
                </h2>
                <Flame className="w-5 h-5 text-light-primary shrink-0" />
              </header>
              <div className="flex flex-col gap-1">
                <p className="text-lg font-semibold text-light-on-surface leading-snug">
                  {stats.bestSellingMenus.length > 0
                    ? stats.bestSellingMenus.map((m) => m.name).join(', ')
                    : '—'}
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  {stats.bestSellingMenus.length > 0
                    ? `${stats.bestSellingMenus[0].unitsSold} porsi terjual`
                    : '0 porsi terjual'}
                </p>
              </div>
            </article>

            {/* Card 4: Most profitable menu */}
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-light-on-surface-variant">
                  Menu Paling Menguntungkan
                </h2>
                <TrendingUp className="w-5 h-5 text-success shrink-0" />
              </header>
              <div className="flex flex-col gap-1">
                <p className="text-lg font-semibold text-light-on-surface leading-snug">
                  {stats.mostProfitableMenus.length > 0
                    ? stats.mostProfitableMenus.map((m) => m.name).join(', ')
                    : '—'}
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  {stats.mostProfitableMenus.length > 0
                    ? `Total laba ${formatRupiah(stats.mostProfitableMenus[0].itemGrossProfit)}`
                    : 'Rp 0'}
                </p>
              </div>
            </article>
          </section>

          {/* Group Order Summary Strip */}
          <section
            aria-label="Ringkasan Pesanan Grup"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-light-primary shrink-0" />
                <h2 className="font-headline text-base font-semibold text-light-on-surface">
                  Ringkasan Pesanan Grup
                </h2>
              </div>
              <span className="text-xs text-light-on-surface-variant">
                Sudah termasuk dalam omzet, laba kotor, dan menu terlaris di atas.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                <span className="text-xs font-semibold text-light-on-surface-variant">
                  Jumlah Pesanan Grup
                </span>
                <span className="font-headline text-xl font-bold text-light-on-surface font-mono tabular-nums">
                  {stats.groupOrderCount} pesanan
                </span>
              </div>

              <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                <span className="text-xs font-semibold text-light-on-surface-variant">
                  Total Diskon Pesanan Grup
                </span>
                <span className="font-headline text-xl font-bold text-light-error font-mono tabular-nums">
                  {formatRupiah(stats.groupDiscountTotal)}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                <span className="text-xs font-semibold text-light-on-surface-variant">
                  Omzet Pesanan Grup
                </span>
                <span className="font-headline text-xl font-bold text-light-primary font-mono tabular-nums">
                  {formatRupiah(stats.groupOrderRevenue)}
                </span>
              </div>
            </div>
          </section>

          {/* Bottom Split: Stock Under 20% + Revenue & Fee Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Items with stock under 20% */}
            <section
              aria-label="Stok di bawah 20 persen"
              className="lg:col-span-7 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-xl font-semibold text-light-on-surface">
                    Stok di Bawah 20%
                  </h2>
                  <p className="text-sm text-light-on-surface-variant">
                    Item yang perlu segera di-restock sebelum shift berikutnya.
                  </p>
                </div>
                <span
                  role="status"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                    stats.lowStockItems.length > 0
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  {stats.lowStockItems.length > 0
                    ? `${stats.lowStockItems.length} Menu Kritis`
                    : 'Stok Aman'}
                </span>
              </div>

              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
                {stats.lowStockItems.length === 0 ? (
                  <div className="p-8 text-center text-sm text-light-on-surface-variant">
                    Semua menu masih memiliki sisa stok &ge; 20% dari stok harian.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant">
                          Menu
                        </th>
                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant text-right">
                          Sisa / Stok Awal
                        </th>
                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant text-right">
                          Persentase
                        </th>
                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {stats.lowStockItems.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3.5 text-sm font-semibold text-light-on-surface">
                            {item.name}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-light-on-surface text-right font-mono tabular-nums">
                            {item.remainingStock} / {item.dailyStock} porsi
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-warning text-right font-mono tabular-nums">
                            {formatPercent(item.stockPct)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                item.remainingStock === 0
                                  ? 'bg-light-error-container text-light-on-error-container'
                                  : 'bg-warning-container text-on-warning-container'
                              }`}
                            >
                              {item.remainingStock === 0 ? 'Sold Out' : 'Perlu Restock'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>

            {/* Right Column: Financial Breakdown */}
            <section
              aria-label="Rincian Laba Kotor dan Biaya QRIS"
              className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <header className="pb-3 border-b border-light-outline-variant">
                <h2 className="font-headline text-xl font-semibold text-light-on-surface">
                  Rincian Laba &amp; Biaya QRIS
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Perhitungan bersih dari omzet harian dikurangi HPP dan MDR QRIS 0,7%.
                </p>
              </header>

              <div className="flex flex-col gap-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">Total Omzet Kotor</span>
                  <span className="font-mono tabular-nums text-light-on-surface">
                    {formatRupiah(grossSalesBeforeDiscounts)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">
                    Total Diskon (Member, Grup &amp; Paket Hemat)
                  </span>
                  <span className="font-mono tabular-nums text-light-error">
                    −{formatRupiah(stats.totalDiscounts)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                  <span className="font-semibold text-light-on-surface">Omzet Bersih</span>
                  <span className="font-mono font-semibold tabular-nums text-light-on-surface">
                    {formatRupiah(stats.omzet)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">Total HPP Bahan</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant">
                    −{formatRupiah(stats.totalHpp)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">
                    Biaya QRIS (0,7% × {formatRupiah(stats.totalQrisSales)})
                  </span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant">
                    −{formatRupiah(stats.totalQrisFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                  <span className="text-base font-semibold text-light-on-surface">
                    Laba Kotor Bersih
                  </span>
                  <span className="font-headline text-xl font-bold tabular-nums text-success">
                    {formatRupiah(stats.grossProfitAfterQris)}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Per-Menu Sales Performance Table */}
          <section className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
            <div className="px-4 py-3.5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-base font-semibold text-light-on-surface">
                Ringkasan Penjualan per Menu
              </h2>
              <span className="text-xs text-light-on-surface-variant">
                Laba item = (Harga − HPP) × Terjual
              </span>
            </div>
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-xs font-semibold text-light-on-surface-variant">
                  <th className="px-4 py-3">Menu</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3 text-right">Terjual</th>
                  <th className="px-4 py-3 text-right">Penjualan Kotor</th>
                  <th className="px-4 py-3 text-right">Total HPP</th>
                  <th className="px-4 py-3 text-right">Laba Item (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {stats.itemBreakdown.map((row) => (
                  <tr
                    key={row.menuId}
                    className="hover:bg-light-surface-container-low transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-light-on-surface">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-light-on-surface-variant">
                      {row.category}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                      {row.unitsSold}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatRupiah(row.grossRevenue)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {formatRupiah(row.totalHpp)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-success">
                      {formatRupiah(row.itemGrossProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Recorded Sales Ledger with Cost */}
          <section className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
            <div className="px-4 py-3.5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-base font-semibold text-light-on-surface">
                Catatan Transaksi &amp; Biaya (HPP)
              </h2>
              <span className="font-mono text-xs tabular-nums text-light-on-surface-variant">
                {sales.length} transaksi
              </span>
            </div>
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-xs font-semibold text-light-on-surface-variant">
                  <th className="px-4 py-3">No. Order</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Diskon</th>
                  <th className="px-4 py-3">Bayar</th>
                  <th className="px-4 py-3 text-right">Omzet</th>
                  <th className="px-4 py-3 text-right">HPP</th>
                  <th className="px-4 py-3 text-right">Fee QRIS</th>
                  <th className="px-4 py-3 text-right">Laba Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-light-surface-container-low transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-light-on-surface whitespace-nowrap">
                      <div>#{sale.orderNumber}</div>
                      {sale.isGroupOrder && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-light-surface-container text-light-primary font-sans text-[10px] font-semibold">
                          Grup · {sale.pickupTime || '12.00'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-light-on-surface">
                      {sale.isGroupOrder && sale.organizationName && (
                        <div className="text-xs font-semibold text-light-primary mb-0.5">
                          {sale.organizationName}
                        </div>
                      )}
                      {sale.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                      {sale.discountAmount > 0
                        ? `${sale.discountLabel} (−${formatRupiah(sale.discountAmount)})`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-light-on-surface whitespace-nowrap">
                      {sale.paymentMethod === 'qris' ? 'QRIS' : 'Cash'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(sale.netTotal)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {formatRupiah(sale.totalHpp)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {sale.qrisFee > 0 ? `−${formatRupiah(sale.qrisFee)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-success">
                      {formatRupiah(sale.grossProfitAfterQris)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
};
