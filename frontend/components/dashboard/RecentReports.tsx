'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ItemCard, ReportItem } from '../shared/ItemCard';

export interface RecentReportsProps {
  searchQuery?: string;
  selectedLocation?: string;
  onResetFilters?: () => void;
}

export const RecentReports: React.FC<RecentReportsProps> = ({
  searchQuery = '',
  selectedLocation = '',
  onResetFilters,
}) => {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const isFiltered = Boolean(searchQuery.trim() || selectedLocation.trim());

  const fetchReports = useCallback(async (queryText: string, locationText: string) => {
    setIsLoading(true);
    setIsError(false);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const params = new URLSearchParams();

      const hasFilter = Boolean(queryText.trim() || locationText.trim());
      params.set('limit', hasFilter ? '24' : '4');
      params.set('sortBy', 'created_at');
      params.set('sortOrder', 'DESC');

      if (queryText.trim()) {
        params.set('search', queryText.trim());
      }
      if (locationText.trim()) {
        params.set('lokasi', locationText.trim());
      }

      const res = await fetch(`${apiBase}/laporan?${params.toString()}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch reports: ${res.status}`);
      }

      const json = await res.json();
      let list: ReportItem[] = [];
      if (Array.isArray(json)) {
        list = json;
      } else if (json?.data?.data && Array.isArray(json.data.data)) {
        list = json.data.data;
      } else if (json?.data && Array.isArray(json.data)) {
        list = json.data;
      }

      setReports(list);
    } catch (err) {
      console.error('Error fetching recent reports:', err);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchReports(searchQuery, selectedLocation);
    }, 250);

    return () => {
      clearTimeout(handler);
    };
  }, [searchQuery, selectedLocation, fetchReports]);

  return (
    <section id="laporan-section" className="mt-8 sm:mt-10 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              {isFiltered ? 'Hasil Pencarian Laporan' : 'Laporan Terkini'}
            </h2>
            {isFiltered && !isLoading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                {reports.length} laporan
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {isFiltered ? (
              <span>
                Menampilkan hasil untuk{' '}
                {searchQuery.trim() ? (
                  <span className="font-semibold text-gray-800">
                    &quot;{searchQuery}&quot;
                  </span>
                ) : (
                  'semua barang'
                )}
                {selectedLocation.trim() && (
                  <span>
                    {' '}di lokasi <span className="font-semibold text-gray-800">&quot;{selectedLocation}&quot;</span>
                  </span>
                )}
              </span>
            ) : (
              'Laporan barang hilang dan penemuan terupdate'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isFiltered && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-semibold text-gray-600 hover:text-blue-600 bg-white border border-gray-200 px-3 py-1.5 rounded-xl hover:border-blue-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>Reset Filter</span>
            </button>
          )}

          <Link
            href="/buat-laporan"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors self-start sm:self-auto"
          >
            <span>+ Buat Laporan</span>
          </Link>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs animate-pulse flex flex-col"
            >
              <div className="w-full aspect-[4/3] bg-gray-200" />
              <div className="p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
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

      {!isLoading && isError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <p className="text-sm font-medium text-red-800">
            Gagal memuat laporan. Periksa koneksi ke server.
          </p>
          <button
            onClick={() => fetchReports(searchQuery, selectedLocation)}
            className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!isLoading && !isError && reports.length === 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mb-3">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <h3 className="text-base font-bold text-gray-900">
            {isFiltered ? 'Tidak Ada Laporan yang Cocok' : 'Belum Ada Laporan'}
          </h3>
          <p className="text-sm text-gray-500 max-w-sm mt-1">
            {isFiltered
              ? 'Tidak ditemukan laporan yang sesuai dengan kata kunci atau lokasi yang dipilih. Coba cari dengan kata kunci lain.'
              : 'Saat ini belum ada laporan barang hilang maupun penemuan yang tercatat di sistem.'}
          </p>
          {isFiltered && onResetFilters ? (
            <button
              onClick={onResetFilters}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset Filter Pencarian
            </button>
          ) : (
            <Link
              href="/buat-laporan"
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Buat Laporan Sekarang
            </Link>
          )}
        </div>
      )}

      {!isLoading && !isError && reports.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {reports.map((report, index) => (
            <ItemCard key={report.id_laporan ?? report.id ?? index} item={report} />
          ))}
        </div>
      )}
    </section>
  );
};

export default RecentReports;
