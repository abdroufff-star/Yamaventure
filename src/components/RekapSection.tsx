import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileDown,
  Flame,
  PieChart,
  Printer,
} from 'lucide-react';
import { ADMIN_WA_DISPLAY } from '../data/defaults';
import type { EquipmentCategory, RentalOrder } from '../types';
import {
  copyToClipboard,
  downloadCsv,
  formatIndoDate,
  formatMonthLabelIndo,
  formatRupiah,
  getCurrentMonthStr,
} from '../utils/helpers';
import { downloadRekapPdf } from '../utils/pdfExport';

interface RekapSectionProps {
  orders: RentalOrder[];
  onToast: (msg: string) => void;
}

export const RekapSection: React.FC<RekapSectionProps> = ({ orders, onToast }) => {
  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonthStr());

  const changeMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthOrders = useMemo(
    () => orders.filter((tx) => (tx.startDate || '').startsWith(selectedMonth)),
    [orders, selectedMonth]
  );

  const monthLabel = formatMonthLabelIndo(selectedMonth);

  const metrics = useMemo(() => {
    const totalRevenue = monthOrders.reduce((s, o) => s + (o.total || 0), 0);
    const totalDiscount = monthOrders.reduce((s, o) => s + (o.discount || 0), 0);
    const doneCount = monthOrders.filter((o) => o.status === 'Selesai').length;
    const activeCount = monthOrders.length - doneCount;
    const totalUnits = monthOrders.reduce(
      (s, o) => s + o.items.reduce((a, i) => a + i.qty, 0),
      0
    );
    const avgDays =
      monthOrders.length > 0
        ? (monthOrders.reduce((s, o) => s + (o.days || 1), 0) / monthOrders.length).toFixed(1)
        : '0';
    const avgTx = monthOrders.length > 0 ? Math.round(totalRevenue / monthOrders.length) : 0;

    const itemCounts: Record<string, number> = {};
    const catRevenue: Record<EquipmentCategory, number> = {
      Tenda: 0,
      Tas: 0,
      Perlengkapan: 0,
    };

    monthOrders.forEach((o) => {
      o.items.forEach((i) => {
        itemCounts[i.name] = (itemCounts[i.name] || 0) + i.qty;
        const cat: EquipmentCategory = i.category || 'Perlengkapan';
        catRevenue[cat] = (catRevenue[cat] || 0) + i.price * i.qty * (o.days || 1);
      });
    });

    const topItems = Object.entries(itemCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const totalCatRev = Object.values(catRevenue).reduce((a, b) => a + b, 0) || 1;

    return {
      totalRevenue,
      totalDiscount,
      doneCount,
      activeCount,
      totalUnits,
      avgDays,
      avgTx,
      topItems,
      catRevenue,
      totalCatRev,
    };
  }, [monthOrders]);

  const allMonths = useMemo(() => {
    const grouped: Record<string, { count: number; total: number }> = {};
    orders.forEach((o) => {
      const key = (o.startDate || '').slice(0, 7);
      if (!key) return;
      if (!grouped[key]) grouped[key] = { count: 0, total: 0 };
      grouped[key].count += 1;
      grouped[key].total += o.total || 0;
    });
    return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
  }, [orders]);

  const handleExportCsv = () => {
    const headers = [
      'Kode Booking',
      'Tanggal Mulai',
      'Tanggal Kembali',
      'Hari',
      'Penyewa',
      'WhatsApp',
      'Barang',
      'Metode',
      'Subtotal',
      'Diskon',
      'Total',
      'Status',
    ];
    const rows = monthOrders.map((o) => [
      o.bookingCode,
      o.startDate,
      o.endDate,
      o.days,
      `"${o.customerName.replace(/"/g, '""')}"`,
      `'${o.customerWa}`,
      `"${o.items.map((i) => `${i.name} (${i.qty}x)`).join('; ').replace(/"/g, '""')}"`,
      o.paymentMethod,
      o.subtotal,
      o.discount,
      o.total,
      o.status,
    ]);
    downloadCsv(`Rekap_Yamaventure_${selectedMonth}.csv`, headers, rows);
    onToast(`Rekap ${selectedMonth} berhasil diunduh.`);
  };

  const handleCopyWa = async () => {
    const text = [
      `*REKAP BULANAN YAMAVENTURE OUTDOOR*`,
      `Bulan: *${monthLabel}*`,
      `Total Transaksi: ${monthOrders.length}`,
      `Total Pendapatan: *${formatRupiah(metrics.totalRevenue)}*`,
      ``,
      ...monthOrders.map(
        (o) => `• ${o.bookingCode} | ${o.customerName} | ${formatRupiah(o.total)} (${o.status})`
      ),
    ].join('\n');
    const ok = await copyToClipboard(text);
    onToast(ok ? 'Rekap bulanan disalin untuk WhatsApp.' : 'Gagal menyalin rekap.');
  };

  const handleDownloadPdf = () => {
    try {
      downloadRekapPdf({
        monthKey: selectedMonth,
        monthLabel,
        orders: monthOrders,
        ...metrics,
      });
      onToast(`Laporan PDF rekap ${monthLabel} berhasil diunduh.`);
    } catch {
      onToast('Gagal membuat file PDF laporan.');
    }
  };

  const handlePrint = () => {
    document.body.classList.remove('printing-receipt');
    document.body.classList.add('printing-rekap');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-rekap'), 500);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-yama-dark">
            Rekap <span className="text-yama-orange">Bulanan</span>
          </h2>
          <p className="text-sm text-zinc-500">
            Laporan pendapatan, unit tersewa, dan peralatan terlaris per bulan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-yama-border rounded-xl p-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="p-2 hover:bg-yama-surface rounded-lg text-zinc-600"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2 py-1 text-xs font-mono font-bold text-yama-dark bg-transparent border-0"
            />
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="p-2 hover:bg-yama-surface rounded-lg text-zinc-600"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSelectedMonth(getCurrentMonthStr())}
            className="bg-white hover:bg-yama-surface border border-yama-border px-3 py-2.5 rounded-xl text-xs font-semibold"
          >
            Bulan Ini
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWa}
            className="bg-yama-dark hover:bg-zinc-800 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4 text-yama-orange" />
            <span>Salin WA</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="bg-yama-orange hover:bg-yama-orange-hover text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <FileDown className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="bg-white hover:bg-yama-surface border border-yama-border text-yama-dark px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-yama-orange" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      <div id="rekap-print-area" className="space-y-6">
        {/* Print-Only Official Letterhead */}
        <div className="print-only border-b-2 border-yama-dark pb-4 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-display text-2xl font-bold uppercase tracking-wider text-yama-dark">
                YAMAVENTURE <span className="text-yama-orange">OUTDOOR</span>
              </div>
              <div className="text-xs text-zinc-600">
                Move and Explorer · @yamaventure · WA {ADMIN_WA_DISPLAY}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold uppercase text-yama-dark">
                Laporan Rekap Transaksi
              </div>
              <div className="text-xs font-semibold text-yama-orange">
                Periode: {monthLabel}
              </div>
            </div>
          </div>
        </div>
        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-yama-border">
            <div className="text-xs text-zinc-500 font-medium">Pendapatan Bersih</div>
            <div className="font-mono tabular-nums text-xl font-bold text-yama-orange mt-1.5">
              {formatRupiah(metrics.totalRevenue)}
            </div>
            <div className="font-mono tabular-nums text-[11px] text-zinc-500 mt-1">
              Total diskon: {formatRupiah(metrics.totalDiscount)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-yama-border">
            <div className="text-xs text-zinc-500 font-medium">Total Transaksi</div>
            <div className="font-mono tabular-nums text-xl font-bold text-yama-dark mt-1.5">
              {monthOrders.length}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              {metrics.doneCount} selesai · {metrics.activeCount} aktif
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-yama-border">
            <div className="text-xs text-zinc-500 font-medium">Total Unit Disewa</div>
            <div className="font-mono tabular-nums text-xl font-bold text-yama-dark mt-1.5">
              {metrics.totalUnits} Unit
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Rata-rata durasi: {metrics.avgDays} hari
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-yama-border">
            <div className="text-xs text-zinc-500 font-medium">Rata-rata / Transaksi</div>
            <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 mt-1.5">
              {formatRupiah(metrics.avgTx)}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Bulan {monthLabel}</div>
          </div>
        </div>

        {/* Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
            <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
              <Flame className="w-4 h-4 text-yama-orange" />
              <span>Peralatan Paling Laris</span>
            </h3>
            {metrics.topItems.length === 0 ? (
              <div className="text-xs text-zinc-400 py-6 text-center">
                Belum ada data penyewaan di bulan ini.
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.topItems.map(([name, qty]) => {
                  const maxQty = metrics.topItems[0]?.[1] || 1;
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-yama-dark">{name}</span>
                        <span className="font-mono tabular-nums text-yama-orange font-bold">
                          {qty} unit
                        </span>
                      </div>
                      <div className="w-full bg-yama-surface rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-yama-orange h-2 rounded-full"
                          style={{ width: `${Math.round((qty / maxQty) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4">
            <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
              <PieChart className="w-4 h-4 text-yama-orange" />
              <span>Pendapatan per Kategori</span>
            </h3>
            <div className="space-y-3">
              {(['Tenda', 'Tas', 'Perlengkapan'] as EquipmentCategory[]).map((cat) => {
                const rev = metrics.catRevenue[cat] || 0;
                const pct = Math.round((rev / metrics.totalCatRev) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-yama-dark">{cat}</span>
                      <span className="font-mono tabular-nums text-zinc-700">
                        {formatRupiah(rev)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-yama-surface rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-yama-dark h-2.5 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Monthly Table */}
        <div className="bg-white rounded-2xl border border-yama-border overflow-hidden">
          <div className="p-5 border-b border-yama-border flex items-center justify-between">
            <h3 className="font-semibold text-sm text-yama-dark">
              Rincian Transaksi Bulan <span className="text-yama-orange">{monthLabel}</span>
            </h3>
            <span className="font-mono text-xs text-zinc-500">
              {monthOrders.length} transaksi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-yama-surface text-zinc-500 text-xs border-b border-yama-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode & Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Penyewa</th>
                  <th className="px-4 py-3 font-semibold">Barang</th>
                  <th className="px-4 py-3 font-semibold">Metode</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-yama-border">
                {monthOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-zinc-400 text-xs">
                      Tidak ada transaksi pada bulan {monthLabel}.
                    </td>
                  </tr>
                ) : (
                  monthOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-yama-surface/60">
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-yama-dark">{o.bookingCode}</div>
                        <div className="text-[11px] text-zinc-500">
                          {formatIndoDate(o.startDate)} ({o.days} hr)
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-yama-dark">{o.customerName}</div>
                        <div className="font-mono text-[11px] text-zinc-500">{o.customerWa}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-700">
                        {o.items.map((i) => `${i.name} (${i.qty}x)`).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">{o.paymentMethod}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-yama-orange">
                        {formatRupiah(o.total)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold">
                        <span
                          className={
                            o.status === 'Selesai' ? 'text-emerald-700' : 'text-amber-600'
                          }
                        >
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* All Months Summary */}
        <div className="bg-white rounded-2xl p-5 border border-yama-border space-y-4 no-print">
          <h3 className="font-semibold text-sm text-yama-dark flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-yama-orange" />
            <span>Ringkasan Riwayat Semua Bulan</span>
          </h3>
          {allMonths.length === 0 ? (
            <div className="text-xs text-zinc-400">Belum ada riwayat bulan.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {allMonths.map(([ym, info]) => (
                <button
                  key={ym}
                  type="button"
                  onClick={() => setSelectedMonth(ym)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    ym === selectedMonth
                      ? 'bg-orange-50/70 border-yama-orange'
                      : 'bg-yama-surface border-yama-border hover:border-yama-orange'
                  }`}
                >
                  <div className="text-xs font-semibold text-yama-dark">
                    {formatMonthLabelIndo(ym)}
                  </div>
                  <div className="font-mono tabular-nums text-sm font-bold text-yama-orange mt-1">
                    {formatRupiah(info.total)}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {info.count} transaksi
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
