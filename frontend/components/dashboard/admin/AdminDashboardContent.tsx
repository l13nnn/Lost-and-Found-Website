'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';

export interface AdminReport {
  id: string | number;
  id_display: string;
  nama_barang: string;
  nama_pelapor: string;
  tanggal_kejadian: string;
  status_barang: 'hilang' | 'ditemukan' | 'sudah_dikembalikan' | 'dikembalikan' | string;
  kategori?: string;
  lokasi_kejadian?: string;
  deskripsi?: string;
  foto_barang?: string;
}

const INITIAL_ADMIN_REPORTS: AdminReport[] = [
  {
    id: 5,
    id_display: '#LF-5',
    nama_barang: 'Tumblr',
    nama_pelapor: 'Administrator Lost & Found',
    tanggal_kejadian: '2026-10-09',
    status_barang: 'hilang',
    kategori: 'Lainnya',
    lokasi_kejadian: 'Lapangan',
    deskripsi: 'Tumblr warna biru muda',
    foto_barang: '/uploads/item-images-1791520915210-475051850.jpg',
  },
  {
    id: 4,
    id_display: '#LF-4',
    nama_barang: 'Gantungan Kunci',
    nama_pelapor: 'Irene',
    tanggal_kejadian: '2026-10-09',
    status_barang: 'ditemukan',
    kategori: 'Kunci & Aksesoris',
    lokasi_kejadian: 'Kelas',
    deskripsi: 'Gantungan kunci',
    foto_barang: '/uploads/item-images-1791517569795-620292051.jpg',
  },
  {
    id: 3,
    id_display: '#LF-3',
    nama_barang: 'Dompet',
    nama_pelapor: 'Irene',
    tanggal_kejadian: '2026-10-09',
    status_barang: 'hilang',
    kategori: 'Dompet & Tas',
    lokasi_kejadian: 'Kantin',
    deskripsi: 'Dompet warna hitam',
    foto_barang: '/uploads/item-download-1791517156388-154722678.jpg',
  },
  {
    id: 2,
    id_display: '#LF-2',
    nama_barang: 'Pulpen Hitam',
    nama_pelapor: 'Irene',
    tanggal_kejadian: '2026-09-12',
    status_barang: 'hilang',
    kategori: 'Alat Tulis',
    lokasi_kejadian: 'Kelas 12 RPL',
    deskripsi: 'Pulpen hitam tertinggal di meja',
  },
];

export const AdminDashboardContent: React.FC = () => {
  const [reports, setReports] = useState<AdminReport[]>(INITIAL_ADMIN_REPORTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [activeDropdownId, setActiveDropdownId] = useState<string | number | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<AdminReport | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const showToast = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ title, message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchAdminReports = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

        let res: Response | null = null;
        if (token) {
          try {
            res = await fetch(`${apiBase}/admin/laporan?limit=100&sortBy=created_at&sortOrder=DESC`, {
              headers: { Authorization: `Bearer ${token}` },
              cache: 'no-store',
            });
          } catch {
          }
        }

        if (!res || !res.ok) {
          res = await fetch(`${apiBase}/laporan?limit=100&sortBy=created_at&sortOrder=DESC`, {
            cache: 'no-store',
          });
        }

        if (res && res.ok) {
          const json = await res.json();
          let list: any[] = [];
          if (Array.isArray(json?.data?.data)) {
            list = json.data.data;
          } else if (Array.isArray(json?.data)) {
            list = json.data;
          } else if (Array.isArray(json)) {
            list = json;
          }

          if (isMounted && list.length > 0) {
            const mapped: AdminReport[] = list.map((item) => ({
              id: item.id_laporan || item.id,
              id_display: `#LF-${item.id_laporan || item.id}`,
              nama_barang: item.nama_barang || 'Barang Tanpa Nama',
              nama_pelapor: item.nama_pelapor || item.pelapor || 'Pelapor Anonim',
              tanggal_kejadian: item.tanggal_kejadian || item.created_at || '',
              status_barang: item.status_barang || item.jenis_laporan || 'hilang',
              kategori: item.kategori || '',
              lokasi_kejadian: item.lokasi_kejadian || '',
              deskripsi: item.deskripsi || '',
              foto_barang: item.foto_barang || '',
            }));

            setReports(mapped);
          }
        }
      } catch (err) {
        console.log('Using initial reports for Admin Dashboard');
      }
    };

    fetchAdminReports();
    return () => {
      isMounted = false;
    };
  }, []);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return reports;
    const query = searchQuery.toLowerCase().trim();
    return reports.filter((r) => {
      return (
        r.id_display.toLowerCase().includes(query) ||
        String(r.id).toLowerCase().includes(query) ||
        r.nama_barang.toLowerCase().includes(query) ||
        r.nama_pelapor.toLowerCase().includes(query) ||
        r.status_barang.toLowerCase().includes(query)
      );
    });
  }, [reports, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / itemsPerPage));
  const paginatedReports = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredReports.slice(start, start + itemsPerPage);
  }, [filteredReports, currentPage, itemsPerPage]);

  const handleUpdateStatus = async (reportId: string | number, newStatus: string) => {
    setActiveDropdownId(null);

    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status_barang: newStatus } : r))
    );

    showToast(
      'Status Diperbarui',
      `Status laporan #${reportId} berhasil diubah menjadi ${newStatus}.`,
      'success'
    );

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        await fetch(`${apiBase}/admin/laporan/${reportId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status_barang: newStatus }),
        });
      }
    } catch (err) {
      console.error('Failed to sync status update to backend:', err);
    }
  };

  const handleDeleteReport = async () => {
    if (!deleteCandidate) return;
    const targetId = deleteCandidate.id;
    const targetName = deleteCandidate.nama_barang;

    setReports((prev) => prev.filter((r) => r.id !== targetId));
    setDeleteCandidate(null);

    showToast(
      'Laporan Dihapus',
      `Laporan "${targetName}" berhasil dihapus dari sistem.`,
      'info'
    );

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        await fetch(`${apiBase}/admin/laporan/${targetId}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (err) {
      console.error('Failed to delete report on backend:', err);
    }
  };

  const handleExportCSV = () => {
    if (reports.length === 0) {
      showToast('Ekspor Gagal', 'Tidak ada data laporan untuk diekspor.', 'error');
      return;
    }

    const headers = ['ID', 'Nama Barang', 'Pelapor', 'Tanggal', 'Status', 'Kategori', 'Lokasi'];
    const rows = reports.map((r) => [
      `"${r.id_display}"`,
      `"${r.nama_barang.replace(/"/g, '""')}"`,
      `"${r.nama_pelapor.replace(/"/g, '""')}"`,
      `"${r.tanggal_kejadian}"`,
      `"${r.status_barang}"`,
      `"${(r.kategori || '').replace(/"/g, '""')}"`,
      `"${(r.lokasi_kejadian || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `laporan_lost_and_found_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Ekspor Berhasil', 'File laporan CSV berhasil diunduh ke perangkat Anda.', 'success');
  };

  const renderStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'hilang' || s === 'belum_ditemukan') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Hilang
        </span>
      );
    }
    if (s === 'ditemukan') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Ditemukan
        </span>
      );
    }
    if (s === 'spam') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Spam
        </span>
      );
    }
    if (s === 'dikembalikan' || s === 'sudah_dikembalikan') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Dikembalikan
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200 shadow-xs">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {toast && (
        <div className="fixed top-20 right-6 z-50 max-w-sm w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-4 flex items-center gap-3 transition-all">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-600'
                : toast.type === 'error'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-blue-50 text-blue-600'
              }`}
          >
            {toast.type === 'success' ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            ) : toast.type === 'error' ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-gray-900">{toast.title}</h4>
            <p className="text-xs text-gray-500 mt-0.5">{toast.message}</p>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Dashboard Pengelolaan Admin
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Selamat datang kembali di panel kontrol utama Lost &amp; Found.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          type="button"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium shadow-xs transition-all active:scale-[0.98] cursor-pointer"
        >
          <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>Ekspor Laporan</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              TOTAL LAPORAN MASUK
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1 block">
              {reports.length}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" strokeWidth="2" strokeLinecap="round" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 7v5l3 3" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              BARANG HILANG
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1 block">
              {reports.filter((r) => r.status_barang === 'hilang' || r.status_barang === 'belum_ditemukan').length}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-5 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              BARANG DITEMUKAN
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1 block">
              {reports.filter((r) => r.status_barang === 'ditemukan' || r.status_barang === 'sudah_dikembalikan' || r.status_barang === 'dikembalikan').length}
            </span>
          </div>
        </div>
      </div>

      <section id="semua-laporan" className="space-y-4 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
            Daftar Semua Laporan Masuk
          </h2>

          <div className="relative w-full sm:w-80">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari ID, Pelapor, atau Nama Barang"
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm text-gray-900 placeholder-gray-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6 w-24">ID</th>
                  <th className="py-4 px-6">Nama Barang</th>
                  <th className="py-4 px-6">Pelapor</th>
                  <th className="py-4 px-6">Tanggal</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm">
                {paginatedReports.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-400">
                      Tidak ada laporan yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedReports.map((report) => (
                    <tr
                      key={report.id}
                      className="hover:bg-gray-50/70 transition-colors group"
                    >
                      <td className="py-4 px-6 font-mono text-sm text-gray-400">
                        {report.id_display}
                      </td>

                      <td className="py-4 px-6 font-semibold text-gray-900">
                        <Link
                          href={`/barang/${report.id}`}
                          className="hover:text-blue-600 hover:underline transition-colors block"
                        >
                          {report.nama_barang}
                        </Link>
                      </td>

                      <td className="py-4 px-6 text-gray-700">
                        {report.nama_pelapor}
                      </td>

                      <td className="py-4 px-6 text-gray-400">
                        {formatDate(report.tanggal_kejadian)}
                      </td>

                      <td className="py-4 px-6">
                        {renderStatusBadge(report.status_barang)}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="relative inline-flex items-center justify-end gap-2">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveDropdownId(
                                  activeDropdownId === report.id ? null : report.id
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                            >
                              <span>Ubah Status</span>
                              <svg
                                className={`w-3.5 h-3.5 text-gray-400 transition-transform ${activeDropdownId === report.id ? 'rotate-180' : ''
                                  }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>

                            {activeDropdownId === report.id && (
                              <div
                                ref={dropdownRef}
                                className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-30 animate-fadeIn"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(report.id, 'hilang')}
                                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 flex items-center gap-2"
                                >
                                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                                  Hilang
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(report.id, 'ditemukan')}
                                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
                                >
                                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                  Ditemukan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(report.id, 'sudah_dikembalikan')}
                                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-2"
                                >
                                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                                  Sudah Dikembalikan
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setDeleteCandidate(report)}
                            title="Hapus Laporan"
                            className="p-1.5 rounded-lg border border-rose-200/70 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-gray-400">
              Menampilkan {filteredReports.length > 0 ? paginatedReports.length : 0} dari{' '}
              <span className="font-semibold text-gray-700">{filteredReports.length}</span> Laporan
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </div>
      </section>

      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900">Hapus Laporan?</h3>
              <p className="text-sm text-gray-500 mt-1">
                Apakah Anda yakin ingin menghapus laporan{' '}
                <span className="font-semibold text-gray-800">
                  &quot;{deleteCandidate.nama_barang}&quot;
                </span>{' '}
                ({deleteCandidate.id_display})? Tindakan ini permanen dan tidak dapat dibatalkan.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteReport}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-md transition-colors"
              >
                Hapus Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardContent;
