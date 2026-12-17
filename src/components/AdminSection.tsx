import React, { useEffect, useState } from 'react';
import jsQR from 'jsqr';
import {
  Building2,
  Clock,
  Download,
  Image as ImageIcon,
  KeyRound,
  Percent,
  PlusCircle,
  QrCode,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  COLLATERAL_TYPES,
  DEFAULT_QUICK_PICKUP_TIMES,
  DEMO_QRIS_STATIC,
  VALIDATION_LIMITS,
} from '../data/defaults';
import type {
  BankAccount,
  CollateralType,
  CustomerRecord,
  EquipmentCategory,
  EquipmentItem,
  RentalOrder,
  StoreSettings,
} from '../types';
import {
  buildDynamicQris,
  buildWaLink,
  compressImageDataUrl,
  downloadCsv,
  formatPickupTimeAuto,
  formatRupiah,
  getDiscountPromoText,
  getDueStatus,
} from '../utils/helpers';
import { BrandLogo, DynamicQrCode } from './BrandArtwork';

interface AdminSectionProps {
  items: EquipmentItem[];
  orders: RentalOrder[];
  customers: CustomerRecord[];
  settings: StoreSettings;
  onResetDemoData: () => void;
  onAddItem: (item: {
    name: string;
    category: EquipmentCategory;
    price: number;
    stock: number;
    image: string;
  }) => Promise<void> | void;
  onEditItem: (item: EquipmentItem) => void;
  onDeleteItem: (item: EquipmentItem) => void;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void> | void;
  onAddCustomer: (data: {
    name: string;
    wa: string;
    collateralType: CollateralType;
  }) => Promise<void> | void;
  onDeleteCustomer: (cust: CustomerRecord) => void;
  onChangePassword: (oldPass: string, newPass: string) => boolean;
  onToast: (msg: string) => void;
}

export const AdminSection: React.FC<AdminSectionProps> = ({
  items,
  orders,
  customers,
  settings,
  onResetDemoData,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onSaveSettings,
  onAddCustomer,
  onDeleteCustomer,
  onChangePassword,
  onToast,
}) => {
  // Add equipment form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<EquipmentCategory>('Tenda');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('5');
  const [newImage, setNewImage] = useState('');
  const [addingItem, setAddingItem] = useState(false);
  const [itemSearch, setItemSearch] = useState('');

  // Discount settings form
  const [discEnabled, setDiscEnabled] = useState(settings.discountEnabled);
  const [discPercent, setDiscPercent] = useState(settings.discountPercent);
  const [discMinDays, setDiscMinDays] = useState(settings.discountMinDays);
  const [discMinSubtotal, setDiscMinSubtotal] = useState(settings.discountMinSubtotal);
  const [savingDiscount, setSavingDiscount] = useState(false);

  // Payment settings (Banks + QRIS)
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('Yamaventure Outdoor');
  const [qrisInput, setQrisInput] = useState(settings.qrisPayload);
  const [savingPayment, setSavingPayment] = useState(false);

  // Customer book
  const [custSearch, setCustSearch] = useState('');
  const [custName, setCustName] = useState('');
  const [custWa, setCustWa] = useState('');
  const [custCollateral, setCustCollateral] = useState<CollateralType>('e-KTP');

  // Quick pickup time presets
  const [newQuickTime, setNewQuickTime] = useState('');

  // Admin password change
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');

  useEffect(() => {
    setDiscEnabled(settings.discountEnabled);
    setDiscPercent(settings.discountPercent);
    setDiscMinDays(settings.discountMinDays);
    setDiscMinSubtotal(settings.discountMinSubtotal);
    setQrisInput(settings.qrisPayload);
  }, [settings]);

  const totalRev = orders.reduce((s, o) => s + (o.total || 0), 0);
  const activeCount = orders.filter((o) => o.status !== 'Selesai').length;
  const dueCount = orders.filter((o) => getDueStatus(o).urgent).length;

  const filteredItems = items.filter((i) => {
    const q = itemSearch.toLowerCase().trim();
    return i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
  });

  const filteredCustomers = customers.filter((c) => {
    const q = custSearch.toLowerCase().trim();
    return c.name.toLowerCase().includes(q) || c.wa.includes(q);
  });

  const handleNewImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const compressed = await compressImageDataUrl(
          String(reader.result),
          540,
          0.68,
          VALIDATION_LIMITS.IMAGE_MAX - 5000
        );
        setNewImage(compressed);
        onToast('Foto barang siap disimpan.');
      } catch {
        onToast('Gagal memuat gambar barang.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newPrice);
    const stockNum = Number(newStock);
    if (!newName.trim() || Number.isNaN(priceNum) || priceNum < 0) return;

    setAddingItem(true);
    try {
      await onAddItem({
        name: newName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
        category: newCategory,
        price: Math.round(priceNum),
        stock: Math.max(0, Math.min(1000, Math.round(stockNum || 0))),
        image: newImage,
      });
      setNewName('');
      setNewPrice('');
      setNewStock('5');
      setNewImage('');
    } finally {
      setAddingItem(false);
    }
  };

  const handleSaveDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDiscount(true);
    try {
      await onSaveSettings({
        ...settings,
        discountEnabled: discEnabled,
        discountPercent: Math.min(100, Math.max(0, Math.round(discPercent))),
        discountMinDays: Math.min(365, Math.max(1, Math.round(discMinDays))),
        discountMinSubtotal: Math.max(0, Math.round(discMinSubtotal)),
      });
      onToast('Pengaturan diskon otomatis disimpan.');
    } finally {
      setSavingDiscount(false);
    }
  };

  const currentQuickTimes = Array.isArray(settings.quickPickupTimes)
    ? settings.quickPickupTimes
    : DEFAULT_QUICK_PICKUP_TIMES;

  const handleAddQuickTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatPickupTimeAuto(newQuickTime).slice(0, 25);
    if (!formatted) {
      onToast('Ketik jam terlebih dahulu (misal: 09.30 atau 18.00).');
      return;
    }
    if (currentQuickTimes.length >= 12) {
      onToast('Maksimal 12 pilihan cepat jam pengambilan.');
      return;
    }
    if (currentQuickTimes.some((t) => formatPickupTimeAuto(t) === formatted)) {
      onToast(`Jam "${formatted}" sudah ada dalam daftar.`);
      return;
    }
    await onSaveSettings({
      ...settings,
      quickPickupTimes: [...currentQuickTimes, formatted],
    });
    setNewQuickTime('');
    onToast(`Pilihan jam cepat "${formatted}" ditambahkan.`);
  };

  const handleRemoveQuickTime = async (target: string) => {
    await onSaveSettings({
      ...settings,
      quickPickupTimes: currentQuickTimes.filter((t) => t !== target),
    });
    onToast(`Pilihan jam "${target}" dihapus.`);
  };

  const handleResetQuickTimes = async () => {
    await onSaveSettings({
      ...settings,
      quickPickupTimes: [...DEFAULT_QUICK_PICKUP_TIMES],
    });
    onToast('Pilihan cepat jam dikembalikan ke bawaan.');
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) return;
    if (settings.banks.length >= VALIDATION_LIMITS.MAX_BANKS) {
      onToast(`Maksimal ${VALIDATION_LIMITS.MAX_BANKS} rekening bank.`);
      return;
    }
    const nextBank: BankAccount = {
      id: 'bank-' + Date.now(),
      bankName: bankName.trim().slice(0, 40),
      accountNumber: accountNumber.trim().slice(0, 40),
      accountHolder: accountHolder.trim().slice(0, 80),
    };
    setSavingPayment(true);
    try {
      await onSaveSettings({
        ...settings,
        banks: [...settings.banks, nextBank],
      });
      setBankName('');
      setAccountNumber('');
      onToast(`Rekening ${nextBank.bankName} ditambahkan.`);
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeleteBank = async (bankId: string) => {
    setSavingPayment(true);
    try {
      await onSaveSettings({
        ...settings,
        banks: settings.banks.filter((b) => b.id !== bankId),
      });
      onToast('Rekening bank dihapus.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDecodeQrisImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded && decoded.data) {
          setQrisInput(decoded.data.slice(0, VALIDATION_LIMITS.QRIS_MAX));
          onToast('Payload QRIS berhasil dibaca dari gambar! Klik Simpan QRIS.');
        } else {
          onToast('QRIS tidak terbaca dari gambar. Pastikan gambar jelas dan tidak terpotong.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveQris = async () => {
    setSavingPayment(true);
    try {
      await onSaveSettings({
        ...settings,
        qrisPayload: (qrisInput.trim() || DEMO_QRIS_STATIC).slice(0, VALIDATION_LIMITS.QRIS_MAX),
      });
      onToast('Payload QRIS dinamis berhasil disimpan.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const compressed = await compressImageDataUrl(
          String(reader.result),
          280,
          0.8,
          VALIDATION_LIMITS.LOGO_MAX - 5000
        );
        await onSaveSettings({ ...settings, customLogo: compressed });
        onToast('Logo aplikasi diperbarui.');
      } catch {
        onToast('Gagal mengunggah logo.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || custWa.trim().length < VALIDATION_LIMITS.WA_MIN) {
      onToast('Masukkan nama dan nomor WhatsApp minimal 6 digit.');
      return;
    }
    await onAddCustomer({
      name: custName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
      wa: custWa.trim().slice(0, VALIDATION_LIMITS.WA_MAX),
      collateralType: custCollateral,
    });
    setCustName('');
    setCustWa('');
  };

  const handleExportCustomers = () => {
    const headers = ['Nama Penyewa', 'WhatsApp', 'Jaminan', 'Total Sewa'];
    const rows = customers.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      `'${c.wa}`,
      `"${c.collateralType}"`,
      c.totalRentals || 1,
    ]);
    downloadCsv('Pelanggan_Yamaventure.csv', headers, rows);
    onToast('Buku pelanggan berhasil diunduh.');
  };

  const discountPreviewText = getDiscountPromoText({
    ...settings,
    discountEnabled: discEnabled,
    discountPercent: discPercent,
    discountMinDays: discMinDays,
    discountMinSubtotal: discMinSubtotal,
  });

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-yama-dark">
            Panel <span className="text-yama-orange">Admin</span>
          </h2>
          <p className="text-sm text-zinc-500">
            Kelola inventaris barang, diskon keranjang, rekening transfer, QRIS dinamis, buku pelanggan, logo, dan password admin.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemoData}
          className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 hover:border-red-600 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Data Demo</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-yama-border">
          <div className="text-xs text-zinc-500 font-medium">Total Pendapatan</div>
          <div className="font-mono tabular-nums text-lg sm:text-xl font-bold text-yama-orange mt-1">
            {formatRupiah(totalRev)}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-yama-border">
          <div className="text-xs text-zinc-500 font-medium">Transaksi Aktif</div>
          <div className="font-mono tabular-nums text-lg sm:text-xl font-bold text-yama-dark mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-yama-border">
          <div className="text-xs text-zinc-500 font-medium">Perlu Dikembalikan</div>
          <div className="font-mono tabular-nums text-lg sm:text-xl font-bold text-red-600 mt-1">
            {dueCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-yama-border">
          <div className="text-xs text-zinc-500 font-medium">Total Item Katalog</div>
          <div className="font-mono tabular-nums text-lg sm:text-xl font-bold text-yama-dark mt-1">
            {items.length}
          </div>
        </div>
      </div>

      {/* Inventory Management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-yama-orange" />
            <span>Tambah Peralatan Baru</span>
          </h3>

          <form onSubmit={handleCreateItem} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Nama Peralatan
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.NAME_MAX}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: Tenda Kap 4 Double Layer"
                className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">Kategori</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EquipmentCategory)}
                  className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm"
                >
                  <option value="Tenda">Tenda</option>
                  <option value="Tas">Tas</option>
                  <option value="Perlengkapan">Perlengkapan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Harga / Hari (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={500}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="20000"
                  className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Stok Awal</label>
              <input
                type="number"
                required
                min={0}
                max={1000}
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Foto Barang (Opsional)
              </label>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-yama-surface border border-yama-border flex items-center justify-center overflow-hidden shrink-0 text-zinc-400">
                  {newImage ? (
                    <img src={newImage} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-5 h-5" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-yama-orange" />
                    <span>Pilih Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleNewImageUpload}
                    />
                  </label>
                  {newImage ? (
                    <button
                      type="button"
                      onClick={() => setNewImage('')}
                      className="text-xs text-red-600 font-semibold"
                    >
                      Hapus
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={addingItem}
              className="w-full bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              {addingItem ? 'Menyimpan...' : 'Simpan ke Katalog'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-yama-border overflow-hidden flex flex-col">
          <div className="p-4 sm:px-5 border-b border-yama-border flex items-center justify-between gap-2">
            <h3 className="font-semibold text-sm text-yama-dark">
              Daftar Inventaris ({items.length})
            </h3>
            <input
              type="text"
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
              placeholder="Cari barang..."
              className="px-3 py-1.5 bg-yama-surface border border-yama-border rounded-xl text-xs w-40 sm:w-56"
            />
          </div>
          <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-yama-surface text-zinc-500 text-xs sticky top-0 border-b border-yama-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">Barang</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold text-right">Harga</th>
                  <th className="px-4 py-3 font-semibold text-right">Stok</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-yama-border">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-yama-surface/60">
                    <td className="px-4 py-3 font-semibold text-yama-dark">{item.name}</td>
                    <td className="px-4 py-3 text-xs text-zinc-500">{item.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-yama-orange">
                      {formatRupiah(item.price)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <span className={item.stock <= 0 ? 'text-red-600 font-bold' : 'font-semibold'}>
                        {item.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="bg-yama-surface hover:bg-yama-dark hover:text-white text-yama-dark px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item)}
                          className="bg-red-50 hover:bg-red-600 hover:text-white text-red-600 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Discount Settings */}
      <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-yama-border">
          <div>
            <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
              <Percent className="w-4 h-4 text-yama-orange" />
              <span>Pengaturan Diskon Otomatis Keranjang</span>
            </h3>
            <p className="text-xs text-zinc-500">
              Potongan otomatis yang langsung aktif di keranjang seluruh penyewa.
            </p>
          </div>
          <span
            className={`text-xs font-semibold ${
              discEnabled ? 'text-emerald-700' : 'text-zinc-500'
            }`}
          >
            {discEnabled ? 'Diskon Aktif' : 'Diskon Nonaktif'}
          </span>
        </div>

        <form onSubmit={handleSaveDiscount} className="space-y-4">
          <label className="flex items-center justify-between gap-3 bg-yama-surface p-3.5 rounded-xl border border-yama-border cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-yama-dark">
                Aktifkan Diskon Otomatis di Keranjang
              </div>
              <div className="text-[11px] text-zinc-500">
                Total bayar otomatis terpotong ketika syarat durasi dan minimal belanja terpenuhi.
              </div>
            </div>
            <input
              type="checkbox"
              checked={discEnabled}
              onChange={(e) => setDiscEnabled(e.target.checked)}
              className="w-5 h-5 accent-yama-orange rounded cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Persentase Diskon (%)
              </label>
              <input
                type="number"
                required
                min={0}
                max={100}
                value={discPercent}
                onChange={(e) => setDiscPercent(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Minimal Lama Sewa (Hari)
              </label>
              <input
                type="number"
                required
                min={1}
                max={365}
                value={discMinDays}
                onChange={(e) => setDiscMinDays(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Minimal Belanja (Rp)
              </label>
              <input
                type="number"
                required
                min={0}
                step={5000}
                value={discMinSubtotal}
                onChange={(e) => setDiscMinSubtotal(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-zinc-600">
              Preview promo:{' '}
              <strong className="text-yama-orange">
                {discountPreviewText || 'Diskon dinonaktifkan'}
              </strong>
            </div>
            <button
              type="submit"
              disabled={savingDiscount}
              className="bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors"
            >
              {savingDiscount ? 'Menyimpan...' : 'Simpan Pengaturan Diskon'}
            </button>
          </div>
        </form>
      </div>

      {/* Custom Quick Pickup Times */}
      <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
              <Clock className="w-4 h-4 text-yama-orange" />
              <span>Pilihan Cepat Jam Pengambilan</span>
            </h3>
            <p className="text-xs text-zinc-500">
              Atur tombol jam cepat yang tampil di Keranjang Sewa. Ketik jam saja (misal 09.30 atau 19.00), keterangan Pagi/Siang/Sore/Malam ditambahkan otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleResetQuickTimes()}
            className="text-xs font-semibold text-zinc-600 hover:text-yama-dark bg-yama-surface hover:bg-zinc-200/70 border border-yama-border px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {currentQuickTimes.length === 0 ? (
            <div className="text-xs text-zinc-400">
              Belum ada pilihan cepat jam. Tambahkan jam di bawah agar muncul sebagai tombol cepat di Keranjang Sewa.
            </div>
          ) : (
            currentQuickTimes.map((timeLabel) => (
              <div
                key={timeLabel}
                className="inline-flex items-center gap-1.5 bg-yama-surface border border-yama-border pl-3 pr-1.5 py-1.5 rounded-xl text-xs font-mono font-semibold text-yama-dark"
              >
                <span>{formatPickupTimeAuto(timeLabel) || timeLabel}</span>
                <button
                  type="button"
                  onClick={() => void handleRemoveQuickTime(timeLabel)}
                  aria-label={`Hapus jam ${timeLabel}`}
                  className="w-6 h-6 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => void handleAddQuickTime(e)}
          className="flex flex-col sm:flex-row sm:items-start gap-2.5 pt-3 border-t border-yama-border"
        >
          <div className="flex-1 space-y-1">
            <input
              type="text"
              maxLength={25}
              value={newQuickTime}
              onChange={(e) => setNewQuickTime(e.target.value)}
              placeholder="Ketik jam baru, misal: 09.30 atau 16.00 atau 21.00"
              className="w-full h-10 px-3.5 bg-yama-surface border border-yama-border rounded-xl text-xs sm:text-sm font-mono font-semibold text-yama-dark placeholder:font-sans placeholder:font-normal placeholder:text-zinc-400"
            />
            {newQuickTime.trim() ? (
              <div className="text-[11px] text-yama-orange font-semibold font-mono px-1">
                Akan tersimpan sebagai: {formatPickupTimeAuto(newQuickTime)}
              </div>
            ) : null}
          </div>
          <button
            type="submit"
            className="h-10 bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-5 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            + Tambah Jam Cepat
          </button>
        </form>
      </div>

      {/* Multi-Bank & Dynamic QRIS Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <Building2 className="w-4 h-4 text-yama-orange" />
            <span>Rekening Transfer Multi-Bank</span>
          </h3>

          <div className="space-y-2">
            {settings.banks.length === 0 ? (
              <div className="text-xs text-zinc-400">Belum ada rekening bank.</div>
            ) : (
              settings.banks.map((bank) => (
                <div
                  key={bank.id}
                  className="flex items-center justify-between gap-2 bg-yama-surface p-3 rounded-xl border border-yama-border"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-yama-dark">
                      {bank.bankName} — {bank.accountNumber}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      a.n. {bank.accountHolder}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingPayment}
                    onClick={() => handleDeleteBank(bank.id)}
                    aria-label={`Hapus rekening ${bank.bankName}`}
                    className="p-2 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddBank} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-yama-border">
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Bank (BCA/BRI)"
              className="px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs"
            />
            <input
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="No. Rekening"
              className="px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs font-mono"
            />
            <input
              type="text"
              required
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Atas Nama"
              className="px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs"
            />
            <button
              type="submit"
              disabled={savingPayment}
              className="sm:col-span-3 bg-yama-dark hover:bg-yama-orange disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition-colors"
            >
              + Tambah Rekening Bank
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <QrCode className="w-4 h-4 text-yama-orange" />
            <span>QRIS Statis ke Dinamis (Otomatis Nominal)</span>
          </h3>
          <p className="text-xs text-zinc-500">
            Unggah gambar QRIS statis toko Anda untuk membaca string EMVCo otomatis, atau tempel payload QRIS secara manual.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="bg-yama-surface p-2.5 rounded-xl border border-yama-border shrink-0">
              <DynamicQrCode payload={buildDynamicQris(qrisInput, 50000)} size={120} />
              <div className="text-[10px] text-center text-zinc-500 mt-1 font-mono">
                Tes Rp 50.000
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <label className="inline-flex items-center gap-1.5 bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-yama-orange" />
                <span>Unggah Gambar QRIS Statis</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleDecodeQrisImage}
                />
              </label>

              <textarea
                rows={3}
                maxLength={VALIDATION_LIMITS.QRIS_MAX}
                value={qrisInput}
                onChange={(e) => setQrisInput(e.target.value)}
                placeholder="000201010211..."
                className="w-full p-2.5 bg-yama-surface border border-yama-border rounded-xl text-[11px] font-mono"
              />

              <button
                type="button"
                disabled={savingPayment}
                onClick={handleSaveQris}
                className="w-full bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-xl transition-colors"
              >
                {savingPayment ? 'Menyimpan...' : 'Simpan Payload QRIS'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Book */}
      <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
              <Users className="w-4 h-4 text-yama-orange" />
              <span>Buku Pelanggan Tersimpan ({customers.length})</span>
            </h3>
            <p className="text-xs text-zinc-500">
              Data kontak penyewa tersimpan otomatis saat checkout untuk memudahkan sewa berikutnya.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={custSearch}
              onChange={(e) => setCustSearch(e.target.value)}
              placeholder="Cari nama / WA..."
              className="px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-xs"
            />
            <button
              type="button"
              onClick={handleExportCustomers}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleCreateCustomer}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-yama-surface p-3 rounded-xl border border-yama-border"
        >
          <input
            type="text"
            required
            maxLength={VALIDATION_LIMITS.NAME_MAX}
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            placeholder="Nama Penyewa"
            className="px-3 py-2 bg-white border border-yama-border rounded-lg text-xs"
          />
          <input
            type="tel"
            required
            minLength={VALIDATION_LIMITS.WA_MIN}
            maxLength={VALIDATION_LIMITS.WA_MAX}
            value={custWa}
            onChange={(e) => setCustWa(e.target.value)}
            placeholder="No. WhatsApp (08...)"
            className="px-3 py-2 bg-white border border-yama-border rounded-lg text-xs font-mono"
          />
          <select
            value={custCollateral}
            onChange={(e) => setCustCollateral(e.target.value as CollateralType)}
            className="px-3 py-2 bg-white border border-yama-border rounded-lg text-xs"
          >
            {COLLATERAL_TYPES.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            + Simpan Kontak
          </button>
        </form>

        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-yama-surface text-zinc-500 text-xs sticky top-0 border-b border-yama-border">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Nama Penyewa</th>
                <th className="px-4 py-2.5 font-semibold">WhatsApp</th>
                <th className="px-4 py-2.5 font-semibold">Jaminan</th>
                <th className="px-4 py-2.5 font-semibold text-right">Total Sewa</th>
                <th className="px-4 py-2.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-yama-border">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-zinc-400">
                    Belum ada data pelanggan tersimpan.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-yama-surface/60">
                    <td className="px-4 py-2.5 font-semibold text-yama-dark">{c.name}</td>
                    <td className="px-4 py-2.5 font-mono text-zinc-600">{c.wa}</td>
                    <td className="px-4 py-2.5 text-xs text-zinc-500">{c.collateralType}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold">
                      {c.totalRentals || 1}x
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={buildWaLink(c.wa)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          Chat WA
                        </a>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomer(c)}
                          className="bg-red-50 hover:bg-red-600 hover:text-white text-red-600 px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Brand Logo & Admin Password Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-yama-orange" />
            <span>Logo Aplikasi</span>
          </h3>
          <div className="flex items-center gap-4">
            <BrandLogo customLogo={settings.customLogo} className="w-16 h-16" />
            <div className="space-y-2">
              <p className="text-xs text-zinc-500">
                Unggah gambar logo asli Yamaventure (PNG/JPG) atau gunakan emblem vektor bawaan.
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-yama-orange" />
                  <span>Unggah Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </label>
                {settings.customLogo ? (
                  <button
                    type="button"
                    onClick={() => void onSaveSettings({ ...settings, customLogo: '' })}
                    className="bg-yama-surface hover:bg-zinc-200 text-zinc-700 text-xs font-semibold px-3.5 py-2 rounded-xl"
                  >
                    Pakai Logo Bawaan
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-yama-orange" />
            <span>Keamanan &amp; Password Mode Admin</span>
          </h3>
          <p className="text-xs text-zinc-500">
            Ubah password yang digunakan untuk membuka tab Transaksi, Rekap Bulanan, dan Panel Admin.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newPass.length < 4) {
                onToast('Password baru minimal 4 karakter.');
                return;
              }
              const ok = onChangePassword(oldPass, newPass);
              if (ok) {
                setOldPass('');
                setNewPass('');
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Password Lama
                </label>
                <input
                  type="password"
                  required
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Masukkan password lama"
                  className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
            >
              Perbarui Password Admin
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
