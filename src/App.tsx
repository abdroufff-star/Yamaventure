import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BellRing,
  CheckCircle,
  CloudSun,
  FileText,
  Instagram,
  Lock,
  LogOut,
  MessageCircle,
  Settings,
  ShieldCheck,
  Tent,
} from 'lucide-react';
import {
  ADMIN_WA_DISPLAY,
  ADMIN_WA_NUMBER,
  DEFAULT_EQUIPMENT_CATALOG,
  DEFAULT_QUICK_PICKUP_TIMES,
  DEFAULT_STORE_SETTINGS,
  INSTAGRAM_URL,
  JATIM_MOUNTAINS,
  STORAGE_KEYS,
  createDemoCustomers,
  createDemoOrders,
} from './data/defaults';
import type {
  AppTab,
  CartEntry,
  CollateralType,
  CustomerRecord,
  EquipmentCategory,
  EquipmentItem,
  MountainWeather,
  OrderItem,
  RentalOrder,
  StoreSettings,
} from './types';
import {
  buildWaLink,
  buildWaReminderMessage,
  formatWaNumber,
  getDueStatus,
  getTodayStr,
} from './utils/helpers';
import { AdminPasswordModal } from './components/AdminPasswordModal';
import { AdminSection } from './components/AdminSection';
import { BrandLogo } from './components/BrandArtwork';
import { CartDrawer, type CheckoutPayload } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import {
  CollateralLightboxModal,
  ConfirmModal,
  EditItemModal,
  PricelistModal,
  ReceiptModal,
  WaEditModal,
} from './components/Modals';
import { RekapSection } from './components/RekapSection';
import { TransactionsSection } from './components/TransactionsSection';
import { WeatherSection } from './components/WeatherSection';

function loadStoredJson<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export default function App() {
  // Password-based Admin auth state
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasAdminPassword, setHasAdminPassword] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEYS.adminPass));
    } catch {
      return false;
    }
  });
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminModalError, setAdminModalError] = useState('');
  const [pendingAdminTab, setPendingAdminTab] = useState<AppTab>('admin');

  // Navigation & storefront filters
  const [activeTab, setActiveTab] = useState<AppTab>('katalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | EquipmentCategory>('Semua');

  // Local persisted application state
  const [items, setItems] = useState<EquipmentItem[]>(() =>
    loadStoredJson<EquipmentItem[]>(STORAGE_KEYS.items, () =>
      DEFAULT_EQUIPMENT_CATALOG.map((item) => ({ ...item }))
    )
  );
  const [orders, setOrders] = useState<RentalOrder[]>(() =>
    loadStoredJson<RentalOrder[]>(STORAGE_KEYS.orders, createDemoOrders)
  );
  const [customers, setCustomers] = useState<CustomerRecord[]>(() =>
    loadStoredJson<CustomerRecord[]>(STORAGE_KEYS.customers, createDemoCustomers)
  );
  const [settings, setSettings] = useState<StoreSettings>(() => {
    const loaded = loadStoredJson<StoreSettings>(STORAGE_KEYS.settings, () => ({
      ...DEFAULT_STORE_SETTINGS,
      banks: DEFAULT_STORE_SETTINGS.banks.map((b) => ({ ...b })),
      quickPickupTimes: [...DEFAULT_QUICK_PICKUP_TIMES],
    }));
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...loaded,
      quickPickupTimes: Array.isArray(loaded.quickPickupTimes)
        ? loaded.quickPickupTimes
        : [...DEFAULT_QUICK_PICKUP_TIMES],
    };
  });

  // Cart & UI state
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  // Modals
  const [pricelistOpen, setPricelistOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<RentalOrder | null>(null);
  const [collateralOrder, setCollateralOrder] = useState<RentalOrder | null>(null);
  const [waEditOrder, setWaEditOrder] = useState<RentalOrder | null>(null);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({ open: false, title: '', description: '', onConfirm: () => {} });

  // Weather state
  const [weatherData, setWeatherData] = useState<Record<string, MountainWeather>>({});
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherLoaded, setWeatherLoaded] = useState(false);
  const [weatherUpdated, setWeatherUpdated] = useState('');

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 3000);
  }, []);

  // ==================== 1. LOCAL STORAGE SYNC ====================
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
    } catch {
      showToast('Penyimpanan browser penuh. Kurangi ukuran foto barang.');
    }
  }, [items, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      showToast('Penyimpanan transaksi penuh. Pertimbangkan mereset data lama.');
    }
  }, [orders, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
    } catch {
      // Ignore quota errors on customer list
    }
  }, [customers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      showToast('Gagal menyimpan pengaturan ke penyimpanan browser.');
    }
  }, [settings, showToast]);

  // ==================== 2. WEATHER FETCHER (BMKG JAWA TIMUR) ====================
  const fetchWeather = useCallback(
    async (withToast = false) => {
      setWeatherLoading(true);

      interface BmkgSlot {
        t?: number;
        hu?: number;
        ws?: number;
        wd?: string;
        tp?: number;
        tcc?: number;
        weather?: number;
        weather_desc?: string;
        local_datetime?: string;
      }

      const estimateRainProb = (slots: BmkgSlot[]): number => {
        let maxProb = 0;
        for (const s of slots) {
          const code = Number(s.weather ?? 3);
          const tp = Number(s.tp ?? 0);
          const tcc = Number(s.tcc ?? 0);
          let p = 10;
          if (code >= 95) p = 95;
          else if (code >= 65 || code === 82) p = 90;
          else if (code === 63 || code === 81) p = 75;
          else if (code >= 60 || code === 80) p = 60;
          else if (code >= 51) p = 45;
          else if (tp >= 2) p = 75;
          else if (tp > 0.2) p = 50;
          else if (tcc >= 85) p = 30;
          else if (tcc >= 50) p = 20;
          if (p > maxProb) maxProb = p;
        }
        return maxProb;
      };

      const makeOfflineEstimate = (elev: number): MountainWeather => {
        const estTemp = Math.max(8, Math.round(25 - elev / 200));
        return {
          temp: estTemp,
          humidity: 78,
          wind: 14,
          code: 2,
          weatherDesc: 'Cerah Berawan',
          rainProb: 35,
          tempMin: Math.max(5, estTemp - 5),
          tempMax: estTemp + 4,
          source: 'Estimasi',
          offline: true,
          forecast: [0, 1, 2].map((dIdx) => ({
            date: getTodayStr(dIdx),
            code: dIdx === 1 ? 61 : 2,
            min: Math.max(5, estTemp - 5),
            max: estTemp + 4,
            rainProb: dIdx === 1 ? 55 : 30,
          })),
        };
      };

      try {
        const results = await Promise.allSettled(
          JATIM_MOUNTAINS.map(async (m) => {
            const url = `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(m.bmkgAdm4)}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`BMKG HTTP ${res.status}`);
            const json = await res.json();
            const lokasi = json?.lokasi;
            const days: BmkgSlot[][] = Array.isArray(json?.data?.[0]?.cuaca)
              ? json.data[0].cuaca
              : [];
            if (days.length === 0 || !Array.isArray(days[0]) || days[0].length === 0) {
              throw new Error('BMKG cuaca kosong');
            }

            const todaySlots = days[0];
            const currentSlot = todaySlots[0];
            const todayTemps = todaySlots.map((s) => Number(s.t ?? 20));
            const locLabel = [lokasi?.kecamatan ? `Kec. ${lokasi.kecamatan}` : '', lokasi?.kotkab || '']
              .filter(Boolean)
              .join(', ');

            const forecast = days.slice(0, 3).map((daySlots, idx) => {
              const temps = daySlots.map((s) => Number(s.t ?? 20));
              const representative = daySlots[Math.floor(daySlots.length / 2)] || daySlots[0];
              // Pick the highest-severity weather code across the day's slots for mountaineering safety
              let worstCode = Number(representative?.weather ?? 3);
              for (const s of daySlots) {
                const c = Number(s.weather ?? 3);
                if (c > worstCode) worstCode = c;
              }
              const rawDate = String(daySlots[0]?.local_datetime || '').slice(0, 10);
              return {
                date: rawDate || getTodayStr(idx),
                code: worstCode,
                min: Math.round(Math.min(...temps)),
                max: Math.round(Math.max(...temps)),
                rainProb: estimateRainProb(daySlots),
                desc: representative?.weather_desc,
              };
            });

            const parsed: MountainWeather = {
              temp: Math.round(Number(currentSlot.t ?? 20)),
              humidity: Math.round(Number(currentSlot.hu ?? 75)),
              wind: Math.round(Number(currentSlot.ws ?? 10)),
              windDir: currentSlot.wd || undefined,
              code: Number(currentSlot.weather ?? 3),
              weatherDesc: currentSlot.weather_desc || undefined,
              bmkgLocation: locLabel || undefined,
              precipMm: Number(currentSlot.tp ?? 0),
              rainProb: estimateRainProb(todaySlots),
              tempMin: Math.round(Math.min(...todayTemps)),
              tempMax: Math.round(Math.max(...todayTemps)),
              source: 'BMKG',
              forecast,
            };
            return { id: m.id, data: parsed };
          })
        );

        const nextMap: Record<string, MountainWeather> = {};
        let bmkgSuccessCount = 0;
        results.forEach((r, idx) => {
          const m = JATIM_MOUNTAINS[idx];
          if (r.status === 'fulfilled') {
            nextMap[m.id] = r.value.data;
            bmkgSuccessCount += 1;
          } else {
            nextMap[m.id] = makeOfflineEstimate(m.elev);
          }
        });

        setWeatherData(nextMap);
        setWeatherLoaded(true);
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
        setWeatherUpdated(bmkgSuccessCount > 0 ? `BMKG · ${timeStr}` : 'Estimasi Offline');
        if (withToast) {
          showToast(
            bmkgSuccessCount > 0
              ? 'Data cuaca resmi BMKG Jawa Timur berhasil diperbarui.'
              : 'Koneksi ke server BMKG terbatas, menampilkan estimasi cuaca.'
          );
        }
      } catch {
        const fallback: Record<string, MountainWeather> = {};
        JATIM_MOUNTAINS.forEach((m) => {
          fallback[m.id] = makeOfflineEstimate(m.elev);
        });
        setWeatherData(fallback);
        setWeatherLoaded(true);
        setWeatherUpdated('Estimasi Offline');
        if (withToast) showToast('Koneksi ke server BMKG terbatas, menampilkan estimasi cuaca.');
      } finally {
        setWeatherLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (activeTab === 'cuaca' && !weatherLoaded && !weatherLoading) {
      void fetchWeather(false);
    }
  }, [activeTab, weatherLoaded, weatherLoading, fetchWeather]);

  // ==================== 3. ADMIN PASSWORD AUTH HANDLERS ====================
  const openAdminLogin = (targetTab: AppTab = 'admin') => {
    setPendingAdminTab(targetTab);
    setAdminModalError('');
    setAdminModalOpen(true);
  };

  const handleAdminPasswordSubmit = (password: string, confirmPassword?: string) => {
    const trimmed = password.trim();
    if (trimmed.length < 4) {
      setAdminModalError('Password minimal 4 karakter.');
      return;
    }

    if (!hasAdminPassword) {
      if (trimmed !== (confirmPassword || '').trim()) {
        setAdminModalError('Konfirmasi password tidak cocok.');
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEYS.adminPass, trimmed);
      } catch {
        setAdminModalError('Gagal menyimpan password di browser.');
        return;
      }
      setHasAdminPassword(true);
      setIsAdmin(true);
      setAdminModalOpen(false);
      setAdminModalError('');
      setActiveTab(pendingAdminTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Password Admin berhasil dibuat. Mode Admin aktif.');
      return;
    }

    let storedPass = '';
    try {
      storedPass = localStorage.getItem(STORAGE_KEYS.adminPass) || '';
    } catch {
      storedPass = '';
    }

    if (trimmed === storedPass) {
      setIsAdmin(true);
      setAdminModalOpen(false);
      setAdminModalError('');
      setActiveTab(pendingAdminTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Berhasil masuk ke Mode Admin.');
    } else {
      setAdminModalError('Password Admin salah. Silakan coba lagi.');
    }
  };

  const handleChangePassword = (oldPass: string, newPass: string): boolean => {
    let storedPass = '';
    try {
      storedPass = localStorage.getItem(STORAGE_KEYS.adminPass) || '';
    } catch {
      storedPass = '';
    }
    if (oldPass.trim() !== storedPass) {
      showToast('Password lama tidak sesuai.');
      return false;
    }
    if (newPass.trim().length < 4) {
      showToast('Password baru minimal 4 karakter.');
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.adminPass, newPass.trim());
      setHasAdminPassword(true);
      showToast('Password Mode Admin berhasil diperbarui.');
      return true;
    } catch {
      showToast('Gagal menyimpan password baru.');
      return false;
    }
  };

  const handleLogoutAdmin = () => {
    setIsAdmin(false);
    setActiveTab('katalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Keluar dari Mode Admin.');
  };

  // ==================== 4. CART HANDLERS ====================
  const handleAddToCart = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item || item.stock <= 0) {
      showToast('Stok barang sedang habis.');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        if (existing.qty >= item.stock) {
          showToast(`Maksimal stok ${item.name} adalah ${item.stock} unit.`);
          return prev;
        }
        return prev.map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { itemId, qty: 1 }];
    });
    showToast(`${item.name} ditambahkan ke keranjang.`);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    const item = items.find((i) => i.id === itemId);
    setCart((prev) => {
      const found = prev.find((c) => c.itemId === itemId);
      if (!found) return prev;
      const nextQty = found.qty + delta;
      if (nextQty <= 0) return prev.filter((c) => c.itemId !== itemId);
      if (item && nextQty > item.stock) {
        showToast(`Stok ${item.name} hanya tersedia ${item.stock} unit.`);
        return prev;
      }
      return prev.map((c) => (c.itemId === itemId ? { ...c, qty: nextQty } : c));
    });
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  // ==================== 5. ORDER & CUSTOMER HANDLERS ====================
  const upsertCustomerRecord = useCallback(
    (name: string, wa: string, collateralType: CollateralType) => {
      const normWa = formatWaNumber(wa);
      setCustomers((prev) => {
        const idx = prev.findIndex((c) => formatWaNumber(c.wa) === normWa);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            name,
            wa,
            collateralType,
            totalRentals: Math.min(10000, (updated[idx].totalRentals || 0) + 1),
          };
          return updated.sort((a, b) => (b.totalRentals || 0) - (a.totalRentals || 0));
        }
        const next: CustomerRecord = {
          id: `cust-${Date.now()}`,
          name,
          wa,
          collateralType,
          totalRentals: 1,
        };
        return [next, ...prev];
      });
    },
    []
  );

  const handleSubmitOrder = (payload: CheckoutPayload): boolean => {
    // Validate stock
    for (const entry of cart) {
      const item = items.find((i) => i.id === entry.itemId);
      if (!item || item.stock < entry.qty) {
        showToast(`Stok ${item ? item.name : 'barang'} tidak mencukupi.`);
        return false;
      }
    }

    const orderItems: OrderItem[] = cart
      .map((entry) => {
        const item = items.find((i) => i.id === entry.itemId);
        if (!item) return null;
        return {
          itemId: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          qty: entry.qty,
        };
      })
      .filter((x): x is OrderItem => x !== null);

    const orderId = `ord-${Date.now()}`;
    const bookingCode = `YMV-${Math.floor(1000 + Math.random() * 9000)}`;
    const hasCollateralPhoto = Boolean(payload.collateralPhoto);

    const newOrder: RentalOrder = {
      id: orderId,
      bookingCode,
      customerName: payload.customerName,
      customerWa: payload.customerWa,
      startDate: payload.startDate,
      endDate: payload.endDate,
      pickupTime: payload.pickupTime,
      days: payload.days,
      items: orderItems,
      subtotal: payload.subtotal,
      discount: payload.discount,
      discountPercent: payload.discountPercent,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
      bankSummary: payload.bankSummary,
      collateralType: payload.collateralType,
      collateralOwnerName: payload.collateralOwnerName,
      collateralPhoto: payload.collateralPhoto || '',
      hasCollateralPhoto,
      status: 'Aktif',
      lastWaReminder: '',
      createdAt: new Date().toISOString(),
    };

    // Deduct stock
    setItems((prev) =>
      prev.map((item) => {
        const entry = cart.find((c) => c.itemId === item.id);
        if (!entry) return item;
        return { ...item, stock: Math.max(0, item.stock - entry.qty) };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);

    if (payload.saveToCustomerBook) {
      upsertCustomerRecord(payload.customerName, payload.customerWa, payload.collateralType);
    }

    setCart([]);
    setCartOpen(false);
    setReceiptOrder(newOrder);
    showToast(
      isAdmin
        ? `Transaksi ${bookingCode} berhasil dibuat.`
        : `Order ${bookingCode} selesai! Klik Kirim ke WA Admin agar segera diproses.`
    );
    return true;
  };

  const handleRecordWaReminder = (tx: RentalOrder) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    setOrders((prev) =>
      prev.map((o) => (o.id === tx.id ? { ...o, lastWaReminder: timeStr } : o))
    );
    showToast(`Pengingat WA untuk ${tx.customerName} dicatat.`);
  };

  const handleCompleteOrder = (tx: RentalOrder) => {
    if (tx.status === 'Selesai') return;
    setOrders((prev) =>
      prev.map((o) => (o.id === tx.id ? { ...o, status: 'Selesai' } : o))
    );
    setItems((prev) =>
      prev.map((eq) => {
        const rented = tx.items.find((oi) => oi.itemId === eq.id);
        if (!rented) return eq;
        return { ...eq, stock: Math.min(1000, eq.stock + rented.qty) };
      })
    );
    showToast(`Transaksi ${tx.bookingCode} selesai & stok dikembalikan.`);
  };

  // ==================== 6. ADMIN INVENTORY & SETTINGS HANDLERS ====================
  const handleAddItem = (newItem: {
    name: string;
    category: EquipmentCategory;
    price: number;
    stock: number;
    image: string;
  }) => {
    const created: EquipmentItem = {
      id: `item-${Date.now()}`,
      ...newItem,
    };
    setItems((prev) => {
      const next = [...prev, created];
      const catRank: Record<EquipmentCategory, number> = { Tenda: 0, Tas: 1, Perlengkapan: 2 };
      return next.sort((a, b) => {
        const catDiff = (catRank[a.category] ?? 9) - (catRank[b.category] ?? 9);
        return catDiff !== 0 ? catDiff : b.price - a.price;
      });
    });
    showToast(`${newItem.name} ditambahkan ke katalog.`);
  };

  const handleSaveEditItem = async (
    item: EquipmentItem,
    updates: {
      name: string;
      category: EquipmentCategory;
      price: number;
      stock: number;
      image: string;
    }
  ) => {
    setItems((prev) => prev.map((eq) => (eq.id === item.id ? { ...eq, ...updates } : eq)));
    setEditingItem(null);
    showToast('Perubahan barang disimpan.');
  };

  const handleDeleteItem = (item: EquipmentItem) => {
    setItems((prev) => prev.filter((eq) => eq.id !== item.id));
    setCart((prev) => prev.filter((c) => c.itemId !== item.id));
    showToast(`${item.name} dihapus dari katalog.`);
  };

  const handleSaveSettings = (nextSettings: StoreSettings) => {
    setSettings(nextSettings);
  };

  const handleDeleteCustomer = (cust: CustomerRecord) => {
    setCustomers((prev) => prev.filter((c) => c.id !== cust.id));
    showToast(`Kontak ${cust.name} dihapus.`);
  };

  const handleResetDemoData = () => {
    setItems(DEFAULT_EQUIPMENT_CATALOG.map((item) => ({ ...item })));
    setOrders(createDemoOrders());
    setCustomers(createDemoCustomers());
    setSettings({
      ...DEFAULT_STORE_SETTINGS,
      banks: DEFAULT_STORE_SETTINGS.banks.map((b) => ({ ...b })),
      quickPickupTimes: [...DEFAULT_QUICK_PICKUP_TIMES],
    });
    setCart([]);
    showToast('Seluruh data berhasil direset ke data demo bawaan.');
  };

  // Counts
  const cartUnits = cart.reduce((sum, c) => sum + c.qty, 0);
  const urgentDueCount = isAdmin ? orders.filter((o) => getDueStatus(o).urgent).length : 0;

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToCatalogGear = (keyword: string) => {
    setSelectedCategory('Semua');
    setSearchQuery(keyword);
    switchTab('katalog');
    showToast(keyword ? `Menampilkan peralatan "${keyword}"` : 'Pilih peralatan outdoor yang dibutuhkan.');
  };

  // Desktop nav links (concise 1-2 word single-line text links per Top Bar Contract)
  const navItems: Array<{ id: AppTab; label: string; count?: number }> = [
    { id: 'katalog', label: 'Katalog' },
    { id: 'cuaca', label: 'Cuaca Gunung' },
    ...(isAdmin
      ? [
          { id: 'transaksi' as AppTab, label: 'Transaksi', count: urgentDueCount },
          { id: 'rekap' as AppTab, label: 'Rekap' },
          { id: 'admin' as AppTab, label: 'Panel Admin' },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-yama-surface text-yama-dark">
      {/* ==================== TOP BAR (3-ZONE CONTRACT) ==================== */}
      <header className="bg-yama-dark text-white sticky top-0 z-40 border-b border-zinc-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => switchTab('katalog')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 text-left"
          >
            <BrandLogo customLogo={settings.customLogo} className="w-9 h-9" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-white">
              YAMAVENTURE <span className="text-yama-orange">OUTDOOR</span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi utama">
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => switchTab(nav.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{nav.label}</span>
                  {nav.count && nav.count > 0 ? (
                    <span className="font-mono text-[11px] font-bold text-red-400">
                      ({nav.count})
                    </span>
                  ) : null}
                  {active ? (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-yama-orange" />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Admin Password Access */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={handleLogoutAdmin}
                className="text-xs font-semibold text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 rounded-xl border border-zinc-700 hover:border-zinc-500 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 text-yama-orange" />
                <span>Keluar Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAdminLogin('admin')}
                className="text-xs font-semibold text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 rounded-xl border border-zinc-700 hover:border-zinc-500 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-yama-orange" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Active Admin Slim Bar */}
      {isAdmin ? (
        <div className="bg-zinc-900 text-zinc-200 border-b border-zinc-800 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-yama-orange shrink-0" />
              <span className="truncate">
                <strong className="text-white">Mode Admin Aktif</strong> — Akses penuh ke Transaksi,
                Rekap Bulanan &amp; Inventaris
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogoutAdmin}
              className="text-yama-orange hover:text-orange-300 font-semibold whitespace-nowrap shrink-0"
            >
              Keluar
            </button>
          </div>
        </div>
      ) : null}

      {/* ==================== MAIN VIEWPORT ==================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'katalog' ? (
          <CatalogSection
            items={items}
            loading={false}
            cart={cart}
            cartUnits={cartUnits}
            settings={settings}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onSearchChange={setSearchQuery}
            onCategoryChange={setSelectedCategory}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenCart={() => setCartOpen(true)}
            onOpenPricelist={() => setPricelistOpen(true)}
            onOpenWeather={() => switchTab('cuaca')}
          />
        ) : null}

        {activeTab === 'cuaca' ? (
          <WeatherSection
            weatherData={weatherData}
            loading={weatherLoading}
            lastUpdated={weatherUpdated}
            onRefresh={() => void fetchWeather(true)}
            onJumpToGear={handleJumpToCatalogGear}
          />
        ) : null}

        {activeTab === 'transaksi' && isAdmin ? (
          <TransactionsSection
            orders={orders}
            loading={false}
            onOpenReceipt={(tx) => setReceiptOrder(tx)}
            onOpenCollateral={(tx) => setCollateralOrder(tx)}
            onSendDirectWa={handleRecordWaReminder}
            onOpenWaEdit={(tx) => setWaEditOrder(tx)}
            onRequestComplete={(tx) =>
              setConfirmState({
                open: true,
                title: 'Selesaikan & Kembalikan Alat?',
                description: `Status transaksi ${tx.bookingCode} (${tx.customerName}) akan diubah menjadi Selesai dan stok peralatan akan dikembalikan otomatis.`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  handleCompleteOrder(tx);
                },
              })
            }
          />
        ) : null}

        {activeTab === 'rekap' && isAdmin ? (
          <RekapSection orders={orders} onToast={showToast} />
        ) : null}

        {activeTab === 'admin' && isAdmin ? (
          <AdminSection
            items={items}
            orders={orders}
            customers={customers}
            settings={settings}
            onResetDemoData={() =>
              setConfirmState({
                open: true,
                title: 'Reset Data ke Demo Bawaan?',
                description:
                  'Katalog 19 alat resmi, transaksi contoh, buku pelanggan, dan pengaturan toko akan dikembalikan ke awal. Password admin tetap tersimpan.',
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  handleResetDemoData();
                },
              })
            }
            onAddItem={handleAddItem}
            onEditItem={(item) => setEditingItem(item)}
            onDeleteItem={(item) =>
              setConfirmState({
                open: true,
                title: 'Hapus Peralatan?',
                description: `Hapus ${item.name} secara permanen dari katalog Yamaventure?`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  handleDeleteItem(item);
                },
              })
            }
            onSaveSettings={handleSaveSettings}
            onAddCustomer={({ name, wa, collateralType }) => {
              upsertCustomerRecord(name, wa, collateralType);
              showToast(`Kontak ${name} disimpan ke Buku Pelanggan.`);
            }}
            onDeleteCustomer={(cust) =>
              setConfirmState({
                open: true,
                title: 'Hapus Kontak Pelanggan?',
                description: `Hapus ${cust.name} (${cust.wa}) dari Buku Pelanggan?`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  handleDeleteCustomer(cust);
                },
              })
            }
            onChangePassword={handleChangePassword}
            onToast={showToast}
          />
        ) : null}
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-yama-dark text-zinc-400 py-6 pb-24 md:pb-6 border-t border-zinc-800 mt-10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-center sm:text-left">
          <div>
            <p className="text-white font-semibold">
              YAMAVENTURE OUTDOOR{' '}
              <span className="text-zinc-500 font-normal">· Move and Explorer</span>
            </p>
            <p className="text-zinc-500 mt-0.5">
              Basecamp sewa peralatan outdoor terpercaya · Hubungi admin via WhatsApp atau Instagram.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={buildWaLink(
                ADMIN_WA_NUMBER,
                'Halo Admin Yamaventure Outdoor, saya butuh bantuan terkait sewa peralatan outdoor.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-zinc-900 hover:bg-emerald-700 text-zinc-200 hover:text-white border border-zinc-700 px-3.5 py-2 rounded-xl font-medium transition-colors flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>{ADMIN_WA_DISPLAY}</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-700 px-3.5 py-2 rounded-xl font-medium transition-colors flex items-center gap-1.5"
            >
              <Instagram className="w-3.5 h-3.5 text-yama-orange" />
              <span>@yamaventure</span>
            </a>
          </div>
        </div>
      </footer>

      {/* ==================== MOBILE BOTTOM NAV ==================== */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-yama-dark/95 backdrop-blur-md border-t border-zinc-800 px-2 pt-1.5 safe-bottom no-print"
      >
        <div className="flex items-center justify-around gap-1 max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => switchTab('katalog')}
            className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
              activeTab === 'katalog' ? 'text-yama-orange' : 'text-zinc-400'
            }`}
          >
            <Tent className="w-4 h-4" />
            <span>Katalog</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('cuaca')}
            className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
              activeTab === 'cuaca' ? 'text-yama-orange' : 'text-zinc-400'
            }`}
          >
            <CloudSun className="w-4 h-4" />
            <span>Cuaca</span>
          </button>

          {!isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => setPricelistOpen(true)}
                className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold text-zinc-400 flex flex-col items-center gap-0.5"
              >
                <FileText className="w-4 h-4" />
                <span>Harga</span>
              </button>
              <button
                type="button"
                onClick={() => openAdminLogin('admin')}
                className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold text-zinc-400 flex flex-col items-center gap-0.5"
              >
                <Lock className="w-4 h-4" />
                <span>Admin</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => switchTab('transaksi')}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                  activeTab === 'transaksi' ? 'text-yama-orange' : 'text-zinc-400'
                }`}
              >
                <BellRing className="w-4 h-4" />
                <span>Transaksi{urgentDueCount > 0 ? ` (${urgentDueCount})` : ''}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('rekap')}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                  activeTab === 'rekap' ? 'text-yama-orange' : 'text-zinc-400'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Rekap</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('admin')}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                  activeTab === 'admin' ? 'text-yama-orange' : 'text-zinc-400'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>Admin</span>
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ==================== CART DRAWER & MODALS ==================== */}
      <CartDrawer
        open={cartOpen}
        cart={cart}
        items={items}
        settings={settings}
        customers={customers}
        isAdmin={isAdmin}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onSubmitOrder={handleSubmitOrder}
        onToast={showToast}
      />

      <PricelistModal
        open={pricelistOpen}
        items={items}
        settings={settings}
        onClose={() => setPricelistOpen(false)}
      />

      <ReceiptModal
        order={receiptOrder}
        settings={settings}
        isAdmin={isAdmin}
        onClose={() => setReceiptOrder(null)}
        onToast={showToast}
      />

      <CollateralLightboxModal
        order={collateralOrder}
        photoData={collateralOrder?.collateralPhoto || null}
        loading={false}
        onClose={() => setCollateralOrder(null)}
      />

      <WaEditModal
        order={waEditOrder}
        initialMessage={waEditOrder ? buildWaReminderMessage(waEditOrder) : ''}
        onClose={() => setWaEditOrder(null)}
        onSend={(order) => {
          handleRecordWaReminder(order);
          setWaEditOrder(null);
        }}
        onToast={showToast}
      />

      <EditItemModal
        item={editingItem}
        saving={false}
        onClose={() => setEditingItem(null)}
        onSave={handleSaveEditItem}
        onToast={showToast}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
      />

      <AdminPasswordModal
        open={adminModalOpen}
        hasPassword={hasAdminPassword}
        customLogo={settings.customLogo}
        errorMessage={adminModalError}
        onClose={() => setAdminModalOpen(false)}
        onSubmit={handleAdminPasswordSubmit}
      />

      {/* ==================== TOAST ==================== */}
      {toastMsg ? (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-yama-dark text-white px-5 py-3 rounded-2xl shadow-2xl border border-zinc-700 text-xs sm:text-sm font-medium flex items-center gap-2.5 max-w-[92vw] no-print"
        >
          <CheckCircle className="w-4 h-4 text-yama-orange shrink-0" />
          <span>{toastMsg}</span>
        </div>
      ) : null}
    </div>
  );
}
