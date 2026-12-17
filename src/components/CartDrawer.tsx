import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
  formatRupiah,
  getTodayStr,
} from '../utils/helpers';
import { DynamicQrCode } from './BrandArtwork';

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
  const [pickupTime, setPickupTime] = useState('09:00');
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
    if (!open) stopCamera();
    return () => stopCamera();
  }, [open]);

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
    cart.forEach((entry) => {
      const item = items.find((i) => i.id === entry.itemId);
      if (item) dailyTotal += item.price * entry.qty;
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
    return { days, subtotal, discount, discountPercent, total, hint };
  }, [cart, items, startDate, endDate, settings]);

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

    if (!cleanName || cleanWa.length < VALIDATION_LIMITS.WA_MIN) {
      onToast('Lengkapi nama penyewa dan nomor WhatsApp aktif (min. 6 digit).');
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
      pickupTime: pickupTime || '09:00',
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
      setPickupTime('09:00');
      stopCamera();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        aria-hidden="true"
      />

      <aside className="relative z-10 h-[100dvh] w-full max-w-md bg-white shadow-2xl flex flex-col sm:rounded-l-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-yama-dark text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-yama-orange" />
            <h3 className="font-display text-lg font-bold tracking-wide uppercase">
              Keranjang Sewa
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Items List */}
          {cart.length === 0 ? (
            <div className="bg-yama-surface rounded-xl p-6 text-center border border-dashed border-yama-border space-y-2">
              <ShoppingBag className="w-8 h-8 text-zinc-300 mx-auto" />
              <p className="text-xs font-semibold text-zinc-600">Keranjang masih kosong</p>
              <p className="text-xs text-zinc-400">
                Pilih peralatan outdoor dari katalog terlebih dahulu.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cart.map((entry) => {
                const item = items.find((i) => i.id === entry.itemId);
                if (!item) return null;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-yama-surface p-3 rounded-xl border border-yama-border"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-yama-dark truncate">
                        {item.name}
                      </div>
                      <div className="font-mono tabular-nums text-xs text-yama-orange font-semibold">
                        {formatRupiah(item.price)} / hari
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        className="w-8 h-8 rounded-lg bg-white border border-yama-border text-yama-dark hover:text-red-600 flex items-center justify-center"
                        aria-label={`Kurangi ${item.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono tabular-nums text-xs font-bold">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        disabled={entry.qty >= item.stock}
                        className="w-8 h-8 rounded-lg bg-yama-orange disabled:opacity-40 text-white flex items-center justify-center"
                        aria-label={`Tambah ${item.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 ml-0.5"
                        aria-label={`Hapus ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Checkout Form */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-yama-border">
            {isAdmin && customers.length > 0 ? (
              <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3 space-y-1.5">
                <label className="block text-xs font-semibold text-yama-dark">
                  Autofill dari Buku Pelanggan (Admin)
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => handleAutofillCustomer(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-orange-200 rounded-lg text-xs"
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

            {/* Dates */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setStartDate(nextStart);
                      if (nextStart && (!endDate || endDate <= nextStart)) {
                        const d = new Date(`${nextStart}T00:00:00`);
                        d.setDate(d.getDate() + 1);
                        const y = d.getFullYear();
                        const m = String(d.getMonth() + 1).padStart(2, '0');
                        const day = String(d.getDate()).padStart(2, '0');
                        setEndDate(`${y}-${m}-${day}`);
                      }
                    }}
                    className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Jam Pengambilan Alat (WIB)
                </label>
                <input
                  type="time"
                  required
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs font-mono font-semibold"
                />
              </div>
              <div className="text-[11px] text-zinc-500 leading-relaxed">
                <strong className="text-yama-dark">Keterangan:</strong> Jam pengambilan akan dikonfirmasi langsung oleh Admin Yamaventure untuk kepastian jam pengambilannya. Default sewa <strong className="text-yama-dark">1 Hari / 24 Jam</strong>.
              </div>
            </div>

            {/* Customer Details */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Nama Lengkap Penyewa
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.NAME_MAX}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3.5 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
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
                  className="w-full px-3.5 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveCustomer}
                  onChange={(e) => setSaveCustomer(e.target.checked)}
                  className="rounded accent-yama-orange"
                />
                <span>Simpan nama & nomor WhatsApp ke Buku Pelanggan</span>
              </label>
            </div>

            {/* Collateral Section */}
            <div className="bg-yama-surface rounded-xl p-3.5 border border-yama-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-yama-dark flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-yama-orange" />
                  <span>Identitas Jaminan</span>
                </label>
                <select
                  value={collateralType}
                  onChange={(e) => setCollateralType(e.target.value as CollateralType)}
                  className="px-2.5 py-1.5 bg-white border border-yama-border rounded-lg text-xs font-semibold"
                >
                  {COLLATERAL_TYPES.map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-zinc-600">
                    Jaminan Atas Nama
                  </label>
                  {customerName.trim() && collateralOwnerName.trim() !== customerName.trim() ? (
                    <button
                      type="button"
                      onClick={() => setCollateralOwnerName(customerName.trim())}
                      className="text-[11px] font-semibold text-yama-orange hover:underline"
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
                  className="w-full px-3 py-2 bg-white border border-yama-border rounded-xl text-xs"
                />
              </div>

              <div className="flex items-start gap-2 text-[11px] text-zinc-600 leading-relaxed">
                <Info className="w-4 h-4 text-yama-orange shrink-0 mt-0.5" />
                <p>
                  Identitas jaminan disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="flex-1 bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-yama-orange" />
                  <span>Kamera Langsung</span>
                </button>
                <label className="flex-1 bg-white hover:bg-zinc-100 border border-yama-border text-yama-dark text-xs font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5 text-yama-orange" />
                  <span>HP / Galeri</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handlePhotoFileChange}
                  />
                </label>
              </div>

              {cameraOpen ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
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
                      className="flex-1 bg-yama-orange text-white text-xs font-semibold py-2 rounded-xl"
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
                      className="bg-zinc-800 text-white text-xs font-semibold px-3 py-2 rounded-xl"
                    >
                      Putar
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="bg-red-600 text-white text-xs font-semibold px-3 py-2 rounded-xl"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : null}

              {collateralPhoto ? (
                <div className="relative rounded-xl overflow-hidden border border-yama-border bg-white">
                  <img
                    src={collateralPhoto}
                    alt="Preview Jaminan"
                    className="w-full h-36 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setCollateralPhoto('')}
                    className="absolute top-2 right-2 bg-red-600 text-white text-xs font-semibold px-2.5 py-1 rounded-lg"
                  >
                    Hapus
                  </button>
                </div>
              ) : null}
            </div>

            {/* Payment Method */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-yama-dark">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-yama-surface rounded-xl border border-yama-border">
                {(['Tunai', 'Transfer', 'QRIS'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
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
                <div className="bg-yama-surface rounded-xl p-3.5 border border-yama-border space-y-2.5">
                  <div className="text-xs font-semibold text-yama-dark">
                    Pilih Rekening Transfer
                  </div>
                  {(settings.banks || []).length === 0 ? (
                    <div className="text-xs text-zinc-500">
                      Belum ada rekening bank yang diatur oleh admin.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {settings.banks.map((bank) => {
                        const active = bank.id === selectedBankId;
                        return (
                          <div
                            key={bank.id}
                            onClick={() => setSelectedBankId(bank.id)}
                            className={`cursor-pointer p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                              active
                                ? 'bg-orange-50 border-yama-orange'
                                : 'bg-white border-yama-border hover:border-yama-orange/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-yama-dark font-mono">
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
                              className="shrink-0 bg-yama-dark hover:bg-yama-orange text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition-colors"
                            >
                              Salin
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="text-xs text-zinc-600 pt-2 border-t border-yama-border flex items-center justify-between">
                    <span>Nominal Transfer</span>
                    <strong className="font-mono tabular-nums text-yama-orange text-sm">
                      {formatRupiah(calc.total)}
                    </strong>
                  </div>
                </div>
              ) : null}

              {paymentMethod === 'QRIS' ? (
                <div className="bg-yama-surface rounded-xl p-4 border border-yama-border text-center space-y-2.5">
                  <div className="text-xs font-semibold text-yama-dark">
                    Scan QRIS (Nominal Otomatis Terinput)
                  </div>
                  <div className="bg-white p-3 rounded-xl inline-block border border-yama-border">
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
            </div>

            {/* Order Summary */}
            <div className="bg-yama-dark text-white rounded-xl p-4 space-y-2 text-xs">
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
                  <span className="font-mono tabular-nums">- {formatRupiah(calc.discount)}</span>
                </div>
              ) : null}
              {calc.hint ? (
                <div className="bg-yama-orange/15 border border-yama-orange/30 text-orange-200 rounded-lg px-3 py-2 text-[11px] leading-snug">
                  {calc.hint}
                </div>
              ) : null}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-zinc-700">
                <span>Total Bayar</span>
                <span className="font-mono tabular-nums text-yama-orange">
                  {formatRupiah(calc.total)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white font-semibold py-3.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>{isAdmin ? 'Konfirmasi & Buat Struk' : 'Selesaikan Order & Kirim ke WA Admin'}</span>
              </button>
              {!isAdmin ? (
                <p className="text-[11px] text-zinc-500 text-center">
                  Setelah selesai, rincian order siap dikirim langsung ke WA Admin Yamaventure untuk diproses.
                </p>
              ) : null}
            </div>

            {/* Contact Help */}
            <div className="pt-2 border-t border-yama-border text-center space-y-2">
              <p className="text-[11px] text-zinc-500">Butuh bantuan pemesanan? Hubungi Admin:</p>
              <div className="flex items-center gap-2">
                <a
                  href={buildWaLink(
                    ADMIN_WA_NUMBER,
                    'Halo Admin Yamaventure Outdoor, saya butuh bantuan pemesanan alat.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold py-2 px-2.5 rounded-lg flex items-center justify-center gap-1 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{ADMIN_WA_DISPLAY}</span>
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-yama-dark hover:bg-zinc-800 text-white text-[11px] font-semibold py-2 px-2.5 rounded-lg flex items-center justify-center gap-1 transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 text-yama-orange" />
                  <span>@yamaventure</span>
                </a>
              </div>
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
};
