import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  Inbox,
  MessageCircle,
  Receipt,
  Send,
} from 'lucide-react';
import type { RentalOrder } from '../types';
import {
  buildWaLink,
  buildWaReminderMessage,
  formatIndoDate,
  formatPickupTimeAuto,
  formatRupiah,
  getDueStatus,
} from '../utils/helpers';

type TxFilter = 'all' | 'due' | 'active' | 'done';

interface TransactionsSectionProps {
  orders: RentalOrder[];
  loading: boolean;
  onOpenReceipt: (tx: RentalOrder) => void;
  onOpenCollateral: (tx: RentalOrder) => void;
  onSendDirectWa: (tx: RentalOrder) => void;
  onOpenWaEdit: (tx: RentalOrder) => void;
  onRequestComplete: (tx: RentalOrder) => void;
}

export const TransactionsSection: React.FC<TransactionsSectionProps> = ({
  orders,
  loading,
  onOpenReceipt,
  onOpenCollateral,
  onSendDirectWa,
  onOpenWaEdit,
  onRequestComplete,
}) => {
  const [filter, setFilter] = useState<TxFilter>('all');

  const urgentOrders = orders.filter((tx) => getDueStatus(tx).urgent);
  const filtered = orders.filter((tx) => {
    const due = getDueStatus(tx);
    if (filter === 'due') return due.urgent;
    if (filter === 'active') return tx.status !== 'Selesai';
    if (filter === 'done') return tx.status === 'Selesai';
    return true;
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-yama-dark">
            Transaksi & <span className="text-yama-orange">Pengingat WA</span>
          </h2>
          <p className="text-sm text-zinc-500">
            Pantau status pengembalian, cek foto jaminan, dan kirim pengingat WhatsApp ke penyewa.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-yama-border overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'due', label: `Perlu Kembali (${urgentOrders.length})` },
              { id: 'active', label: 'Sedang Disewa' },
              { id: 'done', label: 'Selesai' },
            ] as Array<{ id: TxFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id ? 'bg-yama-dark text-white' : 'text-zinc-600 hover:text-yama-dark'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Urgent Due Banner */}
      {urgentOrders.length > 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{urgentOrders.length} penyewa sudah waktunya mengembalikan peralatan</span>
          </div>
          <div className="divide-y divide-red-200/70 bg-white rounded-xl border border-red-200">
            {urgentOrders.map((tx) => {
              const due = getDueStatus(tx);
              const waUrl = buildWaLink(tx.customerWa, buildWaReminderMessage(tx));
              return (
                <div
                  key={tx.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-xs space-y-0.5">
                    <div>
                      <strong className="text-yama-dark">{tx.customerName}</strong>{' '}
                      <span className="font-mono text-zinc-500">· {tx.bookingCode}</span>
                    </div>
                    <div className="text-red-600 font-semibold">{due.label}</div>
                  </div>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSendDirectWa(tx)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Pengingat WA</span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Transactions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-5 border border-yama-border animate-pulse h-40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-yama-border space-y-2">
          <Inbox className="w-10 h-10 text-zinc-300 mx-auto" />
          <p className="font-semibold text-yama-dark">Belum ada transaksi di kategori ini</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((tx) => {
            const due = getDueStatus(tx);
            const isDone = tx.status === 'Selesai';
            const directWaUrl = buildWaLink(tx.customerWa, buildWaReminderMessage(tx));

            return (
              <article
                key={tx.id}
                className={`bg-white rounded-2xl p-5 border space-y-4 ${
                  due.urgent ? 'border-red-300' : 'border-yama-border'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-yama-border">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-yama-dark">{tx.bookingCode}</span>
                    <span className="text-zinc-300">·</span>
                    <span
                      className={
                        isDone
                          ? 'text-emerald-700 font-semibold'
                          : due.code === 'overdue'
                            ? 'text-red-600 font-semibold'
                            : due.code === 'today'
                              ? 'text-amber-600 font-semibold'
                              : 'text-blue-700 font-semibold'
                      }
                    >
                      {due.label}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-500">
                      {isDone
                        ? 'Jaminan Dikembalikan'
                        : `Jaminan Ditahan (${tx.collateralType}${tx.collateralOwnerName ? ` a.n. ${tx.collateralOwnerName}` : ''})`}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-sm font-bold text-yama-orange">
                    {formatRupiah(tx.total)}{' '}
                    <span className="font-sans text-xs font-normal text-zinc-500">
                      ({tx.paymentMethod})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-yama-dark">{tx.customerName}</div>
                    <div className="font-mono text-zinc-500">{tx.customerWa}</div>
                    <div className="text-zinc-600">
                      Periode:{' '}
                      <strong className="text-yama-dark">
                        {formatIndoDate(tx.startDate)} – {formatIndoDate(tx.endDate)}
                      </strong>{' '}
                      ({tx.days} hr)
                    </div>
                    {tx.pickupTime ? (
                      <div className="text-zinc-600">
                        Jam Ambil:{' '}
                        <strong className="font-mono text-yama-dark">
                          {formatPickupTimeAuto(tx.pickupTime)}
                        </strong>
                      </div>
                    ) : null}
                    {tx.lastWaReminder ? (
                      <div className="text-emerald-700 font-medium">
                        Pengingat WA terakhir: {tx.lastWaReminder}
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <div className="font-semibold text-zinc-500">Barang Disewa</div>
                    {tx.items.map((item, idx) => (
                      <div key={idx} className="text-zinc-700">
                        • {item.name} <strong className="font-mono">({item.qty}x)</strong>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center md:justify-end">
                    {tx.hasCollateralPhoto ? (
                      <button
                        type="button"
                        onClick={() => onOpenCollateral(tx)}
                        className="bg-yama-surface hover:bg-orange-50 border border-yama-border hover:border-yama-orange/40 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-yama-dark flex items-center gap-2 transition-colors"
                      >
                        <Eye className="w-4 h-4 text-yama-orange" />
                        <span>Lihat Foto Jaminan</span>
                      </button>
                    ) : (
                      <span className="text-zinc-400 italic">Tanpa foto jaminan</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-3 border-t border-yama-border">
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(tx)}
                    className="bg-yama-surface hover:bg-zinc-200 text-yama-dark text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Lihat Struk</span>
                  </button>

                  {!isDone ? (
                    <>
                      <a
                        href={directWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onSendDirectWa(tx)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Ingatkan WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenWaEdit(tx)}
                        className="bg-white hover:bg-yama-surface border border-yama-border text-yama-dark text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Pesan WA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestComplete(tx)}
                        className="col-span-2 sm:col-span-1 bg-yama-orange hover:bg-yama-orange-hover text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 sm:ml-auto transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Selesaikan & Kembalikan</span>
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
