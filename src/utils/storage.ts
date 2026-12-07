import { INITIAL_MENU } from '../data/initialMenu';
import { MenuItem, SaleRecord, StoredUserAccount } from '../types/pos';

export const STORAGE_KEYS = {
  MENU: 'kkp_pos_menu_v1',
  SALES: 'kkp_pos_sales_v1',
  SCREEN: 'kkp_pos_screen_v1',
  USERS: 'kkp_pos_users_v1',
} as const;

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
  if (!Array.isArray(value) || value.length !== INITIAL_MENU.length) {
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
      typeof (item as MenuItem).remainingStock === 'number'
  );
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
