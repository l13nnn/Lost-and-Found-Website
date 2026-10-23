'use client';

import React, { useEffect, useState } from 'react';
import { SummaryCard } from './SummaryCard';

interface SummaryData {
  totalHilang: number;
  totalDitemukan: number;
  totalLaporanSaya: number;
}

export const SummaryCards: React.FC = () => {
  const [data, setData] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchSummary = async () => {
      setIsLoading(true);
      setIsError(false);

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        
        const headers: Record<string, string> = {};
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('token');
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }
        }

        const res = await fetch(`${apiBase}/dashboard/summary`, {
          headers,
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch dashboard summary (${res.status})`);
        }

        const json = await res.json();
        const d = json.data || json;
        const totalHilang = d.lostCount ?? d.totalHilang ?? 0;
        const totalDitemukan = d.foundCount ?? d.totalDitemukan ?? 0;
        const totalLaporanSaya = d.myCount ?? d.totalLaporanSaya ?? 0;

        if (isMounted) {
          setData({ totalHilang, totalDitemukan, totalLaporanSaya });
        }
      } catch (err) {
        console.error('Error fetching dashboard summary:', err);
        if (isMounted) {
          setIsError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      <SummaryCard
        label="Barang Hilang"
        value={data?.totalHilang}
        isLoading={isLoading}
        isError={isError}
        iconBgClass="bg-amber-100 text-amber-600"
        icon={
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="9" strokeWidth="2" strokeLinecap="round" />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 7v5l3 3"
            />
          </svg>
        }
      />

      <SummaryCard
        label="Barang Ditemukan"
        value={data?.totalDitemukan}
        isLoading={isLoading}
        isError={isError}
        iconBgClass="bg-emerald-100 text-emerald-600"
        icon={
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        }
      />

      <SummaryCard
        label="Laporan Saya"
        value={data?.totalLaporanSaya}
        isLoading={isLoading}
        isError={isError}
        iconBgClass="bg-blue-100 text-blue-600"
        icon={
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        }
      />
    </div>
  );
};

export default SummaryCards;
