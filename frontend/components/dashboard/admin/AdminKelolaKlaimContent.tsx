'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';

export interface ClaimItem {
  id_klaim: number | string;
  id_laporan: number | string;
  id_user?: number | null;
  nomor_tiket: string;
  nama_pengklaim: string;
  kontak_pengklaim: string;
  pesan_klaim: string;
  status_klaim: 'menunggu' | 'diverifikasi' | 'selesai' | 'ditolak' | string;
  catatan_admin?: string | null;
  created_at: string;
  updated_at?: string;
  nama_barang: string;
  jenis_laporan?: string;
  kategori?: string;
  lokasi_kejadian?: string;
  tanggal_kejadian?: string;
  deskripsi_barang?: string;
  foto_barang?: string | null;
  status_barang?: string;
  nama_pelapor_barang?: string;
}

const INITIAL_CLAIMS: ClaimItem[] = [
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
    jenis_laporan: 'hilang',
    kategori: 'Dompet & Tas',
    lokasi_kejadian: 'Kantin',
    tanggal_kejadian: '2026-10-09',
    deskripsi_barang: 'Dompet warna hitam',
    foto_barang: '/uploads/item-download-1791517156388-154722678.jpg',
    status_barang: 'hilang',
    nama_pelapor_barang: 'Irene',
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
    jenis_laporan: 'ditemukan',
    kategori: 'Kunci & Aksesoris',
    lokasi_kejadian: 'Kelas',
    tanggal_kejadian: '2026-10-09',
    deskripsi_barang: 'Gantungan kunci',
    foto_barang: '/uploads/item-images-1791517569795-620292051.jpg',
    status_barang: 'ditemukan',
    nama_pelapor_barang: 'Irene',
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

export const AdminKelolaKlaimContent: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [claims, setClaims] = useState<ClaimItem[]>(INITIAL_CLAIMS);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'menunggu' | 'diverifikasi' | 'selesai' | 'ditolak'>('semua');

  // Quick ticket search input
  const [quickTicketInput, setQuickTicketInput] = useState('');
  const [quickTicketError, setQuickTicketError] = useState('');

  // Modals & Active verification
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  const [newStatus, setNewStatus] = useState<string>('menunggu');
  const [adminNote, setAdminNote] = useState<string>('');
  const [syncReportStatus, setSyncReportStatus] = useState<boolean>(true);
  const [isUpdating, setIsUpdating] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);

  const showToast = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ title, message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Check admin role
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

  // Fetch claims from backend
  const fetchClaims = async () => {
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

      if (token) {
        const res = await fetch(`${apiBase}/admin/klaim?limit=100&sortBy=created_at&sortOrder=DESC`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (res.ok) {
          const json = await res.json();
          let list: any[] = [];
          if (Array.isArray(json?.data?.data)) {
            list = json.data.data;
          } else if (Array.isArray(json?.data)) {
            list = json.data;
          }

          if (list.length > 0) {
            setClaims(list);
          }
        }
      }
    } catch (err) {
      console.log('Using initial fallback claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const counts = useMemo(() => {
    const menunggu = claims.filter((c) => c.status_klaim === 'menunggu').length;
    const diverifikasi = claims.filter((c) => c.status_klaim === 'diverifikasi').length;
    const selesai = claims.filter((c) => c.status_klaim === 'selesai').length;
    const ditolak = claims.filter((c) => c.status_klaim === 'ditolak').length;
    return { semua: claims.length, menunggu, diverifikasi, selesai, ditolak };
  }, [claims]);

  const filteredClaims = useMemo(() => {
    let list = claims;

    if (statusFilter !== 'semua') {
      list = list.filter((c) => c.status_klaim === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((c) => {
        return (
          c.nomor_tiket.toLowerCase().includes(q) ||
          c.nama_pengklaim.toLowerCase().includes(q) ||
          c.kontak_pengklaim.toLowerCase().includes(q) ||
          c.nama_barang.toLowerCase().includes(q) ||
          c.pesan_klaim.toLowerCase().includes(q)
        );
      });
    }

    return list;
  }, [claims, statusFilter, searchQuery]);

  // Quick ticket search handler
  const handleQuickTicketSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuickTicketError('');
    const query = quickTicketInput.trim();
    if (!query) {
      setQuickTicketError('Silakan masukkan nomor tiket terlebih dahulu.');
      return;
    }

    const found = claims.find((c) => c.nomor_tiket.toLowerCase() === query.toLowerCase());
    if (found) {
      openVerificationModal(found);
      setQuickTicketInput('');
    } else {
      setQuickTicketError(`Tiket "${query}" tidak ditemukan pada daftar klaim saat ini.`);
    }
  };

  const openVerificationModal = (claim: ClaimItem) => {
    setSelectedClaim(claim);
    setNewStatus(claim.status_klaim);
    setAdminNote(claim.catatan_admin || '');
    setSyncReportStatus(true);
  };

  const handleSaveVerification = async () => {
    if (!selectedClaim) return;
    setIsUpdating(true);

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
            status_klaim: newStatus,
            catatan_admin: adminNote.trim() || undefined,
            sync_laporan: syncReportStatus,
          }),
        });
      }

      setClaims((prev) =>
        prev.map((c) =>
          c.id_klaim === selectedClaim.id_klaim
            ? {
                ...c,
                status_klaim: newStatus,
                catatan_admin: adminNote.trim() || undefined,
                status_barang:
                  (newStatus === 'selesai' || newStatus === 'diverifikasi') && syncReportStatus
                    ? 'dikembalikan'
                    : c.status_barang,
              }
            : c
        )
      );

      const statusLabels: Record<string, string> = {
        menunggu: 'Menunggu',
        diverifikasi: 'Diverifikasi',
        selesai: 'Selesai & Diserahkan',
        ditolak: 'Ditolak',
      };

      showToast(
        'Verifikasi Berhasil',
        `Tiket ${selectedClaim.nomor_tiket} telah diubah menjadi "${statusLabels[newStatus] || newStatus}".`,
        'success'
      );

      setSelectedClaim(null);
    } catch (err) {
      showToast('Gagal Memperbarui', 'Terjadi kesalahan saat menyimpan verifikasi.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(text);
      setCopiedTicketId(text);
      setTimeout(() => setCopiedTicketId(null), 2000);
    }
  };

  const renderStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'menunggu') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Menunggu Verifikasi
        </span>
      );
    }
    if (s === 'diverifikasi') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Diverifikasi (Siap Ambil)
        </span>
      );
    }
    if (s === 'selesai') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Selesai / Diserahkan
        </span>
      );
    }
    if (s === 'ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Ditolak
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200 shadow-xs">
        {status}
      </span>
    );
  };

  // If user is not admin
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
          Halaman ini khusus untuk Administrator Lost &amp; Found sekolah.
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
      {/* Toast Notification */}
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

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1">
            <Link href="/dashboard" className="hover:underline">Dashboard Admin</Link>
            <span>/</span>
            <span className="text-gray-400">Verifikasi Tiket Klaim</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Verifikasi Tiket Klaim Pengambilan Barang
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Periksa kode tiket pengambilan dari siswa, cocokkan deskripsi bukti ciri khusus, dan selesaikan serah terima barang.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/kelola-laporan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-xs transition-colors"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span>Kelola Laporan</span>
          </Link>
        </div>
      </div>

      {/* Quick Lookup Bar for Ticket Code */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-lg shadow-blue-500/10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-blue-100 mb-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            Pemeriksaan Langsung di Ruang Piket / TU
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Verifikasi Kode Tiket Siswa
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
            Jika siswa datang menunjukkan nomor tiket (contoh: <code>TKT-20261116-...</code>), masukkan kode di bawah untuk mencocokkan data barang seketika.
          </p>

          <form onSubmit={handleQuickTicketSearch} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={quickTicketInput}
                onChange={(e) => {
                  setQuickTicketInput(e.target.value);
                  if (quickTicketError) setQuickTicketError('');
                }}
                placeholder="Masukkan Nomor Tiket (TKT-xxx)"
                className="w-full bg-white text-gray-900 rounded-xl px-4 py-2.5 text-sm font-mono placeholder:font-sans placeholder-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-white/40"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-sm font-bold shadow-md transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              Cek &amp; Buka Tiket
            </button>
          </form>

          {quickTicketError && (
            <p className="text-xs text-rose-200 mt-2 font-medium">
              ⚠️ {quickTicketError}
            </p>
          )}
        </div>
      </div>

      {/* Filter Tabs by Status */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setStatusFilter('semua')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'semua'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span>Semua Tiket</span>
          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
            statusFilter === 'semua' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {counts.semua}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('menunggu')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'menunggu'
              ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span>Menunggu</span>
          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
            statusFilter === 'menunggu' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {counts.menunggu}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('diverifikasi')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'diverifikasi'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          <span>Diverifikasi</span>
          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
            statusFilter === 'diverifikasi' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {counts.diverifikasi}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('selesai')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'selesai'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Selesai Diserahkan</span>
          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
            statusFilter === 'selesai' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {counts.selesai}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ditolak')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 cursor-pointer ${
            statusFilter === 'ditolak'
              ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/20'
              : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-rose-400" />
          <span>Ditolak</span>
          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
            statusFilter === 'ditolak' ? 'bg-rose-700 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {counts.ditolak}
          </span>
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nomor tiket, nama siswa pengklaim, kontak, atau nama barang..."
            className="w-full bg-gray-50/50 hover:bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          />
        </div>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs font-semibold text-rose-600 hover:underline shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-4 px-6 w-32">Nomor Tiket</th>
                <th className="py-4 px-6">Barang Diklaim</th>
                <th className="py-4 px-6">Siswa Pengklaim</th>
                <th className="py-4 px-6">Kontak Siswa</th>
                <th className="py-4 px-6">Bukti / Ciri Khusus</th>
                <th className="py-4 px-6">Status Tiket</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-gray-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-300 flex items-center justify-center mx-auto">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      </div>
                      <p className="font-semibold text-gray-700">Tidak ada tiket klaim</p>
                      <p className="text-xs text-gray-400">
                        Belum ada klaim yang cocok dengan filter pencarian ini.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.id_klaim} className="hover:bg-gray-50/70 transition-colors">
                    {/* Ticket */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50/80 px-2 py-1 rounded-lg border border-blue-200/70">
                          {claim.nomor_tiket}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(claim.nomor_tiket)}
                          className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                          title="Salin nomor tiket"
                        >
                          {copiedTicketId === claim.nomor_tiket ? (
                            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          )}
                        </button>
                      </div>
                      <span className="text-[10px] text-gray-400 block mt-1">
                        {formatDate(claim.created_at)}
                      </span>
                    </td>

                    {/* Barang */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 shrink-0 flex items-center justify-center">
                          {claim.foto_barang ? (
                            <img
                              src={getImageUrl(claim.foto_barang)!}
                              alt={claim.nama_barang}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/barang/${claim.id_laporan}`}
                            className="font-bold text-gray-900 hover:text-blue-600 transition-colors block truncate max-w-[180px]"
                          >
                            {claim.nama_barang}
                          </Link>
                          <span className="text-[10px] text-gray-400 block">
                            Lokasi: {claim.lokasi_kejadian || '-'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Pengklaim */}
                    <td className="py-4 px-6 font-semibold text-gray-900 whitespace-nowrap">
                      {claim.nama_pengklaim}
                    </td>

                    {/* Kontak */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="font-mono text-xs text-gray-700 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                        {claim.kontak_pengklaim}
                      </span>
                    </td>

                    {/* Pesan Bukti */}
                    <td className="py-4 px-6">
                      <p className="text-xs text-gray-600 line-clamp-2 max-w-xs" title={claim.pesan_klaim}>
                        &quot;{claim.pesan_klaim}&quot;
                      </p>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      {renderStatusBadge(claim.status_klaim)}
                    </td>

                    {/* Aksi */}
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openVerificationModal(claim)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Verifikasi</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Modal */}
      {selectedClaim && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
          <div className="min-h-full flex items-center justify-center py-2 sm:py-6">
            <div
              style={{ maxHeight: 'calc(100vh - 2.5rem)' }}
              className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full flex flex-col shadow-2xl border border-gray-100 overflow-hidden my-auto"
            >
              {/* Modal Header (Fixed at top) */}
              <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
                <div>
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                    Detail Tiket Verifikasi Pengambilan
                  </span>
                  <h3 className="text-base sm:text-xl font-extrabold text-gray-900 mt-0.5">
                    Tiket #{selectedClaim.nomor_tiket}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                  aria-label="Tutup modal"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Body (Scrollable with explicit min-height 0 for flexbox) */}
              <div
                style={{ minHeight: 0 }}
                className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-4 overscroll-contain"
              >
                {/* Split Comparison Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Item Info */}
                  <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200/70 space-y-3">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                      DATA BARANG TERSIMPAN
                    </span>

                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                        {selectedClaim.foto_barang ? (
                          <img
                            src={getImageUrl(selectedClaim.foto_barang)!}
                            alt={selectedClaim.nama_barang}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">{selectedClaim.nama_barang}</h4>
                        <span className="text-xs text-gray-500 block">Kategori: {selectedClaim.kategori || 'Umum'}</span>
                        <span className="text-xs text-gray-500 block">Tempat: {selectedClaim.lokasi_kejadian || '-'}</span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-600 bg-white p-2.5 rounded-xl border border-gray-100">
                      <span className="font-semibold text-gray-800 block mb-0.5">Deskripsi Pelapor Awal:</span>
                      <p className="text-gray-500">{selectedClaim.deskripsi_barang || 'Tidak ada deskripsi rinci.'}</p>
                    </div>
                  </div>

                  {/* Claimant Info */}
                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-3">
                    <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">
                      IDENTITAS PENGIKUT KLAIM
                    </span>

                    <div className="space-y-1 text-xs">
                      <p>
                        <span className="text-gray-500">Nama Siswa:</span>{' '}
                        <strong className="text-gray-900 font-bold">{selectedClaim.nama_pengklaim}</strong>
                      </p>
                      <p>
                        <span className="text-gray-500">Nomor Kontak:</span>{' '}
                        <strong className="font-mono text-gray-900 font-semibold">{selectedClaim.kontak_pengklaim}</strong>
                      </p>
                      <p>
                        <span className="text-gray-500">Diajukan Pada:</span>{' '}
                        <span className="text-gray-700">{formatDate(selectedClaim.created_at)}</span>
                      </p>
                    </div>

                    {/* WhatsApp Direct Button if numeric */}
                    {selectedClaim.kontak_pengklaim && /^[0-9+]+$/.test(selectedClaim.kontak_pengklaim.replace(/[\s-]/g, '')) && (
                      <a
                        href={`https://wa.me/${selectedClaim.kontak_pengklaim.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.174.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824z" />
                        </svg>
                        <span>Hubungi via WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Claim proof description */}
                <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-1.5">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Keterangan Ciri-ciri Khusus yang Ditulis Siswa:
                  </span>
                  <p className="text-xs text-amber-950 font-medium whitespace-pre-wrap leading-relaxed">
                    &quot;{selectedClaim.pesan_klaim}&quot;
                  </p>
                </div>

                {/* Admin verification decision */}
                <div className="space-y-4 pt-2">
                  <h4 className="text-sm font-bold text-gray-900">
                    Pembaruan Status Verifikasi:
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setNewStatus('menunggu')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        newStatus === 'menunggu'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                      <span>Menunggu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewStatus('diverifikasi')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        newStatus === 'diverifikasi'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-300" />
                      <span>Diverifikasi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewStatus('selesai')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        newStatus === 'selesai'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                      <span>Diserahkan (Selesai)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewStatus('ditolak')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                        newStatus === 'ditolak'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-300" />
                      <span>Tolak Klaim</span>
                    </button>
                  </div>

                  {/* Sync report status checkbox if selesai or diverifikasi */}
                  {(newStatus === 'selesai' || newStatus === 'diverifikasi') && (
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncReportStatus}
                        onChange={(e) => setSyncReportStatus(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span>
                        Otomatis ubah status barang laporan ini menjadi <strong>&quot;Sudah Dikembalikan&quot;</strong> di bagian user.
                      </span>
                    </label>
                  )}

                  {/* Admin Note */}
                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1">
                      Catatan Verifikasi Admin (Opsional):
                    </label>
                    <textarea
                      rows={2}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Contoh: Ciri barang dan kartu pelajar cocok, telah diserahkan di ruang TU."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions (Fixed at bottom) */}
              <div className="p-3.5 sm:p-4 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0 bg-gray-50/90">
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  disabled={isUpdating}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  Tutup
                </button>

                <button
                  type="button"
                  onClick={handleSaveVerification}
                  disabled={isUpdating}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isUpdating && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>Simpan Keputusan Verifikasi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminKelolaKlaimContent;

