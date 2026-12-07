import React, { useMemo } from 'react';
import { QrCode } from 'lucide-react';
import { formatRupiah } from '../utils/posCalculations';

interface DummyQrisCodeProps {
  orderNumber: string;
  amount: number;
}

const GRID_SIZE = 25;

function isFinderCell(row: number, col: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= GRID_SIZE - 7;
  const inBottomLeft = row >= GRID_SIZE - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isFinderFilled(row: number, col: number): boolean {
  const localR = row < 7 ? row : row - (GRID_SIZE - 7);
  const localC = col < 7 ? col : col - (GRID_SIZE - 7);
  if (
    localR === 0 ||
    localR === 6 ||
    localC === 0 ||
    localC === 6
  ) {
    return true;
  }
  if (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4) {
    return true;
  }
  return false;
}

function isSeparatorCell(row: number, col: number): boolean {
  const topLeftSep =
    (row === 7 && col <= 7) || (col === 7 && row <= 7);
  const topRightSep =
    (row === 7 && col >= GRID_SIZE - 8) ||
    (col === GRID_SIZE - 8 && row <= 7);
  const bottomLeftSep =
    (row === GRID_SIZE - 8 && col <= 7) ||
    (col === 7 && row >= GRID_SIZE - 8);
  return topLeftSep || topRightSep || bottomLeftSep;
}

function isAlignmentArea(row: number, col: number): boolean {
  return row >= 16 && row <= 20 && col >= 16 && col <= 20;
}

function isAlignmentFilled(row: number, col: number): boolean {
  return (
    row === 16 ||
    row === 20 ||
    col === 16 ||
    col === 20 ||
    (row === 18 && col === 18)
  );
}

export const DummyQrisCode: React.FC<DummyQrisCodeProps> = ({
  orderNumber,
  amount,
}) => {
  const matrix = useMemo(() => {
    let seed = 2166136261;
    const seedInput = `${orderNumber}-${amount}`;
    for (let i = 0; i < seedInput.length; i += 1) {
      seed ^= seedInput.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const cells: boolean[][] = [];
    for (let r = 0; r < GRID_SIZE; r += 1) {
      const rowCells: boolean[] = [];
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (isFinderCell(r, c)) {
          rowCells.push(isFinderFilled(r, c));
        } else if (isSeparatorCell(r, c)) {
          rowCells.push(false);
        } else if (isAlignmentArea(r, c)) {
          rowCells.push(isAlignmentFilled(r, c));
        } else if (r === 6 || c === 6) {
          rowCells.push((r + c) % 2 === 0);
        } else {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          rowCells.push((seed & 1) === 1);
        }
      }
      cells.push(rowCells);
    }
    return cells;
  }, [orderNumber, amount]);

  return (
    <div className="flex flex-col items-center gap-2.5 p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-light-primary">
          <QrCode className="w-4 h-4 shrink-0" />
          QRIS · Kedai Kopi Pagi
        </span>
        <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-mono text-[10px] font-semibold">
          Dummy Scan
        </span>
      </div>

      <div className="p-3 bg-white rounded-xl border border-light-outline-variant shadow-xs">
        <svg
          viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
          className="w-44 h-44 block"
          role="img"
          aria-label={`Kode QRIS dummy untuk transaksi ${orderNumber} senilai ${formatRupiah(amount)}`}
        >
          <rect width={GRID_SIZE} height={GRID_SIZE} fill="#FFFFFF" />
          {matrix.map((row, r) =>
            row.map((filled, c) =>
              filled ? (
                <rect
                  key={`${r}-${c}`}
                  x={c}
                  y={r}
                  width={1}
                  height={1}
                  fill="#241916"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      <div className="text-center space-y-0.5">
        <p className="font-mono text-base font-bold text-light-primary tabular-nums">
          {formatRupiah(amount)}
        </p>
        <p className="text-[11px] text-light-on-surface-variant font-mono">
          NMID: ID1026008192045 · TRX-{orderNumber}
        </p>
        <p className="text-xs text-light-on-surface-variant pt-0.5">
          Tunjukkan QR ini ke pelanggan untuk di-scan, lalu tekan{' '}
          <strong className="text-light-on-surface">Catat Transaksi</strong>.
        </p>
      </div>
    </div>
  );
};
