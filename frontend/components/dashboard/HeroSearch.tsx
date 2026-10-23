'use client';

import React, { useState } from 'react';
import { LocationSelect } from '../shared/LocationSelect';

export interface HeroSearchProps {
  query?: string;
  onQueryChange?: (val: string) => void;
  location?: string;
  onLocationChange?: (val: string) => void;
  onSearchSubmit?: () => void;
}

export const HeroSearch: React.FC<HeroSearchProps> = ({
  query: propQuery,
  onQueryChange,
  location: propLocation,
  onLocationChange,
  onSearchSubmit,
}) => {
  const [localQuery, setLocalQuery] = useState('');
  const [localLocation, setLocalLocation] = useState('');

  const query = propQuery !== undefined ? propQuery : localQuery;
  const location = propLocation !== undefined ? propLocation : localLocation;

  const handleQueryChange = (val: string) => {
    if (onQueryChange) {
      onQueryChange(val);
    } else {
      setLocalQuery(val);
    }
  };

  const handleLocationChange = (val: string) => {
    if (onLocationChange) {
      onLocationChange(val);
    } else {
      setLocalLocation(val);
    }
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-blue-500 p-6 sm:p-10 shadow-lg text-white">
      <div className="absolute inset-0 opacity-10 pointer-events-none mix-blend-overlay">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="hero-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="white"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-grid)" />
        </svg>
      </div>

      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-blue-400/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-4xl">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
          Ada barang yang hilang?
        </h1>

        <p className="mt-2 text-sm sm:text-base text-blue-100 font-normal leading-relaxed">
          Temukan barangmu yang hilang dari laporan yang tersedia.
        </p>

        <form
          onSubmit={handleSearch}
          className="mt-6 flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-xl w-full"
        >
          <div className="relative flex-1 flex items-center min-w-0">
            <div className="absolute left-3.5 pointer-events-none text-gray-400 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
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
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Barang apa yang kamu cari?"
              className="w-full bg-white rounded-xl pl-10 pr-4 py-3 text-sm text-gray-900 placeholder-gray-400 shadow-sm border-0 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="w-full md:w-56 shrink-0">
            <LocationSelect
              value={location}
              onChange={handleLocationChange}
            />
          </div>

          <button
            type="submit"
            className="w-full md:w-auto shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-7 py-3 font-semibold text-sm transition-all duration-150 shadow-md hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <span>Cari Barang</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default HeroSearch;

