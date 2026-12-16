import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { EquipmentCategory } from '../types';

export function BrandLogo({
  customLogo,
  className = 'w-10 h-10',
}: {
  customLogo?: string;
  className?: string;
}) {
  if (customLogo) {
    return (
      <div className={`${className} rounded-full overflow-hidden ring-2 ring-yama-orange bg-yama-dark shrink-0`}>
        <img
          src={customLogo}
          alt="Logo Yamaventure Outdoor"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`${className} rounded-full overflow-hidden ring-2 ring-yama-orange bg-yama-dark shrink-0`}>
      <svg viewBox="0 0 120 120" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" aria-label="Logo Yamaventure Outdoor">
        <circle cx="60" cy="60" r="58" fill="#141416" stroke="#E86A33" strokeWidth="4" />
        <circle cx="60" cy="60" r="49" fill="#E86A33" />
        <path d="M12 68 L36 38 L52 56 L68 28 L92 60 L108 48 L108 108 L12 108 Z" fill="#141416" />
        <polygon points="36,38 25,52 43,52" fill="#E4E4E7" />
        <polygon points="68,28 56,49 77,49" fill="#F4F4F5" />
        <rect x="12" y="64" width="96" height="22" fill="#141416" />
        <text
          x="60"
          y="79"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Oswald, sans-serif"
          fontSize="14"
          fontWeight="700"
          letterSpacing="1"
        >
          YAMAVENTURE
        </text>
        <text
          x="60"
          y="91"
          textAnchor="middle"
          fill="#E86A33"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="6"
          fontWeight="700"
          letterSpacing="1.2"
        >
          MOVE AND EXPLORER
        </text>
      </svg>
    </div>
  );
}

/**
 * Bespoke geometric SVG artwork for outdoor equipment cards when no custom photo is uploaded.
 * Uses restrained alpine slate, crisp white technical lines, and blaze orange highlights.
 */
export function GearArtwork({
  name,
  category,
}: {
  name: string;
  category: EquipmentCategory;
}) {
  const lower = name.toLowerCase();

  let motif: React.ReactNode;
  if (category === 'Tenda' || lower.includes('tenda')) {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 96 L80 34 L124 96 Z" fill="#1F2024" stroke="#E86A33" strokeWidth="2.5" />
        <path d="M80 34 L94 96" stroke="#52525B" strokeWidth="1.5" />
        <path d="M66 96 L80 62 L94 96 Z" fill="#141416" stroke="#F4F4F5" strokeWidth="1.75" />
        <line x1="24" y1="96" x2="136" y2="96" stroke="#3F3F46" strokeWidth="2" />
        <line x1="36" y1="96" x2="26" y2="102" stroke="#E86A33" strokeWidth="1.5" />
        <line x1="124" y1="96" x2="134" y2="102" stroke="#E86A33" strokeWidth="1.5" />
      </g>
    );
  } else if (category === 'Tas' || lower.includes('carrier') || lower.includes('pack')) {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <rect x="54" y="34" width="52" height="62" rx="14" fill="#1F2024" stroke="#F4F4F5" strokeWidth="2.2" />
        <path d="M64 34 V26 C64 22 96 22 96 26 V34" fill="none" stroke="#E86A33" strokeWidth="2.5" />
        <rect x="63" y="48" width="34" height="18" rx="4" fill="#141416" stroke="#E86A33" strokeWidth="1.8" />
        <line x1="66" y1="76" x2="94" y2="76" stroke="#71717A" strokeWidth="2" />
        <line x1="66" y1="84" x2="86" y2="84" stroke="#71717A" strokeWidth="2" />
      </g>
    );
  } else if (lower.includes('kompor') || lower.includes('cooking') || lower.includes('nesting')) {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M80 28 C86 38 92 44 88 54 C85 60 75 60 72 54 C68 44 74 38 80 28 Z" fill="#E86A33" />
        <rect x="52" y="64" width="56" height="10" rx="3" fill="#1F2024" stroke="#F4F4F5" strokeWidth="2" />
        <line x1="60" y1="74" x2="54" y2="96" stroke="#A1A1AA" strokeWidth="2.5" />
        <line x1="100" y1="74" x2="106" y2="96" stroke="#A1A1AA" strokeWidth="2.5" />
        <line x1="80" y1="74" x2="80" y2="96" stroke="#A1A1AA" strokeWidth="2.5" />
      </g>
    );
  } else if (lower.includes('lampu')) {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M66 36 C66 26 94 26 94 36" fill="none" stroke="#A1A1AA" strokeWidth="2" />
        <rect x="62" y="38" width="36" height="46" rx="8" fill="#1F2024" stroke="#F4F4F5" strokeWidth="2" />
        <circle cx="80" cy="60" r="10" fill="#E86A33" />
        <line x1="56" y1="90" x2="104" y2="90" stroke="#71717A" strokeWidth="3" />
      </g>
    );
  } else if (lower.includes('pole')) {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <line x1="60" y1="26" x2="96" y2="96" stroke="#F4F4F5" strokeWidth="3" />
        <line x1="100" y1="26" x2="64" y2="96" stroke="#E86A33" strokeWidth="3" />
        <circle cx="91" cy="86" r="5" fill="none" stroke="#A1A1AA" strokeWidth="2" />
        <circle cx="69" cy="86" r="5" fill="none" stroke="#A1A1AA" strokeWidth="2" />
      </g>
    );
  } else {
    motif = (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 84 L58 44 L76 66 L98 34 L132 84 Z" fill="#1F2024" stroke="#F4F4F5" strokeWidth="2" />
        <path d="M98 34 L110 52 L88 52 Z" fill="#E86A33" />
        <line x1="22" y1="92" x2="138" y2="92" stroke="#3F3F46" strokeWidth="2" />
      </g>
    );
  }

  return (
    <div className="w-full h-full bg-[#16171A] relative flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 160 116" className="w-40 h-28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <pattern id="topo-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="160" height="116" fill="url(#topo-grid)" />
        {motif}
      </svg>
    </div>
  );
}

export function DynamicQrCode({
  payload,
  size = 176,
}: {
  payload: string;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: size,
      margin: 2,
      color: {
        dark: '#141416',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [payload, size]);

  if (error) {
    return <div className="text-xs text-red-600 p-3">Gagal merender kode QRIS.</div>;
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-zinc-100 animate-pulse rounded-lg mx-auto"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt="QRIS Dinamis Yamaventure Outdoor"
      className="mx-auto rounded-lg block"
    />
  );
}
