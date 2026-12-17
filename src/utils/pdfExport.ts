import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { ADMIN_WA_DISPLAY } from '../data/defaults';
import type { EquipmentCategory, RentalOrder, StoreSettings } from '../types';
import { buildDynamicQris, formatIndoDate, formatPickupTimeAuto, formatRupiah } from './helpers';

const COLOR_DARK: [number, number, number] = [20, 20, 22];
const COLOR_ORANGE: [number, number, number] = [232, 106, 51];
const COLOR_MUTED: [number, number, number] = [113, 113, 122];
const COLOR_SURFACE: [number, number, number] = [245, 245, 247];
const COLOR_BORDER: [number, number, number] = [228, 228, 231];

function getPrintedTimestamp(): string {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${hh}:${mm} WIB`;
}

export interface RekapPdfPayload {
  monthKey: string;
  monthLabel: string;
  orders: RentalOrder[];
  totalRevenue: number;
  totalDiscount: number;
  doneCount: number;
  activeCount: number;
  totalUnits: number;
  avgDays: string;
  avgTx: number;
  topItems: Array<[string, number]>;
  catRevenue: Record<EquipmentCategory, number>;
  totalCatRev: number;
}

export function downloadRekapPdf(data: RekapPdfPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Branded Header Banner
  doc.setFillColor(...COLOR_DARK);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFillColor(...COLOR_ORANGE);
  doc.rect(0, 30, pageWidth, 1.8, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('YAMAVENTURE OUTDOOR', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 212, 216);
  doc.text('Move and Explorer  |  @yamaventure  |  WA ' + ADMIN_WA_DISPLAY, margin, 19.5);
  doc.text('Laporan Resmi Rekapitulasi Transaksi Sewa', margin, 25);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('REKAP BULANAN', pageWidth - margin, 12.5, { align: 'right' });

  doc.setTextColor(...COLOR_ORANGE);
  doc.setFontSize(10);
  doc.text(data.monthLabel.toUpperCase(), pageWidth - margin, 18.5, { align: 'right' });

  doc.setTextColor(180, 180, 188);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Dicetak: ${getPrintedTimestamp()}`, pageWidth - margin, 24.5, { align: 'right' });

  // KPI Summary Cards (4 columns)
  let y = 38;
  const gap = 3;
  const cardW = (contentWidth - gap * 3) / 4;
  const cardH = 21;

  const kpis = [
    {
      label: 'Pendapatan Bersih',
      value: formatRupiah(data.totalRevenue),
      sub: `Diskon: ${formatRupiah(data.totalDiscount)}`,
      accent: COLOR_ORANGE,
    },
    {
      label: 'Total Transaksi',
      value: `${data.orders.length} Order`,
      sub: `${data.doneCount} selesai · ${data.activeCount} aktif`,
      accent: COLOR_DARK,
    },
    {
      label: 'Total Unit Disewa',
      value: `${data.totalUnits} Unit`,
      sub: `Rata-rata ${data.avgDays} hari`,
      accent: COLOR_DARK,
    },
    {
      label: 'Rata-rata / Order',
      value: formatRupiah(data.avgTx),
      sub: data.monthLabel,
      accent: [4, 120, 87] as [number, number, number],
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardW + gap);
    doc.setFillColor(...COLOR_SURFACE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(kpi.label, x + 3, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...kpi.accent);
    doc.text(kpi.value, x + 3, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(kpi.sub, x + 3, y + 18.2);
  });

  y += cardH + 7;

  // Analytics Summary (Category Revenue + Top Items)
  const halfW = (contentWidth - 4) / 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_DARK);
  doc.text('Pendapatan per Kategori', margin, y);
  doc.text('Peralatan Paling Laris', margin + halfW + 4, y);
  y += 2.5;

  const catRows = (['Tenda', 'Tas', 'Perlengkapan'] as EquipmentCategory[]).map((cat) => {
    const rev = data.catRevenue[cat] || 0;
    const pct = Math.round((rev / (data.totalCatRev || 1)) * 100);
    return [cat, formatRupiah(rev), `${pct}%`];
  });

  const topRows =
    data.topItems.length > 0
      ? data.topItems.slice(0, 5).map(([name, qty], i) => [`${i + 1}. ${name}`, `${qty} unit`])
      : [['Belum ada data', '-']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: pageWidth - margin - halfW },
    tableWidth: halfW,
    head: [['Kategori', 'Pendapatan', 'Porsi']],
    body: catRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: COLOR_DARK, lineColor: COLOR_BORDER },
    headStyles: { fillColor: COLOR_DARK, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right', cellWidth: 16 },
    },
  });
  const leftEndY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 28;

  autoTable(doc, {
    startY: y,
    margin: { left: margin + halfW + 4, right: margin },
    tableWidth: halfW,
    head: [['Nama Peralatan', 'Tersewa']],
    body: topRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: COLOR_DARK, lineColor: COLOR_BORDER },
    headStyles: { fillColor: COLOR_DARK, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right', cellWidth: 22 },
    },
  });
  const rightEndY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 28;

  y = Math.max(leftEndY, rightEndY) + 8;

  // Detailed Transactions Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLOR_DARK);
  doc.text(`Rincian Transaksi — ${data.monthLabel} (${data.orders.length} Transaksi)`, margin, y);
  y += 3;

  const txRows =
    data.orders.length > 0
      ? data.orders.map((o, idx) => {
          const pickup = o.pickupTime ? `\nAmbil ${formatPickupTimeAuto(o.pickupTime)}` : '';
          const collateral = o.collateralOwnerName
            ? `${o.collateralType}\na.n. ${o.collateralOwnerName}`
            : o.collateralType;
          const itemsStr = o.items.map((i) => `${i.name} (${i.qty}x)`).join(', ');
          return [
            String(idx + 1),
            `${o.bookingCode}\n${formatIndoDate(o.startDate)} (${o.days} hr)${pickup}`,
            `${o.customerName}\n${o.customerWa}`,
            collateral,
            itemsStr,
            o.paymentMethod,
            formatRupiah(o.total),
            o.status,
          ];
        })
      : [['-', `Tidak ada transaksi pada bulan ${data.monthLabel}`, '', '', '', '', '-', '-']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 16 },
    head: [['No', 'Kode & Jadwal', 'Penyewa', 'Jaminan', 'Peralatan', 'Bayar', 'Total', 'Status']],
    body: txRows,
    foot:
      data.orders.length > 0
        ? [
            [
              '',
              'TOTAL PENDAPATAN BERSIH',
              `${data.orders.length} transaksi`,
              '',
              `Diskon: ${formatRupiah(data.totalDiscount)}`,
              '',
              formatRupiah(data.totalRevenue),
              '',
            ],
          ]
        : undefined,
    theme: 'striped',
    styles: {
      fontSize: 7.4,
      cellPadding: 2.3,
      valign: 'top',
      textColor: COLOR_DARK,
      lineColor: COLOR_BORDER,
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: COLOR_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    footStyles: {
      fillColor: [255, 243, 236],
      textColor: COLOR_DARK,
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28 },
      2: { cellWidth: 27 },
      3: { cellWidth: 23 },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 15 },
      6: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 15, halign: 'center' },
    },
  });

  // Page Numbers & Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...COLOR_BORDER);
    doc.line(margin, pageH - 11, pageWidth - margin, pageH - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      `Yamaventure Outdoor · Laporan Rekap ${data.monthLabel} · WA ${ADMIN_WA_DISPLAY}`,
      margin,
      pageH - 6.5
    );
    doc.text(`Halaman ${p} / ${totalPages}`, pageWidth - margin, pageH - 6.5, { align: 'right' });
  }

  doc.save(`Laporan_Rekap_Yamaventure_${data.monthKey}.pdf`);
}

export async function downloadReceiptPdf(
  order: RentalOrder,
  settings: StoreSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // Branded Header
  doc.setFillColor(...COLOR_DARK);
  doc.rect(0, 0, pageWidth, 25, 'F');
  doc.setFillColor(...COLOR_ORANGE);
  doc.rect(0, 25, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('YAMAVENTURE OUTDOOR', pageWidth / 2, 10.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(212, 212, 216);
  doc.text('Move and Explorer  ·  @yamaventure  ·  WA ' + ADMIN_WA_DISPLAY, pageWidth / 2, 15.5, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_ORANGE);
  doc.text(`STRUK SEWA  ·  ${order.bookingCode}`, pageWidth / 2, 21.5, { align: 'center' });

  // Order Info Grid
  let y = 32;
  const collateralText = order.collateralOwnerName
    ? `${order.collateralType} a.n. ${order.collateralOwnerName}`
    : order.collateralType;

  const infoRows: Array<[string, string]> = [
    ['Nama Penyewa', order.customerName],
    ['No. WhatsApp', order.customerWa],
    ['Tanggal Sewa', `${formatIndoDate(order.startDate)} – ${formatIndoDate(order.endDate)}`],
    ['Jam Ambil Alat', order.pickupTime ? formatPickupTimeAuto(order.pickupTime) : '-'],
    ['Durasi Sewa', `${order.days} Hari (${order.days * 24} Jam)`],
    ['Jaminan', collateralText],
    ['Metode Pembayaran', order.paymentMethod],
    ['Status Transaksi', order.status],
  ];

  doc.setFillColor(...COLOR_SURFACE);
  doc.setDrawColor(...COLOR_BORDER);
  const boxHeight = infoRows.length * 5.2 + 4;
  doc.roundedRect(margin, y - 3, contentWidth, boxHeight, 2.5, 2.5, 'FD');

  infoRows.forEach(([label, val], idx) => {
    const rowY = y + idx * 5.2 + 1.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(label, margin + 3, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(label === 'Metode Pembayaran' ? COLOR_ORANGE : COLOR_DARK));
    doc.text(val, pageWidth - margin - 3, rowY, { align: 'right' });
  });

  y += boxHeight + 3;

  // Equipment Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_DARK);
  doc.text('Rincian Peralatan', margin, y);
  y += 2;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Nama Alat', 'Qty', 'Durasi', 'Harga/Hr', 'Subtotal']],
    body: order.items.map((item) => [
      item.name,
      `${item.qty}x`,
      `${order.days} hr`,
      formatRupiah(item.price),
      formatRupiah(item.price * item.qty * order.days),
    ]),
    theme: 'grid',
    styles: {
      fontSize: 7.6,
      cellPadding: 2,
      textColor: COLOR_DARK,
      lineColor: COLOR_BORDER,
    },
    headStyles: {
      fillColor: COLOR_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center', cellWidth: 12 },
      2: { halign: 'center', cellWidth: 14 },
      3: { halign: 'right', cellWidth: 23 },
      4: { halign: 'right', cellWidth: 25, fontStyle: 'bold' },
    },
  });

  y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 25) +
    5;

  // Totals Block
  const drawTotalRow = (
    label: string,
    val: string,
    opts?: { bold?: boolean; color?: [number, number, number]; size?: number }
  ) => {
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(opts?.size ?? 8.2);
    doc.setTextColor(...(opts?.color ?? COLOR_MUTED));
    doc.text(label, margin, y);
    doc.setTextColor(...(opts?.color ?? COLOR_DARK));
    doc.text(val, pageWidth - margin, y, { align: 'right' });
    y += 5;
  };

  drawTotalRow('Subtotal', formatRupiah(order.subtotal));
  if (order.discount > 0) {
    drawTotalRow(
      `Diskon${order.discountPercent ? ` (${order.discountPercent}%)` : ''}`,
      `- ${formatRupiah(order.discount)}`,
      { bold: true, color: [4, 120, 87] }
    );
  }
  doc.setDrawColor(...COLOR_BORDER);
  doc.line(margin, y - 2.5, pageWidth - margin, y - 2.5);
  y += 1.5;
  drawTotalRow('TOTAL BAYAR', formatRupiah(order.total), {
    bold: true,
    color: COLOR_ORANGE,
    size: 10.5,
  });

  // Payment Bank / Dynamic QRIS Details
  if (order.paymentMethod === 'Transfer' && order.bankSummary) {
    y += 1;
    doc.setFillColor(...COLOR_SURFACE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.roundedRect(margin, y, contentWidth, 12, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_DARK);
    doc.text('Transfer Rekening Bank:', margin + 3, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.text(order.bankSummary, margin + 3, y + 9.5);
    y += 15;
  } else if (order.paymentMethod === 'QRIS') {
    try {
      const qrisPayload = buildDynamicQris(settings.qrisPayload, order.total);
      const qrDataUrl = await QRCode.toDataURL(qrisPayload, {
        width: 240,
        margin: 1,
        color: { dark: '#141416', light: '#FFFFFF' },
      });
      if (y + 38 > pageHeight - 16) {
        doc.addPage();
        y = 14;
      }
      const qrSize = 28;
      doc.setFillColor(...COLOR_SURFACE);
      doc.setDrawColor(...COLOR_BORDER);
      doc.roundedRect(margin, y, contentWidth, qrSize + 8, 2, 2, 'FD');
      doc.addImage(qrDataUrl, 'PNG', margin + 4, y + 4, qrSize, qrSize);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLOR_DARK);
      doc.text('Pembayaran QRIS Dinamis', margin + qrSize + 8, y + 11);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLOR_MUTED);
      const qrNote = doc.splitTextToSize(
        `Scan kode QR di samping menggunakan aplikasi e-wallet atau mobile banking Anda. Nominal ${formatRupiah(order.total)} sudah terisi otomatis.`,
        contentWidth - qrSize - 12
      );
      doc.text(qrNote, margin + qrSize + 8, y + 16);
      y += qrSize + 11;
    } catch {
      // Skip QR image if generation fails
    }
  }

  // Pickup Schedule Notice
  if (order.pickupTime) {
    const formattedPickup = formatPickupTimeAuto(order.pickupTime);
    const pickupText = `Jadwal Pengambilan Alat: Pengajuan pengambilan oleh ${order.customerName} pada ${formatIndoDate(order.startDate)} pukul ${formattedPickup} di basecamp Yamaventure Outdoor (batas pengembalian: ${formatIndoDate(order.endDate)} pukul ${formattedPickup}). Catatan: Jam pengambilan akan dikonfirmasi langsung oleh Admin Yamaventure untuk kepastian jam pengambilannya.`;
    const splitPickup = doc.splitTextToSize(pickupText, contentWidth - 6);
    const h = splitPickup.length * 3.8 + 5;
    if (y + h > pageHeight - 14) {
      doc.addPage();
      y = 14;
    }
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(margin, y, contentWidth, h, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(6, 78, 59);
    doc.text(splitPickup, margin + 3, y + 4.5);
    y += h + 3;
  }

  // Collateral Notice
  const collateralNote = `Ketentuan Jaminan: Identitas jaminan (${collateralText}) disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.`;
  const splitCol = doc.splitTextToSize(collateralNote, contentWidth - 6);
  const colH = splitCol.length * 3.8 + 5;
  if (y + colH > pageHeight - 14) {
    doc.addPage();
    y = 14;
  }
  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(254, 215, 170);
  doc.roundedRect(margin, y, contentWidth, colH, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(63, 63, 70);
  doc.text(splitCol, margin + 3, y + 4.5);

  // Footer
  const lastPage = doc.getNumberOfPages();
  doc.setPage(lastPage);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(
    `Dicetak ${getPrintedTimestamp()}  ·  Yamaventure Outdoor  ·  WA ${ADMIN_WA_DISPLAY}`,
    pageWidth / 2,
    pageHeight - 6,
    { align: 'center' }
  );

  doc.save(`Struk_Yamaventure_${order.bookingCode}.pdf`);
}
