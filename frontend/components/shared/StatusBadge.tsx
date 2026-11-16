import React from 'react';

export type ReportStatus =
  | 'hilang'
  | 'belum_ditemukan'
  | 'ditemukan'
  | 'dikembalikan'
  | 'sudah_dikembalikan'
  | 'selesai'
  | 'diverifikasi'
  | 'menunggu'
  | 'ditolak';

interface StatusBadgeProps {
  status: ReportStatus | string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const normalizedStatus = (status || '').toLowerCase().trim();

  switch (normalizedStatus) {
    case 'hilang':
    case 'belum_ditemukan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Belum Ditemukan
        </span>
      );

    case 'ditemukan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Ditemukan
        </span>
      );

    case 'dikembalikan':
    case 'sudah_dikembalikan':
    case 'selesai':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-white border border-slate-700 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          Dikembalikan
        </span>
      );

    case 'diverifikasi':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Diverifikasi
        </span>
      );

    case 'menunggu':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          Menunggu
        </span>
      );

    case 'ditolak':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Ditolak
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
          {status && status !== 'unknown' ? status : 'Belum Ditemukan'}
        </span>
      );
  }
};

export default StatusBadge;
