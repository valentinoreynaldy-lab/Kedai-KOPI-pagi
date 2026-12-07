import { MenuItem } from '../types/pos';

export const MARGIN_MIN_THRESHOLD_PCT = 40;
export const QRIS_FEE_RATE = 0.007; // 0.7% fee borne by shop
export const MEMBER_DRINK_DISCOUNT_RATE = 0.1; // 10% off drinks only
export const PAKET_HEMAT_DISCOUNT_PER_PAIR = 3000; // -Rp 3.000 per 1 drink + 1 food pair
export const LOW_STOCK_THRESHOLD_PCT = 20; // Under 20%
export const GROUP_ORDER_MIN_DRINKS = 10; // Minimum 10 drinks for group order
export const GROUP_DRINK_DISCOUNT_RATE = 0.1; // 10% off drinks only for group order
export const GROUP_ORDER_CUTOFF_HOUR = 10; // Cutoff 10:00 same day
export const DEFAULT_GROUP_PICKUP_TIME = '12.00';
export const GROUP_PICKUP_TIME_OPTIONS = ['11.30', '12.00', '12.30', '13.00'] as const;

export const INITIAL_MENU: MenuItem[] = [
  {
    id: 'kopi-susu-gula-aren',
    name: 'Kopi Susu Gula Aren',
    category: 'Minuman',
    price: 18000,
    hpp: 7000,
    dailyStock: 60,
    remainingStock: 60,
    isBestSeller: true,
  },
  {
    id: 'americano',
    name: 'Americano',
    category: 'Minuman',
    price: 15000,
    hpp: 4000,
    dailyStock: 30,
    remainingStock: 30,
    isBestSeller: false,
  },
  {
    id: 'latte',
    name: 'Latte',
    category: 'Minuman',
    price: 22000,
    hpp: 9000,
    dailyStock: 30,
    remainingStock: 30,
    isBestSeller: false,
  },
  {
    id: 'teh-tarik',
    name: 'Teh Tarik',
    category: 'Minuman',
    price: 14000,
    hpp: 4500,
    dailyStock: 30,
    remainingStock: 30,
    isBestSeller: false,
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    category: 'Minuman',
    price: 24000,
    hpp: 12000,
    dailyStock: 20,
    remainingStock: 20,
    isBestSeller: false,
  },
  {
    id: 'coklat-panas-dingin',
    name: 'Coklat Panas atau Dingin',
    category: 'Minuman',
    price: 20000,
    hpp: 8500,
    dailyStock: 20,
    remainingStock: 20,
    isBestSeller: false,
  },
  {
    id: 'nasi-ayam-geprek',
    name: 'Nasi Ayam Geprek',
    category: 'Makanan',
    price: 20000,
    hpp: 13000,
    dailyStock: 30,
    remainingStock: 30,
    isBestSeller: true,
  },
  {
    id: 'roti-bakar-coklat-keju',
    name: 'Roti Bakar Coklat Keju',
    category: 'Makanan',
    price: 16000,
    hpp: 7500,
    dailyStock: 25,
    remainingStock: 25,
    isBestSeller: false,
  },
  {
    id: 'kentang-goreng',
    name: 'Kentang Goreng',
    category: 'Makanan',
    price: 15000,
    hpp: 6000,
    dailyStock: 25,
    remainingStock: 25,
    isBestSeller: false,
  },
  {
    id: 'mie-instan-telur',
    name: 'Mie Instan Telur',
    category: 'Makanan',
    price: 17000,
    hpp: 9500,
    dailyStock: 25,
    remainingStock: 25,
    isBestSeller: false,
  },
];
