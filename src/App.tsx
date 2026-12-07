import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Coffee,
  Calculator,
  LogOut,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Table2,
  UserCheck,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { EndOfDayReportScreen } from './components/EndOfDayReportScreen';
import { MenuMarginScreen } from './components/MenuMarginScreen';
import { PickupScreen } from './components/PickupScreen';
import { PosCashierScreen } from './components/PosCashierScreen';
import { INITIAL_MENU } from './data/initialMenu';
import {
  AuthUser,
  CartLine,
  DailyArchiveRecord,
  ExpenseCategory,
  ExpenseRecord,
  GroupOrderMeta,
  GroupPickupStatus,
  MenuItem,
  PaymentMethod,
  SaleItemSnapshot,
  SaleRecord,
  ShiftCashSettings,
  StoredUserAccount,
} from './types/pos';
import {
  calculateOrderPricing,
  computeEndOfDayStats,
} from './utils/posCalculations';
import {
  DEFAULT_OWNER_PIN,
  STORAGE_KEYS,
  isValidArchivesArray,
  isValidExpensesArray,
  isValidMenuArray,
  isValidPinString,
  isValidSalesArray,
  isValidShiftCashSettings,
  isValidStoredUsersArray,
  readStoredJson,
  writeStoredJson,
} from './utils/storage';

type ScreenKey = 'pos' | 'pickup' | 'report' | 'margin';

function isValidScreenKey(value: unknown): value is ScreenKey {
  return (
    value === 'pos' ||
    value === 'pickup' ||
    value === 'report' ||
    value === 'margin'
  );
}

const DEFAULT_SHIFT_CASH: ShiftCashSettings = {
  openingCash: 200000,
  countedCash: null,
};

export default function App() {
  const [users, setUsers] = useState<StoredUserAccount[]>(() =>
    readStoredJson<StoredUserAccount[]>(
      STORAGE_KEYS.USERS,
      [],
      isValidStoredUsersArray
    )
  );
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenKey>(() =>
    readStoredJson<ScreenKey>(STORAGE_KEYS.SCREEN, 'pos', isValidScreenKey)
  );
  const [menu, setMenu] = useState<MenuItem[]>(() =>
    readStoredJson<MenuItem[]>(STORAGE_KEYS.MENU, INITIAL_MENU, isValidMenuArray)
  );
  const [sales, setSales] = useState<SaleRecord[]>(() =>
    readStoredJson<SaleRecord[]>(STORAGE_KEYS.SALES, [], isValidSalesArray)
  );
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() =>
    readStoredJson<ExpenseRecord[]>(
      STORAGE_KEYS.EXPENSES,
      [],
      isValidExpensesArray
    )
  );
  const [shiftCash, setShiftCash] = useState<ShiftCashSettings>(() =>
    readStoredJson<ShiftCashSettings>(
      STORAGE_KEYS.SHIFT_CASH,
      DEFAULT_SHIFT_CASH,
      isValidShiftCashSettings
    )
  );
  const [archives, setArchives] = useState<DailyArchiveRecord[]>(() =>
    readStoredJson<DailyArchiveRecord[]>(
      STORAGE_KEYS.ARCHIVES,
      [],
      isValidArchivesArray
    )
  );
  const [ownerPin, setOwnerPin] = useState<string>(() =>
    readStoredJson<string>(
      STORAGE_KEYS.OWNER_PIN,
      DEFAULT_OWNER_PIN,
      isValidPinString
    )
  );
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.USERS, users);
  }, [users]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.SCREEN, activeScreen);
  }, [activeScreen]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.MENU, menu);
  }, [menu]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.SALES, sales);
  }, [sales]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.EXPENSES, expenses);
  }, [expenses]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.SHIFT_CASH, shiftCash);
  }, [shiftCash]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.ARCHIVES, archives);
  }, [archives]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.OWNER_PIN, ownerPin);
  }, [ownerPin]);

  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.MENU && event.newValue) {
        setMenu(
          readStoredJson<MenuItem[]>(
            STORAGE_KEYS.MENU,
            INITIAL_MENU,
            isValidMenuArray
          )
        );
      } else if (event.key === STORAGE_KEYS.SALES && event.newValue) {
        setSales(
          readStoredJson<SaleRecord[]>(
            STORAGE_KEYS.SALES,
            [],
            isValidSalesArray
          )
        );
      } else if (event.key === STORAGE_KEYS.USERS && event.newValue) {
        setUsers(
          readStoredJson<StoredUserAccount[]>(
            STORAGE_KEYS.USERS,
            [],
            isValidStoredUsersArray
          )
        );
      } else if (event.key === STORAGE_KEYS.EXPENSES && event.newValue) {
        setExpenses(
          readStoredJson<ExpenseRecord[]>(
            STORAGE_KEYS.EXPENSES,
            [],
            isValidExpensesArray
          )
        );
      } else if (event.key === STORAGE_KEYS.SHIFT_CASH && event.newValue) {
        setShiftCash(
          readStoredJson<ShiftCashSettings>(
            STORAGE_KEYS.SHIFT_CASH,
            DEFAULT_SHIFT_CASH,
            isValidShiftCashSettings
          )
        );
      } else if (event.key === STORAGE_KEYS.ARCHIVES && event.newValue) {
        setArchives(
          readStoredJson<DailyArchiveRecord[]>(
            STORAGE_KEYS.ARCHIVES,
            [],
            isValidArchivesArray
          )
        );
      } else if (event.key === STORAGE_KEYS.OWNER_PIN && event.newValue) {
        setOwnerPin(
          readStoredJson<string>(
            STORAGE_KEYS.OWNER_PIN,
            DEFAULT_OWNER_PIN,
            isValidPinString
          )
        );
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const createSaleFromCart = (
    currentMenu: MenuItem[],
    orderIndex: number,
    cart: CartLine[],
    isMember: boolean,
    paymentMethod: PaymentMethod,
    groupMeta?: GroupOrderMeta,
    cashier?: AuthUser | null
  ): { sale: SaleRecord; nextMenu: MenuItem[] } | null => {
    if (cart.length === 0) return null;

    const menuMap = new Map(currentMenu.map((m) => [m.id, m]));
    const validatedLines: CartLine[] = [];

    for (const line of cart) {
      const item = menuMap.get(line.menuId);
      if (!item || line.qty <= 0 || item.remainingStock < line.qty) {
        return null;
      }
      validatedLines.push(line);
    }

    const isGroupOrder = Boolean(groupMeta);
    const pricing = calculateOrderPricing(
      validatedLines,
      currentMenu,
      isMember,
      paymentMethod,
      isGroupOrder
    );

    const itemSnapshots: SaleItemSnapshot[] = validatedLines.map((line) => {
      const item = menuMap.get(line.menuId)!;
      return {
        menuId: item.id,
        name: item.name,
        category: item.category,
        qty: line.qty,
        unitPrice: item.price,
        unitHpp: item.hpp,
        lineRevenueGross: item.price * line.qty,
        lineHpp: item.hpp * line.qty,
        ...(line.temp ? { temp: line.temp } : {}),
        ...(line.sugar ? { sugar: line.sugar } : {}),
        ...(line.note?.trim() ? { note: line.note.trim() } : {}),
      };
    });

    const sale: SaleRecord = {
      id: `sale-${Date.now()}-${orderIndex}`,
      orderNumber: String(orderIndex).padStart(3, '0'),
      timestamp: new Date().toISOString(),
      items: itemSnapshots,
      isMember,
      paymentMethod,
      grossSubtotal: pricing.grossSubtotal,
      discountType: pricing.discount.appliedType,
      discountLabel: pricing.discount.appliedLabel,
      discountAmount: pricing.discount.appliedAmount,
      netTotal: pricing.netTotal,
      totalHpp: pricing.totalHpp,
      qrisFee: pricing.qrisFee,
      grossProfitAfterQris: pricing.projectedGrossProfit,
      cashierName: cashier?.fullName,
      cashierRole: cashier?.role,
      ...(groupMeta
        ? {
            isGroupOrder: true,
            organizationName: groupMeta.organizationName,
            pickupTime: groupMeta.pickupTime,
            pickupStatus: 'pending' as GroupPickupStatus,
            buMayaApproved: groupMeta.buMayaApproved,
          }
        : {}),
    };

    const qtySoldById = new Map(validatedLines.map((l) => [l.menuId, l.qty]));
    const nextMenu = currentMenu.map((item) => {
      const sold = qtySoldById.get(item.id) ?? 0;
      if (sold === 0) return item;
      return {
        ...item,
        remainingStock: Math.max(0, item.remainingStock - sold),
      };
    });

    return { sale, nextMenu };
  };

  const handleRecordSale = (
    cart: CartLine[],
    isMember: boolean,
    paymentMethod: PaymentMethod,
    groupMeta?: GroupOrderMeta
  ): SaleRecord | null => {
    const result = createSaleFromCart(
      menu,
      sales.length + 1,
      cart,
      isMember,
      paymentMethod,
      groupMeta,
      currentUser
    );
    if (!result) return null;
    setMenu(result.nextMenu);
    setSales((prev) => [result.sale, ...prev]);
    return result.sale;
  };

  const handleCycleGroupStatus = (orderId: string) => {
    setSales((prev) =>
      prev.map((sale) => {
        if (sale.id !== orderId || !sale.isGroupOrder) return sale;
        const current: GroupPickupStatus = sale.pickupStatus ?? 'pending';
        const next: GroupPickupStatus =
          current === 'pending'
            ? 'ready'
            : current === 'ready'
            ? 'picked_up'
            : 'pending';
        return { ...sale, pickupStatus: next };
      })
    );
  };

  const handleLoadSampleDay = () => {
    const sampleOrders: Array<{
      cart: CartLine[];
      isMember: boolean;
      paymentMethod: PaymentMethod;
    }> = [
      {
        cart: [
          { menuId: 'kopi-susu-gula-aren', qty: 12 },
          { menuId: 'nasi-ayam-geprek', qty: 10 },
        ],
        isMember: true,
        paymentMethod: 'qris',
      },
      {
        cart: [
          { menuId: 'kopi-susu-gula-aren', qty: 10 },
          { menuId: 'americano', qty: 6 },
        ],
        isMember: true,
        paymentMethod: 'qris',
      },
      {
        cart: [
          { menuId: 'nasi-ayam-geprek', qty: 16 },
          { menuId: 'teh-tarik', qty: 8 },
        ],
        isMember: false,
        paymentMethod: 'cash',
      },
      {
        cart: [
          { menuId: 'matcha-latte', qty: 17 },
          { menuId: 'roti-bakar-coklat-keju', qty: 6 },
        ],
        isMember: true,
        paymentMethod: 'qris',
      },
      {
        cart: [
          { menuId: 'latte', qty: 5 },
          { menuId: 'kentang-goreng', qty: 5 },
        ],
        isMember: false,
        paymentMethod: 'cash',
      },
    ];

    let workingMenu = INITIAL_MENU.map((m) => ({ ...m }));
    const generatedSales: SaleRecord[] = [];

    sampleOrders.forEach((order, idx) => {
      const res = createSaleFromCart(
        workingMenu,
        idx + 1,
        order.cart,
        order.isMember,
        order.paymentMethod,
        undefined,
        currentUser
      );
      if (res) {
        workingMenu = res.nextMenu;
        generatedSales.unshift(res.sale);
      }
    });

    setMenu(workingMenu);
    setSales(generatedSales);
  };

  const isOwner = currentUser?.role === 'owner';

  const handleUpdatePriceOrHpp = (
    menuId: string,
    field: 'price' | 'hpp',
    value: number
  ) => {
    if (!isOwner) return;
    setMenu((prev) =>
      prev.map((item) =>
        item.id === menuId ? { ...item, [field]: value } : item
      )
    );
  };

  const handleRestockMenu = (menuId: string, addQty: number) => {
    if (!isOwner || addQty <= 0) return;
    setMenu((prev) =>
      prev.map((item) =>
        item.id === menuId
          ? { ...item, remainingStock: item.remainingStock + addQty }
          : item
      )
    );
  };

  const handleUpdateDailyStock = (menuId: string, dailyStock: number) => {
    if (!isOwner || dailyStock < 1) return;
    setMenu((prev) =>
      prev.map((item) =>
        item.id === menuId ? { ...item, dailyStock } : item
      )
    );
  };

  const handleToggleMenuActive = (menuId: string) => {
    if (!isOwner) return;
    setMenu((prev) =>
      prev.map((item) =>
        item.id === menuId
          ? { ...item, isActive: item.isActive === false }
          : item
      )
    );
  };

  const handleAddMenuItem = (newItem: Omit<MenuItem, 'id'>) => {
    if (!isOwner) return;
    const baseSlug = newItem.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `${baseSlug || 'menu'}-${Date.now().toString(36)}`;
    setMenu((prev) => [...prev, { ...newItem, id }]);
  };

  const handleUpdateOwnerPin = (newPin: string) => {
    if (!isOwner || !isValidPinString(newPin)) return;
    setOwnerPin(newPin);
  };

  const handleDeleteUserAccount = (userId: string) => {
    if (!isOwner || !currentUser || userId === currentUser.id) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const handleResetMenuPricing = () => {
    if (!isOwner) return;
    const initialMap = new Map(INITIAL_MENU.map((m) => [m.id, m]));
    setMenu((prev) =>
      prev.map((item) => {
        const base = initialMap.get(item.id);
        if (!base) return item;
        return { ...item, price: base.price, hpp: base.hpp };
      })
    );
  };

  const handleVoidSale = (saleId: string, reason: string) => {
    if (!isOwner || !currentUser) return;
    const target = sales.find((s) => s.id === saleId);
    if (!target || target.isVoided) return;

    const qtyByMenuId = new Map<string, number>();
    for (const line of target.items) {
      qtyByMenuId.set(line.menuId, (qtyByMenuId.get(line.menuId) ?? 0) + line.qty);
    }

    setMenu((prev) =>
      prev.map((item) => {
        const restoreQty = qtyByMenuId.get(item.id) ?? 0;
        if (restoreQty === 0) return item;
        return {
          ...item,
          remainingStock: item.remainingStock + restoreQty,
        };
      })
    );

    setSales((prev) =>
      prev.map((sale) =>
        sale.id === saleId
          ? {
              ...sale,
              isVoided: true,
              voidedAt: new Date().toISOString(),
              voidedBy: currentUser.fullName,
              voidReason: reason,
            }
          : sale
      )
    );
  };

  const handleAddExpense = (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    paidFromCashDrawer: boolean;
  }) => {
    if (!isOwner || !currentUser) return;
    const nextExpense: ExpenseRecord = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      title: input.title,
      category: input.category,
      amount: input.amount,
      paidFromCashDrawer: input.paidFromCashDrawer,
      recordedBy: currentUser.fullName,
    };
    setExpenses((prev) => [nextExpense, ...prev]);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (!isOwner) return;
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  };

  const handleUpdateShiftCash = (next: ShiftCashSettings) => {
    setShiftCash((prev) => ({
      openingCash: isOwner ? next.openingCash : prev.openingCash,
      countedCash: next.countedCash,
    }));
  };

  const handleCloseDayAndArchive = () => {
    if (!isOwner || !currentUser) return;
    const stats = computeEndOfDayStats(sales, menu, expenses);
    const expectedCash =
      shiftCash.openingCash + stats.totalCashSales - stats.cashDrawerExpenses;
    const cashVariance =
      shiftCash.countedCash !== null
        ? shiftCash.countedCash - expectedCash
        : null;

    const now = new Date();
    const archive: DailyArchiveRecord = {
      id: `arch-${Date.now()}`,
      dateLabel: now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      closedAt: now.toISOString(),
      closedBy: currentUser.fullName,
      totalTransactions: stats.totalTransactions,
      voidedTransactions: stats.voidedTransactions,
      totalUnitsSold: stats.totalUnitsSold,
      omzet: stats.omzet,
      totalHpp: stats.totalHpp,
      totalDiscounts: stats.totalDiscounts,
      totalCashSales: stats.totalCashSales,
      totalQrisSales: stats.totalQrisSales,
      totalQrisFee: stats.totalQrisFee,
      grossProfitAfterQris: stats.grossProfitAfterQris,
      totalExpenses: stats.totalExpenses,
      netOperatingProfit: stats.netOperatingProfit,
      openingCash: shiftCash.openingCash,
      expectedCashInDrawer: expectedCash,
      countedCash: shiftCash.countedCash,
      cashVariance,
      groupOrderCount: stats.groupOrderCount,
      groupOrderRevenue: stats.groupOrderRevenue,
      bestSellerNames: stats.bestSellingMenus.map((m) => `${m.name} (${m.unitsSold})`),
    };

    setArchives((prev) => [archive, ...prev]);
    setSales([]);
    setExpenses([]);
    setShiftCash((prev) => ({ ...prev, countedCash: null }));
    setMenu((prev) =>
      prev.map((item) => ({ ...item, remainingStock: item.dailyStock }))
    );
  };

  const handleDeleteArchive = (archiveId: string) => {
    if (!isOwner) return;
    setArchives((prev) => prev.filter((a) => a.id !== archiveId));
  };

  const handleResetShift = () => {
    if (!isOwner) return;
    setMenu((prev) =>
      prev.map((item) => ({ ...item, remainingStock: item.dailyStock }))
    );
    setSales([]);
    setExpenses([]);
    setShiftCash((prev) => ({ ...prev, countedCash: null }));
    setIsResetModalOpen(false);
  };

  const handleRegisterSuccess = (
    account: StoredUserAccount,
    sessionUser: AuthUser
  ) => {
    setUsers((prev) => [...prev, account]);
    setCurrentUser(sessionUser);
    setActiveScreen('pos');
  };

  const handleLoginSuccess = (sessionUser: AuthUser) => {
    setCurrentUser(sessionUser);
    if (sessionUser.role === 'kasir' && activeScreen === 'margin') {
      setActiveScreen('pos');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsResetModalOpen(false);
  };

  const groupOrders = useMemo(
    () => sales.filter((s) => s.isGroupOrder && !s.isVoided),
    [sales]
  );

  const pendingPickupCount = useMemo(
    () =>
      groupOrders.filter((o) => (o.pickupStatus ?? 'pending') !== 'picked_up')
        .length,
    [groupOrders]
  );

  const allNavItems: Array<{
    key: ScreenKey;
    label: string;
    icon: typeof Calculator;
    badge?: number;
    ownerOnly?: boolean;
  }> = [
    { key: 'pos', label: 'Kasir & Diskon', icon: Calculator },
    {
      key: 'pickup',
      label: 'Pickup',
      icon: PackageCheck,
      badge: pendingPickupCount,
    },
    { key: 'report', label: 'Laporan Harian', icon: BarChart3 },
    {
      key: 'margin',
      label: 'Menu & Margin',
      icon: Table2,
      ownerOnly: true,
    },
  ];

  const navItems = allNavItems.filter(
    (item) => !item.ownerOnly || isOwner
  );

  const effectiveScreen: ScreenKey =
    !isOwner && activeScreen === 'margin' ? 'pos' : activeScreen;

  const nextOrderNumber = String(sales.length + 1).padStart(3, '0');

  if (!currentUser) {
    return (
      <AuthScreen
        users={users}
        ownerPin={ownerPin}
        onRegisterSuccess={handleRegisterSuccess}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Shared App Shell Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* Brand Lockup */}
            <button
              type="button"
              onClick={() => setActiveScreen('pos')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-primary text-light-on-primary shrink-0">
                <Coffee className="w-5 h-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-base font-semibold text-light-on-surface leading-tight whitespace-nowrap">
                  Kedai Kopi Pagi
                </span>
                <span className="text-xs text-light-on-surface-variant leading-tight whitespace-nowrap">
                  POS &amp; Margin · PIB College
                </span>
              </span>
            </button>

            {/* Primary Navigation */}
            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-1"
            >
              {navItems.map((nav) => {
                const active = effectiveScreen === nav.key;
                const Icon = nav.icon;
                return (
                  <button
                    key={nav.key}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveScreen(nav.key)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-light-surface-container text-light-primary'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{nav.label}</span>
                    {nav.badge !== undefined && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full font-mono text-xs font-bold tabular-nums ${
                          nav.badge > 0
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface-container-highest text-light-on-surface-variant'
                        }`}
                      >
                        {nav.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Actions: Active User Badge, Reset Shift (Owner), Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-xs font-semibold text-light-on-surface">
              {isOwner ? (
                <ShieldCheck className="w-3.5 h-3.5 text-light-primary shrink-0" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-light-primary shrink-0" />
              )}
              <span className="max-w-[120px] truncate">
                {currentUser.fullName}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-light-surface-container text-light-primary text-[10px] font-bold">
                {isOwner ? 'Owner' : 'Kasir'}
              </span>
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => setIsResetModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-light-primary" />
                <span className="hidden sm:inline">Reset Shift</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-error-container hover:text-light-on-error-container hover:border-light-error text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="md:hidden border-t border-light-outline-variant px-3 py-2 flex items-center gap-1.5 overflow-x-auto bg-light-surface-container-lowest">
          {navItems.map((nav) => {
            const active = effectiveScreen === nav.key;
            const Icon = nav.icon;
            return (
              <button
                key={nav.key}
                type="button"
                onClick={() => setActiveScreen(nav.key)}
                className={`flex-1 min-h-[38px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-light-surface-container text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{nav.label}</span>
                {nav.badge !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[11px] font-bold tabular-nums ${
                      nav.badge > 0
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-highest text-light-on-surface-variant'
                    }`}
                  >
                    {nav.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6">
        {effectiveScreen === 'pos' && (
          <PosCashierScreen
            menu={menu}
            nextOrderNumber={nextOrderNumber}
            isOwner={isOwner}
            ownerPin={ownerPin}
            onRecordSale={handleRecordSale}
          />
        )}
        {effectiveScreen === 'pickup' && (
          <PickupScreen
            groupOrders={groupOrders}
            onCycleStatus={handleCycleGroupStatus}
            onGoToPos={() => setActiveScreen('pos')}
          />
        )}
        {effectiveScreen === 'report' && (
          <EndOfDayReportScreen
            sales={sales}
            menu={menu}
            expenses={expenses}
            shiftCash={shiftCash}
            archives={archives}
            isOwner={isOwner}
            onGoToPos={() => setActiveScreen('pos')}
            onLoadSampleDay={handleLoadSampleDay}
            onVoidSale={handleVoidSale}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onUpdateShiftCash={handleUpdateShiftCash}
            onCloseDayAndArchive={handleCloseDayAndArchive}
            onDeleteArchive={handleDeleteArchive}
          />
        )}
        {effectiveScreen === 'margin' && isOwner && (
          <MenuMarginScreen
            menu={menu}
            ownerPin={ownerPin}
            users={users}
            currentUserId={currentUser.id}
            onUpdatePriceOrHpp={handleUpdatePriceOrHpp}
            onRestockMenu={handleRestockMenu}
            onUpdateDailyStock={handleUpdateDailyStock}
            onToggleMenuActive={handleToggleMenuActive}
            onAddMenuItem={handleAddMenuItem}
            onUpdateOwnerPin={handleUpdateOwnerPin}
            onDeleteUserAccount={handleDeleteUserAccount}
            onResetMenuPricing={handleResetMenuPricing}
          />
        )}
      </main>

      {/* Reset Shift Confirmation Modal */}
      {isResetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-shift-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h2
                id="reset-shift-title"
                className="font-headline text-lg font-semibold text-light-on-surface"
              >
                Reset Data Shift Hari Ini?
              </h2>
              <p className="text-sm text-light-on-surface-variant">
                Transaksi dan pengeluaran shift ini akan dihapus tanpa disimpan ke arsip, dan stok seluruh menu dikembalikan ke stok harian.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-light-on-surface bg-light-surface-container-lowest border border-light-outline-variant rounded-lg hover:bg-light-surface-container-low cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleResetShift}
                className="px-4 py-2 text-sm font-semibold text-light-on-error bg-light-error rounded-lg hover:opacity-90 cursor-pointer"
              >
                Ya, Reset Shift
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
