import type { CollateralType, EquipmentCategory, EquipmentItem, MountainInfo, StoreSettings } from '../types';

export const ADMIN_EMAIL = 'Abdroufff@gmail.com';
export const ADMIN_WA_NUMBER = '6285648099622';
export const ADMIN_WA_DISPLAY = '+62 856-4809-9622';
export const INSTAGRAM_URL = 'https://www.instagram.com/yamaventure/';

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

// Blueprint-synchronized validation boundaries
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
};

export const DEFAULT_EQUIPMENT_CATALOG: EquipmentItem[] = [
  { id: 'tenda-6', name: 'Tenda Kap 6', category: 'Tenda', price: 25000, stock: 5, image: '', isDefaultSeed: true },
  { id: 'tenda-4', name: 'Tenda Kap 4', category: 'Tenda', price: 23000, stock: 8, image: '', isDefaultSeed: true },
  { id: 'tenda-2', name: 'Tenda Kap 2', category: 'Tenda', price: 20000, stock: 10, image: '', isDefaultSeed: true },
  { id: 'carrier-60', name: 'Carrier 60L', category: 'Tas', price: 15000, stock: 8, image: '', isDefaultSeed: true },
  { id: 'carrier-45', name: 'Carrier 45L', category: 'Tas', price: 13000, stock: 8, image: '', isDefaultSeed: true },
  { id: 'hydropack', name: 'Hydropack', category: 'Tas', price: 12000, stock: 6, image: '', isDefaultSeed: true },
  { id: 'daypack', name: 'Daypack', category: 'Tas', price: 10000, stock: 10, image: '', isDefaultSeed: true },
  { id: 'meja', name: 'Meja Lipat', category: 'Perlengkapan', price: 12000, stock: 8, image: '', isDefaultSeed: true },
  { id: 'kursi', name: 'Kursi Lipat', category: 'Perlengkapan', price: 10000, stock: 14, image: '', isDefaultSeed: true },
  { id: 'flysheet', name: 'Flysheet', category: 'Perlengkapan', price: 10000, stock: 10, image: '', isDefaultSeed: true },
  { id: 'kompor', name: 'Kompor Portable', category: 'Perlengkapan', price: 10000, stock: 12, image: '', isDefaultSeed: true },
  { id: 'trecking-pole', name: 'Trecking Pole', category: 'Perlengkapan', price: 10000, stock: 12, image: '', isDefaultSeed: true },
  { id: 'sleeping-bag', name: 'Sleeping Bag', category: 'Perlengkapan', price: 10000, stock: 15, image: '', isDefaultSeed: true },
  { id: 'tikar-lipat', name: 'Tikar Lipat', category: 'Perlengkapan', price: 9000, stock: 10, image: '', isDefaultSeed: true },
  { id: 'cooking-set', name: 'Cooking Set DS200', category: 'Perlengkapan', price: 7000, stock: 12, image: '', isDefaultSeed: true },
  { id: 'nesting', name: 'Nesting', category: 'Perlengkapan', price: 5000, stock: 12, image: '', isDefaultSeed: true },
  { id: 'hammock', name: 'Hammock', category: 'Perlengkapan', price: 5000, stock: 10, image: '', isDefaultSeed: true },
  { id: 'lampu', name: 'Lampu Tenda', category: 'Perlengkapan', price: 5000, stock: 15, image: '', isDefaultSeed: true },
  { id: 'matras', name: 'Matras Gulung', category: 'Perlengkapan', price: 3000, stock: 20, image: '', isDefaultSeed: true },
];

export const JATIM_MOUNTAINS: MountainInfo[] = [
  { id: 'penanggungan', name: 'Gunung Penanggungan', elev: 1653, regency: 'Mojokerto / Pasuruan', lat: -7.615, lon: 112.62, level: 'Pemula', basecamp: 'Tamiajeng / Jolotundo' },
  { id: 'pundak', name: 'Gunung Pundak', elev: 1585, regency: 'Mojokerto (Pacet)', lat: -7.685, lon: 112.567, level: 'Pemula', basecamp: 'Tahura Claket' },
  { id: 'kelud', name: 'Gunung Kelud', elev: 1731, regency: 'Kediri / Blitar', lat: -7.93, lon: 112.308, level: 'Pemula', basecamp: 'Tulungrejo / Karangrejo' },
  { id: 'bromo', name: 'Gunung Bromo', elev: 2329, regency: 'Probolinggo / Pasuruan / Malang', lat: -7.9425, lon: 112.953, level: 'Pemula', basecamp: 'Cemoro Lawang / Wonokitri' },
  { id: 'ijen', name: 'Gunung Ijen', elev: 2386, regency: 'Banyuwangi / Bondowoso', lat: -8.058, lon: 114.242, level: 'Pemula', basecamp: 'Paltuding' },
  { id: 'wilis', name: 'Gunung Wilis', elev: 2563, regency: 'Kediri / Nganjuk / Madiun', lat: -7.808, lon: 111.758, level: 'Menengah', basecamp: 'Bajulan / Kare' },
  { id: 'buthak', name: 'Gunung Buthak', elev: 2868, regency: 'Batu / Blitar / Malang', lat: -7.922, lon: 112.451, level: 'Menengah', basecamp: 'Panderman / Sirah Kencong' },
  { id: 'argopuro', name: 'Gunung Argopuro', elev: 3088, regency: 'Probolinggo / Situbondo', lat: -7.965, lon: 113.567, level: 'Mahir', basecamp: 'Baderan / Bremi' },
  { id: 'lawu', name: 'Gunung Lawu', elev: 3265, regency: 'Magetan (Perbatasan Jatim)', lat: -7.625, lon: 111.192, level: 'Menengah', basecamp: 'Cemoro Sewu / Singolangu' },
  { id: 'arjuno', name: 'Gunung Arjuno - Welirang', elev: 3339, regency: 'Malang / Pasuruan / Mojokerto', lat: -7.725, lon: 112.589, level: 'Menengah', basecamp: 'Tretes / Lawang / Sumber Brantas' },
  { id: 'raung', name: 'Gunung Raung', elev: 3344, regency: 'Banyuwangi / Bondowoso', lat: -8.125, lon: 114.042, level: 'Mahir', basecamp: 'Kalibaru / Sumberwringin' },
  { id: 'semeru', name: 'Gunung Semeru', elev: 3676, regency: 'Lumajang / Malang', lat: -8.108, lon: 112.922, level: 'Mahir', basecamp: 'Ranu Pani (TNBTS)' },
];
