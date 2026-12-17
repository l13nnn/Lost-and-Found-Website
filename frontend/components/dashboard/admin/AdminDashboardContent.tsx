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

export interface DashboardClaimItem {
  id_klaim: number | string;
  id_laporan: number | string;
  nomor_tiket: string;
  nama_pengklaim: string;
  kontak_pengklaim: string;
  pesan_klaim: string;
  status_klaim: 'menunggu' | 'diverifikasi' | 'selesai' | 'ditolak' | string;
  catatan_admin?: string | null;
  created_at: string;
  nama_barang: string;
  kategori?: string;
  lokasi_kejadian?: string;
  foto_barang?: string | null;
  deskripsi_barang?: string;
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

const INITIAL_CLAIMS: DashboardClaimItem[] = [
  {
    id_klaim: 1,
    id_laporan: 3,
    nomor_tiket: 'TKT-20261116-3-4819',
    nama_pengklaim: 'Budi Santoso',
    kontak_pengklaim: '081234567890',
    pesan_klaim: 'Dompet hitam kulit ada stiker logo Tri Ratna di bagian dalam dan kartu pelajar atas nama Budi Santoso.',
    status_klaim: 'menunggu',
    created_at: '2026-11-16T08:30:00Z',
    nama_barang: 'Dompet',
    kategori: 'Dompet & Tas',
    lokasi_kejadian: 'Kantin',
    foto_barang: '/uploads/item-download-1791517156388-154722678.jpg',
    deskripsi_barang: 'Dompet warna hitam',
  },
  {
    id_klaim: 2,
    id_laporan: 4,
    nomor_tiket: 'TKT-20261115-4-9124',
    nama_pengklaim: 'Siti Rahma',
    kontak_pengklaim: '085712345678',
    pesan_klaim: 'Gantungan kunci karakter anime One Piece (Zoro) dengan ring warna perak agak lecet di sudut.',
    status_klaim: 'diverifikasi',
    catatan_admin: 'Ciri gantungan kunci sesuai dengan foto fisik barang di ruang piket.',
    created_at: '2026-11-15T13:15:00Z',
    nama_barang: 'Gantungan Kunci',
    kategori: 'Kunci & Aksesoris',
    lokasi_kejadian: 'Kelas',
    foto_barang: '/uploads/item-images-1791517569795-620292051.jpg',
    deskripsi_barang: 'Gantungan kunci',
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
  const [claims, setClaims] = useState<DashboardClaimItem[]>(INITIAL_CLAIMS);
  const [adminName, setAdminName] = useState('Administrator');
  const [activeDropdownId, setActiveDropdownId] = useState<string | number | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [quickTicketCode, setQuickTicketCode] = useState('');
  const [quickLookupError, setQuickLookupError] = useState('');
  const [selectedClaim, setSelectedClaim] = useState<DashboardClaimItem | null>(null);
  const [modalStatus, setModalStatus] = useState<string>('menunggu');
  const [modalAdminNote, setModalAdminNote] = useState<string>('');
  const [modalSyncLaporan, setModalSyncLaporan] = useState<boolean>(true);
  const [isUpdatingClaim, setIsUpdatingClaim] = useState<boolean>(false);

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

    const fetchClaims = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        if (token) {
          const res = await fetch(`${apiBase}/admin/klaim?limit=10&sortBy=created_at&sortOrder=DESC`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          });
          if (res.ok) {
            const json = await res.json();
            const list = json?.data?.data || json?.data;
            if (isMounted && Array.isArray(list) && list.length > 0) {
              setClaims(list);
            }
          }
        }
      } catch (err) {
        console.log('Using initial claims for Admin Dashboard');
      }
    };

    fetchAdminReports();
    fetchClaims();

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

  const handleExportCSV = async () => {
    setIsExporting(true);
    showToast('Memproses Ekspor', 'Sedang menyiapkan seluruh data laporan...', 'info');

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      // 1. Try downloading from backend export endpoint with admin token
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

  const handleQuickVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuickLookupError('');
    const code = quickTicketCode.trim();
    if (!code) {
      setQuickLookupError('Ketik atau tempelkan nomor tiket terlebih dahulu.');
      return;
    }
    const found = claims.find((c) => c.nomor_tiket.toLowerCase() === code.toLowerCase());
    if (found) {
      openClaimModal(found);
      setQuickTicketCode('');
    } else {
      setQuickLookupError(`Tiket "${code}" tidak ditemukan pada daftar klaim saat ini.`);
    }
  };

  const openClaimModal = (claim: DashboardClaimItem) => {
    setSelectedClaim(claim);
    setModalStatus(claim.status_klaim);
    setModalAdminNote(claim.catatan_admin || '');
    setModalSyncLaporan(true);
  };

  const handleSaveClaimVerification = async () => {
    if (!selectedClaim) return;
    setIsUpdatingClaim(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

      if (token) {
        await fetch(`${apiBase}/admin/klaim/${selectedClaim.id_klaim}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status_klaim: modalStatus,
            catatan_admin: modalAdminNote.trim() || undefined,
            sync_laporan: modalSyncLaporan,
          }),
        });
      }

      setClaims((prev) =>
        prev.map((c) =>
          c.id_klaim === selectedClaim.id_klaim
            ? {
                ...c,
                status_klaim: modalStatus,
                catatan_admin: modalAdminNote.trim() || undefined,
              }
            : c
        )
      );

      if ((modalStatus === 'selesai' || modalStatus === 'diverifikasi') && modalSyncLaporan) {
        setReports((prev) =>
          prev.map((r) =>
            r.id === selectedClaim.id_laporan ? { ...r, status_barang: 'dikembalikan' } : r
          )
        );
      }

      showToast('Verifikasi Berhasil', `Status tiket #${selectedClaim.nomor_tiket} berhasil diperbarui.`, 'success');
      setSelectedClaim(null);
    } catch {
      showToast('Gagal', 'Terjadi kesalahan saat menyimpan verifikasi.', 'error');
    } finally {
      setIsUpdatingClaim(false);
    }
  };

  const totalCount = reports.length;
  const hilangCount = reports.filter((r) => r.status_barang === 'hilang' || r.status_barang === 'belum_ditemukan').length;
  const ditemukanCount = reports.filter((r) => r.status_barang === 'ditemukan').length;
  const dikembalikanCount = reports.filter(
    (r) => r.status_barang === 'sudah_dikembalikan' || r.status_barang === 'dikembalikan'
  ).length;
  const pendingClaimsCount = claims.filter((c) => c.status_klaim === 'menunggu').length;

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

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Selamat Datang, {adminName}!
          </h1>
          <p className="mt-1 text-sm text-gray-500 max-w-2xl">
            Pantau statistik laporan barang dan verifikasi kode tiket pengambilan dari siswa secara langsung.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/kelola-klaim"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            <span>Verifikasi Tiket Klaim</span>
            {pendingClaimsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white text-amber-600 text-xs font-extrabold">
                {pendingClaimsCount}
              </span>
            )}
          </Link>

          <Link
            href="/kelola-laporan"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <span>Kelola Laporan</span>
          </Link>

          <button
            onClick={handleExportCSV}
            type="button"
            disabled={isExporting}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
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
            <span className="text-xs text-amber-600 font-medium">Belum ditemukan</span>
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

        <Link
          href="/kelola-klaim"
          className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-amber-200/80 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow group"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
              KLAIM MENUNGGU
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-0.5 block">
              {pendingClaimsCount}
            </span>
            <span className="text-xs text-blue-600 font-semibold group-hover:underline">
              Periksa &amp; Verifikasi →
            </span>
          </div>
        </Link>
      </div>

      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-200 mb-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Verifikasi Cepat di Ruang Guru / TU</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              Pemeriksaan Langsung Nomor Tiket Siswa
            </h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Ketik atau tempelkan nomor tiket (contoh: <code>TKT-20261116-...</code>) yang dibawa siswa saat mengambil barang.
            </p>
          </div>

          <form onSubmit={handleQuickVerifySubmit} className="flex w-full md:w-auto items-center gap-2">
            <input
              type="text"
              value={quickTicketCode}
              onChange={(e) => {
                setQuickTicketCode(e.target.value);
                if (quickLookupError) setQuickLookupError('');
              }}
              placeholder="Nomor Tiket (TKT-...)"
              className="w-full md:w-64 bg-white text-gray-900 rounded-xl px-3.5 py-2.5 text-xs font-mono placeholder:font-sans placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/40 shadow-xs"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
            >
              Cek Tiket
            </button>
          </form>
        </div>

        {quickLookupError && (
          <p className="text-xs text-rose-200 mt-2 font-medium">
            ⚠️ {quickLookupError}
          </p>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                Tiket Klaim Pengambilan Masuk
              </h2>
              {pendingClaimsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                  {pendingClaimsCount} Menunggu
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Daftar kode tiket yang diajukan siswa untuk diverifikasi kepemilikannya.
            </p>
          </div>

          <Link
            href="/kelola-klaim"
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            <span>Buka Halaman Verifikasi Lengkap ({claims.length} Tiket)</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Nomor Tiket</th>
                <th className="py-3.5 px-6">Barang</th>
                <th className="py-3.5 px-6">Pengklaim</th>
                <th className="py-3.5 px-6">Kontak</th>
                <th className="py-3.5 px-6">Bukti Ciri-ciri Siswa</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {claims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    Belum ada tiket klaim yang diajukan.
                  </td>
                </tr>
              ) : (
                claims.slice(0, 4).map((claim) => (
                  <tr key={claim.id_klaim} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 px-6 whitespace-nowrap font-mono text-xs font-bold text-blue-700">
                      {claim.nomor_tiket}
                    </td>

                    <td className="py-4 px-6 font-semibold text-gray-900">
                      {claim.nama_barang}
                    </td>

                    <td className="py-4 px-6 text-gray-800">
                      {claim.nama_pengklaim}
                    </td>

                    <td className="py-4 px-6 font-mono text-xs text-gray-600">
                      {claim.kontak_pengklaim}
                    </td>

                    <td className="py-4 px-6 text-xs text-gray-600 max-w-xs truncate">
                      &quot;{claim.pesan_klaim}&quot;
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        claim.status_klaim === 'menunggu'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : claim.status_klaim === 'diverifikasi'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : claim.status_klaim === 'selesai'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {claim.status_klaim}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openClaimModal(claim)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Verifikasi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-xs font-semibold text-amber-900">Hilang</span>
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
                <span className="text-xs font-semibold text-blue-900">Kembali</span>
              </div>
              <span className="text-sm font-bold text-blue-900">{dikembalikanCount}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xs space-y-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-900">
              Titik Lokasi Kejadian &amp; Kategori
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Area yang paling sering dilaporkan</p>
          </div>

          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2.5">
              LOKASI PALING BANYAK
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
              KATEGORI POPULER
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

      {/* Recent Reports Overview */}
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
      </div>

      {selectedClaim && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
          <div className="min-h-full flex items-center justify-center py-2 sm:py-6">
            <div
              style={{ maxHeight: 'calc(100vh - 2.5rem)' }}
              className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full flex flex-col shadow-2xl border border-gray-100 overflow-hidden my-auto"
            >
              <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
                <div>
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                    Verifikasi Kepemilikan Barang
                  </span>
                  <h3 className="text-base sm:text-xl font-extrabold text-gray-900 mt-0.5">
                    Tiket #{selectedClaim.nomor_tiket}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                  aria-label="Tutup modal"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div
                style={{ minHeight: 0 }}
                className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-4 overscroll-contain"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200/70 space-y-2">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                      DATA BARANG
                    </span>
                    <h4 className="font-bold text-gray-900 text-sm">{selectedClaim.nama_barang}</h4>
                    <p className="text-xs text-gray-500">Kategori: {selectedClaim.kategori || 'Umum'}</p>
                    <p className="text-xs text-gray-500">Tempat Kejadian: {selectedClaim.lokasi_kejadian || '-'}</p>
                    <div className="text-xs text-gray-600 bg-white p-2.5 rounded-xl border border-gray-100 mt-2">
                      <span className="font-semibold text-gray-800 block mb-0.5">Deskripsi Awal:</span>
                      <p className="text-gray-500">{selectedClaim.deskripsi_barang || 'Tidak ada keterangan tambahan.'}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2">
                    <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">
                      IDENTITAS SISWA PENGKLAIM
                    </span>
                    <p className="text-xs">
                      <span className="text-gray-500">Nama:</span>{' '}
                      <strong className="text-gray-900">{selectedClaim.nama_pengklaim}</strong>
                    </p>
                    <p className="text-xs">
                      <span className="text-gray-500">Kontak/HP:</span>{' '}
                      <strong className="font-mono text-gray-900">{selectedClaim.kontak_pengklaim}</strong>
                    </p>
                    <p className="text-xs">
                      <span className="text-gray-500">Waktu Pengajuan:</span>{' '}
                      <span className="text-gray-700">{formatDate(selectedClaim.created_at)}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-1">
                  <span className="text-xs font-bold text-amber-900 block">
                    Keterangan Ciri-ciri Khusus yang Ditulis Siswa:
                  </span>
                  <p className="text-xs text-amber-950 font-medium whitespace-pre-wrap leading-relaxed">
                    &quot;{selectedClaim.pesan_klaim}&quot;
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <h4 className="text-sm font-bold text-gray-900">
                    Pembaruan Status Verifikasi:
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setModalStatus('menunggu')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        modalStatus === 'menunggu'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                      <span>Menunggu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalStatus('diverifikasi')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        modalStatus === 'diverifikasi'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-300" />
                      <span>Diverifikasi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalStatus('selesai')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        modalStatus === 'selesai'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                      <span>Diserahkan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalStatus('ditolak')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        modalStatus === 'ditolak'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-300" />
                      <span>Tolak Klaim</span>
                    </button>
                  </div>

                  {(modalStatus === 'selesai' || modalStatus === 'diverifikasi') && (
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={modalSyncLaporan}
                        onChange={(e) => setModalSyncLaporan(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span>
                        Otomatis ubah status barang laporan ini menjadi <strong>&quot;Sudah Dikembalikan&quot;</strong> di bagian user.
                      </span>
                    </label>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1">
                      Catatan Verifikasi Admin (Opsional):
                    </label>
                    <textarea
                      rows={2}
                      value={modalAdminNote}
                      onChange={(e) => setModalAdminNote(e.target.value)}
                      placeholder="Catatan verifikasi (misal: Ciri fisik cocok, diserahkan ke murid)."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0 bg-gray-50/90">
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  disabled={isUpdatingClaim}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  Tutup
                </button>

                <button
                  type="button"
                  onClick={handleSaveClaimVerification}
                  disabled={isUpdatingClaim}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingClaim && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>Simpan Verifikasi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardContent;