'use client';

import React from 'react';
import Link from 'next/link';
import { StatusBadge, ReportStatus } from './StatusBadge';

export interface ReportItem {
  id?: number | string;
  id_laporan?: number | string;
  nama_barang: string;
  kategori: string;
  jenis_laporan?: 'hilang' | 'ditemukan' | string;
  status_barang: ReportStatus | string;
  lokasi_kejadian: string;
  tanggal_kejadian: string;
  foto_barang?: string | null;
  deskripsi?: string;
}

interface ItemCardProps {
  item: ReportItem;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item }) => {
  const itemId = item.id_laporan ?? item.id;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getImageUrl = (path?: string | null) => {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const serverBase = apiBase.replace(/\/api\/?$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${serverBase}${cleanPath}`;
  };

  const imageUrl = getImageUrl(item.foto_barang);

  return (
    <Link
      href={`/barang/${itemId}`}
      className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full cursor-pointer hover:-translate-y-0.5"
    >
      <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.nama_barang}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
              const fallback = e.currentTarget.parentElement?.querySelector('.image-fallback');
              if (fallback) (fallback as HTMLElement).style.display = 'flex';
            }}
          />
        ) : null}

        <div
          className={`image-fallback w-full h-full ${imageUrl ? 'hidden' : 'flex'
            } flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 text-gray-400`}
        >
          <svg
            className="w-10 h-10 mb-1 stroke-current stroke-1 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-xs font-medium text-gray-400">Tidak ada foto</span>
        </div>

        <div className="absolute top-2.5 left-2.5 z-10">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs backdrop-blur-xs ${item.jenis_laporan === 'ditemukan'
                ? 'bg-blue-600/90 text-white'
                : 'bg-rose-600/90 text-white'
              }`}
          >
            {item.jenis_laporan === 'ditemukan' ? (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <span>Ditemukan</span>
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span>Hilang</span>
              </>
            )}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">
              {item.kategori || 'Lain-lain'}
            </span>
            <StatusBadge status={item.status_barang} />
          </div>

          <h3 className="mt-2 text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
            {item.nama_barang}
          </h3>
        </div>

        <div className="pt-2 border-t border-gray-50 flex flex-col gap-1.5 text-xs text-gray-500">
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
            <span className="truncate">{item.lokasi_kejadian || 'Tidak diketahui'}</span>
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
            <span>{formatDate(item.tanggal_kejadian)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ItemCard;
