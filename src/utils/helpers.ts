import { ADMIN_WA_DISPLAY, DEMO_QRIS_STATIC, INSTAGRAM_URL } from '../data/defaults';
import type { DueStatus, MountainInfo, MountainWeather, RentalOrder, StoreSettings } from '../types';

export function formatRupiah(num: number): string {
  return 'Rp ' + (Math.round(Number(num) || 0)).toLocaleString('id-ID');
}

export function formatShortPrice(num: number): string {
  return Math.round((Number(num) || 0) / 1000) + 'k';
}

export function getTodayStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatIndoDate(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d} ${months[(m || 1) - 1]} ${y}`;
}

export function formatMonthLabelIndo(ym: string): string {
  if (!ym) return '-';
  const [y, m] = ym.split('-').map(Number);
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${months[(m || 1) - 1]} ${y}`;
}

export function formatShortDayIndo(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return days[d.getDay()] ?? '-';
}

export function formatWaNumber(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  else if (digits.startsWith('8')) digits = '62' + digits;
  return digits;
}

export function calcRentalDays(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 1;
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(365, diff));
}

export function getDueStatus(tx: RentalOrder): DueStatus {
  if (tx.status === 'Selesai') {
    return { code: 'done', label: 'Selesai', urgent: false, daysLate: 0 };
  }
  const today = new Date(`${getTodayStr()}T00:00:00`);
  const end = new Date(`${tx.endDate}T00:00:00`);
  const diffDays = Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const late = Math.abs(diffDays);
    return { code: 'overdue', label: `Terlambat ${late} Hari`, urgent: true, daysLate: late };
  }
  if (diffDays === 0) {
    return { code: 'today', label: 'Jatuh Tempo Hari Ini', urgent: true, daysLate: 0 };
  }
  if (diffDays === 1) {
    return { code: 'tomorrow', label: 'Jatuh Tempo Besok (H-1)', urgent: false, daysLate: 0 };
  }
  return { code: 'active', label: `Aktif (${diffDays} hari lagi)`, urgent: false, daysLate: 0 };
}

export function getDiscountPromoText(cfg: StoreSettings): string {
  if (!cfg.discountEnabled || cfg.discountPercent <= 0) return '';
  const conds: string[] = [];
  if (cfg.discountMinDays > 1) conds.push(`Sewa ≥ ${cfg.discountMinDays} Hari`);
  if (cfg.discountMinSubtotal > 0) conds.push(`Min. ${formatRupiah(cfg.discountMinSubtotal)}`);
  if (conds.length === 0) return `Diskon ${cfg.discountPercent}% Otomatis untuk Semua Sewa`;
  return `Diskon ${cfg.discountPercent}% Otomatis (${conds.join(' & ')})`;
}

// ==================== DYNAMIC QRIS (EMVCo + CRC16-CCITT) ====================
export function crc16CCITT(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildDynamicQris(staticPayload: string, amount: number): string {
  let qris = (staticPayload || DEMO_QRIS_STATIC).trim();
  if (!qris) qris = DEMO_QRIS_STATIC;
  const crcIdx = qris.indexOf('6304');
  if (crcIdx !== -1) qris = qris.substring(0, crcIdx);

  // Switch static (010211) to dynamic (010212)
  qris = qris.replace('010211', '010212');

  // Inject Tag 54 (Amount) before Tag 5802ID
  const amtStr = String(Math.max(0, Math.round(Number(amount) || 0)));
  const tag54 = '54' + String(amtStr.length).padStart(2, '0') + amtStr;

  qris = qris.replace(/54\d{2}\d+(?=5802ID)/, '');
  const idx58 = qris.indexOf('5802ID');
  if (idx58 !== -1) {
    qris = qris.slice(0, idx58) + tag54 + qris.slice(idx58);
  } else {
    qris += tag54;
  }
  const withCrcTag = qris + '6304';
  return withCrcTag + crc16CCITT(withCrcTag);
}

// ==================== PICKUP TIME AUTO-FORMATTER ====================
export function getIndonesianTimePeriod(hour: number): 'Pagi' | 'Siang' | 'Sore' | 'Malam' {
  if (hour >= 4 && hour <= 10) return 'Pagi';
  if (hour >= 11 && hour <= 14) return 'Siang';
  if (hour >= 15 && hour <= 17) return 'Sore';
  return 'Malam';
}

export function formatPickupTimeAuto(raw?: string): string {
  const input = String(raw || '').trim();
  if (!input) return '';

  const lower = input.toLowerCase();
  const hasMalam = /\bmalam\b/.test(lower);
  const hasSore = /\bsore\b/.test(lower);
  const hasSiang = /\bsiang\b/.test(lower);

  const cleaned = lower
    .replace(/\b(wib|wita|wit|pagi|siang|sore|malam|jam|pukul)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let hour: number | null = null;
  let minute = 0;

  const sepMatch = cleaned.match(/^(\d{1,2})\s*[:.,]\s*(\d{1,2})$/);
  const compactMatch = cleaned.match(/^(\d{3,4})$/);
  const hourOnlyMatch = cleaned.match(/^(\d{1,2})$/);

  if (sepMatch) {
    hour = parseInt(sepMatch[1], 10);
    minute = parseInt(sepMatch[2], 10);
  } else if (compactMatch) {
    const digits = compactMatch[1];
    hour = parseInt(digits.slice(0, digits.length - 2), 10);
    minute = parseInt(digits.slice(-2), 10);
  } else if (hourOnlyMatch) {
    hour = parseInt(hourOnlyMatch[1], 10);
    minute = 0;
  }

  if (hour === null || Number.isNaN(hour) || Number.isNaN(minute)) {
    return input.replace(/\s*wib$/i, '').trim();
  }

  if (hour === 24 && minute === 0) {
    hour = 0;
  }

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return input.replace(/\s*wib$/i, '').trim();
  }

  if (hasMalam && hour >= 6 && hour <= 11) {
    hour += 12;
  } else if (hasSore && hour >= 3 && hour <= 6) {
    hour += 12;
  } else if (hasSiang && hour >= 1 && hour <= 2) {
    hour += 12;
  }

  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const period = getIndonesianTimePeriod(hour);
  return `${hh}.${mm} ${period}`;
}

// ==================== RECEIPT & WHATSAPP TEXT BUILDERS ====================
export function buildReceiptText(tx: RentalOrder): string {
  const pickupLabel = tx.pickupTime ? formatPickupTimeAuto(tx.pickupTime) : '-';
  const collateralLabel = tx.collateralOwnerName
    ? `${tx.collateralType} a.n. ${tx.collateralOwnerName}`
    : tx.collateralType;
  const lines = [
    `*YAMAVENTURE OUTDOOR — STRUK SEWA*`,
    `Kode Booking: *${tx.bookingCode}*`,
    `Penyewa: ${tx.customerName} (${tx.customerWa})`,
    `Periode: ${formatIndoDate(tx.startDate)} s/d ${formatIndoDate(tx.endDate)} (${tx.days} Hari / ${tx.days * 24} Jam)`,
    ...(tx.pickupTime
      ? [
          `Pengajuan Jam Ambil Alat: *${pickupLabel}* (Kembali maks. ${formatIndoDate(tx.endDate)} pukul ${pickupLabel})`,
          `Keterangan: Jam pengambilan akan dikonfirmasi langsung oleh Admin Yamaventure untuk kepastian jam pengambilannya.`,
        ]
      : []),
    `Jaminan: ${collateralLabel}`,
    ``,
    `*Rincian Peralatan:*`,
    ...tx.items.map(
      (i) => `• ${i.name} (${i.qty}x × ${tx.days} hr) = ${formatRupiah(i.price * i.qty * tx.days)}`
    ),
    ``,
    `Subtotal: ${formatRupiah(tx.subtotal)}`,
    ...(tx.discount > 0 ? [`Diskon${tx.discountPercent ? ` (${tx.discountPercent}%)` : ''}: -${formatRupiah(tx.discount)}`] : []),
    `*Total Bayar: ${formatRupiah(tx.total)}*`,
    `Metode: ${tx.paymentMethod}${tx.bankSummary ? ` (${tx.bankSummary})` : ''}`,
    ``,
    `Catatan: Identitas jaminan (${collateralLabel}) disimpan di basecamp Yamaventure Outdoor dan diambil kembali setelah pengembalian barang/alat selesai.`,
    `Bantuan Admin: WA ${ADMIN_WA_DISPLAY} | IG ${INSTAGRAM_URL}`,
  ];
  return lines.join('\n');
}

export function buildOrderToAdminWaMessage(tx: RentalOrder): string {
  const pickupLabel = tx.pickupTime ? formatPickupTimeAuto(tx.pickupTime) : 'Belum ditentukan';
  const collateralLabel = tx.collateralOwnerName
    ? `${tx.collateralType} a.n. ${tx.collateralOwnerName}`
    : tx.collateralType;
  const lines = [
    `Halo Admin *Yamaventure Outdoor*, saya ingin konfirmasi pesanan sewa alat outdoor untuk segera diproses:`,
    ``,
    `*Kode Booking:* ${tx.bookingCode}`,
    `*Nama Penyewa:* ${tx.customerName}`,
    `*No. WhatsApp:* ${tx.customerWa}`,
    `*Tanggal Sewa:* ${formatIndoDate(tx.startDate)} s/d ${formatIndoDate(tx.endDate)} (${tx.days} Hari / ${tx.days * 24} Jam)`,
    `*Pengajuan Jam Ambil Alat:* ${formatIndoDate(tx.startDate)}, pukul *${pickupLabel}*`,
    `*Jaminan:* ${collateralLabel}${tx.hasCollateralPhoto ? ' (Foto jaminan sudah dilampirkan)' : ''}`,
    ``,
    `*Rincian Pesanan:*`,
    ...tx.items.map(
      (i) => `• ${i.name} (${i.qty}x × ${tx.days} hr) = ${formatRupiah(i.price * i.qty * tx.days)}`
    ),
    ``,
    `Subtotal: ${formatRupiah(tx.subtotal)}`,
    ...(tx.discount > 0
      ? [`Diskon${tx.discountPercent ? ` (${tx.discountPercent}%)` : ''}: -${formatRupiah(tx.discount)}`]
      : []),
    `*Total Bayar: ${formatRupiah(tx.total)}*`,
    `*Metode Pembayaran:* ${tx.paymentMethod}${tx.bankSummary ? ` (${tx.bankSummary})` : ''}`,
    ``,
    `Mohon bantu konfirmasi kepastian jam pengambilan alatnya ya Admin (pengajuan pukul ${pickupLabel}). Terima kasih!`,
  ];
  return lines.join('\n');
}

export function buildWaReminderMessage(tx: RentalOrder): string {
  const due = getDueStatus(tx);
  const itemSummary = tx.items.map((i) => `• ${i.name} (${i.qty} unit)`).join('\n');
  const collateralLabel = tx.collateralOwnerName
    ? `${tx.collateralType} a.n. ${tx.collateralOwnerName}`
    : tx.collateralType;
  const statusLine =
    due.code === 'overdue'
      ? `Masa sewa peralatan Anda telah *melewati batas waktu pengembalian (${due.daysLate} hari)* pada tanggal *${formatIndoDate(tx.endDate)}*.`
      : due.code === 'today'
        ? `Hari ini (*${formatIndoDate(tx.endDate)}*) adalah *batas waktu pengembalian* peralatan sewa Anda.`
        : `Sekadar mengingatkan bahwa jadwal pengembalian peralatan sewa Anda adalah tanggal *${formatIndoDate(tx.endDate)}*.`;

  return [
    `Halo Kak *${tx.customerName}*,`,
    `Kami dari *Yamaventure Outdoor* (Move and Explorer).`,
    ``,
    statusLine,
    ``,
    `*Kode Booking:* ${tx.bookingCode}`,
    `*Daftar Peralatan:*`,
    itemSummary,
    ``,
    `Mohon segera mengembalikan peralatan ke basecamp Yamaventure Outdoor. Identitas jaminan (${collateralLabel}) dapat diambil kembali saat pengembalian alat selesai.`,
    ``,
    `Jika ada kendala atau ingin perpanjang sewa, silakan balas pesan ini ya Kak. Terima kasih!`,
  ].join('\n');
}

export function buildWaLink(phone: string, message?: string): string {
  const clean = formatWaNumber(phone);
  return message ? `https://wa.me/${clean}?text=${encodeURIComponent(message)}` : `https://wa.me/${clean}`;
}

// ==================== IMAGE COMPRESSION & CSV ====================
export function compressImageDataUrl(src: string, maxWidth = 640, quality = 0.68, maxLength = 120000): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let scale = Math.min(1, maxWidth / img.width);
      let currentQuality = quality;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      let result = '';
      for (let attempt = 0; attempt < 4; attempt++) {
        canvas.width = Math.max(120, Math.round(img.width * scale));
        canvas.height = Math.max(120, Math.round(img.height * scale));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        result = canvas.toDataURL('image/jpeg', currentQuality);
        if (result.length <= maxLength) break;
        scale *= 0.78;
        currentQuality = Math.max(0.45, currentQuality - 0.1);
      }
      resolve(result);
    };
    img.onerror = () => reject(new Error('Gagal memproses gambar.'));
    img.src = src;
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ==================== WEATHER HELPERS ====================
export interface WmoWeatherInfo {
  label: string;
  icon: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-fog' | 'cloud-drizzle' | 'cloud-rain' | 'cloud-lightning';
  colorClass: string;
  severity: 0 | 1 | 2;
}

export function decodeWmoWeather(code: number): WmoWeatherInfo {
  if (code === 0) return { label: 'Cerah', icon: 'sun', colorClass: 'text-amber-500', severity: 0 };
  if (code >= 1 && code <= 2) return { label: 'Cerah Berawan', icon: 'cloud-sun', colorClass: 'text-amber-500', severity: 0 };
  if (code === 3 || code === 4) return { label: code === 4 ? 'Berawan Tebal' : 'Berawan', icon: 'cloud', colorClass: 'text-zinc-500', severity: 0 };
  if (code === 5 || code === 10 || code === 45 || code === 48) return { label: code === 10 ? 'Udara Kabur' : 'Berkabut', icon: 'cloud-fog', colorClass: 'text-zinc-500', severity: 1 };
  if (code >= 51 && code <= 57) return { label: 'Gerimis', icon: 'cloud-drizzle', colorClass: 'text-sky-600', severity: 1 };
  if (code >= 60 && code <= 65) {
    return {
      label: code >= 65 ? 'Hujan Lebat' : code === 63 ? 'Hujan Sedang' : 'Hujan Ringan',
      icon: 'cloud-rain',
      colorClass: 'text-blue-600',
      severity: code >= 65 ? 2 : 1,
    };
  }
  if (code >= 80 && code <= 82) {
    return {
      label: 'Hujan Lokal',
      icon: 'cloud-rain',
      colorClass: 'text-blue-600',
      severity: code >= 82 ? 2 : 1,
    };
  }
  if (code >= 95) return { label: 'Hujan Petir', icon: 'cloud-lightning', colorClass: 'text-red-600', severity: 2 };
  return { label: 'Berawan', icon: 'cloud', colorClass: 'text-zinc-500', severity: 0 };
}

export function getClimbAdvisory(w?: MountainWeather): {
  label: string;
  toneClass: string;
  isSafe: boolean;
} {
  if (!w) return { label: 'Memuat...', toneClass: 'text-zinc-500', isSafe: false };
  const info = decodeWmoWeather(w.code);
  if (info.severity === 2 || w.wind >= 35 || w.rainProb >= 75) {
    return { label: 'Siaga Cuaca Ekstrem', toneClass: 'text-red-600', isSafe: false };
  }
  if (info.severity === 1 || w.wind >= 22 || w.rainProb >= 45) {
    return { label: 'Waspada Hujan / Kabut', toneClass: 'text-amber-600', isSafe: false };
  }
  return { label: 'Relatif Aman Mendaki', toneClass: 'text-emerald-700', isSafe: true };
}

export function getRecommendedGearForMountain(m: MountainInfo, w?: MountainWeather): string[] {
  const gear = ['Tenda', 'Sleeping Bag', 'Matras'];
  if (w && (w.rainProb >= 35 || decodeWmoWeather(w.code).severity >= 1)) {
    gear.push('Flysheet');
  }
  if (m.elev >= 2500 || (w && w.temp <= 15)) {
    gear.push('Kompor', 'Trecking Pole');
  } else {
    gear.push('Lampu');
  }
  return gear.slice(0, 5);
}
