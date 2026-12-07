import React, { useMemo } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  PackageCheck,
  QrCode,
  Users,
} from 'lucide-react';
import { GroupPickupStatus, SaleRecord } from '../types/pos';
import { formatItemVariantLabel, formatRupiah } from '../utils/posCalculations';

interface PickupScreenProps {
  groupOrders: SaleRecord[];
  onCycleStatus: (orderId: string) => void;
  onGoToPos: () => void;
}

const STATUS_META: Record<
  GroupPickupStatus,
  {
    label: string;
    nextHint: string;
    buttonClass: string;
    cardBorderClass: string;
  }
> = {
  pending: {
    label: 'Belum disiapkan',
    nextHint: 'Tap jika sudah siap',
    buttonClass:
      'bg-warning-container text-on-warning-container border-warning hover:opacity-90',
    cardBorderClass: 'border-light-outline-variant',
  },
  ready: {
    label: 'Siap',
    nextHint: 'Tap jika sudah diambil',
    buttonClass:
      'bg-light-tertiary text-light-on-tertiary border-light-tertiary hover:opacity-90',
    cardBorderClass: 'border-light-tertiary',
  },
  picked_up: {
    label: 'Sudah diambil',
    nextHint: 'Selesai · Tap untuk ubah',
    buttonClass:
      'bg-success-container text-on-success-container border-success hover:opacity-90',
    cardBorderClass: 'border-success/60 opacity-85',
  },
};

function parsePickupMinutes(timeStr?: string): number {
  if (!timeStr) return 9999;
  const normalized = timeStr.replace('.', ':');
  const [hStr, mStr] = normalized.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9999;
  return h * 60 + m;
}

export const PickupScreen: React.FC<PickupScreenProps> = ({
  groupOrders,
  onCycleStatus,
  onGoToPos,
}) => {
  const sortedOrders = useMemo(() => {
    return [...groupOrders].sort((a, b) => {
      const timeDiff =
        parsePickupMinutes(a.pickupTime) - parsePickupMinutes(b.pickupTime);
      if (timeDiff !== 0) return timeDiff;
      return a.orderNumber.localeCompare(b.orderNumber);
    });
  }, [groupOrders]);

  const notPickedUpCount = useMemo(
    () =>
      groupOrders.filter((o) => (o.pickupStatus ?? 'pending') !== 'picked_up')
        .length,
    [groupOrders]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title & Status Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-light-on-surface tracking-tight">
            Pickup Pesanan Grup
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Pantau pesanan grup berdasarkan jam ambil tanpa mengganggu antrean kasir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container text-light-primary text-xs font-semibold tabular-nums">
            <Users className="w-3.5 h-3.5" />
            Belum Diambil: {notPickedUpCount}
          </span>
          <button
            type="button"
            onClick={onGoToPos}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary text-xs font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Buat Pesanan Grup
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Required Top Hint */}
      <div
        role="note"
        className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-warning-container border border-warning text-on-warning-container text-sm font-semibold"
      >
        <Clock className="w-5 h-5 shrink-0" />
        <span>Siapkan sebelum 11.30</span>
      </div>

      {/* Group Orders Grid */}
      {sortedOrders.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-10 text-center space-y-3">
          <PackageCheck className="w-9 h-9 text-light-primary mx-auto" />
          <h2 className="font-headline text-xl font-semibold text-light-on-surface">
            Belum ada pesanan grup hari ini
          </h2>
          <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
            Aktifkan toggle &ldquo;Pesanan Grup&rdquo; di layar Kasir &amp; Diskon untuk mencatat pesanan organisasi (min. 10 minuman).
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToPos}
              className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              Buka Kasir &amp; Diskon
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {sortedOrders.map((order) => {
            const status: GroupPickupStatus = order.pickupStatus ?? 'pending';
            const meta = STATUS_META[status];
            const totalUnits = order.items.reduce((sum, item) => sum + item.qty, 0);

            return (
              <article
                key={order.id}
                className={`h-full bg-light-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${meta.cardBorderClass}`}
              >
                <div className="flex flex-col gap-3">
                  {/* Top Row: Organization Name & Pickup Time */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                        Order #{order.orderNumber}
                      </span>
                      <h2 className="font-headline text-lg font-bold text-light-on-surface leading-snug break-words">
                        {order.organizationName || 'Organisasi'}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-primary font-mono text-sm font-bold shrink-0 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {order.pickupTime || '12.00'}
                    </span>
                  </div>

                  {/* Item List */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-light-on-surface-variant">
                      <span>Daftar Menu ({totalUnits} porsi)</span>
                      {order.discountAmount > 0 && (
                        <span className="text-success">{order.discountLabel}</span>
                      )}
                    </div>
                    <ul className="space-y-1.5 text-sm text-light-on-surface">
                      {order.items.map((item) => {
                        const variantText = formatItemVariantLabel(item);
                        return (
                          <li
                            key={item.menuId}
                            className="flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-medium">
                                <span className="font-mono font-bold tabular-nums">
                                  {item.qty}×
                                </span>{' '}
                                {item.name}
                              </span>
                              {variantText && (
                                <span className="block text-[11px] text-light-primary font-medium">
                                  {variantText}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-xs text-light-on-surface-variant tabular-nums shrink-0">
                              {formatRupiah(item.lineRevenueGross)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Footer: Total, Payment Method, Large Status Button */}
                <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-xs font-semibold text-light-on-surface">
                      {order.paymentMethod === 'qris' ? (
                        <>
                          <QrCode className="w-3.5 h-3.5 text-light-primary" />
                          QRIS
                        </>
                      ) : (
                        <>
                          <Banknote className="w-3.5 h-3.5 text-light-primary" />
                          Tunai
                        </>
                      )}
                    </span>

                    <div className="text-right">
                      <span className="text-[11px] text-light-on-surface-variant block">
                        Total Bayar
                      </span>
                      <span className="font-headline text-xl font-bold text-light-primary font-mono tabular-nums">
                        {formatRupiah(order.netTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCycleStatus(order.id)}
                    className={`w-full py-3.5 px-4 rounded-xl border-2 font-semibold text-sm flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${meta.buttonClass}`}
                  >
                    <span className="inline-flex items-center gap-2 text-base font-bold">
                      {status === 'picked_up' && (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      {meta.label}
                    </span>
                    <span className="text-[11px] opacity-85 font-normal">
                      {meta.nextHint}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
