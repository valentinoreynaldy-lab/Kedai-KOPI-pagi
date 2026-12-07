import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PackagePlus,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { MARGIN_MIN_THRESHOLD_PCT } from '../data/initialMenu';
import { MenuCategory, MenuItem, StoredUserAccount } from '../types/pos';
import {
  calculateItemMargin,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';

interface MenuMarginScreenProps {
  menu: MenuItem[];
  ownerPin: string;
  users: StoredUserAccount[];
  currentUserId: string;
  onUpdatePriceOrHpp: (
    menuId: string,
    field: 'price' | 'hpp',
    value: number
  ) => void;
  onRestockMenu: (menuId: string, addQty: number) => void;
  onUpdateDailyStock: (menuId: string, dailyStock: number) => void;
  onToggleMenuActive: (menuId: string) => void;
  onAddMenuItem: (newItem: Omit<MenuItem, 'id'>) => void;
  onUpdateOwnerPin: (newPin: string) => void;
  onDeleteUserAccount: (userId: string) => void;
  onResetMenuPricing: () => void;
}

export const MenuMarginScreen: React.FC<MenuMarginScreenProps> = ({
  menu,
  ownerPin,
  users,
  currentUserId,
  onUpdatePriceOrHpp,
  onRestockMenu,
  onUpdateDailyStock,
  onToggleMenuActive,
  onAddMenuItem,
  onUpdateOwnerPin,
  onDeleteUserAccount,
  onResetMenuPricing,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MenuCategory>('Minuman');
  const [newPrice, setNewPrice] = useState('18000');
  const [newHpp, setNewHpp] = useState('7000');
  const [newDailyStock, setNewDailyStock] = useState('25');
  const [newBestSeller, setNewBestSeller] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState(ownerPin);
  const [showPinValue, setShowPinValue] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSavedNotice, setPinSavedNotice] = useState(false);

  const [isAccountsModalOpen, setIsAccountsModalOpen] = useState(false);

  const enrichedMenu = menu.map((item) => {
    const margin = calculateItemMargin(item.price, item.hpp);
    return {
      ...item,
      ...margin,
    };
  });

  const bestSellerLowMarginItems = enrichedMenu.filter(
    (item) => item.isActive !== false && item.isBestSeller && item.isBelowThreshold
  );

  const parsedPrice = Number(newPrice) || 0;
  const parsedHpp = Number(newHpp) || 0;
  const parsedDailyStock = Math.max(1, Math.round(Number(newDailyStock) || 0));
  const previewMargin = calculateItemMargin(parsedPrice, parsedHpp);

  const handleCreateMenu = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setAddError('Nama menu minimal 2 karakter.');
      return;
    }
    if (parsedPrice < 1000) {
      setAddError('Harga jual minimal Rp 1.000.');
      return;
    }
    if (parsedHpp < 0) {
      setAddError('HPP tidak boleh negatif.');
      return;
    }
    if (parsedDailyStock < 1) {
      setAddError('Stok harian minimal 1 porsi.');
      return;
    }

    onAddMenuItem({
      name: trimmed,
      category: newCategory,
      price: parsedPrice,
      hpp: parsedHpp,
      dailyStock: parsedDailyStock,
      remainingStock: parsedDailyStock,
      isBestSeller: newBestSeller,
      isActive: true,
    });

    setNewName('');
    setNewCategory('Minuman');
    setNewPrice('18000');
    setNewHpp('7000');
    setNewDailyStock('25');
    setNewBestSeller(false);
    setAddError(null);
    setIsAddModalOpen(false);
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      setPinError('PIN harus terdiri dari 4 sampai 6 angka.');
      return;
    }
    onUpdateOwnerPin(cleaned);
    setPinError(null);
    setPinSavedNotice(true);
    window.setTimeout(() => {
      setPinSavedNotice(false);
      setIsPinModalOpen(false);
    }, 800);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title & Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-light-on-surface tracking-tight">
            Menu, Harga, Stok &amp; Margin
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Kelola katalog menu, restock cepat tanpa reset shift, PIN persetujuan Bu Maya, dan batas minimal margin {MARGIN_MIN_THRESHOLD_PCT}%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant text-xs font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5 text-light-primary" />
            Batas Minimal: {MARGIN_MIN_THRESHOLD_PCT}%
          </span>
          <button
            type="button"
            onClick={() => setIsAccountsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-light-primary" />
            Kelola Akun ({users.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setPinInput(ownerPin);
              setPinError(null);
              setPinSavedNotice(false);
              setIsPinModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-light-primary" />
            PIN Owner
          </button>
          <button
            type="button"
            onClick={onResetMenuPricing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-light-primary" />
            Reset Harga
          </button>
          <button
            type="button"
            onClick={() => {
              setAddError(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-primary text-light-on-primary text-xs font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Menu
          </button>
        </div>
      </div>

      {/* Best-seller but low margin warning on top */}
      {bestSellerLowMarginItems.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-4 p-4 rounded-xl bg-light-error-container text-light-on-error-container border border-light-error"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            <span className="text-base font-semibold">
              Peringatan: Menu Terlaris dengan Margin Rendah
            </span>
            <div className="text-sm space-y-0.5">
              {bestSellerLowMarginItems.map((item) => (
                <p key={item.id}>
                  <strong>{item.name}</strong> termasuk menu terlaris, tetapi margin keuntungannya hanya{' '}
                  <span className="font-mono font-bold tabular-nums">
                    {formatPercent(item.marginPct)}
                  </span>{' '}
                  ({formatRupiah(item.rupiahProfit)}/porsi) — di bawah batas minimal {MARGIN_MIN_THRESHOLD_PCT}% dari Bu Maya.
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-success-container text-on-success-container border border-success">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">
            Semua menu terlaris aktif saat ini memenuhi batas minimal margin {MARGIN_MIN_THRESHOLD_PCT}%.
          </span>
        </div>
      )}

      {/* Margin & Stock Management Table */}
      <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant">
                Menu
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant text-right">
                Harga
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant text-right">
                HPP
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant text-right">
                Profit (Rp)
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant text-right">
                Margin %
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant">
                Stok &amp; Restock Cepat
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {enrichedMenu.map((item) => {
              const isActive = item.isActive !== false;
              const isRedFlag = isActive && item.isBelowThreshold;
              const isLowStock =
                item.dailyStock > 0 && (item.remainingStock / item.dailyStock) * 100 < 20;

              return (
                <tr
                  key={item.id}
                  className={
                    !isActive
                      ? 'bg-light-surface-container-low/60 opacity-65'
                      : isRedFlag
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'hover:bg-light-surface-container-low transition-colors'
                  }
                >
                  <td className="px-4 py-3.5">
                    <div className="text-base font-semibold">{item.name}</div>
                    <div
                      className={`text-xs ${
                        isRedFlag
                          ? 'text-light-on-error-container/90'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {item.category}
                      {item.isBestSeller ? ' · Terlaris' : ''}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <input
                      type="number"
                      step={500}
                      min={1000}
                      aria-label={`Harga ${item.name}`}
                      value={item.price}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (!Number.isNaN(parsed) && parsed >= 0) {
                          onUpdatePriceOrHpp(item.id, 'price', parsed);
                        }
                      }}
                      className={`w-24 text-right font-mono text-sm tabular-nums font-semibold px-2 py-1 rounded-lg border focus:outline-none ${
                        isRedFlag
                          ? 'bg-white/90 border-light-error text-light-on-error-container'
                          : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface focus:border-light-primary'
                      }`}
                    />
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <input
                      type="number"
                      step={500}
                      min={0}
                      aria-label={`HPP ${item.name}`}
                      value={item.hpp}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (!Number.isNaN(parsed) && parsed >= 0) {
                          onUpdatePriceOrHpp(item.id, 'hpp', parsed);
                        }
                      }}
                      className={`w-24 text-right font-mono text-sm tabular-nums px-2 py-1 rounded-lg border focus:outline-none ${
                        isRedFlag
                          ? 'bg-white/90 border-light-error text-light-on-error-container'
                          : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant focus:border-light-primary'
                      }`}
                    />
                  </td>

                  <td className="px-4 py-3.5 text-right text-sm font-semibold font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(item.rupiahProfit)}
                  </td>

                  <td
                    className={`px-4 py-3.5 text-right text-sm font-semibold font-mono tabular-nums whitespace-nowrap ${
                      isRedFlag ? 'text-light-on-error-container' : 'text-success'
                    }`}
                  >
                    {formatPercent(item.marginPct)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums px-2 py-1 rounded-md border ${
                          isLowStock
                            ? 'bg-warning-container border-warning text-on-warning-container'
                            : 'bg-white/80 border-light-outline-variant text-light-on-surface'
                        }`}
                      >
                        Sisa {item.remainingStock}
                      </span>
                      <span className="text-xs opacity-80">/</span>
                      <input
                        type="number"
                        min={1}
                        aria-label={`Stok harian ${item.name}`}
                        value={item.dailyStock}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (!Number.isNaN(parsed) && parsed >= 1) {
                            onUpdateDailyStock(item.id, Math.round(parsed));
                          }
                        }}
                        className="w-16 text-right font-mono text-xs tabular-nums px-1.5 py-1 rounded-md border bg-white/90 border-light-outline-variant text-light-on-surface focus:outline-none focus:border-light-primary"
                        title="Target stok harian"
                      />
                      <button
                        type="button"
                        onClick={() => onRestockMenu(item.id, 5)}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-light-surface-container text-light-primary border border-light-outline-variant text-xs font-semibold hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer"
                        title="Tambah 5 porsi ke sisa stok"
                      >
                        <PackagePlus className="w-3 h-3" />
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestockMenu(item.id, 10)}
                        className="px-2 py-1 rounded-md bg-light-surface-container text-light-primary border border-light-outline-variant text-xs font-semibold hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer"
                        title="Tambah 10 porsi ke sisa stok"
                      >
                        +10
                      </button>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {!isActive ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-surface-container-highest text-light-on-surface-variant text-xs font-semibold">
                          Nonaktif
                        </span>
                      ) : isRedFlag ? (
                        <span
                          role="status"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-error text-light-on-error text-xs font-semibold"
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                          {item.isBestSeller ? 'Di Bawah 40% · Terlaris' : 'Di Bawah 40%'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
                          Aman
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleMenuActive(item.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-white/90 border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                            : 'bg-light-primary text-light-on-primary border-light-primary'
                        }`}
                      >
                        {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Menu Modal */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-menu-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <form
            onSubmit={handleCreateMenu}
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <div>
                <h2
                  id="add-menu-title"
                  className="font-headline text-xl font-semibold text-light-on-surface"
                >
                  Tambah Menu Baru
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Menu baru langsung tersedia di layar kasir.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-lg bg-light-error-container border border-light-error text-light-on-error-container text-xs font-semibold">
                {addError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-light-on-surface mb-1">
                  Nama Menu
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Es Kopi Susu Oat"
                  className="w-full px-3 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-light-on-surface mb-1">
                  Kategori
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Minuman', 'Makanan'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCategory(cat)}
                      className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        newCategory === cat
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-light-on-surface mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant font-mono text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-on-surface mb-1">
                    HPP (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={newHpp}
                    onChange={(e) => setNewHpp(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant font-mono text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-on-surface mb-1">
                    Stok Harian
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newDailyStock}
                    onChange={(e) => setNewDailyStock(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant font-mono text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-between ${
                  previewMargin.isBelowThreshold
                    ? 'bg-light-error-container border-light-error text-light-on-error-container'
                    : 'bg-success-container border-success text-on-success-container'
                }`}
              >
                <span>Estimasi Profit &amp; Margin</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(previewMargin.rupiahProfit)} ({formatPercent(previewMargin.marginPct)})
                </span>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-light-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={newBestSeller}
                  onChange={(e) => setNewBestSeller(e.target.checked)}
                  className="w-4 h-4 accent-light-primary cursor-pointer"
                />
                <span>Tandai sebagai menu terlaris (tampil di atas)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Simpan Menu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Owner PIN Configuration Modal */}
      {isPinModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-pin-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <form
            onSubmit={handleSavePin}
            className="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <div>
                <h2
                  id="owner-pin-title"
                  className="font-headline text-lg font-semibold text-light-on-surface"
                >
                  PIN Persetujuan Bu Maya
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Diminta ke kasir jika margin pesanan grup turun di bawah 40%.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setIsPinModalOpen(false)}
                className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pinError && (
              <div className="p-3 rounded-lg bg-light-error-container border border-light-error text-light-on-error-container text-xs font-semibold">
                {pinError}
              </div>
            )}

            {pinSavedNotice && (
              <div className="p-3 rounded-lg bg-success-container border border-success text-on-success-container text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                PIN Owner berhasil diperbarui.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-light-on-surface mb-1">
                PIN Baru (4–6 angka)
              </label>
              <div className="relative">
                <input
                  type={showPinValue ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-3 pr-10 py-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant font-mono text-base tracking-widest text-light-on-surface focus:outline-none focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPinValue((v) => !v)}
                  aria-label={showPinValue ? 'Sembunyikan PIN' : 'Lihat PIN'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  {showPinValue ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-light-on-surface-variant mt-1.5">
                PIN ini dipakai untuk persetujuan diskon margin rendah di kasir dan pendaftaran akun Owner baru.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setIsPinModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Simpan PIN
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account Management Modal (Owner) */}
      {isAccountsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="accounts-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <div>
                <h2
                  id="accounts-modal-title"
                  className="font-headline text-lg font-semibold text-light-on-surface"
                >
                  Kelola Akun Karyawan &amp; Owner
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Daftar akun yang tersimpan di perangkat ini.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setIsAccountsModalOpen(false)}
                className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="divide-y divide-light-outline-variant max-h-72 overflow-y-auto">
              {users.map((acc) => {
                const isSelf = acc.id === currentUserId;
                return (
                  <li
                    key={acc.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-light-on-surface truncate">
                          {acc.fullName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            acc.role === 'owner'
                              ? 'bg-light-surface-container text-light-primary'
                              : 'bg-light-surface-container-highest text-light-on-surface-variant'
                          }`}
                        >
                          {acc.role === 'owner' ? (
                            <ShieldCheck className="w-3 h-3" />
                          ) : (
                            <UserCheck className="w-3 h-3" />
                          )}
                          {acc.role === 'owner' ? 'Owner' : 'Kasir'}
                        </span>
                        {isSelf && (
                          <span className="text-[10px] font-semibold text-success">
                            (Aktif)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-light-on-surface-variant font-mono">
                        @{acc.username} · Dibuat{' '}
                        {new Date(acc.createdAt).toLocaleDateString('id-ID')}
                      </p>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => onDeleteUserAccount(acc.id)}
                        aria-label={`Hapus akun ${acc.fullName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-light-error/40 bg-light-error-container/50 text-light-error text-xs font-semibold hover:bg-light-error hover:text-light-on-error transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-end pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setIsAccountsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
