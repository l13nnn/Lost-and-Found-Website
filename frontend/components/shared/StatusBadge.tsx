import React from 'react';

export type ReportStatus = 'hilang' | 'belum_ditemukan' | 'ditemukan' | 'dikembalikan' | 'sudah_dikembalikan';

interface StatusBadgeProps {
  status: ReportStatus | string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const normalizedStatus = (status || '').toLowerCase();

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
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-white border border-slate-700 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          Dikembalikan
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
          {status || 'Unknown'}
        </span>
      );
  }
};

export default StatusBadge;
