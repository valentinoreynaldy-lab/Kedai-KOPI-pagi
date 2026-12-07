import { INITIAL_MENU } from '../data/initialMenu';
import {
  DailyArchiveRecord,
  ExpenseRecord,
  MenuItem,
  SaleRecord,
  ShiftCashSettings,
  StoredUserAccount,
} from '../types/pos';

export const STORAGE_KEYS = {
  MENU: 'kkp_pos_menu_v1',
  SALES: 'kkp_pos_sales_v1',
  SCREEN: 'kkp_pos_screen_v1',
  USERS: 'kkp_pos_users_v1',
  EXPENSES: 'kkp_pos_expenses_v1',
  SHIFT_CASH: 'kkp_pos_shift_cash_v1',
  ARCHIVES: 'kkp_pos_archives_v1',
  OWNER_PIN: 'kkp_pos_owner_pin_v1',
} as const;

export const DEFAULT_OWNER_PIN = '1234';

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__kkp_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function readStoredJson<T>(
  key: string,
  fallback: T,
  validator?: (value: unknown) => value is T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeStoredJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isValidMenuArray(value: unknown): value is MenuItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    return false;
  }
  return value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as MenuItem).id === 'string' &&
      typeof (item as MenuItem).name === 'string' &&
      typeof (item as MenuItem).price === 'number' &&
      typeof (item as MenuItem).hpp === 'number' &&
      typeof (item as MenuItem).dailyStock === 'number' &&
      typeof (item as MenuItem).remainingStock === 'number'
  );
}

export function ensureInitialMenuFallback(items: MenuItem[]): MenuItem[] {
  return items.length > 0 ? items : INITIAL_MENU;
}

export function isValidSalesArray(value: unknown): value is SaleRecord[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (sale) =>
      typeof sale === 'object' &&
      sale !== null &&
      typeof (sale as SaleRecord).id === 'string' &&
      typeof (sale as SaleRecord).netTotal === 'number' &&
      Array.isArray((sale as SaleRecord).items)
  );
}

export function isValidStoredUsersArray(
  value: unknown
): value is StoredUserAccount[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (u) =>
      typeof u === 'object' &&
      u !== null &&
      typeof (u as StoredUserAccount).id === 'string' &&
      typeof (u as StoredUserAccount).fullName === 'string' &&
      typeof (u as StoredUserAccount).username === 'string' &&
      ((u as StoredUserAccount).role === 'kasir' ||
        (u as StoredUserAccount).role === 'owner') &&
      typeof (u as StoredUserAccount).salt === 'string' &&
      typeof (u as StoredUserAccount).passwordHash === 'string'
  );
}

export function isValidExpensesArray(value: unknown): value is ExpenseRecord[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      typeof (e as ExpenseRecord).id === 'string' &&
      typeof (e as ExpenseRecord).title === 'string' &&
      typeof (e as ExpenseRecord).amount === 'number'
  );
}

export function isValidShiftCashSettings(
  value: unknown
): value is ShiftCashSettings {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as ShiftCashSettings;
  return (
    typeof candidate.openingCash === 'number' &&
    (candidate.countedCash === null || typeof candidate.countedCash === 'number')
  );
}

export function isValidArchivesArray(
  value: unknown
): value is DailyArchiveRecord[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (a) =>
      typeof a === 'object' &&
      a !== null &&
      typeof (a as DailyArchiveRecord).id === 'string' &&
      typeof (a as DailyArchiveRecord).omzet === 'number'
  );
}

export function isValidPinString(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4,6}$/.test(value);
}
