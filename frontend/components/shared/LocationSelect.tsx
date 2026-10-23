'use client';

import React from 'react';

export const SCHOOL_LOCATIONS = [
  'Parkiran',
  'Cetya',
  'Lobby',
  'Kantin',
  'Perpustakaan',
  'Lapangan Bawah',
  'Lab Multimedia',
  'Lab Komputer 1',
  'Lab Komputer 2',
  'Studio Foto',
  'Ruang Kelas 10 AK',
  'Ruang Kelas 10 DKV',
  'Ruang Kelas 10 RPL',
  'Ruang Kelas 11 AK',
  'Ruang Kelas 11 DKV 1',
  'Ruang Kelas 11 DKV 2',
  'Ruang Kelas 11 RPL',
  'Ruang Kelas 12 AK',
  'Ruang Kelas 12 DKV',
  'Ruang Kelas 12 RPL',
  'Ruang Guru',
  'Lapangan Atas',
  'Toilet',
];

interface LocationSelectProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const LocationSelect: React.FC<LocationSelectProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div className={`relative flex items-center ${className}`}>
      <div className="absolute left-3.5 pointer-events-none text-gray-400 flex items-center justify-center">
        <svg
          className="w-4 h-4"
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
      </div>

      <select
        value={value}
        aria-label="Pilih Lokasi"
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none bg-white rounded-xl pl-9 pr-9 py-3 text-sm font-medium text-gray-800 border-0 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm cursor-pointer"
      >
        <option value="">Semua Lokasi</option>
        {SCHOOL_LOCATIONS.map((loc) => (
          <option key={loc} value={loc}>
            {loc}
          </option>
        ))}
      </select>

      <div className="absolute right-3 pointer-events-none text-gray-400 flex items-center justify-center">
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>
  );
};

export default LocationSelect;
