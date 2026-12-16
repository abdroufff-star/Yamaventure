import React, { useState } from 'react';
import {
  Backpack,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Info,
  MapPin,
  Mountain,
  RefreshCw,
  Search,
  Sun,
} from 'lucide-react';
import { JATIM_MOUNTAINS } from '../data/defaults';
import type { MountainWeather } from '../types';
import {
  decodeWmoWeather,
  formatShortDayIndo,
  getClimbAdvisory,
  getRecommendedGearForMountain,
} from '../utils/helpers';

type WeatherFilter = 'all' | 'pemula' | 'tinggi' | 'aman';

interface WeatherSectionProps {
  weatherData: Record<string, MountainWeather>;
  loading: boolean;
  lastUpdated: string;
  onRefresh: () => void;
  onJumpToGear: (keyword: string) => void;
}

function WeatherGlyph({ icon, className }: { icon: ReturnType<typeof decodeWmoWeather>['icon']; className: string }) {
  switch (icon) {
    case 'sun':
      return <Sun className={className} />;
    case 'cloud-sun':
      return <CloudSun className={className} />;
    case 'cloud-fog':
      return <CloudFog className={className} />;
    case 'cloud-drizzle':
      return <CloudDrizzle className={className} />;
    case 'cloud-rain':
      return <CloudRain className={className} />;
    case 'cloud-lightning':
      return <CloudLightning className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

export const WeatherSection: React.FC<WeatherSectionProps> = ({
  weatherData,
  loading,
  lastUpdated,
  onRefresh,
  onJumpToGear,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<WeatherFilter>('all');

  const q = searchQuery.toLowerCase().trim();
  const filtered = JATIM_MOUNTAINS.filter((m) => {
    const matchText =
      m.name.toLowerCase().includes(q) ||
      m.regency.toLowerCase().includes(q) ||
      m.basecamp.toLowerCase().includes(q);
    if (!matchText) return false;
    if (filter === 'pemula') return m.elev < 2000;
    if (filter === 'tinggi') return m.elev >= 2500;
    if (filter === 'aman') return getClimbAdvisory(weatherData[m.id]).isSafe;
    return true;
  });

  const hasAnyData = Object.keys(weatherData).length > 0;

  return (
    <section className="space-y-6">
      {/* Header Banner */}
      <div className="bg-yama-dark text-white rounded-2xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs font-medium text-yama-orange">
              Pantauan Cuaca Live · 12 Gunung Populer Jawa Timur
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-wide [text-wrap:balance]">
              Info Cuaca <span className="text-yama-orange">Gunung Jawa Timur</span>
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Pantau suhu, kecepatan angin, peluang hujan, dan prakiraan 3 hari ke depan sebelum berangkat mendaki agar perlengkapan yang Anda sewa sesuai kondisi jalur.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="bg-yama-orange hover:bg-yama-orange-hover disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Perbarui Cuaca</span>
            </button>
            <div className="text-xs text-zinc-400 font-mono tabular-nums">
              Update: <span className="text-white">{lastUpdated || 'Memuat...'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl p-4 sm:px-6 border border-yama-border flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari Semeru, Penanggungan, Arjuno, Bromo, Ijen, Lawu..."
            aria-label="Cari gunung Jawa Timur"
            className="w-full pl-10 pr-4 py-2.5 bg-yama-surface border border-yama-border rounded-xl text-sm"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-yama-surface rounded-xl border border-yama-border overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'Semua (12)' },
              { id: 'pemula', label: 'Pemula (<2000m)' },
              { id: 'tinggi', label: 'Tinggi (≥2500m)' },
              { id: 'aman', label: 'Relatif Aman' },
            ] as Array<{ id: WeatherFilter; label: string }>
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

      {/* Weather Grid */}
      {loading && !hasAnyData ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-5 border border-yama-border animate-pulse space-y-4">
              <div className="h-5 bg-zinc-200 rounded w-2/3" />
              <div className="h-14 bg-zinc-100 rounded-xl" />
              <div className="grid grid-cols-3 gap-2">
                <div className="h-12 bg-zinc-100 rounded-xl" />
                <div className="h-12 bg-zinc-100 rounded-xl" />
                <div className="h-12 bg-zinc-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-yama-border space-y-2">
          <Mountain className="w-10 h-10 text-zinc-300 mx-auto" />
          <p className="font-semibold text-yama-dark">Gunung tidak ditemukan</p>
          <p className="text-xs text-zinc-500">Coba kata kunci atau filter kategori lain.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((m) => {
            const w = weatherData[m.id];
            const info = w
              ? decodeWmoWeather(w.code)
              : { label: 'Memuat...', icon: 'cloud' as const, colorClass: 'text-zinc-400', severity: 0 as const };
            const advisory = getClimbAdvisory(w);
            const gearList = getRecommendedGearForMountain(m, w);

            return (
              <article
                key={m.id}
                className="bg-white rounded-2xl border border-yama-border overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Card Top */}
                  <div className="bg-yama-dark text-white px-5 py-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold tracking-wide uppercase truncate">
                        {m.name}
                      </h3>
                      <div className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-yama-orange shrink-0" />
                        <span className="truncate">{m.regency}</span>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums text-xs font-semibold text-yama-orange shrink-0">
                      {m.elev.toLocaleString('id-ID')} mdpl
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-yama-surface flex items-center justify-center shrink-0">
                          <WeatherGlyph icon={info.icon} className={`w-6 h-6 ${info.colorClass}`} />
                        </div>
                        <div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-yama-dark leading-none">
                            {w ? `${w.temp}°C` : '--°C'}
                          </div>
                          <div className="text-xs text-zinc-600 mt-1">{info.label}</div>
                        </div>
                      </div>
                      <div className={`text-xs font-semibold text-right ${advisory.toneClass}`}>
                        {advisory.label}
                      </div>
                    </div>

                    {/* Metrics Strip */}
                    <div className="grid grid-cols-3 divide-x divide-yama-border border-y border-yama-border py-2.5 text-center">
                      <div>
                        <div className="text-[11px] text-zinc-500">Hujan</div>
                        <div className="font-mono tabular-nums text-xs font-bold text-blue-600 mt-0.5">
                          {w ? `${w.rainProb}%` : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-zinc-500">Angin</div>
                        <div className="font-mono tabular-nums text-xs font-bold text-yama-dark mt-0.5">
                          {w ? `${w.wind} km/j` : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-zinc-500">Lembap</div>
                        <div className="font-mono tabular-nums text-xs font-bold text-yama-dark mt-0.5">
                          {w ? `${w.humidity}%` : '-'}
                        </div>
                      </div>
                    </div>

                    {/* 3-Day Forecast */}
                    {w && w.forecast ? (
                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold text-zinc-500">
                          Prakiraan 3 Hari Ke Depan
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          {w.forecast.map((f) => {
                            const fi = decodeWmoWeather(f.code);
                            return (
                              <div
                                key={f.date}
                                className="bg-yama-surface rounded-xl py-2 px-1.5 space-y-1"
                              >
                                <div className="text-[11px] font-semibold text-zinc-600">
                                  {formatShortDayIndo(f.date)}
                                </div>
                                <WeatherGlyph icon={fi.icon} className={`w-4 h-4 mx-auto ${fi.colorClass}`} />
                                <div className="font-mono tabular-nums text-[11px] font-bold text-yama-dark">
                                  {f.min}°–{f.max}°
                                </div>
                                <div className="font-mono tabular-nums text-[10px] text-blue-600">
                                  {f.rainProb}%
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {/* Basecamp & Gear Shortcuts */}
                    <div className="space-y-2 text-xs">
                      <div className="text-zinc-500">
                        <span className="font-semibold text-yama-dark">Jalur:</span> {m.basecamp} ·{' '}
                        <span className="font-semibold text-yama-orange">Level {m.level}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {gearList.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => onJumpToGear(g)}
                            className="bg-yama-surface hover:bg-yama-orange hover:text-white text-yama-dark text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-yama-border transition-colors"
                          >
                            + {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onJumpToGear('')}
                    className="w-full bg-yama-dark hover:bg-yama-orange text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <Backpack className="w-4 h-4" />
                    <span>Siapkan Alat Sewa Sekarang</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Safety Notice */}
      <div className="bg-white border border-yama-border rounded-2xl p-5 flex items-start gap-3.5 text-xs text-zinc-600 leading-relaxed">
        <Info className="w-5 h-5 text-yama-orange shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-yama-dark">Catatan Keselamatan Pendakian</div>
          <p>
            Data cuaca bersumber dari model atmosfer <strong>Open-Meteo</strong> berdasarkan koordinat masing-masing gunung. Cuaca pegunungan dapat berubah cepat—selalu pantau pengumuman resmi pengelola jalur (TNBTS, Tahura Raden Soerjo, Perhutani, BKSDA) terkait status buka/tutup jalur.
          </p>
        </div>
      </div>
    </section>
  );
};
