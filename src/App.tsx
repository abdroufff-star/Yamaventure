import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  BellRing,
  CheckCircle,
  CloudSun,
  FileText,
  Instagram,
  MessageCircle,
  Receipt,
  Settings,
  ShoppingBag,
  Tent,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  ADMIN_WA_DISPLAY,
  ADMIN_WA_NUMBER,
  DEFAULT_EQUIPMENT_CATALOG,
  DEFAULT_STORE_SETTINGS,
  INSTAGRAM_URL,
  JATIM_MOUNTAINS,
} from './data/defaults';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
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
import { GoogleAuthModal, GoogleIcon } from './components/GoogleAuthModal';
import { MyOrdersSection } from './components/MyOrdersSection';
import { RekapSection } from './components/RekapSection';
import { TransactionsSection } from './components/TransactionsSection';
import { WeatherSection } from './components/WeatherSection';

export default function App() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Navigation & storefront filters
  const [activeTab, setActiveTab] = useState<AppTab>('katalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | EquipmentCategory>('Semua');

  // Firestore data
  const [firestoreItems, setFirestoreItems] = useState<EquipmentItem[]>([]);
  const [equipmentLoaded, setEquipmentLoaded] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [orders, setOrders] = useState<RentalOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  // Cart & UI state
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [seedingCatalog, setSeedingCatalog] = useState(false);

  // Modals
  const [pricelistOpen, setPricelistOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<RentalOrder | null>(null);
  const [collateralOrder, setCollateralOrder] = useState<RentalOrder | null>(null);
  const [collateralPhotoData, setCollateralPhotoData] = useState<string | null>(null);
  const [collateralLoading, setCollateralLoading] = useState(false);
  const [waEditOrder, setWaEditOrder] = useState<RentalOrder | null>(null);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);
  const [savingItemEdit, setSavingItemEdit] = useState(false);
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

  // Derived catalog: live Firestore items if seeded, otherwise official 19-item Yamaventure defaults
  const isCatalogSeeded = firestoreItems.length > 0;
  const items = useMemo(
    () => (isCatalogSeeded ? firestoreItems : DEFAULT_EQUIPMENT_CATALOG),
    [isCatalogSeeded, firestoreItems]
  );

  // ==================== 1. FIREBASE AUTH + ADMIN CHECK ====================
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.emailVerified) {
        if ((currentUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          setIsAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // ==================== 2. PUBLIC FIRESTORE SUBSCRIPTIONS ====================
  useEffect(() => {
    const eqQuery = query(collection(db, 'equipment'), limit(100));
    const unsubEq = onSnapshot(
      eqQuery,
      (snap) => {
        const list: EquipmentItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            category: (data.category as EquipmentCategory) || 'Perlengkapan',
            price: Number(data.price || 0),
            stock: Number(data.stock || 0),
            image: String(data.image || ''),
            createdAt: data.createdAt || null,
            updatedAt: data.updatedAt || null,
            isDefaultSeed: false,
          };
        });
        // Keep stable category & price order matching pricelist
        const catRank: Record<EquipmentCategory, number> = { Tenda: 0, Tas: 1, Perlengkapan: 2 };
        list.sort((a, b) => {
          const catDiff = (catRank[a.category] ?? 9) - (catRank[b.category] ?? 9);
          return catDiff !== 0 ? catDiff : b.price - a.price;
        });
        setFirestoreItems(list);
        setEquipmentLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'equipment');
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            discountEnabled: Boolean(d.discountEnabled),
            discountPercent: Number(d.discountPercent ?? 10),
            discountMinDays: Number(d.discountMinDays ?? 3),
            discountMinSubtotal: Number(d.discountMinSubtotal ?? 0),
            banks: Array.isArray(d.banks) ? d.banks : DEFAULT_STORE_SETTINGS.banks,
            qrisPayload: String(d.qrisPayload || DEFAULT_STORE_SETTINGS.qrisPayload),
            customLogo: String(d.customLogo || ''),
            updatedAt: d.updatedAt || null,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/store');
      }
    );

    return () => {
      unsubEq();
      unsubSettings();
    };
  }, []);

  // ==================== 3. AUTH-GATED ORDERS & CUSTOMERS ====================
  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setOrders([]);
      setCustomers([]);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), limit(150))
      : query(collection(db, 'orders'), where('ownerId', '==', uid), limit(50));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list: RentalOrder[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            bookingCode: String(data.bookingCode || ''),
            customerName: String(data.customerName || ''),
            customerWa: String(data.customerWa || ''),
            startDate: String(data.startDate || ''),
            endDate: String(data.endDate || ''),
            days: Number(data.days || 1),
            items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
            subtotal: Number(data.subtotal || 0),
            discount: Number(data.discount || 0),
            discountPercent: Number(data.discountPercent || 0),
            total: Number(data.total || 0),
            paymentMethod: data.paymentMethod || 'Tunai',
            bankSummary: String(data.bankSummary || ''),
            collateralType: data.collateralType || 'e-KTP',
            hasCollateralPhoto: Boolean(data.hasCollateralPhoto),
            status: data.status === 'Selesai' ? 'Selesai' : 'Aktif',
            lastWaReminder: String(data.lastWaReminder || ''),
            createdAt: data.createdAt || null,
            updatedAt: data.updatedAt || null,
          };
        });
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setOrders(list);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    let unsubCustomers = () => {};
    if (isAdmin) {
      const custQuery = query(collection(db, 'customers'), limit(150));
      unsubCustomers = onSnapshot(
        custQuery,
        (snap) => {
          const list: CustomerRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              wa: String(data.wa || ''),
              collateralType: (data.collateralType as CollateralType) || 'e-KTP',
              totalRentals: Number(data.totalRentals || 1),
              createdAt: data.createdAt || null,
              updatedAt: data.updatedAt || null,
            };
          });
          list.sort((a, b) => (b.totalRentals || 0) - (a.totalRentals || 0));
          setCustomers(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'customers');
        }
      );
    } else {
      setCustomers([]);
    }

    return () => {
      unsubOrders();
      unsubCustomers();
    };
  }, [authReady, uid, emailVerified, isAdmin]);

  // ==================== 4. WEATHER FETCHER ====================
  const fetchWeather = useCallback(
    async (withToast = false) => {
      setWeatherLoading(true);
      try {
        const lats = JATIM_MOUNTAINS.map((m) => m.lat).join(',');
        const lons = JATIM_MOUNTAINS.map((m) => m.lon).join(',');
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FJakarta&forecast_days=4`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Open-Meteo request failed');
        const json = await res.json();
        const results = Array.isArray(json) ? json : [json];

        const nextMap: Record<string, MountainWeather> = {};
        JATIM_MOUNTAINS.forEach((m, idx) => {
          const data = results[idx];
          if (data?.current && data?.daily) {
            nextMap[m.id] = {
              temp: Math.round(data.current.temperature_2m),
              humidity: Math.round(data.current.relative_humidity_2m),
              wind: Math.round(data.current.wind_speed_10m),
              code: data.current.weather_code,
              rainProb: data.daily.precipitation_probability_max?.[0] ?? 0,
              tempMin: Math.round(data.daily.temperature_2m_min?.[0] ?? data.current.temperature_2m - 4),
              tempMax: Math.round(data.daily.temperature_2m_max?.[0] ?? data.current.temperature_2m + 4),
              forecast: [1, 2, 3].map((dIdx) => ({
                date: data.daily.time?.[dIdx] || getTodayStr(dIdx),
                code: data.daily.weather_code?.[dIdx] ?? 1,
                min: Math.round(data.daily.temperature_2m_min?.[dIdx] ?? 12),
                max: Math.round(data.daily.temperature_2m_max?.[dIdx] ?? 20),
                rainProb: data.daily.precipitation_probability_max?.[dIdx] ?? 20,
              })),
            };
          }
        });
        setWeatherData(nextMap);
        setWeatherLoaded(true);
        const now = new Date();
        setWeatherUpdated(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`
        );
        if (withToast) showToast('Info cuaca gunung Jawa Timur berhasil diperbarui.');
      } catch {
        const fallback: Record<string, MountainWeather> = {};
        JATIM_MOUNTAINS.forEach((m) => {
          const estTemp = Math.max(8, Math.round(25 - m.elev / 200));
          fallback[m.id] = {
            temp: estTemp,
            humidity: 78,
            wind: 14,
            code: 2,
            rainProb: 35,
            tempMin: Math.max(5, estTemp - 5),
            tempMax: estTemp + 4,
            offline: true,
            forecast: [1, 2, 3].map((dIdx) => ({
              date: getTodayStr(dIdx),
              code: dIdx === 2 ? 61 : 2,
              min: Math.max(5, estTemp - 5),
              max: estTemp + 4,
              rainProb: dIdx === 2 ? 55 : 30,
            })),
          };
        });
        setWeatherData(fallback);
        setWeatherLoaded(true);
        setWeatherUpdated('Estimasi Offline');
        if (withToast) showToast('Koneksi terbatas, menampilkan estimasi cuaca.');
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

  // ==================== 5. AUTH HANDLERS ====================
  const handleGoogleSignIn = async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const emailLower = (cred.user.email || '').toLowerCase();
        const adminAccount = emailLower === ADMIN_EMAIL.toLowerCase();
        setAuthModalOpen(false);
        showToast(
          adminAccount
            ? `Masuk sebagai Admin (${cred.user.email}).`
            : `Masuk sebagai ${cred.user.displayName || cred.user.email || 'Pengguna Google'}.`
        );
        return true;
      }
      return false;
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      let msg = 'Login Google gagal. Silakan coba lagi.';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg = 'Jendela login Google ditutup sebelum selesai. Klik lagi untuk masuk.';
      } else if (code === 'auth/popup-blocked') {
        msg = 'Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
      } else if (code === 'auth/unauthorized-domain') {
        msg = 'Domain ini belum terdaftar di Firebase Authorized Domains.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
      }
      setAuthError(msg);
      showToast(msg);
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab('katalog');
      showToast('Berhasil keluar dari akun Google.');
    } catch {
      showToast('Gagal keluar dari akun.');
    }
  };

  // ==================== 6. CART HANDLERS ====================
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

  // ==================== 7. FIRESTORE WRITE ACTIONS ====================
  const upsertCustomerRecord = async (
    name: string,
    wa: string,
    collateralType: CollateralType
  ) => {
    if (!isAdmin) return;
    const normWa = formatWaNumber(wa);
    const existing = customers.find((c) => formatWaNumber(c.wa) === normWa);
    if (existing) {
      const path = `customers/${existing.id}`;
      try {
        await updateDoc(doc(db, 'customers', existing.id), {
          name,
          wa,
          collateralType,
          totalRentals: Math.min(10000, (existing.totalRentals || 0) + 1),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      const custId = `cust-${Date.now()}`;
      const path = `customers/${custId}`;
      try {
        await setDoc(doc(db, 'customers', custId), {
          name,
          wa,
          collateralType,
          totalRentals: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  };

  const handleSubmitOrder = async (payload: CheckoutPayload): Promise<boolean> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) {
      showToast('Silakan masuk dengan Google terlebih dahulu.');
      return false;
    }

    // Validate stock
    for (const entry of cart) {
      const item = items.find((i) => i.id === entry.itemId);
      if (!item || item.stock < entry.qty) {
        showToast(`Stok ${item ? item.name : 'barang'} tidak mencukupi.`);
        return false;
      }
    }

    setSubmittingOrder(true);
    try {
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

      const orderDocData = {
        ownerId: currentUser.uid,
        bookingCode,
        customerName: payload.customerName,
        customerWa: payload.customerWa,
        startDate: payload.startDate,
        endDate: payload.endDate,
        days: payload.days,
        items: orderItems,
        subtotal: payload.subtotal,
        discount: payload.discount,
        discountPercent: payload.discountPercent,
        total: payload.total,
        paymentMethod: payload.paymentMethod,
        bankSummary: payload.bankSummary,
        collateralType: payload.collateralType,
        hasCollateralPhoto,
        status: 'Aktif' as const,
        lastWaReminder: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'orders', orderId), orderDocData);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      }

      // Save collateral photo into isolated subcollection after parent order exists
      if (hasCollateralPhoto) {
        const colPath = `orders/${orderId}/collateral/photo`;
        try {
          await setDoc(doc(db, 'orders', orderId, 'collateral', 'photo'), {
            ownerId: currentUser.uid,
            photoData: payload.collateralPhoto,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, colPath);
        }
      }

      // Decrement live stock for Firestore-backed catalog items
      if (isCatalogSeeded) {
        for (const entry of cart) {
          const item = firestoreItems.find((i) => i.id === entry.itemId);
          if (item && entry.qty > 0 && entry.qty <= 20) {
            const nextStock = Math.max(0, item.stock - entry.qty);
            if (nextStock < item.stock) {
              try {
                await updateDoc(doc(db, 'equipment', item.id), {
                  stock: nextStock,
                  updatedAt: serverTimestamp(),
                });
              } catch (error) {
                handleFirestoreError(error, OperationType.UPDATE, `equipment/${item.id}`);
              }
            }
          }
        }
      }

      if (payload.saveToCustomerBook && isAdmin) {
        await upsertCustomerRecord(
          payload.customerName,
          payload.customerWa,
          payload.collateralType
        );
      }

      const localReceiptOrder: RentalOrder = {
        id: orderId,
        ...orderDocData,
        createdAt: null,
        updatedAt: null,
      };

      setCart([]);
      setCartOpen(false);
      setReceiptOrder(localReceiptOrder);
      showToast(`Transaksi ${bookingCode} berhasil dibuat.`);
      return true;
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleOpenCollateral = async (tx: RentalOrder) => {
    setCollateralOrder(tx);
    setCollateralPhotoData(null);
    setCollateralLoading(true);
    const path = `orders/${tx.id}/collateral/photo`;
    try {
      const snap = await getDoc(doc(db, 'orders', tx.id, 'collateral', 'photo'));
      if (snap.exists()) {
        setCollateralPhotoData(String(snap.data().photoData || ''));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      setCollateralLoading(false);
    }
  };

  const handleRecordWaReminder = async (tx: RentalOrder) => {
    if (!isAdmin) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    try {
      await updateDoc(doc(db, 'orders', tx.id), {
        lastWaReminder: timeStr,
        updatedAt: serverTimestamp(),
      });
      showToast(`Pengingat WA untuk ${tx.customerName} dicatat.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${tx.id}`);
    }
  };

  const handleCompleteOrder = async (tx: RentalOrder) => {
    if (!isAdmin || tx.status === 'Selesai') return;
    try {
      await updateDoc(doc(db, 'orders', tx.id), {
        status: 'Selesai',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${tx.id}`);
    }

    // Restore stock for Firestore-backed items
    if (isCatalogSeeded) {
      for (const oi of tx.items) {
        const eq = firestoreItems.find((i) => i.id === oi.itemId);
        if (eq) {
          try {
            await updateDoc(doc(db, 'equipment', eq.id), {
              stock: Math.min(1000, eq.stock + oi.qty),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `equipment/${eq.id}`);
          }
        }
      }
    }
    showToast(`Transaksi ${tx.bookingCode} selesai & stok dikembalikan.`);
  };

  // ==================== 8. ADMIN CATALOG & SETTINGS ACTIONS ====================
  const handleSeedOfficialCatalog = async () => {
    if (!isAdmin) return;
    setSeedingCatalog(true);
    try {
      const batch = writeBatch(db);
      for (const item of DEFAULT_EQUIPMENT_CATALOG) {
        const ref = doc(db, 'equipment', item.id);
        const alreadyExists = firestoreItems.some((f) => f.id === item.id);
        if (!alreadyExists) {
          batch.set(ref, {
            name: item.name,
            category: item.category,
            price: item.price,
            stock: item.stock,
            image: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      batch.set(doc(db, 'settings', 'store'), {
        discountEnabled: settings.discountEnabled,
        discountPercent: settings.discountPercent,
        discountMinDays: settings.discountMinDays,
        discountMinSubtotal: settings.discountMinSubtotal,
        banks: settings.banks,
        qrisPayload: settings.qrisPayload,
        customLogo: settings.customLogo,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('19 peralatan resmi Yamaventure & pengaturan toko berhasil disinkronkan.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'equipment');
    } finally {
      setSeedingCatalog(false);
    }
  };

  const handleAddItem = async (newItem: {
    name: string;
    category: EquipmentCategory;
    price: number;
    stock: number;
    image: string;
  }) => {
    if (!isAdmin) return;
    const itemId = `item-${Date.now()}`;
    try {
      await setDoc(doc(db, 'equipment', itemId), {
        ...newItem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`${newItem.name} ditambahkan ke katalog.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `equipment/${itemId}`);
    }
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
    if (!isAdmin) return;
    setSavingItemEdit(true);
    try {
      if (item.isDefaultSeed) {
        await setDoc(doc(db, 'equipment', item.id), {
          ...updates,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'equipment', item.id), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      }
      setEditingItem(null);
      showToast('Perubahan barang disimpan.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `equipment/${item.id}`);
    } finally {
      setSavingItemEdit(false);
    }
  };

  const handleDeleteItem = async (item: EquipmentItem) => {
    if (!isAdmin) return;
    if (item.isDefaultSeed) {
      showToast('Sinkronkan 19 alat ke database terlebih dahulu sebelum menghapus item bawaan.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'equipment', item.id));
      setCart((prev) => prev.filter((c) => c.itemId !== item.id));
      showToast(`${item.name} dihapus dari katalog.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `equipment/${item.id}`);
    }
  };

  const handleSaveSettings = async (nextSettings: StoreSettings) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        discountEnabled: nextSettings.discountEnabled,
        discountPercent: nextSettings.discountPercent,
        discountMinDays: nextSettings.discountMinDays,
        discountMinSubtotal: nextSettings.discountMinSubtotal,
        banks: nextSettings.banks,
        qrisPayload: nextSettings.qrisPayload,
        customLogo: nextSettings.customLogo,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    }
  };

  const handleDeleteCustomer = async (cust: CustomerRecord) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'customers', cust.id));
      showToast(`Kontak ${cust.name} dihapus.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `customers/${cust.id}`);
    }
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
    ...(user && !isAdmin ? [{ id: 'pesanan' as AppTab, label: 'Pesanan Saya' }] : []),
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

          {/* Zone 3: Primary Action & Account */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthModalOpen(true);
                }}
                title={user.email || 'Akun Google'}
                className="text-xs font-medium text-zinc-200 hover:text-white px-2.5 py-1.5 rounded-xl border border-zinc-700 hover:border-zinc-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Akun Google'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-yama-orange text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {isAdmin ? 'Admin' : user.displayName?.split(' ')[0] || user.email?.split('@')[0]}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthModalOpen(true);
                }}
                className="text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 rounded-xl border border-zinc-700 hover:border-zinc-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Masuk Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="bg-yama-orange hover:bg-yama-orange-hover text-white px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="font-mono tabular-nums font-bold">{cartUnits}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== MAIN VIEWPORT ==================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'katalog' ? (
          <CatalogSection
            items={items}
            loading={!equipmentLoaded}
            cart={cart}
            settings={settings}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onSearchChange={setSearchQuery}
            onCategoryChange={setSelectedCategory}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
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

        {activeTab === 'pesanan' && user ? (
          <MyOrdersSection
            orders={orders}
            loading={ordersLoading}
            onOpenReceipt={(tx) => setReceiptOrder(tx)}
            onGoCatalog={() => switchTab('katalog')}
          />
        ) : null}

        {activeTab === 'transaksi' && isAdmin ? (
          <TransactionsSection
            orders={orders}
            loading={ordersLoading}
            onOpenReceipt={(tx) => setReceiptOrder(tx)}
            onOpenCollateral={(tx) => void handleOpenCollateral(tx)}
            onSendDirectWa={(tx) => void handleRecordWaReminder(tx)}
            onOpenWaEdit={(tx) => setWaEditOrder(tx)}
            onRequestComplete={(tx) =>
              setConfirmState({
                open: true,
                title: 'Selesaikan & Kembalikan Alat?',
                description: `Status transaksi ${tx.bookingCode} (${tx.customerName}) akan diubah menjadi Selesai dan stok peralatan akan dikembalikan otomatis.`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  void handleCompleteOrder(tx);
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
            isCatalogSeeded={isCatalogSeeded}
            orders={orders}
            customers={customers}
            settings={settings}
            seeding={seedingCatalog}
            onSeedOfficialCatalog={() => void handleSeedOfficialCatalog()}
            onAddItem={handleAddItem}
            onEditItem={(item) => setEditingItem(item)}
            onDeleteItem={(item) =>
              setConfirmState({
                open: true,
                title: 'Hapus Peralatan?',
                description: `Hapus ${item.name} secara permanen dari katalog Yamaventure?`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  void handleDeleteItem(item);
                },
              })
            }
            onSaveSettings={handleSaveSettings}
            onAddCustomer={async ({ name, wa, collateralType }) => {
              await upsertCustomerRecord(name, wa, collateralType);
              showToast(`Kontak ${name} disimpan ke Buku Pelanggan.`);
            }}
            onDeleteCustomer={(cust) =>
              setConfirmState({
                open: true,
                title: 'Hapus Kontak Pelanggan?',
                description: `Hapus ${cust.name} (${cust.wa}) dari Buku Pelanggan?`,
                onConfirm: () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  void handleDeleteCustomer(cust);
                },
              })
            }
            onToast={showToast}
          />
        ) : null}
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-yama-dark text-zinc-400 py-6 pb-24 md:pb-6 border-t border-zinc-800 mt-10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-center sm:text-left">
          <div>
            <p className="text-white font-semibold">
              YAMAVENTURE OUTDOOR <span className="text-zinc-500 font-normal">· Move and Explorer</span>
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
              {user ? (
                <button
                  type="button"
                  onClick={() => switchTab('pesanan')}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                    activeTab === 'pesanan' ? 'text-yama-orange' : 'text-zinc-400'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  <span>Pesanan</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthModalOpen(true);
                  }}
                  className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold text-zinc-400 flex flex-col items-center gap-0.5"
                >
                  <GoogleIcon className="w-4 h-4" />
                  <span>Masuk</span>
                </button>
              )}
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
                <span>
                  Transaksi{urgentDueCount > 0 ? ` (${urgentDueCount})` : ''}
                </span>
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
        isSignedIn={Boolean(user && user.emailVerified)}
        isAdmin={isAdmin}
        userDisplayName={user?.displayName}
        submitting={submittingOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onSignIn={handleGoogleSignIn}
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
        onClose={() => setReceiptOrder(null)}
        onToast={showToast}
      />

      <CollateralLightboxModal
        order={collateralOrder}
        photoData={collateralPhotoData}
        loading={collateralLoading}
        onClose={() => {
          setCollateralOrder(null);
          setCollateralPhotoData(null);
        }}
      />

      <WaEditModal
        order={waEditOrder}
        initialMessage={waEditOrder ? buildWaReminderMessage(waEditOrder) : ''}
        onClose={() => setWaEditOrder(null)}
        onSend={(tx) => {
          void handleRecordWaReminder(tx);
          setWaEditOrder(null);
        }}
        onToast={showToast}
      />

      <EditItemModal
        item={editingItem}
        saving={savingItemEdit}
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

      <GoogleAuthModal
        open={authModalOpen}
        user={user}
        isAdmin={isAdmin}
        customLogo={settings.customLogo}
        loading={authLoading}
        errorMessage={authError}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onOpenMyOrders={() => switchTab('pesanan')}
        onOpenAdminPanel={() => switchTab('admin')}
      />

      {/* ==================== TOAST ==================== */}
      {toastMsg ? (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-yama-dark text-white px-4 py-3 rounded-xl shadow-2xl border border-yama-orange/40 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 z-50 no-print"
        >
          <CheckCircle className="w-4 h-4 text-yama-orange shrink-0" />
          <span>{toastMsg}</span>
        </div>
      ) : null}
    </div>
  );
}
