import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  GraduationCap,
  Minus,
  Plus,
  QrCode,
  ReceiptText,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartLine,
  MenuCategory,
  MenuItem,
  PaymentMethod,
  SaleRecord,
} from '../types/pos';
import {
  calculateItemMargin,
  calculateOrderPricing,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';
import { MenuIllustration } from './MenuIllustration';

interface PosCashierScreenProps {
  menu: MenuItem[];
  nextOrderNumber: string;
  onRecordSale: (
    cart: CartLine[],
    isMember: boolean,
    paymentMethod: PaymentMethod
  ) => SaleRecord | null;
}

export const PosCashierScreen: React.FC<PosCashierScreenProps> = ({
  menu,
  nextOrderNumber,
  onRecordSale,
}) => {
  const [activeTab, setActiveTab] = useState<MenuCategory>('Minuman');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isMember, setIsMember] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [isSummaryOpen, setIsSummaryOpen] = useState<boolean>(false);
  const [lastCompletedSale, setLastCompletedSale] = useState<SaleRecord | null>(
    null
  );

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of cart) {
      map.set(line.menuId, line.qty);
    }
    return map;
  }, [cart]);

  const menuById = useMemo(
    () => new Map(menu.map((item) => [item.id, item])),
    [menu]
  );

  // Filter by tab and prioritise best sellers first
  const visibleMenu = useMemo(() => {
    return menu
      .filter((item) => item.category === activeTab)
      .sort((a, b) => {
        if (a.isBestSeller !== b.isBestSeller) {
          return a.isBestSeller ? -1 : 1;
        }
        return 0;
      });
  }, [menu, activeTab]);

  const drinksTabCount = useMemo(
    () => menu.filter((m) => m.category === 'Minuman').length,
    [menu]
  );
  const foodTabCount = useMemo(
    () => menu.filter((m) => m.category === 'Makanan').length,
    [menu]
  );

  const pricing = useMemo(
    () => calculateOrderPricing(cart, menu, isMember, paymentMethod),
    [cart, menu, isMember, paymentMethod]
  );

  const handleIncrement = (item: MenuItem) => {
    setLastCompletedSale(null);
    const currentQty = cartQtyById.get(item.id) ?? 0;
    if (item.remainingStock <= 0 || currentQty >= item.remainingStock) {
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.menuId === item.id);
      if (existing) {
        return prev.map((l) =>
          l.menuId === item.id ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...prev, { menuId: item.id, qty: 1 }];
    });
  };

  const handleDecrement = (menuId: string) => {
    setLastCompletedSale(null);
    setCart((prev) => {
      const existing = prev.find((l) => l.menuId === menuId);
      if (!existing) return prev;
      if (existing.qty <= 1) {
        return prev.filter((l) => l.menuId !== menuId);
      }
      return prev.map((l) =>
        l.menuId === menuId ? { ...l, qty: l.qty - 1 } : l
      );
    });
  };

  const handleClearCart = () => {
    setCart([]);
    setIsMember(false);
    setIsSummaryOpen(false);
  };

  const handleConfirmPayment = () => {
    const recorded = onRecordSale(cart, isMember, paymentMethod);
    if (recorded) {
      setLastCompletedSale(recorded);
      setCart([]);
      setIsMember(false);
      setIsSummaryOpen(false);
    }
  };

  const memberWon =
    pricing.discount.appliedAmount > 0 &&
    pricing.discount.appliedType === 'member';
  const paketWon =
    pricing.discount.appliedAmount > 0 &&
    pricing.discount.appliedType === 'paket_hemat';

  return (
    <div className="space-y-4">
      {lastCompletedSale && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-success-container border border-success text-on-success-container text-sm font-semibold"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Transaksi #{lastCompletedSale.orderNumber} tercatat ·{' '}
              <span className="font-mono tabular-nums">
                {formatRupiah(lastCompletedSale.netTotal)}
              </span>{' '}
              ({lastCompletedSale.paymentMethod === 'qris' ? 'QRIS' : 'Cash / Tunai'})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastCompletedSale(null)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded hover:bg-white/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 12-Column POS Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: 2 Tabs (Minuman & Makanan) + Visual Menu Cards */}
        <section
          aria-label="Daftar Menu"
          className="lg:col-span-7 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-headline text-2xl font-bold text-light-on-surface tracking-tight">
                Kasir 3-Tap · Pilih Menu
              </h1>
              <p className="text-sm text-light-on-surface-variant">
                1. Tap menu (terlaris di atas) → 2. Pilih Tunai/QRIS → 3. Tap Bayar.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Kategori menu"
              className="flex items-center gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'Minuman'}
                onClick={() => setActiveTab('Minuman')}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'Minuman'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                Minuman ({drinksTabCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'Makanan'}
                onClick={() => setActiveTab('Makanan')}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'Makanan'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                Makanan ({foodTabCount})
              </button>
            </div>
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            {visibleMenu.map((item) => {
              const qtyInCart = cartQtyById.get(item.id) ?? 0;
              const isSoldOut = item.remainingStock <= 0;
              const isLowStock =
                !isSoldOut && item.remainingStock / item.dailyStock < 0.2;
              const availableToAdd = item.remainingStock - qtyInCart;
              const isAtStockCap = !isSoldOut && availableToAdd <= 0;
              const margin = calculateItemMargin(item.price, item.hpp);

              return (
                <article
                  key={item.id}
                  className={`h-full bg-light-surface-container-lowest border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                    isSoldOut
                      ? 'border-light-outline-variant opacity-80'
                      : qtyInCart > 0
                      ? 'border-2 border-light-primary'
                      : 'border-light-outline-variant hover:border-light-outline'
                  }`}
                >
                  {/* Visual Tap Area */}
                  <button
                    type="button"
                    disabled={isSoldOut || isAtStockCap}
                    onClick={() => handleIncrement(item)}
                    className={`text-left flex flex-col w-full flex-1 focus-visible:outline-2 focus-visible:outline-light-primary ${
                      isSoldOut || isAtStockCap
                        ? 'cursor-not-allowed'
                        : 'cursor-pointer active:bg-light-surface-container-low/60'
                    }`}
                  >
                    <MenuIllustration
                      menuId={item.id}
                      name={item.name}
                      category={item.category}
                      soldOut={isSoldOut}
                    />

                    <div className="p-4 flex flex-col gap-1.5 w-full">
                      <h3
                        className={`text-base font-semibold leading-snug ${
                          isSoldOut
                            ? 'line-through text-light-on-surface-variant'
                            : 'text-light-on-surface'
                        }`}
                      >
                        {item.name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-light-on-surface-variant font-mono tabular-nums">
                          Stok {item.remainingStock}/{item.dailyStock}
                        </span>
                        {item.isBestSeller && (
                          <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-primary text-[11px] font-semibold">
                            Terlaris
                          </span>
                        )}
                        {isSoldOut && (
                          <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-[11px] font-semibold">
                            Sold Out
                          </span>
                        )}
                        {isLowStock && (
                          <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-[11px] font-semibold">
                            Stok &lt;20%
                          </span>
                        )}
                        {margin.isBelowThreshold && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-[11px] font-semibold tabular-nums">
                            <AlertTriangle className="w-3 h-3" />
                            Margin {formatPercent(margin.marginPct)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Card Footer: Price + Stepper / Habis */}
                  <div className="px-4 pb-4 pt-2.5 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-light-primary font-mono tabular-nums">
                        {formatRupiah(item.price)}
                      </p>
                      <p className="text-[11px] text-light-on-surface-variant font-mono tabular-nums">
                        HPP {formatRupiah(item.hpp)}
                      </p>
                    </div>

                    {isSoldOut ? (
                      <span className="text-xs font-bold text-light-error">
                        Habis
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Kurangi ${item.name}`}
                          disabled={qtyInCart === 0}
                          onClick={() => handleDecrement(item.id)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-mono text-sm font-bold text-light-on-surface w-6 text-center tabular-nums">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${item.name}`}
                          disabled={isAtStockCap}
                          onClick={() => handleIncrement(item)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* RIGHT COLUMN: Pesanan Aktif, Member Kampus, Discount Comparison, Cash/QRIS & Bayar */}
        <aside
          aria-label="Ringkasan Pesanan dan Pembayaran"
          className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4 lg:sticky lg:top-20"
        >
          {/* Header with Clear & Cancel */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div>
              <h2 className="font-headline text-xl font-semibold text-light-on-surface">
                Pesanan Aktif
              </h2>
              <p className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                TRX-{nextOrderNumber}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={cart.length === 0 && !isMember}
                onClick={handleClearCart}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              <button
                type="button"
                disabled={cart.length === 0 && !isMember}
                onClick={handleClearCart}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container-lowest text-light-error border border-light-outline-variant hover:bg-light-error-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex flex-col max-h-[240px] overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant py-5 text-center">
                Belum ada menu dipilih.
              </p>
            ) : (
              cart.map((line) => {
                const item = menuById.get(line.menuId);
                if (!item) return null;
                const atCap = line.qty >= item.remainingStock;
                return (
                  <div
                    key={line.menuId}
                    className="flex items-center justify-between gap-2 py-2.5 border-b border-light-outline-variant last:border-b-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-light-on-surface truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-light-on-surface-variant font-mono tabular-nums">
                        {item.category} · {formatRupiah(item.price)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Kurangi ${item.name}`}
                        onClick={() => handleDecrement(item.id)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-sm font-semibold text-light-on-surface w-5 text-center tabular-nums">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tambah ${item.name}`}
                        disabled={atCap}
                        onClick={() => handleIncrement(item)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Member Kampus Toggle */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-light-primary shrink-0" />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-light-on-surface">
                  Member Kampus
                </span>
                <span className="text-xs text-light-on-surface-variant">
                  Diskon 10% khusus minuman saja
                </span>
              </div>
            </div>
            <label className="inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isMember}
                onChange={(e) => setIsMember(e.target.checked)}
                className="sr-only peer"
                aria-label="Aktifkan Member Kampus"
              />
              <span className="relative w-11 h-6 bg-light-surface-container-highest peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-light-primary rounded-full peer peer-checked:bg-light-primary after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-light-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
            </label>
          </div>

          {/* Discount Comparison & Applied Banner */}
          <div className="flex flex-col gap-2.5 p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant">
                Diskon Otomatis
              </span>
              <span
                role="status"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  pricing.discount.appliedAmount > 0
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-surface-container-highest text-light-on-surface-variant'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {pricing.discount.appliedType === 'paket_hemat'
                  ? 'Paket Hemat Dipilih'
                  : pricing.discount.appliedType === 'member'
                  ? 'Member Kampus Dipilih'
                  : 'Tanpa Diskon'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <div
                className={`flex items-center justify-between text-xs px-2.5 py-2 rounded-lg border ${
                  memberWon
                    ? 'bg-success-container border-success text-on-success-container font-semibold'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                <span>Member Kampus (10% minuman)</span>
                <span className="font-mono tabular-nums font-semibold">
                  {pricing.discount.memberEligibleAmount > 0
                    ? `−${formatRupiah(pricing.discount.memberEligibleAmount)}`
                    : 'Rp 0'}
                </span>
              </div>

              <div
                className={`flex items-center justify-between text-xs px-2.5 py-2 rounded-lg border ${
                  paketWon
                    ? 'bg-success-container border-success text-on-success-container font-semibold'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                <span>Paket Hemat (−Rp 3.000 / 1 minum + 1 makan)</span>
                <span className="font-mono tabular-nums font-semibold">
                  {pricing.discount.paketHematEligibleAmount > 0
                    ? `−${formatRupiah(pricing.discount.paketHematEligibleAmount)}`
                    : 'Rp 0'}
                </span>
              </div>
            </div>

            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              {pricing.discount.explanation}
            </p>
          </div>

          {/* Payment Method Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface-variant">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-light-primary bg-light-surface-container text-light-primary'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <Banknote className="w-4 h-4 shrink-0" />
                Cash / Tunai
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                  paymentMethod === 'qris'
                    ? 'border-light-primary bg-light-surface-container text-light-primary'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <QrCode className="w-4 h-4 shrink-0" />
                QRIS (0,7% toko)
              </button>
            </div>
          </div>

          {/* Totals */}
          <div className="flex flex-col gap-1.5 pt-3 border-t border-light-outline-variant">
            <div className="flex items-center justify-between text-sm">
              <span className="text-light-on-surface-variant">Subtotal</span>
              <span className="font-mono tabular-nums text-light-on-surface">
                {formatRupiah(pricing.grossSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-success">{pricing.discount.appliedLabel}</span>
              <span className="font-mono font-semibold tabular-nums text-success">
                {pricing.discount.appliedAmount > 0
                  ? `−${formatRupiah(pricing.discount.appliedAmount)}`
                  : 'Rp 0'}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2.5 border-t border-light-outline-variant">
              <span className="text-lg font-semibold text-light-on-surface">
                Total Bayar
              </span>
              <span className="font-headline text-2xl font-bold tabular-nums text-light-primary">
                {formatRupiah(pricing.netTotal)}
              </span>
            </div>
          </div>

          {/* Primary Bayar CTA */}
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => setIsSummaryOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-sm font-semibold transition-colors"
          >
            <ReceiptText className="w-4 h-4" />
            Bayar · Cek Ringkasan
          </button>
        </aside>
      </div>

      {/* Live Order Summary Confirmation Modal */}
      {isSummaryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="summary-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/50 flex items-center justify-center p-4"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 max-w-md w-full flex flex-col gap-4">
            <header className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <div>
                <h3
                  id="summary-modal-title"
                  className="font-headline text-xl font-semibold text-light-on-surface"
                >
                  Konfirmasi Pesanan
                </h3>
                <p className="text-xs text-light-on-surface-variant">
                  Periksa ulang pesanan sebelum mencatat transaksi.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setIsSummaryOpen(false)}
                className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto">
              {cart.map((line) => {
                const item = menuById.get(line.menuId);
                if (!item) return null;
                return (
                  <div
                    key={line.menuId}
                    className="flex justify-between text-sm text-light-on-surface"
                  >
                    <span>
                      {line.qty}× {item.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(item.price * line.qty)}
                    </span>
                  </div>
                );
              })}

              <div className="border-t border-light-outline-variant pt-3 mt-1 flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between text-light-on-surface-variant">
                  <span>Pelanggan</span>
                  <span className="font-semibold text-light-on-surface">
                    {isMember ? 'Member Kampus' : 'Umum'}
                  </span>
                </div>
                <div className="flex justify-between text-success">
                  <span>{pricing.discount.appliedLabel}</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {pricing.discount.appliedAmount > 0
                      ? `−${formatRupiah(pricing.discount.appliedAmount)}`
                      : 'Rp 0'}
                  </span>
                </div>
                <div className="flex justify-between text-light-on-surface-variant">
                  <span>Metode</span>
                  <span className="font-semibold text-light-on-surface">
                    {paymentMethod === 'qris'
                      ? `QRIS (MDR toko ${formatRupiah(pricing.qrisFee)})`
                      : 'Cash / Tunai'}
                  </span>
                </div>
                <div className="flex justify-between text-light-on-surface-variant">
                  <span>Biaya Bahan (HPP)</span>
                  <span className="font-mono tabular-nums">
                    {formatRupiah(pricing.totalHpp)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-light-primary pt-2 border-t border-light-outline-variant">
                  <span>Total Bayar</span>
                  <span className="font-mono tabular-nums">
                    {formatRupiah(pricing.netTotal)}
                  </span>
                </div>
              </div>
            </div>

            <footer className="grid grid-cols-2 gap-2.5 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setIsSummaryOpen(false)}
                className="px-4 py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-sm font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Catat Transaksi
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
