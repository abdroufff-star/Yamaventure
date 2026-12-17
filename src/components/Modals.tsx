import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Copy,
  FileDown,
  Flame,
  Image as ImageIcon,
  Instagram,
  MessageCircle,
  Printer,
  Send,
  ShieldAlert,
  Tent,
  X,
} from 'lucide-react';
import {
  ADMIN_WA_DISPLAY,
  ADMIN_WA_NUMBER,
  INSTAGRAM_URL,
  VALIDATION_LIMITS,
} from '../data/defaults';
import type { EquipmentCategory, EquipmentItem, RentalOrder, StoreSettings } from '../types';
import {
  buildDynamicQris,
  buildOrderToAdminWaMessage,
  buildReceiptText,
  buildWaLink,
  compressImageDataUrl,
  copyToClipboard,
  formatIndoDate,
  formatPickupTimeAuto,
  formatRupiah,
  formatShortPrice,
  getDiscountPromoText,
} from '../utils/helpers';
import { BrandLogo, DynamicQrCode } from './BrandArtwork';
import { downloadReceiptPdf } from '../utils/pdfExport';

// ==================== 1. PRICELIST MODAL ====================
export const PricelistModal: React.FC<{
  open: boolean;
  items: EquipmentItem[];
  settings: StoreSettings;
  onClose: () => void;
}> = ({ open, items, settings, onClose }) => {
  if (!open) return null;

  const promoText = getDiscountPromoText(settings);
  const cats: EquipmentCategory[] = ['Tenda', 'Tas', 'Perlengkapan'];

  const renderIcon = (cat: EquipmentCategory) => {
    if (cat === 'Tenda') return <Tent className="w-4 h-4" />;
    if (cat === 'Tas') return <Backpack className="w-4 h-4" />;
    return <Flame className="w-4 h-4" />;
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-yama-dark text-white rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col border border-zinc-700 overflow-hidden my-auto">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo customLogo={settings.customLogo} className="w-11 h-11" />
            <div>
              <h3 className="font-display text-xl font-bold uppercase tracking-wider">
                Daftar Harga <span className="text-yama-orange">Yamaventure</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Harga sewa per 24 jam{promoText ? ` · ${promoText}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar harga"
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {cats.map((cat) => {
            const catItems = items.filter((i) => i.category === cat);
            if (catItems.length === 0) return null;
            return (
              <div
                key={cat}
                className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="inline-flex items-center gap-2 bg-yama-orange text-yama-dark font-display font-bold uppercase tracking-wider px-3.5 py-1 rounded-lg text-sm">
                  {renderIcon(cat)}
                  <span>{cat}</span>
                </div>
                <div className="space-y-2.5 pt-1">
                  {catItems.map((i) => (
                    <div key={i.id} className="flex items-end gap-2 text-sm">
                      <span className="font-medium text-zinc-100 shrink-0">{i.name}</span>
                      <div className="flex-1 dotted-leader mb-1" />
                      <span className="font-mono tabular-nums font-bold text-yama-orange text-sm shrink-0">
                        {formatShortPrice(i.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-xs text-zinc-300 space-y-1.5 leading-relaxed">
            <div className="font-semibold text-yama-orange flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>Ketentuan Jaminan Sewa</span>
            </div>
            <p>
              Identitas jaminan (e-KTP / SIM / Kartu Pelajar / STNK) disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs pt-1">
            <span className="text-zinc-400">Butuh informasi lebih lanjut? Hubungi Admin:</span>
            <div className="flex gap-2">
              <a
                href={buildWaLink(ADMIN_WA_NUMBER)}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{ADMIN_WA_DISPLAY}</span>
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-zinc-800 hover:bg-zinc-700 text-white font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
              >
                <Instagram className="w-3.5 h-3.5 text-yama-orange" />
                <span>@yamaventure</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. RECEIPT MODAL ====================
export const ReceiptModal: React.FC<{
  order: RentalOrder | null;
  settings: StoreSettings;
  isAdmin?: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}> = ({ order, settings, isAdmin = false, onClose, onToast }) => {
  const [exportingPdf, setExportingPdf] = useState(false);

  if (!order) return null;

  const qrisPayload =
    order.paymentMethod === 'QRIS'
      ? buildDynamicQris(settings.qrisPayload, order.total)
      : '';

  const handlePrint = () => {
    document.body.classList.remove('printing-rekap');
    document.body.classList.add('printing-receipt');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-receipt'), 500);
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadReceiptPdf(order, settings);
      onToast(`Struk ${order.bookingCode} berhasil diunduh sebagai PDF.`);
    } catch {
      onToast('Gagal membuat PDF struk pesanan.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(
      isAdmin ? buildReceiptText(order) : buildOrderToAdminWaMessage(order)
    );
    onToast(ok ? 'Rincian pesanan berhasil disalin.' : 'Gagal menyalin rincian pesanan.');
  };

  const waAdminOrderUrl = buildWaLink(ADMIN_WA_NUMBER, buildOrderToAdminWaMessage(order));
  const waCustomerReceiptUrl = buildWaLink(order.customerWa, buildReceiptText(order));

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl my-auto">
        <div id="receipt-print-area" className="p-6 space-y-4">
          <div className="text-center space-y-2 border-b border-dashed border-zinc-300 pb-4">
            <div className="flex justify-center">
              <BrandLogo customLogo={settings.customLogo} className="w-14 h-14" />
            </div>
            <h3 className="font-display text-xl font-bold uppercase tracking-wider text-yama-dark">
              YAMAVENTURE OUTDOOR
            </h3>
            <p className="text-[11px] text-zinc-500">Move and Explorer · @yamaventure</p>
            <div className="font-mono font-bold text-xs text-yama-orange tracking-wider">
              {order.bookingCode}
            </div>
          </div>

          <div className="space-y-3 text-xs text-zinc-700">
            <div className="grid grid-cols-2 gap-1.5 pb-3 border-b border-dashed border-zinc-200">
              <span className="text-zinc-500">Penyewa</span>
              <span className="text-right font-semibold text-yama-dark">{order.customerName}</span>
              <span className="text-zinc-500">WhatsApp</span>
              <span className="text-right font-mono">{order.customerWa}</span>
              <span className="text-zinc-500">Tanggal Sewa</span>
              <span className="text-right font-medium">
                {formatIndoDate(order.startDate)} – {formatIndoDate(order.endDate)}
              </span>
              <span className="text-zinc-500">Jam Ambil Alat</span>
              <span className="text-right font-mono font-bold text-yama-dark">
                {order.pickupTime ? formatPickupTimeAuto(order.pickupTime) : '-'}
              </span>
              <span className="text-zinc-500">Durasi</span>
              <span className="text-right font-mono">
                {order.days} Hari ({order.days * 24} Jam)
              </span>
              <span className="text-zinc-500">Jaminan</span>
              <span className="text-right font-medium">
                {order.collateralType}
                {order.collateralOwnerName ? ` a.n. ${order.collateralOwnerName}` : ''}
              </span>
              <span className="text-zinc-500">Pembayaran</span>
              <span className="text-right font-semibold text-yama-orange">
                {order.paymentMethod}
              </span>
            </div>

            <div className="space-y-1.5 pb-3 border-b border-dashed border-zinc-200">
              <div className="font-semibold text-yama-dark text-[11px]">Rincian Peralatan</div>
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.name} ({item.qty}x × {order.days} hr)
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    {formatRupiah(item.price * item.qty * order.days)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-500">Subtotal</span>
                <span className="font-mono tabular-nums">{formatRupiah(order.subtotal)}</span>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Diskon{order.discountPercent ? ` (${order.discountPercent}%)` : ''}
                  </span>
                  <span className="font-mono tabular-nums">- {formatRupiah(order.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-sm font-bold text-yama-dark pt-2 border-t border-zinc-200">
                <span>Total Bayar</span>
                <span className="font-mono tabular-nums text-yama-orange">
                  {formatRupiah(order.total)}
                </span>
              </div>
            </div>

            {order.paymentMethod === 'Transfer' && order.bankSummary ? (
              <div className="bg-yama-surface rounded-xl p-3 border border-yama-border space-y-0.5">
                <div className="font-semibold text-yama-dark">Transfer Rekening Bank</div>
                <div className="font-mono text-[11px]">{order.bankSummary}</div>
              </div>
            ) : null}

            {order.paymentMethod === 'QRIS' && qrisPayload ? (
              <div className="bg-yama-surface rounded-xl p-3 border border-yama-border text-center space-y-2">
                <div className="font-semibold text-yama-dark">QRIS Dinamis</div>
                <div className="bg-white p-2 rounded-xl inline-block border border-yama-border">
                  <DynamicQrCode payload={qrisPayload} size={148} />
                </div>
              </div>
            ) : null}

            {order.pickupTime ? (
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-950 leading-relaxed space-y-1">
                <div>
                  <strong>Jadwal Pengambilan Alat:</strong> Pengajuan pengambilan oleh{' '}
                  <strong>{order.customerName}</strong> pada{' '}
                  <strong>
                    {formatIndoDate(order.startDate)} pukul {formatPickupTimeAuto(order.pickupTime)}
                  </strong>{' '}
                  di basecamp Yamaventure Outdoor (batas pengembalian:{' '}
                  <strong>
                    {formatIndoDate(order.endDate)} pukul {formatPickupTimeAuto(order.pickupTime)}
                  </strong>
                  ).
                </div>
                <div className="text-emerald-800 font-medium">
                  Catatan: Jam pengambilan akan dikonfirmasi langsung oleh Admin Yamaventure untuk kepastian jam pengambilannya.
                </div>
              </div>
            ) : null}

            <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3 text-[11px] text-zinc-700 leading-relaxed">
              <strong>Ketentuan Jaminan:</strong> Identitas jaminan ({order.collateralType}
              {order.collateralOwnerName ? ` atas nama ${order.collateralOwnerName}` : ''}) disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.
            </div>

            <div className="text-center text-[10px] text-zinc-400 pt-1">
              Bantuan Admin: WA {ADMIN_WA_DISPLAY} · IG @yamaventure
            </div>
          </div>
        </div>

        <div className="p-4 bg-yama-surface border-t border-yama-border space-y-2.5 no-print">
          {!isAdmin ? (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-600 text-center leading-snug">
                Pesanan Anda sudah tercatat. Kirim rincian order ini ke{' '}
                <strong className="text-yama-dark">WA Admin Yamaventure ({ADMIN_WA_DISPLAY})</strong>{' '}
                agar segera diproses.
              </p>
              <a
                href={waAdminOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
                <span>Kirim Pesanan ke WA Admin Yamaventure</span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{exportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-yama-dark hover:bg-zinc-800 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-yama-orange" />
                  <span>Cetak Struk</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-white hover:bg-zinc-100 border border-yama-border text-yama-dark font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Nota</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-zinc-200 hover:bg-zinc-300 text-yama-dark font-semibold py-2.5 rounded-xl text-xs transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{exportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-yama-dark hover:bg-zinc-800 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4 text-yama-orange" />
                  <span>Cetak Struk</span>
                </button>
                <a
                  href={waCustomerReceiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim ke WA Penyewa</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-white hover:bg-zinc-100 border border-yama-border text-yama-dark font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  <span>Salin Nota</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-zinc-200 hover:bg-zinc-300 text-yama-dark font-semibold py-2.5 rounded-xl text-xs transition-colors"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 3. COLLATERAL PHOTO LIGHTBOX ====================
export const CollateralLightboxModal: React.FC<{
  order: RentalOrder | null;
  photoData: string | null;
  loading: boolean;
  onClose: () => void;
}> = ({ order, photoData, loading, onClose }) => {
  if (!order) return null;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="p-4 bg-yama-dark text-white flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm">
              Jaminan {order.collateralType}
              {order.collateralOwnerName ? ` a.n. ${order.collateralOwnerName}` : ''} — {order.customerName}
            </h3>
            <p className="text-[11px] text-zinc-400 font-mono">
              {order.bookingCode} ·{' '}
              {order.status === 'Selesai'
                ? 'Jaminan Dikembalikan'
                : 'Jaminan Ditahan di Basecamp'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup lightbox"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 bg-zinc-950 flex items-center justify-center min-h-[240px]">
          {loading ? (
            <div className="text-xs text-zinc-400">Memuat foto jaminan...</div>
          ) : photoData ? (
            <img
              src={photoData}
              alt={`Foto jaminan ${order.customerName}`}
              className="max-h-[70dvh] w-auto rounded-xl object-contain"
            />
          ) : (
            <div className="text-xs text-zinc-400">Foto jaminan tidak tersedia.</div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 4. EDIT WA MESSAGE MODAL ====================
export const WaEditModal: React.FC<{
  order: RentalOrder | null;
  initialMessage: string;
  onClose: () => void;
  onSend: (order: RentalOrder, message: string) => void;
  onToast: (msg: string) => void;
}> = ({ order, initialMessage, onClose, onSend, onToast }) => {
  const [message, setMessage] = useState(initialMessage);

  useEffect(() => {
    setMessage(initialMessage);
  }, [initialMessage]);

  if (!order) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-yama-dark flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" />
            <span>Edit Pesan Pengingat WA</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor pesan"
            className="p-1.5 rounded-lg hover:bg-yama-surface text-zinc-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <textarea
          rows={9}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 bg-yama-surface border border-yama-border rounded-xl text-xs leading-relaxed"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyToClipboard(message);
              onToast(ok ? 'Pesan pengingat WA disalin.' : 'Gagal menyalin pesan.');
            }}
            className="flex-1 bg-yama-surface hover:bg-zinc-200 text-yama-dark font-semibold py-2.5 rounded-xl text-xs"
          >
            Salin Pesan
          </button>
          <a
            href={buildWaLink(order.customerWa, message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSend(order, message)}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-xs text-center"
          >
            Kirim ke WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

// ==================== 5. EDIT EQUIPMENT MODAL ====================
export const EditItemModal: React.FC<{
  item: EquipmentItem | null;
  saving: boolean;
  onClose: () => void;
  onSave: (
    item: EquipmentItem,
    updates: { name: string; category: EquipmentCategory; price: number; stock: number; image: string }
  ) => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ item, saving, onClose, onSave, onToast }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Tenda');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [image, setImage] = useState('');

  useEffect(() => {
    if (item) {
      setName(item.name);
      setCategory(item.category);
      setPrice(item.price);
      setStock(item.stock);
      setImage(item.image || '');
    }
  }, [item]);

  if (!item) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        setImage(compressed);
        onToast('Gambar barang siap disimpan.');
      } catch {
        onToast('Gagal memuat gambar.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price < 0) return;
    await onSave(item, {
      name: name.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
      category,
      price: Math.max(0, Math.round(price)),
      stock: Math.max(0, Math.min(1000, Math.round(stock))),
      image,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 my-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-yama-dark">Edit Peralatan</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup edit barang"
            className="p-1.5 rounded-lg hover:bg-yama-surface text-zinc-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1">Nama Barang</label>
            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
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
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1">Stok Tersedia</label>
            <input
              type="number"
              required
              min={0}
              max={1000}
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="w-full px-3 py-2 bg-yama-surface border border-yama-border rounded-xl text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1">Foto Barang</label>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-yama-surface border border-yama-border flex items-center justify-center overflow-hidden shrink-0">
                {image ? (
                  <img src={image} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-zinc-400" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer">
                  Ganti Gambar
                  <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
                </label>
                {image ? (
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="bg-red-50 text-red-600 text-xs font-semibold px-3 py-2 rounded-xl"
                  >
                    Hapus
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-yama-surface text-zinc-700 font-semibold py-2.5 rounded-xl text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-xs"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== 6. CONFIRM MODAL ====================
export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ open, title, description, confirmLabel = 'Ya, Lanjutkan', onCancel, onConfirm }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
        <h3 className="font-semibold text-base text-yama-dark">{title}</h3>
        <p className="text-xs text-zinc-600 leading-relaxed">{description}</p>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-yama-surface hover:bg-zinc-200 text-zinc-700 font-semibold py-2.5 rounded-xl text-xs"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-yama-orange hover:bg-yama-orange-hover text-white font-semibold py-2.5 rounded-xl text-xs"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
