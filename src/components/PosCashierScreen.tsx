import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  Minus,
  Plus,
  QrCode,
  ReceiptText,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_GROUP_PICKUP_TIME,
  GROUP_ORDER_CUTOFF_HOUR,
  GROUP_ORDER_MIN_DRINKS,
  GROUP_PICKUP_TIME_OPTIONS,
  LOW_STOCK_THRESHOLD_PCT,
} from '../data/initialMenu';
import {
  CartLine,
  DrinkTempOption,
  GroupOrderMeta,
  MenuCategory,
  MenuItem,
  PaymentMethod,
  SaleRecord,
  SugarOption,
} from '../types/pos';
import {
  calculateItemMargin,
  calculateOrderPricing,
  formatItemVariantLabel,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';
import { MenuIllustration } from './MenuIllustration';
import { DummyQrisCode } from './DummyQrisCode';

interface PosCashierScreenProps {
  menu: MenuItem[];
  nextOrderNumber: string;
  isOwner: boolean;
  ownerPin: string;
  onRecordSale: (
    cart: CartLine[],
    isMember: boolean,
    paymentMethod: PaymentMethod,
    groupMeta?: GroupOrderMeta
  ) => SaleRecord | null;
}

export const PosCashierScreen: React.FC<PosCashierScreenProps> = ({
  menu,
  nextOrderNumber,
  isOwner,
  ownerPin,
  onRecordSale,
}) => {
  const [activeTab, setActiveTab] = useState<MenuCategory>('Minuman');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isMember, setIsMember] = useState<boolean>(false);
  const [isGroupOrder, setIsGroupOrder] = useState<boolean>(false);
  const [organizationName, setOrganizationName] = useState<string>('');
  const [pickupTime, setPickupTime] = useState<string>(DEFAULT_GROUP_PICKUP_TIME);
  const [buMayaApproved, setBuMayaApproved] = useState<boolean>(false);
  const [ownerPinInput, setOwnerPinInput] = useState<string>('');
  const [ownerPinError, setOwnerPinError] = useState<string | null>(null);
  const [cutoffOverride, setCutoffOverride] = useState<boolean>(false);
  const [currentHour, setCurrentHour] = useState<number>(() =>
    new Date().getHours()
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [isSummaryOpen, setIsSummaryOpen] = useState<boolean>(false);
  const [lastCompletedSale, setLastCompletedSale] = useState<SaleRecord | null>(
    null
  );
  const [lastSavedLowStockNames, setLastSavedLowStockNames] = useState<
    string[]
  >([]);
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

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

  // Filter active items by tab and prioritise best sellers first
  const visibleMenu = useMemo(() => {
    return menu
      .filter((item) => item.isActive !== false && item.category === activeTab)
      .sort((a, b) => {
        if (a.isBestSeller !== b.isBestSeller) {
          return a.isBestSeller ? -1 : 1;
        }
        return 0;
      });
  }, [menu, activeTab]);

  const drinksTabCount = useMemo(
    () => menu.filter((m) => m.isActive !== false && m.category === 'Minuman').length,
    [menu]
  );
  const foodTabCount = useMemo(
    () => menu.filter((m) => m.isActive !== false && m.category === 'Makanan').length,
    [menu]
  );

  const pricing = useMemo(
    () => calculateOrderPricing(cart, menu, isMember, paymentMethod, isGroupOrder),
    [cart, menu, isMember, paymentMethod, isGroupOrder]
  );

  const insufficientStockItems = useMemo(() => {
    const result: Array<{ name: string; remainingStock: number; qty: number }> = [];
    for (const line of cart) {
      const item = menuById.get(line.menuId);
      if (item && line.qty > item.remainingStock) {
        result.push({
          name: item.name,
          remainingStock: item.remainingStock,
          qty: line.qty,
        });
      }
    }
    return result;
  }, [cart, menuById]);

  const projectedLowStockItems = useMemo(() => {
    const result: Array<{ name: string; postRemaining: number; dailyStock: number }> =
      [];
    for (const line of cart) {
      const item = menuById.get(line.menuId);
      if (!item || line.qty <= 0 || item.dailyStock <= 0) continue;
      const postRemaining = Math.max(0, item.remainingStock - line.qty);
      const pct = (postRemaining / item.dailyStock) * 100;
      if (pct < LOW_STOCK_THRESHOLD_PCT) {
        result.push({
          name: item.name,
          postRemaining,
          dailyStock: item.dailyStock,
        });
      }
    }
    return result;
  }, [cart, menuById]);

  const isAfterCutoff = currentHour >= GROUP_ORDER_CUTOFF_HOUR;
  const drinksMissing = Math.max(0, GROUP_ORDER_MIN_DRINKS - pricing.drinksCount);
  const hasEnoughDrinks = pricing.drinksCount >= GROUP_ORDER_MIN_DRINKS;
  const hasOrgName = organizationName.trim().length > 0;
  const needsBuMayaApproval =
    isGroupOrder && cart.length > 0 && pricing.isBlendedMarginBelowThreshold;
  const isMarginReady = !needsBuMayaApproval || buMayaApproved;
  const isGroupCoreValid =
    isGroupOrder &&
    cart.length > 0 &&
    hasEnoughDrinks &&
    hasOrgName &&
    insufficientStockItems.length === 0 &&
    isMarginReady;
  const isGroupReadyToSave =
    isGroupCoreValid && (!isAfterCutoff || cutoffOverride);

  const handleIncrement = (item: MenuItem) => {
    setLastCompletedSale(null);
    setLastSavedLowStockNames([]);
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
    setLastSavedLowStockNames([]);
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
    setOrganizationName('');
    setPickupTime(DEFAULT_GROUP_PICKUP_TIME);
    setBuMayaApproved(false);
    setOwnerPinInput('');
    setOwnerPinError(null);
    setCutoffOverride(false);
    setIsSummaryOpen(false);
    setOpenNoteIds({});
  };

  const updateCartLine = (
    menuId: string,
    updater: (line: CartLine) => CartLine
  ) => {
    setCart((prev) =>
      prev.map((line) => (line.menuId === menuId ? updater(line) : line))
    );
  };

  const toggleDrinkTemp = (menuId: string, temp: DrinkTempOption) => {
    updateCartLine(menuId, (line) => ({
      ...line,
      temp: line.temp === temp ? undefined : temp,
    }));
  };

  const toggleDrinkSugar = (menuId: string, sugar: SugarOption) => {
    updateCartLine(menuId, (line) => ({
      ...line,
      sugar: line.sugar === sugar ? undefined : sugar,
    }));
  };

  const toggleQuickFoodTag = (menuId: string, tag: string) => {
    updateCartLine(menuId, (line) => {
      const current = (line.note ?? '').trim();
      if (current === tag) {
        return { ...line, note: undefined };
      }
      const tokens = current ? current.split('·').map((t) => t.trim()).filter(Boolean) : [];
      const exists = tokens.includes(tag);
      const nextTokens = exists ? tokens.filter((t) => t !== tag) : [...tokens, tag];
      return { ...line, note: nextTokens.join(' · ') };
    });
  };

  const handleConfirmPayment = () => {
    const lowStockNames = projectedLowStockItems.map(
      (item) => `${item.name} (sisa ${item.postRemaining}/${item.dailyStock})`
    );
    const recorded = onRecordSale(cart, isMember, paymentMethod);
    if (recorded) {
      setLastCompletedSale(recorded);
      setLastSavedLowStockNames(lowStockNames);
      setCart([]);
      setIsMember(false);
      setIsSummaryOpen(false);
    }
  };

  const handleSaveGroupOrder = () => {
    const lowStockNames = projectedLowStockItems.map(
      (item) => `${item.name} (sisa ${item.postRemaining}/${item.dailyStock})`
    );
    const recorded = onRecordSale(cart, isMember, paymentMethod, {
      organizationName: organizationName.trim(),
      pickupTime: pickupTime || DEFAULT_GROUP_PICKUP_TIME,
      buMayaApproved: needsBuMayaApproval ? buMayaApproved : false,
    });
    if (recorded) {
      setLastCompletedSale(recorded);
      setLastSavedLowStockNames(lowStockNames);
      setCart([]);
      setIsMember(false);
      setOrganizationName('');
      setPickupTime(DEFAULT_GROUP_PICKUP_TIME);
      setBuMayaApproved(false);
      setOwnerPinInput('');
      setOwnerPinError(null);
      setCutoffOverride(false);
      setIsGroupOrder(false);
    }
  };

  const handleCutoffOverride = () => {
    setCutoffOverride(true);
    if (isGroupCoreValid) {
      const lowStockNames = projectedLowStockItems.map(
        (item) => `${item.name} (sisa ${item.postRemaining}/${item.dailyStock})`
      );
      const recorded = onRecordSale(cart, isMember, paymentMethod, {
        organizationName: organizationName.trim(),
        pickupTime: pickupTime || DEFAULT_GROUP_PICKUP_TIME,
        buMayaApproved: needsBuMayaApproval ? buMayaApproved : false,
      });
      if (recorded) {
        setLastCompletedSale(recorded);
        setLastSavedLowStockNames(lowStockNames);
        setCart([]);
        setIsMember(false);
        setOrganizationName('');
        setPickupTime(DEFAULT_GROUP_PICKUP_TIME);
        setBuMayaApproved(false);
        setOwnerPinInput('');
        setOwnerPinError(null);
        setCutoffOverride(false);
        setIsGroupOrder(false);
      }
    }
  };

  const handleVerifyOwnerPin = () => {
    if (ownerPinInput.trim() === ownerPin) {
      setBuMayaApproved(true);
      setOwnerPinError(null);
    } else {
      setBuMayaApproved(false);
      setOwnerPinError('PIN Bu Maya salah.');
    }
  };

  const memberWon =
    pricing.discount.appliedAmount > 0 &&
    pricing.discount.appliedType === 'member';
  const groupWon =
    pricing.discount.appliedAmount > 0 &&
    pricing.discount.appliedType === 'group';
  const paketWon =
    pricing.discount.appliedAmount > 0 &&
    pricing.discount.appliedType === 'paket_hemat';

  return (
    <div className="space-y-4">
      {lastCompletedSale && (
        <div
          role="status"
          className="flex flex-col gap-2 px-4 py-3 rounded-xl bg-success-container border border-success text-on-success-container text-sm font-semibold"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lastCompletedSale.isGroupOrder
                  ? `Pesanan Grup #${lastCompletedSale.orderNumber} (${lastCompletedSale.organizationName}) · Ambil ${lastCompletedSale.pickupTime}`
                  : `Transaksi #${lastCompletedSale.orderNumber} tercatat`}{' '}
                ·{' '}
                <span className="font-mono tabular-nums">
                  {formatRupiah(lastCompletedSale.netTotal)}
                </span>{' '}
                ({lastCompletedSale.paymentMethod === 'qris' ? 'QRIS' : 'Tunai'})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLastCompletedSale(null);
                setLastSavedLowStockNames([]);
              }}
              aria-label="Tutup notifikasi"
              className="p-1 rounded hover:bg-white/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {lastSavedLowStockNames.length > 0 && (
            <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-warning-container text-on-warning-container border border-warning">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Peringatan stok &lt;20%: {lastSavedLowStockNames.join(', ')}
              </span>
            </div>
          )}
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
                disabled={cart.length === 0 && !isMember && !organizationName}
                onClick={handleClearCart}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              <button
                type="button"
                disabled={cart.length === 0 && !isMember && !organizationName}
                onClick={handleClearCart}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container-lowest text-light-error border border-light-outline-variant hover:bg-light-error-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex flex-col max-h-[300px] overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant py-5 text-center">
                Belum ada menu dipilih.
              </p>
            ) : (
              cart.map((line) => {
                const item = menuById.get(line.menuId);
                if (!item) return null;
                const atCap = line.qty >= item.remainingStock;
                const isNoteOpen =
                  Boolean(openNoteIds[line.menuId]) || Boolean(line.note?.trim());

                return (
                  <div
                    key={line.menuId}
                    className="flex flex-col gap-2 py-2.5 border-b border-light-outline-variant last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-2">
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

                    {/* Quick Variants & Short Notes */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.category === 'Minuman' ? (
                        <>
                          {(['Es', 'Panas'] as const).map((tempOpt) => {
                            const active = line.temp === tempOpt;
                            return (
                              <button
                                key={tempOpt}
                                type="button"
                                onClick={() => toggleDrinkTemp(item.id, tempOpt)}
                                className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                                    : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
                                }`}
                              >
                                {tempOpt}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => toggleDrinkSugar(item.id, 'Less Sugar')}
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                              line.sugar === 'Less Sugar'
                                ? 'bg-light-primary text-light-on-primary border-light-primary'
                                : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
                            }`}
                          >
                            Less Sugar
                          </button>
                        </>
                      ) : (
                        <>
                          {(['Pedas', 'Pisah Sambal'] as const).map((tag) => {
                            const active = (line.note ?? '').includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleQuickFoodTag(item.id, tag)}
                                className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                                    : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
                                }`}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setOpenNoteIds((prev) => ({
                            ...prev,
                            [line.menuId]: !prev[line.menuId],
                          }))
                        }
                        className="px-2 py-0.5 rounded-md border border-dashed border-light-outline-variant text-[11px] font-medium text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                      >
                        {isNoteOpen ? 'Tutup catatan' : '+ Catatan'}
                      </button>
                    </div>

                    {isNoteOpen && (
                      <input
                        type="text"
                        maxLength={60}
                        value={line.note ?? ''}
                        onChange={(e) =>
                          updateCartLine(item.id, (prevLine) => ({
                            ...prevLine,
                            note: e.target.value,
                          }))
                        }
                        placeholder={
                          item.category === 'Minuman'
                            ? 'Contoh: tanpa es / 1 es, 1 panas'
                            : 'Contoh: tanpa timun / bungkus terpisah'
                        }
                        className="w-full px-2.5 py-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant text-xs text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Pesanan Grup Toggle & Details (Step 1 & 2) */}
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-light-primary shrink-0" />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Pesanan Grup
                  </span>
                  <span className="text-xs text-light-on-surface-variant">
                    Min. 10 minuman · Diskon 10% minuman
                  </span>
                </div>
              </div>
              <label className="inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={isGroupOrder}
                  onChange={(e) => {
                    setIsGroupOrder(e.target.checked);
                    setBuMayaApproved(false);
                  }}
                  className="sr-only peer"
                  aria-label="Aktifkan Pesanan Grup"
                />
                <span className="relative w-11 h-6 bg-light-surface-container-highest peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-light-primary rounded-full peer peer-checked:bg-light-primary after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-light-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {isGroupOrder && (
              <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant">
                {/* Step 1: Organization Name & Pickup Time */}
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="group-org-name"
                    className="text-xs font-semibold text-light-on-surface"
                  >
                    Nama Organisasi
                  </label>
                  <input
                    id="group-org-name"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Contoh: HIMA Manajemen / BEM"
                    className="w-full px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-light-on-surface">
                      Jam Ambil
                    </span>
                    <span className="font-mono font-semibold text-light-primary tabular-nums">
                      Default 12.00 · Dipilih: {pickupTime}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {GROUP_PICKUP_TIME_OPTIONS.map((timeOpt) => (
                      <button
                        key={timeOpt}
                        type="button"
                        onClick={() => setPickupTime(timeOpt)}
                        className={`py-2 px-2 rounded-lg border font-mono text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                          pickupTime === timeOpt
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                        }`}
                      >
                        {timeOpt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Drink Minimum Progress */}
                <div className="flex flex-col gap-1.5 p-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-light-on-surface font-mono tabular-nums">
                      Minuman: {pricing.drinksCount} / {GROUP_ORDER_MIN_DRINKS}
                    </span>
                    {hasEnoughDrinks ? (
                      <span className="text-success font-semibold">
                        Memenuhi syarat
                      </span>
                    ) : (
                      <span className="text-light-error font-semibold tabular-nums">
                        Kurang {drinksMissing} minuman
                      </span>
                    )}
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        hasEnoughDrinks ? 'bg-success' : 'bg-light-primary'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          (pricing.drinksCount / GROUP_ORDER_MIN_DRINKS) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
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
                  : pricing.discount.appliedType === 'group'
                  ? 'Diskon Grup 10% Dipilih'
                  : pricing.discount.appliedType === 'member'
                  ? 'Member Kampus Dipilih'
                  : 'Tanpa Diskon'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {isGroupOrder && (
                <div
                  className={`flex items-center justify-between text-xs px-2.5 py-2 rounded-lg border ${
                    groupWon
                      ? 'bg-success-container border-success text-on-success-container font-semibold'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span>Pesanan Grup (10% minuman, min. 10)</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {pricing.discount.groupEligibleAmount > 0
                      ? `−${formatRupiah(pricing.discount.groupEligibleAmount)}`
                      : 'Rp 0'}
                  </span>
                </div>
              )}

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
                {isGroupOrder ? 'Tunai' : 'Cash / Tunai'}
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

          {/* Group Order Guards: Stock, Low Stock Warning, Margin Guard, 10:00 Cutoff */}
          {isGroupOrder && insufficientStockItems.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-light-error-container border border-light-error text-light-on-error-container text-xs font-semibold"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p>Stok tidak mencukupi untuk pesanan ini:</p>
                {insufficientStockItems.map((err) => (
                  <p key={err.name}>
                    • {err.name} (sisa {err.remainingStock}, butuh {err.qty})
                  </p>
                ))}
              </div>
            </div>
          )}

          {isGroupOrder && projectedLowStockItems.length > 0 && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-warning-container border border-warning text-on-warning-container text-xs font-semibold"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p>Peringatan: stok item akan turun di bawah 20%:</p>
                {projectedLowStockItems.map((warn) => (
                  <p key={warn.name}>
                    • {warn.name} (tersisa {warn.postRemaining}/{warn.dailyStock})
                  </p>
                ))}
              </div>
            </div>
          )}

          {needsBuMayaApproval && (
            <div
              role="alert"
              className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-light-error-container border border-light-error text-light-on-error-container"
            >
              <div className="flex items-start gap-2 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Margin pesanan setelah diskon{' '}
                  <span className="font-mono tabular-nums">
                    {formatPercent(pricing.blendedMarginPct)}
                  </span>{' '}
                  (di bawah batas minimal 40%).
                </span>
              </div>

              {isOwner ? (
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer bg-white/80 px-3 py-2 rounded-lg border border-light-error/40">
                  <input
                    type="checkbox"
                    checked={buMayaApproved}
                    onChange={(e) => setBuMayaApproved(e.target.checked)}
                    className="w-4 h-4 accent-light-primary cursor-pointer"
                  />
                  <span>Disetujui Bu Maya (Mode Owner)</span>
                </label>
              ) : buMayaApproved ? (
                <div className="flex items-center justify-between gap-2 text-xs font-semibold bg-success-container text-on-success-container px-3 py-2 rounded-lg border border-success">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Disetujui Bu Maya (PIN Terverifikasi)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBuMayaApproved(false);
                      setOwnerPinInput('');
                    }}
                    className="underline cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 bg-white/85 p-2.5 rounded-lg border border-light-error/40">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <KeyRound className="w-3.5 h-3.5 shrink-0" />
                    <span>Masukkan PIN Bu Maya untuk menyetujui:</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="PIN Owner"
                      value={ownerPinInput}
                      onChange={(e) => {
                        setOwnerPinInput(e.target.value.replace(/\D/g, ''));
                        setOwnerPinError(null);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-md bg-white border border-light-outline-variant font-mono text-xs text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOwnerPin}
                      className="px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary text-xs font-semibold hover:bg-light-primary-container cursor-pointer"
                    >
                      Verifikasi
                    </button>
                  </div>
                  {ownerPinError && (
                    <p className="text-[11px] font-bold text-light-error">
                      {ownerPinError}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {isGroupOrder && isAfterCutoff && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-xs font-semibold ${
                cutoffOverride
                  ? 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  : 'bg-warning-container border-warning text-on-warning-container'
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {cutoffOverride
                    ? 'Lewat batas pesan 10.00 (diizinkan tetap simpan)'
                    : 'Lewat batas pesan 10.00'}
                </span>
              </div>
              {!cutoffOverride && (
                <button
                  type="button"
                  onClick={handleCutoffOverride}
                  className="px-3 py-1.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tetap simpan
                </button>
              )}
            </div>
          )}

          {/* Primary CTA: Save Group Order or Normal Bayar */}
          {isGroupOrder ? (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={!isGroupReadyToSave}
                onClick={handleSaveGroupOrder}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-sm font-semibold transition-colors"
              >
                <Users className="w-4 h-4" />
                Simpan Pesanan Grup
              </button>
              {!isGroupReadyToSave && (
                <p className="text-xs text-center text-light-on-surface-variant font-medium">
                  {!hasEnoughDrinks
                    ? `Kurang ${drinksMissing} minuman lagi (minimal 10 minuman).`
                    : !hasOrgName
                    ? 'Isi nama organisasi terlebih dahulu.'
                    : insufficientStockItems.length > 0
                    ? 'Perbaiki item yang stoknya kurang.'
                    : !isMarginReady
                    ? 'Centang "Disetujui Bu Maya" terlebih dahulu.'
                    : isAfterCutoff && !cutoffOverride
                    ? 'Tap "Tetap simpan" karena sudah lewat jam 10.00.'
                    : 'Lengkapi pesanan terlebih dahulu.'}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={cart.length === 0 || insufficientStockItems.length > 0}
              onClick={() => setIsSummaryOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-sm font-semibold transition-colors"
            >
              <ReceiptText className="w-4 h-4" />
              Bayar · Cek Ringkasan
            </button>
          )}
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
                  {paymentMethod === 'qris'
                    ? 'Scan QRIS di bawah atau periksa ulang pesanan sebelum mencatat transaksi.'
                    : 'Periksa ulang pesanan sebelum mencatat transaksi.'}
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

            <div className="flex flex-col gap-3 max-h-[65vh] overflow-y-auto">
              {paymentMethod === 'qris' && (
                <DummyQrisCode
                  orderNumber={nextOrderNumber}
                  amount={pricing.netTotal}
                />
              )}
              {cart.map((line) => {
                const item = menuById.get(line.menuId);
                if (!item) return null;
                const variantText = formatItemVariantLabel(line);
                return (
                  <div
                    key={line.menuId}
                    className="flex justify-between gap-2 text-sm text-light-on-surface"
                  >
                    <div>
                      <div>
                        {line.qty}× {item.name}
                      </div>
                      {variantText && (
                        <div className="text-[11px] text-light-on-surface-variant">
                          Catatan: {variantText}
                        </div>
                      )}
                    </div>
                    <span className="font-mono tabular-nums shrink-0">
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
