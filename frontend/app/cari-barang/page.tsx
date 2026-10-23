'use client';

import React, { Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { CariBarangContent } from '@/components/cari-barang/CariBarangContent';

export default function CariBarangPage() {
  return (
    <div className="min-h-screen bg-[#f3f4f6] flex flex-col">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center p-12 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <svg className="animate-spin w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Memuat halaman Cari Barang...</span>
            </div>
          </div>
        }
      >
        <CariBarangContent />
      </Suspense>
    </div>
  );
}
