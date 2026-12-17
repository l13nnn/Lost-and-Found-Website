'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SCHOOL_LOCATIONS,
  combineLocationParts,
  fetchAvailableLocations,
  mergeAndDeduplicateLocations,
  normalizeLocationArea,
} from '@/lib/locations';

interface LocationComboboxProps {
  area: string;
  detail: string;
  onAreaChange: (area: string) => void;
  onDetailChange: (detail: string) => void;
  compact?: boolean;
  required?: boolean;
}

export const LocationCombobox: React.FC<LocationComboboxProps> = ({
  area,
  detail,
  onAreaChange,
  onDetailChange,
  compact = false,
  required = false,
}) => {
  const [availableLocations, setAvailableLocations] = useState<string[]>(DEFAULT_SCHOOL_LOCATIONS);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      const list = await fetchAvailableLocations();
      if (isMounted) {
        setAvailableLocations(list);
      }
    };

    load();

    const handleUpdated = () => {
      load();
    };
    window.addEventListener('laporanLocationsUpdated', handleUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener('laporanLocationsUpdated', handleUpdated);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (area.trim()) {
          const normalized = normalizeLocationArea(area);
          if (normalized && normalized !== area) {
            onAreaChange(normalized);
          }
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [area, onAreaChange]);

  const normalizedInput = useMemo(() => normalizeLocationArea(area), [area]);

  const existingKeySet = useMemo(
    () => new Set(availableLocations.map((loc) => loc.toLowerCase())),
    [availableLocations]
  );

  const defaultKeySet = useMemo(
    () => new Set(DEFAULT_SCHOOL_LOCATIONS.map((loc) => loc.toLowerCase())),
    []
  );

  const filteredOptions = useMemo(() => {
    const rawQuery = area.trim().toLowerCase();
    const normQuery = normalizedInput.toLowerCase();

    if (!rawQuery) {
      return availableLocations;
    }

    const matches = availableLocations.filter((loc) => {
      const lower = loc.toLowerCase();
      return lower.includes(rawQuery) || (normQuery && lower.includes(normQuery));
    });

    // Put exact or startsWith matches at the top
    return matches.sort((a, b) => {
      const aLow = a.toLowerCase();
      const bLow = b.toLowerCase();
      const aExact = aLow === normQuery || aLow === rawQuery;
      const bExact = bLow === normQuery || bLow === rawQuery;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      const aStarts = aLow.startsWith(normQuery) || aLow.startsWith(rawQuery);
      const bStarts = bLow.startsWith(normQuery) || bLow.startsWith(rawQuery);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      return 0;
    });
  }, [area, normalizedInput, availableLocations]);

  const showCreateOption = useMemo(() => {
    if (!normalizedInput) return false;
    return !existingKeySet.has(normalizedInput.toLowerCase());
  }, [normalizedInput, existingKeySet]);

  const totalOptionsCount = filteredOptions.length + (showCreateOption ? 1 : 0);

  const handleSelectOption = (selectedArea: string) => {
    const clean = normalizeLocationArea(selectedArea);
    onAreaChange(clean);
    setAvailableLocations((prev) => mergeAndDeduplicateLocations([clean], prev));
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setIsOpen(true);
        setHighlightedIndex(0);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (totalOptionsCount > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalOptionsCount);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalOptionsCount > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalOptionsCount) % totalOptionsCount);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex < filteredOptions.length) {
        handleSelectOption(filteredOptions[highlightedIndex]);
      } else if (showCreateOption && normalizedInput) {
        handleSelectOption(normalizedInput);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const combinedPreview = useMemo(() => combineLocationParts(area, detail), [area, detail]);

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </div>

        <input
          ref={inputRef}
          type="text"
          required={required}
          value={area}
          onFocus={() => {
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onChange={(e) => {
            onAreaChange(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Pilih atau ketik area (Contoh: Kantin, Ruang UKS)"
          autoComplete="off"
          className={`w-full pl-10 pr-16 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all ${
            compact ? 'py-2.5 bg-white' : 'py-3 bg-gray-50/40'
          }`}
        />

        <div className="absolute inset-y-0 right-0 flex items-center pr-2 gap-0.5">
          {area && (
            <button
              type="button"
              onClick={() => {
                onAreaChange('');
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors cursor-pointer"
              title="Hapus lokasi"
              aria-label="Hapus lokasi"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsOpen((prev) => !prev);
              if (!isOpen) inputRef.current?.focus();
            }}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors cursor-pointer"
            title="Tampilkan daftar lokasi"
            aria-label="Tampilkan daftar lokasi"
          >
            <svg
              className={`w-4 h-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {isOpen && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl border border-gray-200 shadow-xl z-40 max-h-60 overflow-y-auto py-1.5">
            {filteredOptions.length > 0 ? (
              <>
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Pilih Lokasi Sekolah
                </div>
                {filteredOptions.map((loc, idx) => {
                  const isExactMatch = loc.toLowerCase() === normalizedInput.toLowerCase();
                  const isHighlighted = idx === highlightedIndex;
                  const isCustom = !defaultKeySet.has(loc.toLowerCase());

                  return (
                    <button
                      key={loc}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectOption(loc)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : isExactMatch
                          ? 'bg-blue-50/50 text-blue-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="truncate">{loc}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCustom && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-100">
                            Tambahan
                          </span>
                        )}
                        {isExactMatch && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Sudah ada
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </>
            ) : !showCreateOption ? (
              <div className="px-3.5 py-3 text-xs text-gray-400 text-center">
                Ketik nama lokasi sekolah...
              </div>
            ) : null}

            {showCreateOption && normalizedInput && (
              <div className={filteredOptions.length > 0 ? 'border-t border-gray-100 mt-1 pt-1' : ''}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectOption(normalizedInput)}
                  onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                  className={`w-full text-left px-3.5 py-2.5 text-sm flex items-start gap-2.5 transition-colors cursor-pointer ${
                    highlightedIndex === filteredOptions.length
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-blue-600 hover:bg-blue-50/60'
                  }`}
                >
                  <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                    +
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      Tambah lokasi baru: &quot;{normalizedInput}&quot;
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Otomatis dirapikan &amp; ditambahkan ke filter pencarian
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div>
        <input
          type="text"
          value={detail}
          onChange={(e) => onDetailChange(e.target.value)}
          placeholder="Detail spesifik (opsional), misal: Dekat kasir / Loker no. 4"
          className={`w-full px-3.5 rounded-xl border border-gray-200/90 text-xs sm:text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all ${
            compact ? 'py-2 bg-gray-50/40' : 'py-2.5 bg-gray-50/30'
          }`}
        />
        {!compact && (
          <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
            {combinedPreview ? (
              <span>
                Tersimpan sebagai:{' '}
                <strong className="text-gray-600 font-semibold">{combinedPreview}</strong>{' '}
                (area utama otomatis masuk ke filter).
              </span>
            ) : (
              'Pilih area utama dari daftar atau ketik lokasi baru agar mudah dicari lewat filter.'
            )}
          </p>
        )}
      </div>
    </div>
  );
};

export default LocationCombobox;
