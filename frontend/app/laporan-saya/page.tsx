import React from 'react';
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { LaporanSayaContent } from '@/components/laporan/LaporanSayaContent';

export const metadata: Metadata = {
  title: 'Kelola Laporan Saya — Lost & Found',
  description: 'Pantau, ubah, atau selesaikan status laporan barang Anda.',
};

export default function LaporanSayaPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <LaporanSayaContent />
      </main>

      <footer className="border-t border-gray-100 bg-white py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© 2026 Lost &amp; Found SMK Tri Ratna. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
