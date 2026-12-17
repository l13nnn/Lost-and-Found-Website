'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_SCHOOL_LOCATIONS,
  fetchAvailableLocations,
  mergeAndDeduplicateLocations,
} from '@/lib/locations';

export const SCHOOL_LOCATIONS = DEFAULT_SCHOOL_LOCATIONS;

interface LocationSelectProps {
  value: string;
  onChange: (value: string) => void;
  locations?: string[];
  className?: string;
}

export const LocationSelect: React.FC<LocationSelectProps> = ({
  value,
  onChange,
  locations: propLocations,
  className = '',
}) => {
  const [fetchedLocations, setFetchedLocations] = useState<string[]>(DEFAULT_SCHOOL_LOCATIONS);

  useEffect(() => {
    if (propLocations) return;
    let isMounted = true;

    const load = async () => {
      const list = await fetchAvailableLocations();
      if (isMounted) {
        setFetchedLocations(list);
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
  }, [propLocations]);

  const baseList = propLocations ?? fetchedLocations;
  const options = value
    ? mergeAndDeduplicateLocations([value], baseList)
    : baseList;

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
        {options.map((loc) => (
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
