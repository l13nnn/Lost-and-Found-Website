import React from 'react';
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { AdminKelolaKlaimContent } from '@/components/dashboard/admin/AdminKelolaKlaimContent';

export const metadata: Metadata = {
  title: 'Verifikasi Tiket Klaim — Lost & Found SMK Tri Ratna',
  description: 'Pusat verifikasi kode tiket klaim pengambilan barang siswa dan serah terima barang.',
};

export default function KelolaKlaimPage() {
  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <AdminKelolaKlaimContent />
      </main>

      <footer className="border-t border-gray-100 bg-white py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© 2026 Lost &amp; Found SMK Tri Ratna. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

