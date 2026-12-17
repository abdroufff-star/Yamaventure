import type {
  CollateralType,
  CustomerRecord,
  EquipmentCategory,
  EquipmentItem,
  MountainInfo,
  RentalOrder,
  StoreSettings,
} from '../types';

export const ADMIN_WA_NUMBER = '6285648099622';
export const ADMIN_WA_DISPLAY = '+62 856-4809-9622';
export const INSTAGRAM_URL = 'https://www.instagram.com/yamaventure/';
export const BMKG_JUANDA_RADAR_URL = 'https://stamet-juanda.bmkg.go.id/radar/';
export const BMKG_JUANDA_WARTACUACA_URL = 'https://stamet-juanda.bmkg.go.id/radar/wartacuaca/';

export const STORAGE_KEYS = {
  items: 'yamaventure_items_v6',
  orders: 'yamaventure_orders_v6',
  customers: 'yamaventure_customers_v6',
  settings: 'yamaventure_settings_v6',
  adminPass: 'yamaventure_admin_pass_v6',
};

export const CATEGORIES: Array<'Semua' | EquipmentCategory> = ['Semua', 'Tenda', 'Tas', 'Perlengkapan'];

export const COLLATERAL_TYPES: CollateralType[] = [
  'e-KTP',
  'SIM',
  'Kartu Pelajar / Mahasiswa',
  'STNK',
  'Lainnya',
];

export const DEMO_QRIS_STATIC =
  '00020101021126570011ID.DANA.WWW011893600915300000000002090000000000303UMI51440014ID.CO.QRIS.WWW0215ID10200000000010303UMI5204599953033605802ID5919YAMAVENTURE OUTDOOR6008LAMONGAN6105622116304';

export const VALIDATION_LIMITS = {
  NAME_MAX: 100,
  WA_MIN: 6,
  WA_MAX: 25,
  IMAGE_MAX: 150000,
  COLLATERAL_PHOTO_MAX: 180000,
  LOGO_MAX: 120000,
  QRIS_MAX: 1000,
  BANK_SUMMARY_MAX: 200,
  MAX_BANKS: 10,
  MAX_ORDER_ITEMS: 30,
};

export const DEFAULT_QUICK_PICKUP_TIMES: string[] = [
  '08.00 Pagi',
  '12.30 Siang',
  '15.00 Sore',
  '20.00 Malam',
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  discountEnabled: true,
  discountPercent: 10,
  discountMinDays: 3,
  discountMinSubtotal: 0,
  banks: [
    { id: 'bank-bca', bankName: 'BCA', accountNumber: '1234567890', accountHolder: 'Yamaventure Outdoor' },
    { id: 'bank-bri', bankName: 'BRI', accountNumber: '009876543210', accountHolder: 'Yamaventure Outdoor' },
  ],
  qrisPayload: DEMO_QRIS_STATIC,
  customLogo: '',
  quickPickupTimes: [...DEFAULT_QUICK_PICKUP_TIMES],
};

export const DEFAULT_EQUIPMENT_CATALOG: EquipmentItem[] = [
  { id: 'tenda-6', name: 'Tenda Kap 6', category: 'Tenda', price: 25000, stock: 5, image: '' },
  { id: 'tenda-4', name: 'Tenda Kap 4', category: 'Tenda', price: 23000, stock: 8, image: '' },
  { id: 'tenda-2', name: 'Tenda Kap 2', category: 'Tenda', price: 20000, stock: 10, image: '' },
  { id: 'carrier-60', name: 'Carrier 60L', category: 'Tas', price: 15000, stock: 8, image: '' },
  { id: 'carrier-45', name: 'Carrier 45L', category: 'Tas', price: 13000, stock: 8, image: '' },
  { id: 'hydropack', name: 'Hydropack', category: 'Tas', price: 12000, stock: 6, image: '' },
  { id: 'daypack', name: 'Daypack', category: 'Tas', price: 10000, stock: 10, image: '' },
  { id: 'meja', name: 'Meja Lipat', category: 'Perlengkapan', price: 12000, stock: 8, image: '' },
  { id: 'kursi', name: 'Kursi Lipat', category: 'Perlengkapan', price: 10000, stock: 14, image: '' },
  { id: 'flysheet', name: 'Flysheet', category: 'Perlengkapan', price: 10000, stock: 10, image: '' },
  { id: 'kompor', name: 'Kompor Portable', category: 'Perlengkapan', price: 10000, stock: 12, image: '' },
  { id: 'trecking-pole', name: 'Trecking Pole', category: 'Perlengkapan', price: 10000, stock: 12, image: '' },
  { id: 'sleeping-bag', name: 'Sleeping Bag', category: 'Perlengkapan', price: 10000, stock: 15, image: '' },
  { id: 'tikar-lipat', name: 'Tikar Lipat', category: 'Perlengkapan', price: 9000, stock: 10, image: '' },
  { id: 'cooking-set', name: 'Cooking Set DS200', category: 'Perlengkapan', price: 7000, stock: 12, image: '' },
  { id: 'nesting', name: 'Nesting', category: 'Perlengkapan', price: 5000, stock: 12, image: '' },
  { id: 'hammock', name: 'Hammock', category: 'Perlengkapan', price: 5000, stock: 10, image: '' },
  { id: 'lampu', name: 'Lampu Tenda', category: 'Perlengkapan', price: 5000, stock: 15, image: '' },
  { id: 'matras', name: 'Matras Gulung', category: 'Perlengkapan', price: 3000, stock: 20, image: '' },
];

function getOffsetDateStr(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDemoOrders(): RentalOrder[] {
  return [
    {
      id: 'tx-demo-1',
      bookingCode: 'YMV-1041',
      createdAt: getOffsetDateStr(-3),
      customerName: 'Rizky Pratama',
      customerWa: '081234567801',
      startDate: getOffsetDateStr(-3),
      endDate: getOffsetDateStr(-1),
      pickupTime: '08:00',
      days: 2,
      items: [
        { itemId: 'tenda-4', name: 'Tenda Kap 4', category: 'Tenda', price: 23000, qty: 1 },
        { itemId: 'sleeping-bag', name: 'Sleeping Bag', category: 'Perlengkapan', price: 10000, qty: 2 },
      ],
      subtotal: 86000,
      discount: 0,
      discountPercent: 0,
      total: 86000,
      paymentMethod: 'QRIS',
      bankSummary: '',
      collateralType: 'e-KTP',
      collateralOwnerName: 'Rizky Pratama',
      collateralPhoto: '',
      hasCollateralPhoto: false,
      status: 'Aktif',
      lastWaReminder: '',
    },
    {
      id: 'tx-demo-2',
      bookingCode: 'YMV-1042',
      createdAt: getOffsetDateStr(-2),
      customerName: 'Siti Aisyah',
      customerWa: '085678901234',
      startDate: getOffsetDateStr(-2),
      endDate: getOffsetDateStr(0),
      pickupTime: '10:00',
      days: 2,
      items: [
        { itemId: 'tenda-2', name: 'Tenda Kap 2', category: 'Tenda', price: 20000, qty: 1 },
        { itemId: 'carrier-60', name: 'Carrier 60L', category: 'Tas', price: 15000, qty: 1 },
        { itemId: 'kompor', name: 'Kompor Portable', category: 'Perlengkapan', price: 10000, qty: 1 },
      ],
      subtotal: 90000,
      discount: 0,
      discountPercent: 0,
      total: 90000,
      paymentMethod: 'Transfer',
      bankSummary: 'BCA 1234567890 a.n. Yamaventure Outdoor',
      collateralType: 'SIM',
      collateralOwnerName: 'Siti Aisyah',
      collateralPhoto: '',
      hasCollateralPhoto: false,
      status: 'Aktif',
      lastWaReminder: '',
    },
    {
      id: 'tx-demo-3',
      bookingCode: 'YMV-1043',
      createdAt: getOffsetDateStr(0),
      customerName: 'Dimas Saputra',
      customerWa: '082133445566',
      startDate: getOffsetDateStr(0),
      endDate: getOffsetDateStr(3),
      pickupTime: '15:00',
      days: 3,
      items: [
        { itemId: 'tenda-6', name: 'Tenda Kap 6', category: 'Tenda', price: 25000, qty: 1 },
        { itemId: 'meja', name: 'Meja Lipat', category: 'Perlengkapan', price: 12000, qty: 1 },
        { itemId: 'kursi', name: 'Kursi Lipat', category: 'Perlengkapan', price: 10000, qty: 2 },
      ],
      subtotal: 171000,
      discount: 17100,
      discountPercent: 10,
      total: 153900,
      paymentMethod: 'Tunai',
      bankSummary: '',
      collateralType: 'e-KTP',
      collateralOwnerName: 'Dimas Saputra',
      collateralPhoto: '',
      hasCollateralPhoto: false,
      status: 'Aktif',
      lastWaReminder: '',
    },
    {
      id: 'tx-demo-4',
      bookingCode: 'YMV-1039',
      createdAt: getOffsetDateStr(-6),
      customerName: 'Nadia Putri',
      customerWa: '087711223344',
      startDate: getOffsetDateStr(-6),
      endDate: getOffsetDateStr(-4),
      pickupTime: '09:00',
      days: 2,
      items: [
        { itemId: 'carrier-45', name: 'Carrier 45L', category: 'Tas', price: 13000, qty: 1 },
        { itemId: 'trecking-pole', name: 'Trecking Pole', category: 'Perlengkapan', price: 10000, qty: 1 },
        { itemId: 'matras', name: 'Matras Gulung', category: 'Perlengkapan', price: 3000, qty: 2 },
      ],
      subtotal: 58000,
      discount: 0,
      discountPercent: 0,
      total: 58000,
      paymentMethod: 'QRIS',
      bankSummary: '',
      collateralType: 'Kartu Pelajar / Mahasiswa',
      collateralOwnerName: 'Nadia Putri',
      collateralPhoto: '',
      hasCollateralPhoto: false,
      status: 'Selesai',
      lastWaReminder: '',
    },
  ];
}

export function createDemoCustomers(): CustomerRecord[] {
  return [
    { id: 'c-1', name: 'Rizky Pratama', wa: '081234567801', collateralType: 'e-KTP', totalRentals: 1 },
    { id: 'c-2', name: 'Siti Aisyah', wa: '085678901234', collateralType: 'SIM', totalRentals: 1 },
    { id: 'c-3', name: 'Dimas Saputra', wa: '082133445566', collateralType: 'e-KTP', totalRentals: 1 },
    { id: 'c-4', name: 'Nadia Putri', wa: '087711223344', collateralType: 'Kartu Pelajar / Mahasiswa', totalRentals: 1 },
  ];
}

export const JATIM_MOUNTAINS: MountainInfo[] = [
  { id: 'penanggungan', name: 'Gunung Penanggungan', elev: 1653, regency: 'Mojokerto / Pasuruan', lat: -7.615, lon: 112.62, bmkgAdm4: '35.16.04.2001', level: 'Pemula', basecamp: 'Tamiajeng / Jolotundo' },
  { id: 'pundak', name: 'Gunung Pundak', elev: 1585, regency: 'Mojokerto (Pacet)', lat: -7.685, lon: 112.567, bmkgAdm4: '35.16.03.2001', level: 'Pemula', basecamp: 'Tahura Claket' },
  { id: 'kelud', name: 'Gunung Kelud', elev: 1731, regency: 'Kediri / Blitar', lat: -7.93, lon: 112.308, bmkgAdm4: '35.06.07.2001', level: 'Pemula', basecamp: 'Tulungrejo / Karangrejo' },
  { id: 'bromo', name: 'Gunung Bromo', elev: 2329, regency: 'Probolinggo / Pasuruan / Malang', lat: -7.9425, lon: 112.953, bmkgAdm4: '35.13.01.2001', level: 'Pemula', basecamp: 'Cemoro Lawang / Wonokitri' },
  { id: 'ijen', name: 'Gunung Ijen', elev: 2386, regency: 'Banyuwangi / Bondowoso', lat: -8.058, lon: 114.242, bmkgAdm4: '35.10.24.2001', level: 'Pemula', basecamp: 'Paltuding' },
  { id: 'wilis', name: 'Gunung Wilis', elev: 2563, regency: 'Kediri / Nganjuk / Madiun', lat: -7.808, lon: 111.758, bmkgAdm4: '35.18.01.2001', level: 'Menengah', basecamp: 'Bajulan / Kare' },
  { id: 'buthak', name: 'Gunung Buthak', elev: 2868, regency: 'Batu / Blitar / Malang', lat: -7.922, lon: 112.451, bmkgAdm4: '35.79.01.1001', level: 'Menengah', basecamp: 'Panderman / Sirah Kencong' },
  { id: 'argopuro', name: 'Gunung Argopuro', elev: 3088, regency: 'Probolinggo / Situbondo', lat: -7.965, lon: 113.567, bmkgAdm4: '35.13.08.2001', level: 'Mahir', basecamp: 'Baderan / Bremi' },
  { id: 'lawu', name: 'Gunung Lawu', elev: 3265, regency: 'Magetan (Perbatasan Jatim)', lat: -7.625, lon: 111.192, bmkgAdm4: '35.20.07.2001', level: 'Menengah', basecamp: 'Cemoro Sewu / Singolangu' },
  { id: 'arjuno', name: 'Gunung Arjuno - Welirang', elev: 3339, regency: 'Malang / Pasuruan / Mojokerto', lat: -7.725, lon: 112.589, bmkgAdm4: '35.14.10.2001', level: 'Menengah', basecamp: 'Tretes / Lawang / Sumber Brantas' },
  { id: 'raung', name: 'Gunung Raung', elev: 3344, regency: 'Banyuwangi / Bondowoso', lat: -8.125, lon: 114.042, bmkgAdm4: '35.10.11.2001', level: 'Mahir', basecamp: 'Kalibaru / Sumberwringin' },
  { id: 'semeru', name: 'Gunung Semeru', elev: 3676, regency: 'Lumajang / Malang', lat: -8.108, lon: 112.922, bmkgAdm4: '35.08.12.2001', level: 'Mahir', basecamp: 'Ranu Pani (TNBTS)' },
];
