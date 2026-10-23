import React from 'react';
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { BuatLaporanForm } from '@/components/laporan/BuatLaporanForm';

export const metadata: Metadata = {
  title: 'Buat Laporan Barang — Lost & Found',
  description: 'Laporkan barang hilang atau ditemukan untuk mempermudah pencarian dan pengembalian.',
};

export default function BuatLaporanPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col justify-center">
        <BuatLaporanForm />
      </main>

      <footer className="border-t border-gray-100 bg-white py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© 2026 Lost &amp; Found SMK Tri Ratna. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
