import type { Timestamp } from 'firebase/firestore';

export type EquipmentCategory = 'Tenda' | 'Tas' | 'Perlengkapan';
export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS';
export type CollateralType = 'e-KTP' | 'SIM' | 'Kartu Pelajar / Mahasiswa' | 'STNK' | 'Lainnya';
export type OrderStatus = 'Aktif' | 'Selesai';
export type AppTab = 'katalog' | 'cuaca' | 'pesanan' | 'transaksi' | 'rekap' | 'admin';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  price: number;
  stock: number;
  image: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  isDefaultSeed?: boolean;
}

export interface OrderItem {
  itemId: string;
  name: string;
  category: EquipmentCategory;
  price: number;
  qty: number;
}

export interface RentalOrder {
  id: string;
  ownerId: string;
  bookingCode: string;
  customerName: string;
  customerWa: string;
  startDate: string;
  endDate: string;
  days: number;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  paymentMethod: PaymentMethod;
  bankSummary: string;
  collateralType: CollateralType;
  hasCollateralPhoto: boolean;
  status: OrderStatus;
  lastWaReminder: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomerRecord {
  id: string;
  name: string;
  wa: string;
  collateralType: CollateralType;
  totalRentals: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface StoreSettings {
  discountEnabled: boolean;
  discountPercent: number;
  discountMinDays: number;
  discountMinSubtotal: number;
  banks: BankAccount[];
  qrisPayload: string;
  customLogo: string;
  updatedAt?: Timestamp | null;
}

export interface CartEntry {
  itemId: string;
  qty: number;
}

export interface MountainInfo {
  id: string;
  name: string;
  elev: number;
  regency: string;
  lat: number;
  lon: number;
  level: 'Pemula' | 'Menengah' | 'Mahir';
  basecamp: string;
}

export interface MountainForecastDay {
  date: string;
  code: number;
  min: number;
  max: number;
  rainProb: number;
}

export interface MountainWeather {
  temp: number;
  humidity: number;
  wind: number;
  code: number;
  rainProb: number;
  tempMin: number;
  tempMax: number;
  offline?: boolean;
  forecast: MountainForecastDay[];
}

export interface DueStatus {
  code: 'done' | 'overdue' | 'today' | 'tomorrow' | 'active';
  label: string;
  urgent: boolean;
  daysLate: number;
}
