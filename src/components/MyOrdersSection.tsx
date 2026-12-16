import React from 'react';
import { Calendar, Inbox, Receipt } from 'lucide-react';
import type { RentalOrder } from '../types';
import { formatIndoDate, formatRupiah, getDueStatus } from '../utils/helpers';

interface MyOrdersSectionProps {
  orders: RentalOrder[];
  loading: boolean;
  onOpenReceipt: (tx: RentalOrder) => void;
  onGoCatalog: () => void;
}

export const MyOrdersSection: React.FC<MyOrdersSectionProps> = ({
  orders,
  loading,
  onOpenReceipt,
  onGoCatalog,
}) => {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-yama-dark">
          Pesanan <span className="text-yama-orange">Saya</span>
        </h2>
        <p className="text-sm text-zinc-500">
          Riwayat pemesanan peralatan outdoor dan struk digital yang terkait dengan akun Google Anda.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-yama-border animate-pulse h-32" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-yama-border space-y-3">
          <Inbox className="w-10 h-10 text-zinc-300 mx-auto" />
          <p className="font-semibold text-yama-dark">Belum ada riwayat sewa</p>
          <p className="text-sm text-zinc-500">
            Mulai pilih peralatan outdoor di katalog dan konfirmasi pesanan Anda.
          </p>
          <button
            type="button"
            onClick={onGoCatalog}
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-yama-orange hover:bg-yama-orange-hover text-white text-xs font-semibold transition-colors"
          >
            Buka Katalog Peralatan
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((tx) => {
            const due = getDueStatus(tx);
            return (
              <div
                key={tx.id}
                className="bg-white rounded-2xl p-5 border border-yama-border space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-yama-border">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-yama-dark">{tx.bookingCode}</span>
                    <span className="text-zinc-300">·</span>
                    <span
                      className={
                        due.code === 'done'
                          ? 'text-emerald-700 font-semibold'
                          : due.urgent
                            ? 'text-red-600 font-semibold'
                            : 'text-blue-700 font-semibold'
                      }
                    >
                      {due.label}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-500">Jaminan {tx.collateralType}</span>
                  </div>
                  <div className="font-mono tabular-nums text-sm font-bold text-yama-orange">
                    {formatRupiah(tx.total)}{' '}
                    <span className="font-sans text-xs font-normal text-zinc-500">
                      ({tx.paymentMethod})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-zinc-500">
                      <Calendar className="w-3.5 h-3.5 text-yama-orange" />
                      <span>
                        {formatIndoDate(tx.startDate)} – {formatIndoDate(tx.endDate)} ({tx.days} hari)
                      </span>
                    </div>
                    <div className="text-zinc-600">
                      Penyewa: <strong className="text-yama-dark">{tx.customerName}</strong> ({tx.customerWa})
                    </div>
                  </div>
                  <div className="space-y-1 text-zinc-700">
                    {tx.items.map((item, idx) => (
                      <div key={idx}>
                        • {item.name} <strong className="font-mono">({item.qty}x)</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-yama-border flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(tx)}
                    className="bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Lihat Struk Digital</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
