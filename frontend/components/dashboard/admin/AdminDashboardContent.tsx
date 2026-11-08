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

const AdminReportThumbnail: React.FC<{ src?: string | null; alt: string }> = ({ src, alt }) => {
  const [error, setError] = useState(false);
  const imageUrl = getImageUrl(src);

  if (!imageUrl || error) {
    return (
      <div className="w-10 h-10 rounded-xl bg-gray-100 text-gray-400 flex items-center justify-center shrink-0 border border-gray-100/80">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-100 shrink-0 bg-gray-50 flex items-center justify-center">
      <img
        src={imageUrl}
        alt={alt}
        onError={() => setError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const AdminDashboardContent: React.FC = () => {
  const [reports, setReports] = useState<AdminReport[]>(INITIAL_ADMIN_REPORTS);
  const [adminName, setAdminName] = useState('Administrator');
  const [activeDropdownId, setActiveDropdownId] = useState<string | number | null>(null);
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
    try {
      const cached = localStorage.getItem('user');
      if (cached) {
        const u = JSON.parse(cached);
        if (u?.nama_lengkap) setAdminName(u.nama_lengkap);
      }
    } catch { }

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

    showToast('Ekspor Berhasil', 'File laporan CSV berhasil diunduh.', 'success');
  };

  const totalCount = reports.length;
  const hilangCount = reports.filter((r) => r.status_barang === 'hilang' || r.status_barang === 'belum_ditemukan').length;
  const ditemukanCount = reports.filter((r) => r.status_barang === 'ditemukan').length;
  const dikembalikanCount = reports.filter(
    (r) => r.status_barang === 'sudah_dikembalikan' || r.status_barang === 'dikembalikan'
  ).length;
  const spamCount = reports.filter((r) => r.status_barang === 'spam').length;

  const recoveryRate = totalCount > 0 ? Math.round(((ditemukanCount + dikembalikanCount) / totalCount) * 100) : 0;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    reports.forEach((r) => {
      const cat = r.kategori || 'Lainnya';
      map[cat] = (map[cat] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [reports]);

  const locationCounts = useMemo(() => {
    const map: Record<string, number> = {};
    reports.forEach((r) => {
      const loc = r.lokasi_kejadian?.trim();
      if (loc) {
        map[loc] = (map[loc] || 0) + 1;
      }
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [reports]);

  const recentReports = useMemo(() => {
    return reports.slice(0, 5);
  }, [reports]);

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

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Selamat Datang, {adminName}
          </h1>
          <p className="mt-1 text-sm text-gray-500 max-w-2xl">
            Pantau statistik penanganan barang yang hilang &amp; barang yang ditemukan di SMK Tri Ratna secara ringkas dan terstruktur.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/kelola-laporan"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <span>Buka Kelola Semua Laporan</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>

          <button
            onClick={handleExportCSV}
            type="button"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              TOTAL LAPORAN
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-0.5 block">
              {totalCount}
            </span>
            <span className="text-xs text-gray-500">Laporan tersimpan</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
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
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-0.5 block">
              {hilangCount}
            </span>
            <span className="text-xs text-amber-600 font-medium">Perlu dicari</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              DITEMUKAN / KEMBALI
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-0.5 block">
              {ditemukanCount + dikembalikanCount}
            </span>
            <span className="text-xs text-emerald-600 font-medium">{dikembalikanCount} sudah kembali</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              RECOVERY RATE
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-indigo-600 mt-0.5 block">
              {recoveryRate}%
            </span>
            <span className="text-xs text-gray-500">Tingkat keberhasilan</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                Distribusi Status Laporan
              </h2>
            </div>
            <span className="text-xs font-semibold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
              Total: {totalCount}
            </span>
          </div>

          <div className="w-full h-3.5 bg-gray-100 rounded-full overflow-hidden flex shadow-inner">
            <div
              style={{ width: `${totalCount > 0 ? (hilangCount / totalCount) * 100 : 0}%` }}
              className="bg-amber-400 h-full transition-all"
              title={`Hilang: ${hilangCount}`}
            />
            <div
              style={{ width: `${totalCount > 0 ? (ditemukanCount / totalCount) * 100 : 0}%` }}
              className="bg-emerald-500 h-full transition-all"
              title={`Ditemukan: ${ditemukanCount}`}
            />
            <div
              style={{ width: `${totalCount > 0 ? (dikembalikanCount / totalCount) * 100 : 0}%` }}
              className="bg-blue-500 h-full transition-all"
              title={`Dikembalikan: ${dikembalikanCount}`}
            />
            <div
              style={{ width: `${totalCount > 0 ? (spamCount / totalCount) * 100 : 0}%` }}
              className="bg-rose-500 h-full transition-all"
              title={`Spam: ${spamCount}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-xs font-semibold text-amber-900">Barang Hilang</span>
              </div>
              <span className="text-sm font-bold text-amber-900">{hilangCount}</span>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-emerald-900">Ditemukan</span>
              </div>
              <span className="text-sm font-bold text-emerald-900">{ditemukanCount}</span>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="text-xs font-semibold text-blue-900">Dikembalikan</span>
              </div>
              <span className="text-sm font-bold text-blue-900">{dikembalikanCount}</span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="text-xs font-semibold text-rose-900">Spam</span>
              </div>
              <span className="text-sm font-bold text-rose-900">{spamCount}</span>
            </div>
          </div>
        </div>

        {/* Hotspots & Categories */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xs space-y-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-900">
              Titik Lokasi Rawan &amp; Kategori
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Area yang paling sering dilaporkan kehilangan/penemuan</p>
          </div>

          {/* Locations */}
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2.5">
              LOKASI PALING BANYAK KEJADIAN
            </span>
            <div className="space-y-2">
              {locationCounts.length === 0 ? (
                <p className="text-xs text-gray-400">Belum ada data lokasi.</p>
              ) : (
                locationCounts.map(([loc, count]) => (
                  <div key={loc} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      {loc}
                    </span>
                    <span className="font-bold text-gray-900 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                      {count} Laporan
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2.5">
              KATEGORI BARANG POPULER
            </span>
            <div className="flex flex-wrap gap-2">
              {categoryCounts.map(([cat, count]) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gray-50 border border-gray-200/70 text-xs font-medium text-gray-700"
                >
                  <span>{cat}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <span className="font-bold text-blue-600">{count}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
              Aktivitas Laporan Masuk Terbaru
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              5 laporan terakhir yang tercatat dalam sistem.
            </p>
          </div>

          <Link
            href="/kelola-laporan"
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            <span>Lihat Semua Laporan ({reports.length} Total)</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-6 w-20">ID</th>
                <th className="py-3.5 px-6">Nama Barang</th>
                <th className="py-3.5 px-6">Pelapor</th>
                <th className="py-3.5 px-6">Lokasi</th>
                <th className="py-3.5 px-6">Tanggal</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi Cepat</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {recentReports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">
                    Belum ada laporan masuk.
                  </td>
                </tr>
              ) : (
                recentReports.map((report) => (
                  <tr key={report.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-400">
                      {report.id_display}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <AdminReportThumbnail src={report.foto_barang} alt={report.nama_barang} />
                        <div>
                          <Link
                            href={`/barang/${report.id}`}
                            className="font-bold text-gray-900 hover:text-blue-600 transition-colors block"
                          >
                            {report.nama_barang}
                          </Link>
                          <span className="text-[11px] text-gray-400 block">
                            {report.kategori || 'Umum'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 font-medium text-gray-700">
                      {report.nama_pelapor}
                    </td>

                    <td className="py-4 px-6 text-xs text-gray-500">
                      {report.lokasi_kejadian || '-'}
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <span>Status</span>
                            <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {activeDropdownId === report.id && (
                            <div
                              ref={dropdownRef}
                              className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-30 animate-fadeIn text-left"
                            >
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'hilang')}
                                className="w-full text-left px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                Hilang
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'ditemukan')}
                                className="w-full text-left px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                Ditemukan
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(report.id, 'sudah_dikembalikan')}
                                className="w-full text-left px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                              >
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                Dikembalikan
                              </button>
                            </div>
                          )}
                        </div>

                        <Link
                          href={`/barang/${report.id}`}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold transition-colors"
                        >
                          Detail
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50/60 via-indigo-50/40 to-transparent border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-gray-600">
            Butuh mencari berdasarkan kriteria tertentu, filter status, moderasi, atau menghapus laporan?
          </span>
          <Link
            href="/kelola-laporan"
            className="inline-flex items-center gap-1.5 font-bold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
          >
            <span>Buka Halaman Kelola Semua Laporan</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardContent;
