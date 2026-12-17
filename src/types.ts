export type EquipmentCategory = 'Tenda' | 'Tas' | 'Perlengkapan';
export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS';
export type CollateralType = 'e-KTP' | 'SIM' | 'Kartu Pelajar / Mahasiswa' | 'STNK' | 'Lainnya';
export type OrderStatus = 'Aktif' | 'Selesai';
export type AppTab = 'katalog' | 'cuaca' | 'transaksi' | 'rekap' | 'admin';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  price: number;
  stock: number;
  image: string;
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
  bookingCode: string;
  createdAt: string;
  customerName: string;
  customerWa: string;
  startDate: string;
  endDate: string;
  pickupTime?: string;
  days: number;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  paymentMethod: PaymentMethod;
  bankSummary: string;
  collateralType: CollateralType;
  collateralOwnerName?: string;
  collateralPhoto: string;
  hasCollateralPhoto: boolean;
  status: OrderStatus;
  lastWaReminder: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  wa: string;
  collateralType: CollateralType;
  totalRentals: number;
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
  quickPickupTimes?: string[];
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
  bmkgAdm4: string;
  level: 'Pemula' | 'Menengah' | 'Mahir';
  basecamp: string;
}

export interface MountainForecastDay {
  date: string;
  code: number;
  min: number;
  max: number;
  rainProb: number;
  desc?: string;
}

export interface MountainWeather {
  temp: number;
  humidity: number;
  wind: number;
  windDir?: string;
  code: number;
  weatherDesc?: string;
  bmkgLocation?: string;
  precipMm?: number;
  rainProb: number;
  tempMin: number;
  tempMax: number;
  source?: 'BMKG' | 'Estimasi';
  offline?: boolean;
  forecast: MountainForecastDay[];
}

export interface DueStatus {
  code: 'done' | 'overdue' | 'today' | 'tomorrow' | 'active';
  label: string;
  urgent: boolean;
  daysLate: number;
}
