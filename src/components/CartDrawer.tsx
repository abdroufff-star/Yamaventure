import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  ImagePlus,
  Info,
  Instagram,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ADMIN_WA_DISPLAY,
  ADMIN_WA_NUMBER,
  COLLATERAL_TYPES,
  DEFAULT_QUICK_PICKUP_TIMES,
  INSTAGRAM_URL,
  VALIDATION_LIMITS,
} from '../data/defaults';
import type {
  CartEntry,
  CollateralType,
  CustomerRecord,
  EquipmentItem,
  PaymentMethod,
  StoreSettings,
} from '../types';
import {
  buildDynamicQris,
  buildWaLink,
  calcRentalDays,
  compressImageDataUrl,
  copyToClipboard,
  formatPickupTimeAuto,
  formatRupiah,
  getTodayStr,
} from '../utils/helpers';
import { DynamicQrCode, GearArtwork } from './BrandArtwork';

export interface CheckoutPayload {
  customerName: string;
  customerWa: string;
  startDate: string;
  endDate: string;
  pickupTime: string;
  days: number;
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  paymentMethod: PaymentMethod;
  bankSummary: string;
  collateralType: CollateralType;
  collateralOwnerName: string;
  collateralPhoto: string;
  saveToCustomerBook: boolean;
}

interface CartDrawerProps {
  open: boolean;
  cart: CartEntry[];
  items: EquipmentItem[];
  settings: StoreSettings;
  customers: CustomerRecord[];
  isAdmin: boolean;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onSubmitOrder: (payload: CheckoutPayload) => boolean;
  onToast: (msg: string) => void;
}

const addDaysToDateStr = (dateStr: string, daysToAdd: number): string => {
  const base = dateStr || getTodayStr(0);
  const d = new Date(`${base}T00:00:00`);
  d.setDate(d.getDate() + Math.max(1, daysToAdd));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const QUICK_DURATION_PRESETS = [1, 2, 3, 5, 7];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  cart,
  items,
  settings,
  customers,
  isAdmin,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  onToast,
}) => {
  const [startDate, setStartDate] = useState(() => getTodayStr(0));
  const [endDate, setEndDate] = useState(() => getTodayStr(1));
  const [pickupTime, setPickupTime] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerWa, setCustomerWa] = useState('');
  const [saveCustomer, setSaveCustomer] = useState(true);
  const [collateralType, setCollateralType] = useState<CollateralType>('e-KTP');
  const [collateralOwnerName, setCollateralOwnerName] = useState('');
  const [collateralPhoto, setCollateralPhoto] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [selectedBankId, setSelectedBankId] = useState('');

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const banks = settings.banks || [];
    if (banks.length > 0 && !banks.some((b) => b.id === selectedBankId)) {
      setSelectedBankId(banks[0].id);
    }
  }, [settings.banks, selectedBankId]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      stopCamera();
    };
  }, [open, onClose]);

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onToast('Kamera langsung tidak didukung browser ini. Gunakan tombol HP / Galeri.');
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      onToast('Izin kamera ditolak atau tidak tersedia. Gunakan tombol HP / Galeri.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    if (dataUrl.length > VALIDATION_LIMITS.COLLATERAL_PHOTO_MAX) {
      setCollateralPhoto(canvas.toDataURL('image/jpeg', 0.48));
    } else {
      setCollateralPhoto(dataUrl);
    }
    stopCamera();
    onToast('Foto jaminan berhasil diambil!');
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const compressed = await compressImageDataUrl(
          String(reader.result),
          640,
          0.68,
          VALIDATION_LIMITS.COLLATERAL_PHOTO_MAX - 5000
        );
        setCollateralPhoto(compressed);
        onToast('Foto jaminan siap digunakan!');
      } catch {
        onToast('Gagal memproses foto jaminan.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const calc = useMemo(() => {
    const days = calcRentalDays(startDate, endDate);
    let dailyTotal = 0;
    let totalUnits = 0;
    const lineItems: Array<{
      item: EquipmentItem;
      qty: number;
      dailySubtotal: number;
      lineTotal: number;
    }> = [];

    cart.forEach((entry) => {
      const item = items.find((i) => i.id === entry.itemId);
      if (item) {
        const dailySubtotal = item.price * entry.qty;
        dailyTotal += dailySubtotal;
        totalUnits += entry.qty;
        lineItems.push({
          item,
          qty: entry.qty,
          dailySubtotal,
          lineTotal: dailySubtotal * days,
        });
      }
    });

    const subtotal = dailyTotal * days;
    let discount = 0;
    let discountPercent = 0;
    let hint = '';

    if (settings.discountEnabled && settings.discountPercent > 0 && subtotal > 0) {
      const meetsDays = days >= (settings.discountMinDays || 1);
      const meetsSubtotal = subtotal >= (settings.discountMinSubtotal || 0);
      if (meetsDays && meetsSubtotal) {
        discountPercent = settings.discountPercent;
        discount = Math.round(subtotal * (discountPercent / 100));
      } else {
        const lacks: string[] = [];
        if (!meetsDays) {
          lacks.push(`tambah ${settings.discountMinDays - days} hari lagi (min. ${settings.discountMinDays} hari)`);
        }
        if (!meetsSubtotal) {
          lacks.push(`tambah belanja ${formatRupiah(settings.discountMinSubtotal - subtotal)}`);
        }
        hint = `Promo aktif: ${lacks.join(' & ')} untuk otomatis mendapat Diskon ${settings.discountPercent}%.`;
      }
    }

    const total = Math.max(0, subtotal - discount);
    return { days, dailyTotal, totalUnits, lineItems, subtotal, discount, discountPercent, total, hint };
  }, [cart, items, startDate, endDate, settings]);

  const handleSetDurationDays = (nextDays: number) => {
    const clamped = Math.max(1, Math.min(30, Math.floor(nextDays) || 1));
    setEndDate(addDaysToDateStr(startDate, clamped));
  };

  const handleSetItemQty = (item: EquipmentItem, currentQty: number, rawValue: string) => {
    const parsed = parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(item.stock, parsed));
    const delta = clamped - currentQty;
    if (delta !== 0) {
      onUpdateQty(item.id, delta);
    }
  };

  const dynamicQrisPayload = useMemo(
    () => buildDynamicQris(settings.qrisPayload, calc.total),
    [settings.qrisPayload, calc.total]
  );

  const handleAutofillCustomer = (custId: string) => {
    const found = customers.find((c) => c.id === custId);
    if (!found) return;
    setCustomerName(found.name);
    setCustomerWa(found.wa);
    if (found.collateralType) setCollateralType(found.collateralType);
    onToast(`Data ${found.name} diisi otomatis.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      onToast('Keranjang masih kosong. Pilih alat terlebih dahulu.');
      return;
    }

    const cleanName = customerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const cleanWa = customerWa.trim().slice(0, VALIDATION_LIMITS.WA_MAX);
    const cleanCollateralOwner = collateralOwnerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);

    const cleanPickupTime = formatPickupTimeAuto(pickupTime).slice(0, 25);

    if (!cleanName || cleanWa.length < VALIDATION_LIMITS.WA_MIN) {
      onToast('Lengkapi nama penyewa dan nomor WhatsApp aktif (min. 6 digit).');
      return;
    }
    if (!cleanPickupTime) {
      onToast('Ketik jam pengambilan alat terlebih dahulu (misal: 12.30 atau 15.00).');
      return;
    }
    if (!cleanCollateralOwner) {
      onToast('Masukkan keterangan jaminan atas nama siapa.');
      return;
    }

    const chosenBank =
      paymentMethod === 'Transfer'
        ? settings.banks.find((b) => b.id === selectedBankId) || settings.banks[0] || null
        : null;

    const bankSummary = chosenBank
      ? `${chosenBank.bankName} ${chosenBank.accountNumber} a.n. ${chosenBank.accountHolder}`.slice(
          0,
          VALIDATION_LIMITS.BANK_SUMMARY_MAX
        )
      : '';

    const success = onSubmitOrder({
      customerName: cleanName,
      customerWa: cleanWa,
      startDate,
      endDate,
      pickupTime: cleanPickupTime,
      days: calc.days,
      subtotal: calc.subtotal,
      discount: calc.discount,
      discountPercent: calc.discountPercent,
      total: calc.total,
      paymentMethod,
      bankSummary,
      collateralType,
      collateralOwnerName: cleanCollateralOwner,
      collateralPhoto,
      saveToCustomerBook: saveCustomer,
    });

    if (success) {
      setCustomerName('');
      setCustomerWa('');
      setCollateralOwnerName('');
      setCollateralPhoto('');
      setStartDate(getTodayStr(0));
      setEndDate(getTodayStr(1));
      setPickupTime('');
      stopCamera();
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Sewa Yamaventure Outdoor"
      className="fixed inset-0 z-50 h-[100dvh] w-full bg-yama-surface flex flex-col overflow-hidden"
    >
      {/* Slim Full-Width Top Header */}
      <header className="bg-yama-dark text-white border-b border-zinc-800 shrink-0">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-yama-orange" />
              <span className="hidden sm:inline">Kembali ke Katalog</span>
              <span className="sm:hidden">Katalog</span>
            </button>

            <div className="h-5 w-px bg-zinc-800 hidden sm:block shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-2 min-w-0">
              <ShoppingBag className="w-5 h-5 text-yama-orange shrink-0 hidden sm:block" />
              <h2 className="font-display text-base sm:text-xl font-bold tracking-wide uppercase truncate">
                Keranjang Sewa
              </h2>
              {calc.totalUnits > 0 ? (
                <span className="hidden md:inline text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap">
                  · {calc.totalUnits} unit · {calc.days} hari
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {calc.total > 0 ? (
              <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
                <span>Total</span>
                <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-yama-orange">
                  {formatRupiah(calc.total)}
                </span>
              </div>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup keranjang"
              className="w-10 h-10 rounded-xl hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8 pb-12">
          {cart.length === 0 ? (
            <div className="max-w-lg mx-auto my-8 sm:my-16 bg-white rounded-2xl border border-yama-border p-8 sm:p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-yama-surface border border-yama-border flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8 text-zinc-400" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-yama-dark">
                  Keranjang Masih Kosong
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  Pilih tenda, carrier, atau perlengkapan pendakian dari katalog terlebih dahulu untuk melihat rincian biaya sewa.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="bg-yama-orange hover:bg-yama-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Pilih Alat di Katalog</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
            >
              {/* LEFT COLUMN: Items, Duration & Schedule, Customer & Collateral */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6">
                {/* 1. Equipment Items Card */}
                <section className="bg-white rounded-2xl border border-yama-border overflow-hidden">
                  <div className="px-4 sm:px-6 py-4 border-b border-yama-border flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-yama-dark">
                        Daftar Alat Sewa
                      </h3>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums mt-0.5">
                        {calc.totalUnits} unit · Tarif harian {formatRupiah(calc.dailyTotal)}/hr
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-semibold text-yama-orange hover:text-yama-orange-hover px-3 py-2 rounded-lg hover:bg-orange-50 transition-colors whitespace-nowrap"
                    >
                      + Tambah Alat Lain
                    </button>
                  </div>

                  <div className="divide-y divide-yama-border">
                    {calc.lineItems.map(({ item, qty, lineTotal }) => (
                      <div
                        key={item.id}
                        className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-yama-dark border border-yama-border shrink-0">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <GearArtwork name={item.name} category={item.category} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="font-semibold text-sm sm:text-base text-yama-dark leading-snug">
                              {item.name}
                            </div>
                            <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">Stok {item.stock}</span>
                            </div>
                            <div className="text-xs text-zinc-600 font-mono tabular-nums">
                              {formatRupiah(item.price)}/hr × {qty} unit × {calc.days} hr
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-yama-border/70 shrink-0">
                          <div className="font-mono tabular-nums text-sm sm:text-base font-bold text-yama-orange">
                            {formatRupiah(lineTotal)}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              className="w-9 h-9 rounded-lg bg-yama-surface border border-yama-border text-yama-dark hover:text-red-600 hover:border-red-300 flex items-center justify-center transition-colors"
                              aria-label={`Kurangi ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={item.stock}
                              value={qty}
                              onChange={(e) => handleSetItemQty(item, qty, e.target.value)}
                              aria-label={`Jumlah unit ${item.name}`}
                              className="w-12 h-9 text-center bg-white border border-yama-border rounded-lg font-mono tabular-nums text-xs font-bold text-yama-dark"
                            />
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              disabled={qty >= item.stock}
                              className="w-9 h-9 rounded-lg bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-40 text-white flex items-center justify-center transition-colors"
                              aria-label={`Tambah ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              className="w-9 h-9 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center ml-0.5 transition-colors"
                              aria-label={`Hapus ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 2. Duration & Schedule Card */}
                <section className="bg-white rounded-2xl border border-yama-border p-4 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-yama-dark">
                        Durasi &amp; Jadwal Pengambilan
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Atur berapa lama sewa, tanggal ambil, dan estimasi jam pengambilan.
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-yama-orange">
                      {calc.days} Hari ({calc.days * 24} Jam)
                    </span>
                  </div>

                  {/* Editable Duration Control */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-2 sm:w-52 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSetDurationDays(calc.days - 1)}
                        disabled={calc.days <= 1}
                        aria-label="Kurangi lama sewa"
                        className="w-10 h-10 rounded-xl bg-yama-surface border border-yama-border text-yama-dark hover:border-yama-orange disabled:opacity-40 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <div className="relative flex-1">
                        <input
                          id="cart-duration-days"
                          type="number"
                          min={1}
                          max={30}
                          value={calc.days}
                          aria-label="Lama sewa dalam hari"
                          onChange={(e) => {
                            const parsed = parseInt(e.target.value, 10);
                            if (!Number.isNaN(parsed)) {
                              handleSetDurationDays(parsed);
                            }
                          }}
                          className="w-full h-10 pl-3 pr-12 bg-white border border-yama-border rounded-xl font-mono tabular-nums text-sm font-bold text-center text-yama-dark"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 pointer-events-none">
                          hari
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSetDurationDays(calc.days + 1)}
                        disabled={calc.days >= 30}
                        aria-label="Tambah lama sewa"
                        className="w-10 h-10 rounded-xl bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 flex-1">
                      {QUICK_DURATION_PRESETS.map((preset) => {
                        const active = calc.days === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleSetDurationDays(preset)}
                            className={`h-10 rounded-xl font-mono text-xs font-semibold border transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-yama-dark text-white border-yama-dark'
                                : 'bg-yama-surface text-zinc-600 border-yama-border hover:border-yama-orange hover:text-yama-dark'
                            }`}
                          >
                            {preset} hr
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Date & Time Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-yama-border">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                        Tanggal Ambil
                      </label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          setStartDate(nextStart);
                          if (nextStart) {
                            setEndDate(addDaysToDateStr(nextStart, calc.days));
                          }
                        }}
                        className="w-full h-10 px-3 bg-yama-surface border border-yama-border rounded-xl text-xs sm:text-sm font-semibold text-yama-dark"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                        Tanggal Kembali
                      </label>
                      <input
                        type="date"
                        required
                        min={addDaysToDateStr(startDate, 1)}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full h-10 px-3 bg-yama-surface border border-yama-border rounded-xl text-xs sm:text-sm font-semibold text-yama-dark"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                        Jam Pengambilan
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={25}
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        onBlur={() => {
                          const formatted = formatPickupTimeAuto(pickupTime);
                          if (formatted) setPickupTime(formatted);
                        }}
                        placeholder="Misal: 12.30 / 15.00 / 20.00"
                        className="w-full h-10 px-3 bg-yama-surface border border-yama-border rounded-xl text-xs sm:text-sm font-mono font-semibold text-yama-dark placeholder:font-sans placeholder:font-normal placeholder:text-zinc-400"
                      />
                      {pickupTime.trim() &&
                      formatPickupTimeAuto(pickupTime) !== pickupTime.trim() ? (
                        <div className="text-[11px] text-yama-orange font-semibold mt-1 font-mono">
                          Otomatis: {formatPickupTimeAuto(pickupTime)}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Quick Time Presets (Customizable by Admin) */}
                  {(() => {
                    const quickTimes = Array.isArray(settings.quickPickupTimes)
                      ? settings.quickPickupTimes
                      : DEFAULT_QUICK_PICKUP_TIMES;
                    if (quickTimes.length === 0) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-zinc-500 mr-1">Pilihan cepat jam:</span>
                        {quickTimes.map((rawPreset) => {
                          const preset = formatPickupTimeAuto(rawPreset) || rawPreset;
                          const active = formatPickupTimeAuto(pickupTime) === preset;
                          return (
                            <button
                              key={rawPreset}
                              type="button"
                              onClick={() => setPickupTime(preset)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-yama-dark text-white border-yama-dark'
                                  : 'bg-yama-surface text-zinc-600 border-yama-border hover:border-yama-orange hover:text-yama-dark'
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <p className="text-xs text-zinc-500 leading-relaxed">
                    <strong className="text-yama-dark">Keterangan:</strong> Jam pengambilan akan dikonfirmasi langsung oleh Admin Yamaventure untuk kepastian jam pengambilannya. Default sewa <strong className="text-yama-dark">1 Hari / 24 Jam</strong>.
                  </p>
                </section>

                {/* 3. Customer & Collateral Card */}
                <section className="bg-white rounded-2xl border border-yama-border p-4 sm:p-6 space-y-5">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-yama-dark">
                      Data Penyewa &amp; Identitas Jaminan
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Lengkapi kontak aktif dan identitas jaminan untuk proses pengambilan alat.
                    </p>
                  </div>

                  {isAdmin && customers.length > 0 ? (
                    <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3.5 space-y-1.5">
                      <label className="block text-xs font-semibold text-yama-dark">
                        Autofill dari Buku Pelanggan (Admin)
                      </label>
                      <select
                        defaultValue=""
                        onChange={(e) => handleAutofillCustomer(e.target.value)}
                        className="w-full h-10 px-3 bg-white border border-orange-200 rounded-lg text-xs sm:text-sm"
                      >
                        <option value="">-- Pilih pelanggan tersimpan --</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.wa})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                        Nama Lengkap Penyewa
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.NAME_MAX}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full h-11 px-3.5 bg-yama-surface border border-yama-border rounded-xl text-sm text-yama-dark"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                        Nomor WhatsApp Aktif
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={VALIDATION_LIMITS.WA_MIN}
                        maxLength={VALIDATION_LIMITS.WA_MAX}
                        value={customerWa}
                        onChange={(e) => setCustomerWa(e.target.value)}
                        placeholder="081234567890"
                        className="w-full h-11 px-3.5 bg-yama-surface border border-yama-border rounded-xl text-sm text-yama-dark"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-zinc-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveCustomer}
                      onChange={(e) => setSaveCustomer(e.target.checked)}
                      className="w-4 h-4 rounded accent-yama-orange"
                    />
                    <span>Simpan nama &amp; nomor WhatsApp ke Buku Pelanggan</span>
                  </label>

                  {/* Collateral Subsection */}
                  <div className="pt-5 border-t border-yama-border space-y-4">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-yama-dark">
                      <CreditCard className="w-4 h-4 text-yama-orange" />
                      <span>Identitas Jaminan</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                          Jenis Identitas
                        </label>
                        <select
                          value={collateralType}
                          onChange={(e) => setCollateralType(e.target.value as CollateralType)}
                          className="w-full h-11 px-3 bg-yama-surface border border-yama-border rounded-xl text-sm font-semibold text-yama-dark"
                        >
                          {COLLATERAL_TYPES.map((ct) => (
                            <option key={ct} value={ct}>
                              {ct}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="text-xs font-semibold text-zinc-600">
                            Jaminan Atas Nama
                          </label>
                          {customerName.trim() && collateralOwnerName.trim() !== customerName.trim() ? (
                            <button
                              type="button"
                              onClick={() => setCollateralOwnerName(customerName.trim())}
                              className="text-xs font-semibold text-yama-orange hover:underline whitespace-nowrap"
                            >
                              Sama dengan penyewa
                            </button>
                          ) : null}
                        </div>
                        <input
                          type="text"
                          required
                          maxLength={VALIDATION_LIMITS.NAME_MAX}
                          value={collateralOwnerName}
                          onChange={(e) => setCollateralOwnerName(e.target.value)}
                          placeholder="Nama pemilik identitas (sesuai KTP/SIM/STNK)"
                          className="w-full h-11 px-3.5 bg-yama-surface border border-yama-border rounded-xl text-sm text-yama-dark"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-zinc-500 leading-relaxed">
                      <Info className="w-4 h-4 text-yama-orange shrink-0 mt-0.5" />
                      <p>
                        Identitas jaminan disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => startCamera()}
                        className="h-11 bg-yama-dark hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold px-3 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <Camera className="w-4 h-4 text-yama-orange shrink-0" />
                        <span>Kamera Langsung</span>
                      </button>
                      <label className="h-11 bg-yama-surface hover:bg-zinc-200/70 border border-yama-border text-yama-dark text-xs sm:text-sm font-semibold px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap">
                        <ImagePlus className="w-4 h-4 text-yama-orange shrink-0" />
                        <span>Galeri HP</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoFileChange}
                        />
                      </label>
                    </div>

                    {cameraOpen ? (
                      <div className="space-y-2.5">
                        <div className="relative rounded-xl overflow-hidden bg-black aspect-video max-h-64 mx-auto">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-4 border-2 border-dashed border-yama-orange/80 rounded-lg pointer-events-none" />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="flex-1 h-10 bg-yama-orange hover:bg-yama-orange-hover text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors"
                          >
                            Jepret Foto
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = cameraFacing === 'environment' ? 'user' : 'environment';
                              setCameraFacing(next);
                              void startCamera(next);
                            }}
                            className="h-10 bg-zinc-800 hover:bg-zinc-700 text-white text-xs sm:text-sm font-semibold px-4 rounded-xl transition-colors"
                          >
                            Putar
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="h-10 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold px-4 rounded-xl transition-colors"
                          >
                            Tutup
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {collateralPhoto ? (
                      <div className="relative rounded-xl overflow-hidden border border-yama-border bg-yama-surface max-w-md">
                        <img
                          src={collateralPhoto}
                          alt="Preview Jaminan"
                          className="w-full h-44 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setCollateralPhoto('')}
                          className="absolute top-2.5 right-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Hapus Foto
                        </button>
                      </div>
                    ) : null}
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN: Payment Method & Itemized Summary + Checkout Action */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
                {/* Payment Method Card */}
                <section className="bg-white rounded-2xl border border-yama-border p-4 sm:p-6 space-y-4">
                  <h3 className="text-sm sm:text-base font-bold text-yama-dark">
                    Metode Pembayaran
                  </h3>

                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-yama-surface rounded-xl border border-yama-border">
                    {(['Tunai', 'Transfer', 'QRIS'] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`h-10 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                          paymentMethod === method
                            ? 'bg-yama-orange text-white'
                            : 'text-zinc-600 hover:text-yama-dark'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'Transfer' ? (
                    <div className="space-y-3 pt-1">
                      <div className="text-xs font-semibold text-zinc-600">
                        Pilih Rekening Transfer
                      </div>
                      {(settings.banks || []).length === 0 ? (
                        <div className="text-xs text-zinc-500">
                          Belum ada rekening bank yang diatur oleh admin.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                          {settings.banks.map((bank) => {
                            const active = bank.id === selectedBankId;
                            return (
                              <div
                                key={bank.id}
                                onClick={() => setSelectedBankId(bank.id)}
                                className={`cursor-pointer p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                                  active
                                    ? 'bg-orange-50 border-yama-orange'
                                    : 'bg-yama-surface border-yama-border hover:border-yama-orange/50'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-yama-dark font-mono truncate">
                                    {bank.bankName} — {bank.accountNumber}
                                  </div>
                                  <div className="text-[11px] text-zinc-500 truncate">
                                    a.n. {bank.accountHolder}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={async (ev) => {
                                    ev.stopPropagation();
                                    const copied = await copyToClipboard(bank.accountNumber);
                                    onToast(
                                      copied
                                        ? `No. Rekening ${bank.bankName} disalin.`
                                        : 'Gagal menyalin nomor rekening.'
                                    );
                                  }}
                                  className="shrink-0 bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                                >
                                  Salin
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div className="text-xs text-zinc-600 pt-2.5 border-t border-yama-border flex items-center justify-between">
                        <span>Nominal Transfer</span>
                        <strong className="font-mono tabular-nums text-yama-orange text-sm">
                          {formatRupiah(calc.total)}
                        </strong>
                      </div>
                    </div>
                  ) : null}

                  {paymentMethod === 'QRIS' ? (
                    <div className="pt-2 text-center space-y-2.5">
                      <div className="text-xs font-semibold text-yama-dark">
                        Scan QRIS (Nominal Otomatis Terinput)
                      </div>
                      <div className="bg-yama-surface p-3 rounded-xl inline-block border border-yama-border">
                        <DynamicQrCode payload={dynamicQrisPayload} size={172} />
                      </div>
                      <div className="text-xs text-zinc-600">
                        Total Bayar:{' '}
                        <strong className="font-mono tabular-nums text-yama-orange text-sm">
                          {formatRupiah(calc.total)}
                        </strong>
                      </div>
                    </div>
                  ) : null}
                </section>

                {/* Itemized Order Summary & Dominant Submit Action */}
                <section className="bg-yama-dark text-white rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold tracking-wide text-white">
                      Rincian Biaya Sewa
                    </h3>
                    <span className="font-mono tabular-nums text-xs text-zinc-400">
                      {calc.totalUnits} unit · {calc.days} hr
                    </span>
                  </div>

                  <div className="space-y-2 pb-3 border-b border-zinc-800 max-h-56 overflow-y-auto pr-1">
                    {calc.lineItems.map(({ item, qty, lineTotal }) => (
                      <div key={item.id} className="flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0 text-zinc-200">
                          <span className="font-medium block truncate">{item.name}</span>
                          <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
                            {qty} unit × {formatRupiah(item.price)} × {calc.days} hr
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-semibold text-white shrink-0">
                          {formatRupiah(lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-zinc-300">
                      <span>Total Alat / Hari</span>
                      <span className="font-mono tabular-nums">
                        {calc.totalUnits} unit · {formatRupiah(calc.dailyTotal)}/hr
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>Durasi Sewa</span>
                      <span className="font-mono tabular-nums font-bold text-white">
                        {calc.days} Hari ({calc.days * 24} Jam)
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatRupiah(calc.subtotal)}</span>
                    </div>
                    {calc.discount > 0 ? (
                      <div className="flex justify-between text-emerald-400 font-semibold">
                        <span>Diskon Otomatis ({calc.discountPercent}%)</span>
                        <span className="font-mono tabular-nums">
                          - {formatRupiah(calc.discount)}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {calc.hint ? (
                    <div className="bg-yama-orange/15 border border-yama-orange/30 text-orange-200 rounded-xl px-3.5 py-2.5 text-xs leading-snug">
                      {calc.hint}
                    </div>
                  ) : null}

                  <div className="flex justify-between items-baseline pt-3 border-t border-zinc-700">
                    <span className="text-sm font-semibold text-zinc-200">Total Bayar</span>
                    <span className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-yama-orange">
                      {formatRupiah(calc.total)}
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="submit"
                      disabled={cart.length === 0}
                      className="w-full h-12 bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white font-semibold px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>
                        {isAdmin
                          ? 'Konfirmasi & Buat Struk'
                          : 'Selesaikan Order & Kirim ke WA Admin'}
                      </span>
                    </button>
                    {!isAdmin ? (
                      <p className="text-[11px] text-zinc-400 text-center leading-relaxed">
                        Setelah selesai, rincian order siap dikirim langsung ke WA Admin Yamaventure untuk diproses.
                      </p>
                    ) : null}
                  </div>
                </section>

                {/* Contact Help */}
                <div className="bg-white rounded-2xl border border-yama-border p-4 text-center space-y-2.5">
                  <p className="text-xs text-zinc-500">Butuh bantuan pemesanan? Hubungi Admin:</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={buildWaLink(
                        ADMIN_WA_NUMBER,
                        'Halo Admin Yamaventure Outdoor, saya butuh bantuan pemesanan alat.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>{ADMIN_WA_DISPLAY}</span>
                    </a>
                    <a
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Instagram className="w-4 h-4 text-yama-orange shrink-0" />
                      <span>@yamaventure</span>
                    </a>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
