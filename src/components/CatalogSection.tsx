import React, { useState } from 'react';
import {
  Ban,
  ChevronDown,
  CloudSun,
  FileText,
  Headphones,
  HelpCircle,
  Instagram,
  MessageCircle,
  Minus,
  Plus,
  Search,
  SearchX,
  ShoppingBag,
} from 'lucide-react';
import { ADMIN_WA_DISPLAY, ADMIN_WA_NUMBER, CATEGORIES, INSTAGRAM_URL } from '../data/defaults';
import type { CartEntry, EquipmentCategory, EquipmentItem, StoreSettings } from '../types';
import { buildWaLink, formatRupiah, getDiscountPromoText } from '../utils/helpers';
import { BrandLogo, GearArtwork } from './BrandArtwork';

interface CatalogSectionProps {
  items: EquipmentItem[];
  loading: boolean;
  cart: CartEntry[];
  cartUnits: number;
  settings: StoreSettings;
  searchQuery: string;
  selectedCategory: 'Semua' | EquipmentCategory;
  onSearchChange: (val: string) => void;
  onCategoryChange: (cat: 'Semua' | EquipmentCategory) => void;
  onAddToCart: (itemId: string) => void;
  onUpdateCartQty: (itemId: string, delta: number) => void;
  onOpenCart: () => void;
  onOpenPricelist: () => void;
  onOpenWeather: () => void;
}

const STOREFRONT_FAQS: Array<{ id: string; question: string; answer: string }> = [
  {
    id: 'sewa',
    question: 'Bagaimana ketentuan durasi & cara sewa alat di Yamaventure Outdoor?',
    answer:
      'Tarif sewa berlaku per 1 Hari (24 Jam) sejak jam pengambilan alat yang disepakati. Pilih peralatan yang dibutuhkan di katalog, atur tanggal & pengajuan jam pengambilan di Keranjang, lalu kirim pesanan ke WhatsApp Admin Yamaventure. Kepastian jam pengambilan alat akan dikonfirmasi langsung oleh Admin.',
  },
  {
    id: 'deposit',
    question: 'Apa syarat jaminan atau deposit untuk menyewa peralatan?',
    answer:
      'Penyewa wajib menitipkan 1 identitas asli yang masih berlaku (e-KTP, SIM, Kartu Pelajar/Mahasiswa, atau STNK) atas nama yang dicantumkan saat order. Identitas disimpan aman di basecamp Yamaventure Outdoor dan dikembalikan utuh saat seluruh alat selesai dikembalikan. Untuk booking jauh hari atau penyewaan rombongan dalam jumlah besar, Admin dapat meminta uang muka (DP) sebagai tanda jadi.',
  },
  {
    id: 'denda',
    question: 'Bagaimana ketentuan denda keterlambatan pengembalian alat?',
    answer:
      'Pengembalian alat yang melewati batas waktu sewa (di luar toleransi 1–2 jam dengan pemberitahuan terlebih dahulu) akan dikenakan biaya keterlambatan sebesar tarif sewa harian per alat untuk setiap hari keterlambatan. Jika ada kendala di jalur pendakian atau ingin memperpanjang sewa, harap segera konfirmasi ke Admin WhatsApp sebelum batas waktu pengembalian.',
  },
  {
    id: 'kerusakan',
    question: 'Bagaimana jika alat rusak, kotor berat, atau ada komponen yang hilang?',
    answer:
      'Kondisi dan kelengkapan alat dicek bersama saat pengambilan dan pengembalian di basecamp. Kotor wajar pemakaian outdoor tidak dikenakan biaya tambahan, namun hindari menyimpan tenda basah terlalu lama tanpa konfirmasi. Apabila terjadi kerusakan (misalnya frame patah, kain sobek) atau kehilangan komponen (pasak, guyline, tutup kompor), penyewa bertanggung jawab mengganti biaya perbaikan atau penggantian barang sesuai harga wajar yang disepakati bersama Admin.',
  },
  {
    id: 'pembayaran',
    question: 'Metode pembayaran apa saja yang tersedia?',
    answer:
      'Pembayaran dapat dilakukan melalui Tunai saat pengambilan di basecamp, Transfer Bank, maupun QRIS Dinamis (nominal total sewa langsung terisi otomatis saat scan). Jika promo diskon otomatis sedang aktif, potongan harga akan langsung terhitung di keranjang.',
  },
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  items,
  loading,
  cart,
  cartUnits,
  settings,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onCategoryChange,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
  onOpenPricelist,
  onOpenWeather,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string>(STOREFRONT_FAQS[0].id);
  const promoText = getDiscountPromoText(settings);
  const q = searchQuery.toLowerCase().trim();

  const filtered = items.filter((item) => {
    const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;
    const matchText =
      item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    return matchCat && matchText;
  });

  const waHelpUrl = buildWaLink(
    ADMIN_WA_NUMBER,
    'Halo Admin Yamaventure Outdoor, saya butuh bantuan terkait sewa peralatan outdoor.'
  );

  return (
    <section className="space-y-8">
      {/* Storefront Hero */}
      <div className="bg-yama-dark text-white rounded-2xl p-6 sm:p-10 border border-zinc-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-start gap-6 max-w-2xl">
            <BrandLogo customLogo={settings.customLogo} className="w-20 h-20 sm:w-24 sm:h-24" />
            <div className="space-y-3">
              <div className="text-xs font-medium tracking-wide text-zinc-400">
                Move and Explorer · @yamaventure
                {promoText ? (
                  <>
                    <span className="mx-2 text-zinc-600">·</span>
                    <span className="text-yama-orange font-semibold">{promoText}</span>
                  </>
                ) : null}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-wide uppercase leading-[1.08] [text-wrap:balance]">
                Siap Menjelajah Bersama <span className="text-yama-orange">Yamaventure</span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">
                Sewa tenda, carrier, alat masak, dan perlengkapan pendakian terawat dengan harga transparan. Pilih alat, atur jadwal sewa, dan terima struk digital secara instan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenPricelist}
              className="flex-1 lg:flex-none bg-yama-orange hover:bg-yama-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Lihat Daftar Harga</span>
            </button>
            <button
              type="button"
              onClick={onOpenWeather}
              className="flex-1 lg:flex-none bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 font-semibold px-6 py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <CloudSun className="w-4 h-4 text-yama-orange" />
              <span>Cuaca Gunung Jatim</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contact & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-yama-border divide-y divide-yama-border">
        <div className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-yama-surface flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5 text-yama-orange" />
            </div>
            <div>
              <div className="text-sm font-semibold text-yama-dark">
                Butuh rekomendasi alat atau panduan sewa?
              </div>
              <div className="text-xs text-zinc-500">
                Hubungi Admin Yamaventure langsung melalui WhatsApp atau Instagram.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={waHelpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WA {ADMIN_WA_DISPLAY}</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-yama-dark hover:bg-zinc-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Instagram className="w-4 h-4 text-yama-orange" />
              <span>@yamaventure</span>
            </a>
          </div>
        </div>

        <div className="p-4 sm:px-6 flex flex-col lg:flex-row gap-3.5 items-stretch lg:items-center justify-between">
          <div className="flex items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari tenda, carrier, kompor, sleeping bag..."
                aria-label="Cari peralatan outdoor"
                className="w-full pl-10 pr-4 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm text-yama-dark placeholder:text-zinc-400"
              />
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              className="bg-yama-orange hover:bg-yama-orange-hover text-white px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Keranjang</span>
              <span className="font-mono tabular-nums font-bold bg-black/20 px-1.5 py-0.5 rounded-md">
                {cartUnits}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-yama-surface rounded-xl border border-yama-border overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-yama-dark text-white'
                      : 'text-zinc-600 hover:text-yama-dark'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Equipment Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-yama-border overflow-hidden animate-pulse"
            >
              <div className="h-44 bg-zinc-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 bg-zinc-200 rounded w-1/2" />
                <div className="h-5 bg-zinc-200 rounded w-3/4" />
                <div className="h-10 bg-zinc-100 rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-yama-border space-y-2.5">
          <SearchX className="w-10 h-10 text-zinc-300 mx-auto" />
          <p className="font-semibold text-yama-dark">Peralatan tidak ditemukan</p>
          <p className="text-sm text-zinc-500">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('Semua');
            }}
            className="mt-2 inline-flex items-center px-4 py-2 rounded-xl bg-yama-dark text-white text-xs font-semibold hover:bg-yama-orange transition-colors"
          >
            Tampilkan Semua Alat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((item) => {
            const cartEntry = cart.find((c) => c.itemId === item.id);
            const qtyInCart = cartEntry ? cartEntry.qty : 0;
            const outOfStock = item.stock <= 0;
            const lowStock = item.stock > 0 && item.stock <= 3;

            return (
              <article
                key={item.id}
                className="group bg-white rounded-2xl border border-yama-border overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-yama-orange/50"
              >
                <div>
                  <div className="h-44 overflow-hidden bg-yama-dark">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <GearArtwork name={item.name} category={item.category} />
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          outOfStock
                            ? 'text-red-600 font-semibold'
                            : lowStock
                              ? 'text-amber-600 font-semibold'
                              : 'text-emerald-700 font-medium'
                        }
                      >
                        {outOfStock ? 'Stok habis' : `Stok ${item.stock} unit`}
                      </span>
                    </div>

                    <h3 className="font-semibold text-base text-yama-dark leading-snug">
                      {item.name}
                    </h3>

                    <div className="flex items-baseline gap-1.5 pt-0.5">
                      <span className="font-mono tabular-nums text-lg font-bold text-yama-orange">
                        {formatRupiah(item.price)}
                      </span>
                      <span className="text-xs text-zinc-500">/ 24 jam</span>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  {qtyInCart > 0 ? (
                    <div className="flex items-center justify-between gap-2 bg-yama-surface p-1.5 rounded-xl border border-yama-border">
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(item.id, -1)}
                        aria-label={`Kurangi ${item.name}`}
                        className="w-9 h-9 rounded-lg bg-white hover:bg-red-50 text-yama-dark hover:text-red-600 border border-yama-border flex items-center justify-center transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-mono tabular-nums text-sm font-bold text-yama-dark">
                        {qtyInCart} unit
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(item.id, 1)}
                        disabled={qtyInCart >= item.stock}
                        aria-label={`Tambah ${item.name}`}
                        className="w-9 h-9 rounded-lg bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-40 text-white flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddToCart(item.id)}
                      disabled={outOfStock}
                      className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                        outOfStock
                          ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                          : 'bg-yama-dark hover:bg-yama-orange text-white'
                      }`}
                    >
                      {outOfStock ? <Ban className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                      <span>{outOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {/* FAQ / Tanya Jawab Section */}
      <div className="bg-white rounded-2xl border border-yama-border overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-yama-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-yama-orange flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" />
              <span>Informasi &amp; Ketentuan Sewa</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-yama-dark">
              Tanya Jawab <span className="text-yama-orange">(FAQ)</span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500">
              Ketentuan sewa peralatan, jaminan/deposit, konfirmasi pengambilan, dan aturan keterlambatan.
            </p>
          </div>
          <a
            href={waHelpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start sm:self-auto bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-yama-orange" />
            <span>Tanya Admin di WA</span>
          </a>
        </div>

        <div className="divide-y divide-yama-border">
          {STOREFRONT_FAQS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-yama-surface/70 transition-colors"
                >
                  <span className="font-semibold text-sm text-yama-dark leading-snug">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-yama-orange' : ''
                    }`}
                  />
                </button>
                {isOpen ? (
                  <div className="px-5 sm:px-6 pb-4 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    {faq.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
