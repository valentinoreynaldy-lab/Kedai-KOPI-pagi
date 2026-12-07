import React, { useState } from 'react';
import {
  Archive,
  ArrowRight,
  Banknote,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  Package,
  Plus,
  Receipt,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Vault,
  Wallet,
  X,
} from 'lucide-react';
import {
  DailyArchiveRecord,
  ExpenseCategory,
  ExpenseRecord,
  MenuItem,
  SaleRecord,
  ShiftCashSettings,
} from '../types/pos';
import {
  buildShiftCsvContent,
  computeEndOfDayStats,
  formatItemVariantLabel,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';

interface EndOfDayReportScreenProps {
  sales: SaleRecord[];
  menu: MenuItem[];
  expenses: ExpenseRecord[];
  shiftCash: ShiftCashSettings;
  archives: DailyArchiveRecord[];
  isOwner: boolean;
  onGoToPos: () => void;
  onLoadSampleDay: () => void;
  onVoidSale: (saleId: string, reason: string) => void;
  onAddExpense: (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    paidFromCashDrawer: boolean;
  }) => void;
  onDeleteExpense: (expenseId: string) => void;
  onUpdateShiftCash: (next: ShiftCashSettings) => void;
  onCloseDayAndArchive: () => void;
  onDeleteArchive: (archiveId: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Bahan Tambahan',
  'Operasional',
  'Gaji & Lainnya',
];

export const EndOfDayReportScreen: React.FC<EndOfDayReportScreenProps> = ({
  sales,
  menu,
  expenses,
  shiftCash,
  archives,
  isOwner,
  onGoToPos,
  onLoadSampleDay,
  onVoidSale,
  onAddExpense,
  onDeleteExpense,
  onUpdateShiftCash,
  onCloseDayAndArchive,
  onDeleteArchive,
}) => {
  const [reportTab, setReportTab] = useState<'today' | 'archive'>('today');
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Add Expense Form state
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Bahan Tambahan');
  const [expAmount, setExpAmount] = useState('');
  const [expFromDrawer, setExpFromDrawer] = useState(true);

  // Void Sale Modal state
  const [voidTarget, setVoidTarget] = useState<SaleRecord | null>(null);
  const [voidReason, setVoidReason] = useState('Salah input kasir');

  // Close Day Modal state
  const [isCloseDayModalOpen, setIsCloseDayModalOpen] = useState(false);

  const stats = computeEndOfDayStats(sales, menu, expenses);
  const grossSalesBeforeDiscounts = stats.omzet + stats.totalDiscounts;

  const expectedCashInDrawer =
    shiftCash.openingCash + stats.totalCashSales - stats.cashDrawerExpenses;
  const cashVariance =
    shiftCash.countedCash !== null
      ? shiftCash.countedCash - expectedCashInDrawer
      : null;

  const handleCopySummary = async () => {
    const todayLabel = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const bestNames =
      stats.bestSellingMenus.length > 0
        ? stats.bestSellingMenus.map((m) => `${m.name} (${m.unitsSold})`).join(', ')
        : '-';
    const varianceText =
      cashVariance === null
        ? 'Belum dihitung'
        : cashVariance === 0
        ? 'Sesuai (Rp 0)'
        : `${cashVariance > 0 ? '+' : ''}${formatRupiah(cashVariance)}`;

    const text = [
      `*Laporan Harian Kedai Kopi Pagi*`,
      `Tanggal: ${todayLabel}`,
      `Transaksi: ${stats.totalTransactions} aktif${
        stats.voidedTransactions > 0 ? ` (${stats.voidedTransactions} void)` : ''
      } · ${stats.totalUnitsSold} porsi`,
      `Omzet Bersih: ${formatRupiah(stats.omzet)}`,
      `• Tunai: ${formatRupiah(stats.totalCashSales)}`,
      `• QRIS: ${formatRupiah(stats.totalQrisSales)} (MDR ${formatRupiah(stats.totalQrisFee)})`,
      `Total HPP: ${formatRupiah(stats.totalHpp)}`,
      `Laba Kotor Bersih: ${formatRupiah(stats.grossProfitAfterQris)}`,
      `Pengeluaran Operasional: ${formatRupiah(stats.totalExpenses)}`,
      `*Laba Bersih Akhir: ${formatRupiah(stats.netOperatingProfit)}*`,
      `Pesanan Grup: ${stats.groupOrderCount} pesanan (${formatRupiah(stats.groupOrderRevenue)})`,
      `Laci Tunai: Modal ${formatRupiah(shiftCash.openingCash)} · Seharusnya ${formatRupiah(
        expectedCashInDrawer
      )} · Selisih ${varianceText}`,
      `Menu Terlaris: ${bestNames}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      setCopiedNotice(false);
    }
  };

  const handleDownloadCsv = () => {
    const csv = buildShiftCsvContent(
      stats,
      sales,
      expenses,
      shiftCash.openingCash,
      shiftCash.countedCash
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `laporan-kedai-kopi-pagi-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Math.round(Number(expAmount));
    if (!expTitle.trim() || Number.isNaN(amountNum) || amountNum <= 0) return;
    onAddExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: amountNum,
      paidFromCashDrawer: expFromDrawer,
    });
    setExpTitle('');
    setExpAmount('');
  };

  const handleConfirmVoid = () => {
    if (!voidTarget) return;
    onVoidSale(voidTarget.id, voidReason.trim() || 'Dibatalkan Owner');
    setVoidTarget(null);
    setVoidReason('Salah input kasir');
  };

  const handleConfirmCloseDay = () => {
    onCloseDayAndArchive();
    setIsCloseDayModalOpen(false);
    setReportTab('archive');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title & Quick Owner Exports */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-light-on-surface tracking-tight">
            Laporan Tutup Hari
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Ringkasan omzet, laba bersih setelah pengeluaran, rekonsiliasi laci kasir, audit transaksi, dan arsip harian.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sales.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span className="tabular-nums">
                {stats.totalTransactions} Aktif
                {stats.voidedTransactions > 0 ? ` · ${stats.voidedTransactions} Void` : ''} ·{' '}
                {stats.totalUnitsSold} Porsi
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onLoadSampleDay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-light-primary" />
              Simulasikan Contoh
            </button>
          )}

          {(sales.length > 0 || expenses.length > 0) && (
            <>
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                {copiedNotice ? (
                  <Check className="w-3.5 h-3.5 text-success" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-light-primary" />
                )}
                {copiedNotice ? 'Tersalin!' : 'Salin WA'}
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-light-primary" />
                Unduh CSV
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setIsCloseDayModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-tertiary text-light-on-tertiary text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  Tutup Hari &amp; Arsipkan
                </button>
              )}
            </>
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

      {/* Sub-navigation: Shift Hari Ini vs Riwayat Arsip */}
      <div className="flex items-center gap-2 border-b border-light-outline-variant pb-3">
        <button
          type="button"
          onClick={() => setReportTab('today')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            reportTab === 'today'
              ? 'bg-light-surface-container text-light-primary'
              : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Shift Hari Ini
        </button>
        <button
          type="button"
          onClick={() => setReportTab('archive')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            reportTab === 'archive'
              ? 'bg-light-surface-container text-light-primary'
              : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          Riwayat Harian (Arsip)
          <span className="px-1.5 py-0.5 rounded-full bg-light-surface-container-highest text-light-on-surface font-mono text-[11px] font-bold tabular-nums">
            {archives.length}
          </span>
        </button>
      </div>

      {reportTab === 'archive' ? (
        <section aria-label="Arsip Laporan Harian" className="space-y-4">
          {archives.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-10 text-center space-y-2">
              <Archive className="w-9 h-9 text-light-primary mx-auto" />
              <h2 className="font-headline text-lg font-semibold text-light-on-surface">
                Belum ada arsip laporan harian
              </h2>
              <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                Gunakan tombol <strong>Tutup Hari &amp; Arsipkan</strong> di akhir shift agar riwayat omzet, pengeluaran, dan laba bersih tersimpan rapi sebelum memulai hari baru.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {archives.map((arch) => (
                <article
                  key={arch.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-light-outline-variant">
                    <div>
                      <h2 className="font-headline text-lg font-bold text-light-on-surface">
                        {arch.dateLabel}
                      </h2>
                      <p className="text-xs text-light-on-surface-variant">
                        Ditutup oleh <strong>{arch.closedBy}</strong> ·{' '}
                        {new Date(arch.closedAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteArchive(arch.id)}
                        aria-label={`Hapus arsip ${arch.dateLabel}`}
                        className="p-1.5 rounded-lg text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-lg bg-light-surface-container-low">
                      <span className="text-light-on-surface-variant block">Omzet Bersih</span>
                      <span className="font-mono text-base font-bold text-light-on-surface tabular-nums">
                        {formatRupiah(arch.omzet)}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-success-container text-on-success-container">
                      <span className="block opacity-90">Laba Bersih Akhir</span>
                      <span className="font-mono text-base font-bold tabular-nums">
                        {formatRupiah(arch.netOperatingProfit)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-light-on-surface-variant pt-1">
                    <div className="flex justify-between">
                      <span>Transaksi / Porsi</span>
                      <span className="font-mono font-semibold text-light-on-surface tabular-nums">
                        {arch.totalTransactions} transaksi · {arch.totalUnitsSold} porsi
                        {arch.voidedTransactions > 0 ? ` (${arch.voidedTransactions} void)` : ''}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pengeluaran Operasional</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(arch.totalExpenses)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Selisih Laci Tunai</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {arch.cashVariance === null
                          ? 'Belum dihitung'
                          : arch.cashVariance === 0
                          ? 'Sesuai (Rp 0)'
                          : `${arch.cashVariance > 0 ? '+' : ''}${formatRupiah(arch.cashVariance)}`}
                      </span>
                    </div>
                    {arch.bestSellerNames.length > 0 && (
                      <div className="flex justify-between gap-2">
                        <span>Menu Terlaris</span>
                        <span className="font-semibold text-light-on-surface text-right">
                          {arch.bestSellerNames.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : sales.length === 0 && expenses.length === 0 ? (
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

            {/* Card 2: Net Operating Profit (after QRIS fee & Expenses) */}
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-light-on-surface-variant">
                  {stats.totalExpenses > 0
                    ? 'Laba Bersih Akhir'
                    : 'Laba Kotor Setelah Biaya QRIS'}
                </h2>
                <Wallet className="w-5 h-5 text-success shrink-0" />
              </header>
              <div className="flex flex-col gap-1">
                <p
                  className={`font-headline text-2xl font-bold tabular-nums ${
                    stats.netOperatingProfit >= 0 ? 'text-success' : 'text-light-error'
                  }`}
                >
                  {formatRupiah(stats.netOperatingProfit)}
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  Laba Kotor {formatRupiah(stats.grossProfitAfterQris)}
                  {stats.totalExpenses > 0
                    ? ` − Biaya Ops ${formatRupiah(stats.totalExpenses)}`
                    : ` (MDR QRIS ${formatRupiah(stats.totalQrisFee)})`}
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
                {stats.buMayaApprovedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-[11px] font-semibold">
                    <ShieldAlert className="w-3 h-3" />
                    {stats.buMayaApprovedCount} pakai izin Bu Maya
                  </span>
                )}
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

          {/* Owner Controls: Cash Drawer Reconciliation + Daily Operational Expenses */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cash Drawer Reconciliation */}
            <section
              aria-label="Rekonsiliasi Laci Tunai"
              className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <div className="flex items-center gap-2">
                  <Vault className="w-5 h-5 text-light-primary shrink-0" />
                  <div>
                    <h2 className="font-headline text-lg font-semibold text-light-on-surface">
                      Cek Laci Uang Tunai
                    </h2>
                    <p className="text-xs text-light-on-surface-variant">
                      Cocokkan uang fisik laci di akhir shift.
                    </p>
                  </div>
                </div>
                {cashVariance !== null && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      cashVariance === 0
                        ? 'bg-success-container text-on-success-container'
                        : cashVariance > 0
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {cashVariance === 0
                      ? 'Sesuai'
                      : cashVariance > 0
                      ? `Lebih ${formatRupiah(cashVariance)}`
                      : `Kurang ${formatRupiah(Math.abs(cashVariance))}`}
                  </span>
                )}
              </header>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="opening-cash-input"
                    className="text-light-on-surface-variant text-xs font-semibold"
                  >
                    Modal Awal Laci (Rp)
                  </label>
                  <input
                    id="opening-cash-input"
                    type="number"
                    min={0}
                    step={10000}
                    disabled={!isOwner}
                    value={shiftCash.openingCash}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      onUpdateShiftCash({ ...shiftCash, openingCash: val });
                    }}
                    className="w-36 text-right font-mono text-sm font-semibold px-2.5 py-1.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-light-on-surface disabled:opacity-70 focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-light-on-surface-variant">+ Penjualan Tunai</span>
                  <span className="font-mono tabular-nums text-light-on-surface">
                    {formatRupiah(stats.totalCashSales)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-light-on-surface-variant">
                    − Pengeluaran dari Laci
                  </span>
                  <span className="font-mono tabular-nums text-light-error">
                    −{formatRupiah(stats.cashDrawerExpenses)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                  <span className="text-xs font-semibold text-light-on-surface">
                    Uang Seharusnya di Laci
                  </span>
                  <span className="font-mono text-base font-bold text-light-primary tabular-nums">
                    {formatRupiah(expectedCashInDrawer)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
                  <label
                    htmlFor="counted-cash-input"
                    className="text-light-on-surface text-xs font-semibold"
                  >
                    Hitung Uang Fisik (Rp)
                  </label>
                  <input
                    id="counted-cash-input"
                    type="number"
                    min={0}
                    step={1000}
                    placeholder="Isi hasil hitung"
                    value={shiftCash.countedCash === null ? '' : shiftCash.countedCash}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onUpdateShiftCash({
                        ...shiftCash,
                        countedCash: raw === '' ? null : Math.max(0, Number(raw) || 0),
                      });
                    }}
                    className="w-36 text-right font-mono text-sm font-semibold px-2.5 py-1.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
              </div>
            </section>

            {/* Operational Expenses */}
            <section
              aria-label="Pengeluaran Operasional Harian"
              className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <div>
                  <h2 className="font-headline text-lg font-semibold text-light-on-surface">
                    Pengeluaran Operasional Hari Ini
                  </h2>
                  <p className="text-xs text-light-on-surface-variant">
                    Catat biaya non-HPP (es batu, gas, cup, gaji harian) agar laba bersih akurat.
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-light-error tabular-nums">
                  {formatRupiah(stats.totalExpenses)}
                </span>
              </header>

              {isOwner && (
                <form
                  onSubmit={handleSubmitExpense}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 rounded-xl bg-light-surface-container-low border border-light-outline-variant"
                >
                  <input
                    type="text"
                    required
                    placeholder="Keterangan (mis. Es batu 2 karung)"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-xs text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-xs text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    required
                    placeholder="Nominal (Rp)"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant font-mono text-xs text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-semibold hover:bg-light-primary-container cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Catat
                  </button>
                  <label className="sm:col-span-12 inline-flex items-center gap-2 text-xs text-light-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={expFromDrawer}
                      onChange={(e) => setExpFromDrawer(e.target.checked)}
                      className="w-3.5 h-3.5 accent-light-primary cursor-pointer"
                    />
                    <span>Uang diambil dari laci kasir (mengurangi target kas tunai)</span>
                  </label>
                </form>
              )}

              {expenses.length === 0 ? (
                <p className="text-xs text-light-on-surface-variant py-2">
                  Belum ada pengeluaran operasional tercatat pada shift ini.
                </p>
              ) : (
                <ul className="divide-y divide-light-outline-variant max-h-56 overflow-y-auto">
                  {expenses.map((exp) => (
                    <li
                      key={exp.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-light-on-surface truncate">
                          {exp.title}
                        </p>
                        <p className="text-light-on-surface-variant">
                          {exp.category} ·{' '}
                          {exp.paidFromCashDrawer ? 'Dari laci tunai' : 'Transfer / Kas luar'} ·{' '}
                          {exp.recordedBy}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-light-error tabular-nums">
                          −{formatRupiah(exp.amount)}
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            aria-label={`Hapus pengeluaran ${exp.title}`}
                            className="p-1 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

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
                    Semua menu aktif masih memiliki sisa stok &ge; 20% dari stok harian.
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
                  Rincian Laba &amp; Pengeluaran
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Omzet dikurangi HPP, MDR QRIS 0,7%, dan biaya operasional.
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
                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                  <span className="font-semibold text-light-on-surface">Laba Kotor Bersih</span>
                  <span className="font-mono font-semibold tabular-nums text-success">
                    {formatRupiah(stats.grossProfitAfterQris)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">
                    Pengeluaran Operasional
                  </span>
                  <span className="font-mono tabular-nums text-light-error">
                    −{formatRupiah(stats.totalExpenses)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                  <span className="text-base font-semibold text-light-on-surface">
                    Laba Bersih Akhir
                  </span>
                  <span
                    className={`font-headline text-xl font-bold tabular-nums ${
                      stats.netOperatingProfit >= 0 ? 'text-success' : 'text-light-error'
                    }`}
                  >
                    {formatRupiah(stats.netOperatingProfit)}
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

          {/* Recorded Sales Ledger with Cashier Audit & Owner Void */}
          <section className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
            <div className="px-4 py-3.5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-base font-semibold text-light-on-surface">
                Catatan Transaksi, Audit Kasir &amp; Biaya (HPP)
              </h2>
              <span className="font-mono text-xs tabular-nums text-light-on-surface-variant">
                {sales.length} catatan ({stats.totalTransactions} aktif)
              </span>
            </div>
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-xs font-semibold text-light-on-surface-variant">
                  <th className="px-4 py-3">No. Order</th>
                  <th className="px-4 py-3">Kasir</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Diskon</th>
                  <th className="px-4 py-3">Bayar</th>
                  <th className="px-4 py-3 text-right">Omzet</th>
                  <th className="px-4 py-3 text-right">HPP</th>
                  <th className="px-4 py-3 text-right">Fee QRIS</th>
                  <th className="px-4 py-3 text-right">Laba Bersih</th>
                  {isOwner && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className={
                      sale.isVoided
                        ? 'bg-light-surface-container-low/70 opacity-65'
                        : 'hover:bg-light-surface-container-low transition-colors'
                    }
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-light-on-surface whitespace-nowrap">
                      <div className={sale.isVoided ? 'line-through' : ''}>
                        #{sale.orderNumber}
                      </div>
                      <div className="text-[11px] font-normal text-light-on-surface-variant">
                        {new Date(sale.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      {sale.isGroupOrder && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-light-surface-container text-light-primary font-sans text-[10px] font-semibold">
                          Grup · {sale.pickupTime || '12.00'}
                        </span>
                      )}
                      {sale.buMayaApproved && (
                        <span className="inline-block mt-1 ml-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-sans text-[10px] font-semibold">
                          Izin Bu Maya
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface whitespace-nowrap">
                      <div className="font-semibold">{sale.cashierName || 'Kasir'}</div>
                      {sale.cashierRole && (
                        <div className="text-[11px] text-light-on-surface-variant">
                          {sale.cashierRole === 'owner' ? 'Owner' : 'Kasir'}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-light-on-surface">
                      {sale.isGroupOrder && sale.organizationName && (
                        <div className="text-xs font-semibold text-light-primary mb-0.5">
                          {sale.organizationName}
                        </div>
                      )}
                      <span className={sale.isVoided ? 'line-through' : ''}>
                        {sale.items
                          .map((i) => {
                            const variant = formatItemVariantLabel(i);
                            return variant
                              ? `${i.qty}× ${i.name} (${variant})`
                              : `${i.qty}× ${i.name}`;
                          })
                          .join(', ')}
                      </span>
                      {sale.isVoided && (
                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-[11px] font-semibold">
                          Dibatalkan: {sale.voidReason || 'Void'}
                        </div>
                      )}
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
                      {sale.isVoided ? 'Rp 0' : formatRupiah(sale.netTotal)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {sale.isVoided ? 'Rp 0' : formatRupiah(sale.totalHpp)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {!sale.isVoided && sale.qrisFee > 0
                        ? `−${formatRupiah(sale.qrisFee)}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-success">
                      {sale.isVoided
                        ? 'Rp 0'
                        : formatRupiah(sale.grossProfitAfterQris)}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {sale.isVoided ? (
                          <span className="text-[11px] font-semibold text-light-on-surface-variant">
                            Void
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setVoidTarget(sale);
                              setVoidReason('Salah input kasir');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-light-error/40 bg-light-error-container/50 text-light-error text-xs font-semibold hover:bg-light-error hover:text-light-on-error transition-colors cursor-pointer"
                          >
                            Batalkan
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {/* Void Confirmation Modal */}
      {voidTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="void-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="void-modal-title"
                  className="font-headline text-lg font-semibold text-light-on-surface"
                >
                  Batalkan Order #{voidTarget.orderNumber}?
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  Omzet {formatRupiah(voidTarget.netTotal)} akan dikeluarkan dari laporan dan stok item otomatis dikembalikan.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setVoidTarget(null)}
                className="p-1 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-light-on-surface mb-1">
                Alasan Pembatalan
              </label>
              <input
                type="text"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Contoh: Salah input menu / pelanggan batal"
                className="w-full px-3 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                className="px-4 py-2 rounded-lg bg-light-error text-light-on-error text-sm font-semibold hover:opacity-90 cursor-pointer"
              >
                Ya, Batalkan &amp; Kembalikan Stok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Day & Save Archive Modal */}
      {isCloseDayModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-day-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h2
                id="close-day-title"
                className="font-headline text-xl font-semibold text-light-on-surface"
              >
                Tutup Hari &amp; Simpan ke Arsip?
              </h2>
              <p className="text-sm text-light-on-surface-variant">
                Ringkasan omzet {formatRupiah(stats.omzet)} dan laba bersih{' '}
                {formatRupiah(stats.netOperatingProfit)} akan disimpan ke tab{' '}
                <strong>Riwayat Harian</strong>, lalu transaksi &amp; pengeluaran shift ini dikosongkan dan stok menu diisi ulang ke stok harian.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-light-surface-container-low border border-light-outline-variant text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Transaksi Aktif</span>
                <span className="font-mono font-semibold">{stats.totalTransactions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Pengeluaran Operasional</span>
                <span className="font-mono font-semibold">{formatRupiah(stats.totalExpenses)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Selisih Laci Tunai</span>
                <span className="font-mono font-semibold">
                  {cashVariance === null
                    ? 'Belum diisi'
                    : cashVariance === 0
                    ? 'Sesuai (Rp 0)'
                    : `${cashVariance > 0 ? '+' : ''}${formatRupiah(cashVariance)}`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsCloseDayModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseDay}
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Simpan Arsip &amp; Tutup Hari
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
