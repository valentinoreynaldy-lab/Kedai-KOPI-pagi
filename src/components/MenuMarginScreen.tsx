import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { MARGIN_MIN_THRESHOLD_PCT } from '../data/initialMenu';
import { MenuItem } from '../types/pos';
import {
  calculateItemMargin,
  formatPercent,
  formatRupiah,
} from '../utils/posCalculations';

interface MenuMarginScreenProps {
  menu: MenuItem[];
  onUpdatePriceOrHpp: (
    menuId: string,
    field: 'price' | 'hpp',
    value: number
  ) => void;
  onResetMenuPricing: () => void;
}

export const MenuMarginScreen: React.FC<MenuMarginScreenProps> = ({
  menu,
  onUpdatePriceOrHpp,
  onResetMenuPricing,
}) => {
  const enrichedMenu = menu.map((item) => {
    const margin = calculateItemMargin(item.price, item.hpp);
    return {
      ...item,
      ...margin,
    };
  });

  const bestSellerLowMarginItems = enrichedMenu.filter(
    (item) => item.isBestSeller && item.isBelowThreshold
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title & Bu Maya Threshold Badge */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-light-on-surface tracking-tight">
            Menu, Harga, HPP &amp; Margin
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Evaluasi keuntungan per porsi terhadap batas minimal margin {MARGIN_MIN_THRESHOLD_PCT}% dari Bu Maya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant text-xs font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5 text-light-primary" />
            Batas Minimal Bu Maya: {MARGIN_MIN_THRESHOLD_PCT}%
          </span>
          <button
            type="button"
            onClick={onResetMenuPricing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-xs font-semibold hover:bg-light-surface-container-low cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-light-primary" />
            Reset Harga Awal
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
              Peringatan: Menu Terlaris dengan Margin Rendah (Best-Seller but Low Margin)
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
            Semua menu terlaris saat ini memenuhi batas minimal margin {MARGIN_MIN_THRESHOLD_PCT}%.
          </span>
        </div>
      )}

      {/* Margin Table */}
      <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant">
                Menu
              </th>
              <th scope="col" className="px-4 py-3.5 text-xs font-semibold text-light-on-surface-variant">
                Jenis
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
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {enrichedMenu.map((item) => {
              const isRedFlag = item.isBelowThreshold;

              return (
                <tr
                  key={item.id}
                  className={
                    isRedFlag
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'hover:bg-light-surface-container-low transition-colors'
                  }
                >
                  <td className="px-4 py-3.5 text-base font-semibold">
                    {item.name}
                  </td>

                  <td
                    className={`px-4 py-3.5 text-sm ${
                      isRedFlag
                        ? 'text-light-on-error-container'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {item.category}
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
                      className={`w-28 text-right font-mono text-sm tabular-nums font-semibold px-2.5 py-1 rounded-lg border focus:outline-none ${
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
                      className={`w-28 text-right font-mono text-sm tabular-nums px-2.5 py-1 rounded-lg border focus:outline-none ${
                        isRedFlag
                          ? 'bg-white/90 border-light-error text-light-on-error-container'
                          : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant focus:border-light-primary'
                      }`}
                    />
                  </td>

                  <td className="px-4 py-3.5 text-right text-sm font-semibold font-mono tabular-nums">
                    {formatRupiah(item.rupiahProfit)}
                  </td>

                  <td
                    className={`px-4 py-3.5 text-right text-sm font-semibold font-mono tabular-nums ${
                      isRedFlag ? 'text-light-on-error-container' : 'text-success'
                    }`}
                  >
                    {formatPercent(item.marginPct)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {isRedFlag ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-error text-light-on-error text-xs font-semibold"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        {item.isBestSeller
                          ? 'Di Bawah 40% · Terlaris'
                          : 'Di Bawah 40%'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
                        {item.isBestSeller ? 'Terlaris · Aman' : 'Aman'}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
