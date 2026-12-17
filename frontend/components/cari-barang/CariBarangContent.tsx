'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SCHOOL_LOCATIONS } from '@/components/shared/LocationSelect';
import {
  fetchAvailableLocations,
  mergeAndDeduplicateLocations,
  parseLocationParts,
} from '@/lib/locations';
import { StatusBadge } from '@/components/shared/StatusBadge';

export interface ItemData {
  id: number | string;
  id_laporan?: number | string;
  id_user?: number;
  nama_barang: string;
  kategori: string;
  jenis_laporan?: 'hilang' | 'ditemukan' | string;
  status_barang: 'hilang' | 'ditemukan' | 'dikembalikan' | string;
  lokasi_kejadian: string;
  tanggal_kejadian: string;
  foto_barang: string;
  deskripsi: string;
  penemu?: string;
  nama_pelapor?: string;
  kontak?: string;
}

const CATEGORY_LIST = [
  'Elektronik & Gadget',
  'Dompet & Tas',
  'Kunci & Aksesoris',
  'Dokumen & Kartu',
  'Pakaian & Sepatu',
  'Alat Tulis & Buku',
  'Lainnya',
];

const STATUS_LIST = [
  { id: 'hilang', label: 'Belum Ditemukan' },
  { id: 'ditemukan', label: 'Ditemukan' },
  { id: 'dikembalikan', label: 'Dikembalikan' },
];

export const CariBarangContent: React.FC = () => {
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('query') || '';
  const initialLocation = searchParams.get('location') || '';
  const initialKategori = searchParams.get('kategori') || '';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [allCategoriesSelected, setAllCategoriesSelected] = useState(!initialKategori);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialKategori ? [initialKategori] : []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);

  const [selectedItem, setSelectedItem] = useState<ItemData | null>(null);
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);

  const [items, setItems] = useState<ItemData[]>([]);
  const [serverLocations, setServerLocations] = useState<string[]>(SCHOOL_LOCATIONS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userJson = localStorage.getItem('user');
      if (userJson) {
        try {
          const parsed = JSON.parse(userJson);
          if (parsed?.id_user) setCurrentUserId(Number(parsed.id_user));
        } catch {
        }
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchApiReports = async () => {
      setIsLoading(true);
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${apiBase}/laporan?limit=100&sortBy=created_at&sortOrder=DESC`, {
          cache: 'no-store',
        });

        if (res.ok) {
          const json = await res.json();
          let apiList: any[] = [];
          if (Array.isArray(json)) {
            apiList = json;
          } else if (json?.data?.data && Array.isArray(json.data.data)) {
            apiList = json.data.data;
          } else if (json?.data && Array.isArray(json.data)) {
            apiList = json.data;
          }

          if (isMounted) {
            const serverBase = apiBase.replace(/\/api\/?$/, '');
            const mappedApiList: ItemData[] = apiList.map((item) => {
              let img = item.foto_barang;
              if (img && !img.startsWith('http://') && !img.startsWith('https://')) {
                const clean = img.startsWith('/') ? img : `/${img}`;
                img = `${serverBase}${clean}`;
              }
              return {
                id: item.id_laporan ?? item.id,
                id_laporan: item.id_laporan ?? item.id,
                id_user: item.id_user ? Number(item.id_user) : undefined,
                nama_barang: item.nama_barang || 'Barang Tanpa Nama',
                kategori: item.kategori || 'Lainnya',
                jenis_laporan: item.jenis_laporan || 'hilang',
                status_barang: item.status_barang || 'hilang',
                lokasi_kejadian: item.lokasi_kejadian || 'Tidak diketahui',
                tanggal_kejadian: item.tanggal_kejadian || item.created_at || '',
                foto_barang: img || '',
                deskripsi: item.deskripsi || '',
                penemu: item.nama_pelapor || '',
                nama_pelapor: item.nama_pelapor || '',
                kontak: item.kontak || item.email_pelapor || '',
              };
            });
            setItems(mappedApiList);
          }
        }
      } catch (err) {
        console.error('Error fetching reports:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const loadLocations = async () => {
      const list = await fetchAvailableLocations();
      if (isMounted) {
        setServerLocations(list);
      }
    };

    fetchApiReports();
    loadLocations();

    window.addEventListener('laporanLocationsUpdated', loadLocations);

    return () => {
      isMounted = false;
      window.removeEventListener('laporanLocationsUpdated', loadLocations);
    };
  }, []);

  const availableLocationOptions = useMemo(() => {
    const fromItems = items.map((i) => i.lokasi_kejadian).filter(Boolean);
    const extra = selectedLocation ? [selectedLocation, ...fromItems] : fromItems;
    return mergeAndDeduplicateLocations(extra, serverLocations);
  }, [items, serverLocations, selectedLocation]);

  const handleToggleAllCategories = () => {
    if (!allCategoriesSelected) {
      setAllCategoriesSelected(true);
      setSelectedCategories([]);
    } else {
      setAllCategoriesSelected(false);
    }
  };

  const handleToggleCategory = (category: string) => {
    setAllCategoriesSelected(false);
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        const next = prev.filter((c) => c !== category);
        if (next.length === 0) {
          setAllCategoriesSelected(true);
        }
        return next;
      } else {
        return [...prev, category];
      }
    });
  };

  const handleToggleStatus = (statusId: string) => {
    setSelectedStatuses((prev) => {
      if (prev.includes(statusId)) {
        return prev.filter((s) => s !== statusId);
      } else {
        return [...prev, statusId];
      }
    });
  };

  const handleResetAll = useCallback(() => {
    setSearchQuery('');
    setAllCategoriesSelected(true);
    setSelectedCategories([]);
    setSelectedStatuses([]);
    setSelectedLocation('');
  }, []);

  const formatShortDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatLongDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (searchQuery.trim()) {
        const queryTerms = searchQuery.toLowerCase().trim().split(/\s+/);
        const targetText = `${item.nama_barang} ${item.deskripsi} ${item.kategori} ${item.lokasi_kejadian}`.toLowerCase();
        const matchesQuery = queryTerms.some((term) => targetText.includes(term));
        if (!matchesQuery) return false;
      }

      if (!allCategoriesSelected && selectedCategories.length > 0) {
        const matchesCategory = selectedCategories.some((cat) => {
          const itemCat = (item.kategori || '').toLowerCase();
          const selectedCat = cat.toLowerCase();
          if (itemCat === selectedCat) return true;
          if (selectedCat.includes('dompet') && (itemCat.includes('dompet') || itemCat.includes('tas') || itemCat.includes('aksesoris'))) return true;
          if (selectedCat.includes('elektronik') && (itemCat.includes('elektronik') || itemCat.includes('gadget'))) return true;
          if (selectedCat.includes('kunci') && (itemCat.includes('kunci') || itemCat.includes('aksesoris'))) return true;
          if (selectedCat.includes('dokumen') && (itemCat.includes('dokumen') || itemCat.includes('kartu'))) return true;
          if (selectedCat.includes('pakaian') && (itemCat.includes('pakaian') || itemCat.includes('sepatu'))) return true;
          if (selectedCat.includes('buku') && (itemCat.includes('buku') || itemCat.includes('tulis'))) return true;
          return itemCat.includes(selectedCat);
        });
        if (!matchesCategory) return false;
      }

      if (selectedStatuses.length > 0) {
        const itemStatus = (item.status_barang || '').toLowerCase();
        if (!selectedStatuses.includes(itemStatus)) {
          return false;
        }
      }

      if (selectedLocation.trim()) {
        const targetLoc = selectedLocation.toLowerCase().trim();
        const itemArea = parseLocationParts(item.lokasi_kejadian).area.toLowerCase();
        const matchesLoc =
          itemArea === targetLoc ||
          item.lokasi_kejadian.toLowerCase().includes(targetLoc);
        if (!matchesLoc) return false;
      }

      return true;
    });
  }, [items, searchQuery, allCategoriesSelected, selectedCategories, selectedStatuses, selectedLocation]);

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          <aside className="w-full lg:w-64 xl:w-72 shrink-0 bg-white rounded-2xl p-6 shadow-xs border border-gray-100">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <h2 className="text-base font-bold text-gray-900 tracking-tight">
                Filter Pencarian
              </h2>
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer"
              >
                Reset Semua
              </button>
            </div>

            <div className="mb-6">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                KATEGORI
              </h3>
              <div className="space-y-2.5">
                <label className="flex items-center gap-3 cursor-pointer group select-none">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={allCategoriesSelected}
                      onChange={handleToggleAllCategories}
                      className="sr-only"
                    />
                    <div
                      className={`w-4 h-4 rounded-sm flex items-center justify-center transition-all ${allCategoriesSelected
                          ? 'bg-blue-600 border border-blue-600 shadow-2xs'
                          : 'border border-gray-300 bg-white group-hover:border-blue-400'
                        }`}
                    >
                      {allCategoriesSelected && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs sm:text-sm font-medium ${allCategoriesSelected ? 'text-blue-600 font-semibold' : 'text-gray-700'
                      }`}
                  >
                    Semua Kategori
                  </span>
                </label>

                {CATEGORY_LIST.map((cat) => {
                  const isChecked = selectedCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-3 cursor-pointer group select-none"
                    >
                      <div className="relative flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleCategory(cat)}
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 rounded-sm flex items-center justify-center transition-all ${isChecked
                              ? 'bg-blue-600 border border-blue-600 shadow-2xs'
                              : 'border border-gray-300 bg-white group-hover:border-blue-400'
                            }`}
                        >
                          {isChecked && (
                            <svg
                              className="w-3 h-3 text-white"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs sm:text-sm font-medium ${isChecked ? 'text-blue-600 font-semibold' : 'text-gray-700'
                          }`}
                      >
                        {cat}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                STATUS
              </h3>
              <div className="space-y-2.5">
                {STATUS_LIST.map((st) => {
                  const isChecked = selectedStatuses.includes(st.id);
                  return (
                    <label
                      key={st.id}
                      className="flex items-center gap-3 cursor-pointer group select-none"
                    >
                      <div className="relative flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleStatus(st.id)}
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 rounded-sm flex items-center justify-center transition-all ${isChecked
                              ? 'bg-blue-600 border border-blue-600 shadow-2xs'
                              : 'border border-gray-300 bg-white group-hover:border-blue-400'
                            }`}
                        >
                          {isChecked && (
                            <svg
                              className="w-3 h-3 text-white"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs sm:text-sm font-medium ${isChecked ? 'text-blue-600 font-semibold' : 'text-gray-700'
                          }`}
                      >
                        {st.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                LOKASI
              </h3>
              <div className="relative">
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full appearance-none bg-white rounded-xl pl-3.5 pr-8 py-2.5 text-xs sm:text-sm font-medium text-gray-700 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  <option value="">Semua Lokasi</option>
                  {availableLocationOptions.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </aside>

          <main className="flex-1 w-full">
            <div className="relative mb-6">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama barang..."
                className="w-full bg-white rounded-xl pl-11 pr-10 py-3 text-sm text-gray-800 placeholder-gray-400 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-all"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600"
                  aria-label="Bersihkan pencarian"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 mb-4 px-1">
              <div>
                Menampilkan <span className="font-semibold text-gray-800">{filteredItems.length}</span> barang
                {searchQuery && (
                  <span>
                    {' '}untuk kata kunci &quot;<span className="font-semibold text-gray-700">{searchQuery}</span>&quot;
                  </span>
                )}
              </div>

              {(searchQuery || !allCategoriesSelected || selectedStatuses.length > 0 || selectedLocation) && (
                <button
                  onClick={handleResetAll}
                  className="text-blue-600 hover:underline cursor-pointer"
                >
                  Hapus Semua Filter
                </button>
              )}
            </div>

            {isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs animate-pulse flex flex-col"
                  >
                    <div className="w-full aspect-[16/10] bg-gray-200" />
                    <div className="p-5 space-y-3">
                      <div className="flex justify-between">
                        <div className="h-4 bg-gray-200 rounded w-1/3" />
                        <div className="h-5 bg-gray-200 rounded-full w-16" />
                      </div>
                      <div className="h-5 bg-gray-200 rounded w-3/4" />
                      <div className="pt-2 border-t border-gray-100 flex flex-col gap-2">
                        <div className="h-3 bg-gray-200 rounded w-1/2" />
                        <div className="h-3 bg-gray-200 rounded w-1/3" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isLoading && filteredItems.length === 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center flex flex-col items-center justify-center shadow-xs">
                <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mb-3">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <h4 className="text-base font-bold text-gray-900">
                  {items.length === 0 ? 'Belum Ada Laporan Barang' : 'Barang Tidak Ditemukan'}
                </h4>
                <p className="text-xs text-gray-500 mt-1 max-w-sm">
                  {items.length === 0
                    ? 'Saat ini belum ada data laporan yang tercatat di sistem. Anda dapat membuat laporan pertama.'
                    : 'Tidak ada laporan yang cocok dengan kombinasi filter dan pencarian yang Anda pilih.'}
                </p>
                {items.length === 0 ? (
                  <Link
                    href="/buat-laporan"
                    className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    + Buat Laporan Baru
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            )}

            {!isLoading && filteredItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {filteredItems.map((item) => {
                  const isFound = item.status_barang === 'ditemukan';
                  const isLost = item.status_barang === 'hilang';

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className="group bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col cursor-pointer hover:-translate-y-0.5"
                    >
                      <div className="relative w-full aspect-[16/10] bg-gray-100 overflow-hidden flex items-center justify-center">
                        {item.foto_barang ? (
                          <img
                            src={item.foto_barang}
                            alt={item.nama_barang}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = 'none';
                              const fallback = e.currentTarget.parentElement?.querySelector('.img-card-fallback');
                              if (fallback) (fallback as HTMLElement).classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        <div
                          className={`img-card-fallback ${item.foto_barang ? 'hidden' : 'flex'
                            } flex-col items-center justify-center text-gray-400 p-4 text-center`}
                        >
                          <svg
                            className="w-10 h-10 text-gray-300 mb-1"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                          <span className="text-[11px] text-gray-400 font-medium">Tidak ada foto</span>
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">
                              {item.kategori}
                            </span>

                            {isFound && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100/90 text-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Ditemukan
                              </span>
                            )}

                            {isLost && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/90 text-amber-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Hilang
                              </span>
                            )}

                            {!isFound && !isLost && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                {item.status_barang}
                              </span>
                            )}
                          </div>

                          <h4 className="mt-2 text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                            {item.nama_barang}
                          </h4>
                        </div>

                        <div className="pt-2.5 border-t border-gray-100 flex flex-col gap-1.5 text-xs text-gray-500">
                          <div className="flex items-center gap-1.5 truncate">
                            <svg
                              className="w-3.5 h-3.5 text-gray-400 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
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
                            <span className="truncate">{item.lokasi_kejadian}</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <svg
                              className="w-3.5 h-3.5 text-gray-400 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                            <span>{formatShortDate(item.tanggal_kejadian)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/45 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden border border-gray-100 flex flex-col md:flex-row relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full md:w-1/2 relative bg-gray-100 min-h-[260px] md:min-h-[460px] flex items-center justify-center overflow-hidden">
              {selectedItem.foto_barang ? (
                <img
                  src={selectedItem.foto_barang}
                  alt={selectedItem.nama_barang}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                    const fallback = e.currentTarget.parentElement?.querySelector('.modal-img-fallback');
                    if (fallback) (fallback as HTMLElement).classList.remove('hidden');
                  }}
                />
              ) : null}
              <div
                className={`modal-img-fallback ${selectedItem.foto_barang ? 'hidden' : 'flex'
                  } flex-col items-center justify-center text-gray-400 p-6 text-center`}
              >
                <svg className="w-16 h-16 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span className="text-xs text-gray-400 font-medium">Tidak ada foto barang</span>
              </div>
            </div>

            <div className="w-full md:w-1/2 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${selectedItem.jenis_laporan === 'ditemukan'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-rose-100 text-rose-700'
                        }`}
                    >
                      {selectedItem.jenis_laporan === 'ditemukan' ? 'Laporan: Ditemukan' : 'Laporan: Hilang'}
                    </span>
                    <StatusBadge status={selectedItem.status_barang} />
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Tutup modal"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="text-xs font-bold text-blue-600 tracking-wider uppercase mt-4">
                  {selectedItem.kategori}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 leading-snug">
                  {selectedItem.nama_barang}
                </h3>

                <div className="bg-[#f8f9fb] border border-gray-100 rounded-2xl p-4 my-4 space-y-2 text-xs sm:text-sm text-gray-700">
                  <div className="flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-gray-400 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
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
                    <span>
                      <strong className="text-gray-900">Lokasi:</strong> {selectedItem.lokasi_kejadian}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-gray-400 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <span>
                      <strong className="text-gray-900">Tanggal:</strong>{' '}
                      {formatLongDate(selectedItem.tanggal_kejadian)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-gray-400 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    <span>
                      <strong className="text-gray-900">
                        {selectedItem.jenis_laporan === 'hilang' ? 'Pelapor:' : 'Penemu:'}
                      </strong>{' '}
                      {selectedItem.penemu || selectedItem.nama_pelapor || 'Warga Sekolah'}
                    </span>
                  </div>
                </div>

                <div>
                  <h5 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1.5">
                    DESKRIPSI &amp; CIRI KHUSUS
                  </h5>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                    {selectedItem.deskripsi || 'Tidak ada deskripsi khusus.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-2">
                {currentUserId && selectedItem.id_user && Number(currentUserId) === Number(selectedItem.id_user) ? (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 space-y-2.5">
                    <p className="font-semibold">
                      Ini adalah laporan yang Anda buat sendiri. Anda tidak dapat mengklaim atau mengirim info temuan untuk laporan ini.
                    </p>
                    <Link
                      href="/laporan-saya"
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center transition-colors"
                    >
                      Kelola di Laporan Saya
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <Link
                      href={`/barang/${selectedItem.id_laporan ?? selectedItem.id}`}
                      className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                      </svg>
                      <span>
                        {selectedItem.jenis_laporan === 'hilang'
                          ? 'Beri Informasi Temuan'
                          : 'Klaim Barang Ini'}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setIsContactDialogOpen(true)}
                      className="py-3 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer"
                    >
                      Info Kontak
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isContactDialogOpen && selectedItem && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsContactDialogOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h4 className="text-base font-bold text-gray-900">
                Informasi Kontak &amp; Verifikasi
              </h4>
              <button
                type="button"
                onClick={() => setIsContactDialogOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="py-4 space-y-3 text-sm text-gray-600">
              <p>
                Untuk klaim atau menyerahkan informasi terkait{' '}
                <strong className="text-gray-900">&quot;{selectedItem.nama_barang}&quot;</strong>:
              </p>

              <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl space-y-2 text-xs text-blue-900">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-blue-800">Nama Kontak:</span>
                  <span className="font-bold">{selectedItem.penemu || selectedItem.nama_pelapor || 'Warga Sekolah'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-blue-800">Kontak / Email:</span>
                  <span className="font-mono font-bold text-blue-700">
                    {selectedItem.kontak || 'Hubungi admin/satpam'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-blue-800">Pos Pengambilan:</span>
                  <span>Ruang Guru / Pos Satpam SMK Tri Ratna</span>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Anda juga dapat melihat detail lengkap laporan melalui tautan di bawah.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
              {selectedItem.kontak && !selectedItem.kontak.includes('@') ? (
                <a
                  href={`https://wa.me/${selectedItem.kontak.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Halo, saya ingin menanyakan mengenai laporan "${selectedItem.nama_barang}" di Lost & Found SMK Tri Ratna.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-xs text-center transition-colors shadow-2xs"
                >
                  Chat WhatsApp
                </a>
              ) : null}

              <Link
                href={`/barang/${selectedItem.id_laporan ?? selectedItem.id}`}
                className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs text-center transition-colors"
              >
                Lihat Detail Penuh
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CariBarangContent;