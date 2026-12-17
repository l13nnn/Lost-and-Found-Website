'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  DEFAULT_SCHOOL_LOCATIONS,
  mergeAndDeduplicateLocations,
  parseLocationParts,
} from '@/lib/locations';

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

const CATEGORIES = [
  'Semua Kategori',
  'Elektronik',
  'Kunci & Aksesoris',
  'Dompet & Tas',
  'Alat Tulis',
  'Dokumen & Kartu',
  'Pakaian',
  'Lainnya',
];

const getImageUrl = (path?: string | null) => {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  const serverBase = apiBase.replace(/\/api\/?$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${serverBase}${cleanPath}`;
};

const AdminReportThumbnail: React.FC<{
  src?: string | null;
  alt: string;
  onClick?: () => void;
}> = ({ src, alt, onClick }) => {
  const [error, setError] = useState(false);
  const imageUrl = getImageUrl(src);

  if (!imageUrl || error) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-gray-50 text-gray-300 flex items-center justify-center shrink-0 border border-gray-100"
        title="Tidak ada foto"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`w-12 h-12 rounded-xl shrink-0 overflow-hidden border border-gray-100 flex items-center justify-center bg-gray-50 ${
        onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''
      }`}
      title={onClick ? 'Klik untuk perbesar gambar' : alt}
    >
      <img
        src={imageUrl}
        alt={alt}
        onError={() => setError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const AdminKelolaLaporanContent: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [reports, setReports] = useState<AdminReport[]>(INITIAL_ADMIN_REPORTS);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'hilang' | 'ditemukan' | 'dikembalikan' | 'spam'>('semua');
  const [categoryFilter, setCategoryFilter] = useState('Semua Kategori');
  const [locationFilter, setLocationFilter] = useState('Semua Lokasi');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [activeDropdownId, setActiveDropdownId] = useState<string | number | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<AdminReport | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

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
    try {
      const cached = localStorage.getItem('user');
      if (cached) {
        const u = JSON.parse(cached);
        setIsAdmin(u?.nama_role?.toLowerCase() === 'admin');
      } else {
        setIsAdmin(false);
      }
    } catch {
      setIsAdmin(false);
    }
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
        console.log('Using fallback reports for Admin Kelola Laporan');
      } finally {
        if (isMounted) setLoading(false);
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

  const counts = useMemo(() => {
    const hilang = reports.filter((r) => r.status_barang === 'hilang' || r.status_barang === 'belum_ditemukan').length;
    const ditemukan = reports.filter((r) => r.status_barang === 'ditemukan').length;
    const dikembalikan = reports.filter(
      (r) => r.status_barang === 'sudah_dikembalikan' || r.status_barang === 'dikembalikan'
    ).length;
    const spam = reports.filter((r) => r.status_barang === 'spam').length;
    return { semua: reports.length, hilang, ditemukan, dikembalikan, spam };
  }, [reports]);

  const availableLocations = useMemo(() => {
    const fromReports = reports.map((r) => r.lokasi_kejadian || '').filter(Boolean);
    return mergeAndDeduplicateLocations(fromReports, DEFAULT_SCHOOL_LOCATIONS);
  }, [reports]);

  const filteredReports = useMemo(() => {
    let list = reports;

    if (statusFilter !== 'semua') {
      if (statusFilter === 'hilang') {
        list = list.filter((r) => r.status_barang === 'hilang' || r.status_barang === 'belum_ditemukan');
      } else if (statusFilter === 'ditemukan') {
        list = list.filter((r) => r.status_barang === 'ditemukan');
      } else if (statusFilter === 'dikembalikan') {
        list = list.filter((r) => r.status_barang === 'sudah_dikembalikan' || r.status_barang === 'dikembalikan');
      } else if (statusFilter === 'spam') {
        list = list.filter((r) => r.status_barang === 'spam');
      }
    }

    if (categoryFilter !== 'Semua Kategori') {
      list = list.filter((r) => (r.kategori || '').toLowerCase() === categoryFilter.toLowerCase());
    }

    if (locationFilter !== 'Semua Lokasi') {
      const target = locationFilter.toLowerCase();
      list = list.filter((r) => {
        const raw = r.lokasi_kejadian || '';
        const area = parseLocationParts(raw).area.toLowerCase();
        return area === target || raw.toLowerCase().includes(target);
      });
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter((r) => {
        return (
          r.id_display.toLowerCase().includes(query) ||
          String(r.id).toLowerCase().includes(query) ||
          r.nama_barang.toLowerCase().includes(query) ||
          r.nama_pelapor.toLowerCase().includes(query) ||
          (r.lokasi_kejadian || '').toLowerCase().includes(query) ||
          r.status_barang.toLowerCase().includes(query)
        );
      });
    }

    return list;
  }, [reports, statusFilter, categoryFilter, locationFilter, searchQuery]);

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

    const labelMap: Record<string, string> = {
      hilang: 'Hilang',
      ditemukan: 'Ditemukan',
      sudah_dikembalikan: 'Sudah Dikembalikan',
      spam: 'Spam',
    };

    showToast(
      'Status Diperbarui',
      `Status laporan #${reportId} berhasil diubah menjadi "${labelMap[newStatus] || newStatus}".`,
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
      `Laporan "${targetName}" berhasil dihapus secara permanen.`,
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

  const handleExportCSV = async () => {
    setIsExporting(true);
    showToast('Memproses Ekspor', 'Sedang menyiapkan seluruh data laporan...', 'info');

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      if (token) {
        const res = await fetch(`${apiBase}/admin/laporan/export-csv`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const blob = await res.blob();
          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = `laporan_lost_and_found_${new Date().toISOString().slice(0, 10)}.csv`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(downloadUrl);

          showToast('Ekspor Berhasil', 'Seluruh data laporan berhasil diunduh ke format CSV.', 'success');
          setIsExporting(false);
          return;
        }
      }

      let allReports = reports;
      try {
        const fallbackRes = await fetch(`${apiBase}/laporan?limit=1000&sortBy=created_at&sortOrder=DESC`);
        if (fallbackRes.ok) {
          const json = await fallbackRes.json();
          const list = json?.data?.data || json?.data || [];
          if (Array.isArray(list) && list.length > 0) {
            allReports = list.map((item: any) => ({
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
          }
        }
      } catch { }

      if (allReports.length === 0) {
        showToast('Ekspor Gagal', 'Tidak ada data laporan untuk diekspor.', 'error');
        setIsExporting(false);
        return;
      }

      const formatStatus = (st?: string) => {
        const s = String(st || '').toLowerCase();
        if (s === 'hilang' || s === 'belum_ditemukan') return 'Hilang';
        if (s === 'ditemukan') return 'Ditemukan';
        if (s === 'sudah_dikembalikan' || s === 'dikembalikan') return 'Sudah Dikembalikan';
        return st || '-';
      };

      const formatDate = (val?: string) => {
        if (!val) return '-';
        const d = new Date(val);
        if (isNaN(d.getTime())) return String(val);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };

      const headers = ['ID Laporan', 'Nama Barang', 'Pelapor', 'Tanggal Kejadian', 'Status', 'Kategori', 'Lokasi', 'Deskripsi'];
      const rows = allReports.map((r) => [
        `"${r.id_display || `#LF-${r.id}`}"`,
        `"${(r.nama_barang || '').replace(/"/g, '""')}"`,
        `"${(r.nama_pelapor || '').replace(/"/g, '""')}"`,
        `"${formatDate(r.tanggal_kejadian)}"`,
        `"${formatStatus(r.status_barang)}"`,
        `"${(r.kategori || '').replace(/"/g, '""')}"`,
        `"${(r.lokasi_kejadian || '').replace(/"/g, '""')}"`,
        `"${(r.deskripsi || '').replace(/"/g, '""')}"`,
      ]);

      const csvContent = '\uFEFFsep=,\r\n' + [headers.map((h) => `"${h}"`).join(','), ...rows.map((e) => e.join(','))].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `laporan_lost_and_found_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      showToast('Ekspor Berhasil', `Sebanyak ${allReports.length} data laporan berhasil diunduh ke CSV.`, 'success');
    } catch (err) {
      console.error('Export CSV error:', err);
      showToast('Ekspor Gagal', 'Terjadi kesalahan saat mengekspor laporan.', 'error');
    } finally {
      setIsExporting(false);
    }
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

  if (isAdmin === false) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-8 sm:p-12 text-center max-w-lg mx-auto shadow-sm my-8">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900">Akses Terbatas</h2>
        <p className="text-sm text-gray-500 mt-2">
          Halaman ini hanya dapat diakses oleh Administrator Lost &amp; Found. Silakan masuk menggunakan akun admin.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {toast && (
        <div className="fixed top-20 right-6 z-50 max-w-sm w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-4 flex items-center gap-3 transition-all">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              toast.type === 'success'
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

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1">
            <Link href="/dashboard" className="hover:underline">Dashboard Admin</Link>
            <span>/</span>
            <span className="text-gray-400">Kelola Semua Laporan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Kelola Semua Laporan
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Pusat moderasi, pembaruan status laporan, verifikasi bukti barang, dan penghapusan data.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/kelola-klaim"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-sm font-semibold shadow-xs transition-colors"
          >
            <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            <span>Verifikasi Klaim</span>
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-xs transition-colors"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Kembali ke Dashboard</span>
          </Link>

          <button
            onClick={handleExportCSV}
            type="button"
            disabled={isExporting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
            title="Unduh seluruh data laporan dalam format CSV (Excel)"
          >
            {isExporting ? (
              <svg className="w-4 h-4 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            )}
            <span>{isExporting ? 'Mengekspor...' : 'Ekspor CSV'}</span>
          </button>

          <Link
            href="/buat-laporan"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-500/20 transition-all active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            <span>Buat Laporan Baru</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs by Status */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('semua');
            setCurrentPage(1);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'semua'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span>Semua Laporan</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs ${
              statusFilter === 'semua' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {counts.semua}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('hilang');
            setCurrentPage(1);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'hilang'
              ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span>Barang Hilang</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs ${
              statusFilter === 'hilang' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {counts.hilang}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('ditemukan');
            setCurrentPage(1);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'ditemukan'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Barang Ditemukan</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs ${
              statusFilter === 'ditemukan' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {counts.ditemukan}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('dikembalikan');
            setCurrentPage(1);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'dikembalikan'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          <span>Dikembalikan</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs ${
              statusFilter === 'dikembalikan' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {counts.dikembalikan}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('spam');
            setCurrentPage(1);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'spam'
              ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-rose-400" />
          <span>Spam</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs ${
              statusFilter === 'spam' ? 'bg-rose-700 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {counts.spam}
          </span>
        </button>
      </div>

      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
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
            placeholder="Cari berdasarkan ID (#LF-x), Nama Barang, Pelapor, atau Lokasi..."
            className="w-full bg-gray-50/50 hover:bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="w-full md:w-48">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-gray-50/50 hover:bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 font-medium shadow-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors cursor-pointer"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full md:w-48">
          <select
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-gray-50/50 hover:bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 font-medium shadow-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors cursor-pointer"
          >
            <option value="Semua Lokasi">Semua Lokasi</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {(searchQuery || statusFilter !== 'semua' || categoryFilter !== 'Semua Kategori' || locationFilter !== 'Semua Lokasi') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('semua');
              setCategoryFilter('Semua Kategori');
              setLocationFilter('Semua Lokasi');
              setCurrentPage(1);
            }}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline shrink-0"
          >
            Reset Filter
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-4 px-6 w-20">ID</th>
                <th className="py-4 px-6">Barang</th>
                <th className="py-4 px-6">Pelapor</th>
                <th className="py-4 px-6">Lokasi &amp; Kategori</th>
                <th className="py-4 px-6">Tanggal</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Memuat data laporan...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedReports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-gray-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-300 flex items-center justify-center mx-auto">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                      </div>
                      <p className="font-semibold text-gray-700">Tidak ada laporan ditemukan</p>
                      <p className="text-xs text-gray-400">
                        Coba sesuaikan kata kunci pencarian atau ubah filter status di atas.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedReports.map((report) => (
                  <tr
                    key={report.id}
                    className="hover:bg-gray-50/70 transition-colors group"
                  >
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-400">
                      {report.id_display}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <AdminReportThumbnail
                          src={report.foto_barang}
                          alt={report.nama_barang}
                          onClick={() => {
                            if (report.foto_barang) {
                              setPreviewImage({
                                url: getImageUrl(report.foto_barang) || report.foto_barang,
                                title: report.nama_barang,
                              });
                            }
                          }}
                        />

                        <div className="min-w-0">
                          <Link
                            href={`/barang/${report.id}`}
                            className="font-bold text-gray-900 hover:text-blue-600 transition-colors block truncate"
                          >
                            {report.nama_barang}
                          </Link>
                          {report.deskripsi && (
                            <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">
                              {report.deskripsi}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 font-medium text-gray-700">
                      {report.nama_pelapor}
                    </td>

                    <td className="py-4 px-6">
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-gray-800 block">
                          {report.lokasi_kejadian || '-'}
                        </span>
                        <span className="text-[11px] text-gray-400 block">
                          {report.kategori || 'Umum'}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(report.tanggal_kejadian)}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      {renderStatusBadge(report.status_barang)}
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="relative inline-flex items-center justify-end gap-2">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveDropdownId(activeDropdownId === report.id ? null : report.id)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <span>Ubah Status</span>
                            <svg
                              className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                                activeDropdownId === report.id ? 'rotate-180' : ''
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
                              className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-30 animate-fadeIn"
                            >
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'hilang')}
                                className="w-full text-left px-3.5 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                Hilang
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'ditemukan')}
                                className="w-full text-left px-3.5 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                Ditemukan
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'sudah_dikembalikan')}
                                className="w-full text-left px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                Sudah Dikembalikan
                              </button>
                              <div className="border-t border-gray-100 my-1" />
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'spam')}
                                className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-rose-500" />
                                Tandai Spam
                              </button>
                            </div>
                          )}
                        </div>

                        <Link
                          href={`/barang/${report.id}`}
                          title="Lihat Detail Barang"
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 hover:text-blue-600 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </Link>

                        <button
                          type="button"
                          onClick={() => setDeleteCandidate(report)}
                          title="Hapus Laporan Permanen"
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

        <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-50/30">
          <span className="text-xs text-gray-500">
            Menampilkan{' '}
            <span className="font-semibold text-gray-900">
              {filteredReports.length > 0 ? paginatedReports.length : 0}
            </span>{' '}
            dari{' '}
            <span className="font-semibold text-gray-900">{filteredReports.length}</span> Laporan Terfilter (Total{' '}
            {reports.length} Data)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Sebelumnya
            </button>

            <span className="text-xs font-medium text-gray-600 px-2">
              Halaman {currentPage} dari {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>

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
                ({deleteCandidate.id_display})? Tindakan ini permanen dan akan menghapus data dari sistem.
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

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100"
          >
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 truncate">
                Foto: {previewImage.title}
              </h3>
              <button
                onClick={() => setPreviewImage(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 bg-gray-50 flex items-center justify-center max-h-[70vh] overflow-hidden">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] w-auto rounded-xl object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminKelolaLaporanContent;