'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { StatusBadge, ReportStatus } from '@/components/shared/StatusBadge';

interface PageProps {
  params: Promise<{ id: string }>;
}

export interface LaporanDetail {
  id_laporan: number;
  id_user: number;
  jenis_laporan: 'hilang' | 'ditemukan';
  nama_barang: string;
  kategori: string;
  lokasi_kejadian: string;
  tanggal_kejadian: string;
  deskripsi: string;
  foto_barang?: string | null;
  status_barang: ReportStatus | string;
  created_at: string;
  updated_at?: string;
  nama_pelapor?: string;
  email_pelapor?: string;
  role_pelapor?: string;
}

interface ClaimResult {
  interaction_type?: 'info_temuan' | 'klaim' | string;
  ticket_number: string | null;
  reference_code?: string;
  pesan_klaim: string;
  pelapor?: {
    nama?: string;
    email?: string | null;
  };
  kontak_resmi_sekolah?: {
    petugas?: string;
    email?: string;
    whatsapp?: string;
    lokasi_pengambilan?: string;
  };
  instruksi?: string;
}

export default function BarangDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [laporan, setLaporan] = useState<LaporanDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimContact, setClaimContact] = useState('');
  const [claimMessage, setClaimMessage] = useState('');
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  const [isCopied, setIsCopied] = useState(false);
  const [isTicketCopied, setIsTicketCopied] = useState(false);

  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userJson = localStorage.getItem('user');
      if (userJson) {
        try {
          const u = JSON.parse(userJson);
          if (u.id_user) setCurrentUserId(u.id_user);
          if (u.nama_lengkap) setClaimName(u.nama_lengkap);
          if (u.email) setClaimContact(u.email);
        } catch {
        }
      }
    }
  }, []);

  const fetchDetail = async () => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage('');

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${apiBase}/laporan/${id}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Laporan tidak ditemukan. Mungkin sudah dihapus atau link salah.');
        }
        throw new Error(`Gagal memuat detail laporan (Status: ${res.status}).`);
      }

      const json = await res.json();
      const data = json.data?.laporan || json.data || json;

      if (!data) {
        throw new Error('Data laporan kosong.');
      }

      setLaporan(data);
    } catch (err: unknown) {
      console.error('Error fetching detail:', err);
      setIsError(true);
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getImageUrl = (path?: string | null) => {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const serverBase = apiBase.replace(/\/api\/?$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${serverBase}${cleanPath}`;
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleOpenClaimModal = () => {
    if (isOwner) return;
    setClaimError(null);
    setClaimResult(null);
    if (laporan) {
      if (laporan.jenis_laporan === 'hilang') {
        setClaimMessage(`Halo, saya memiliki informasi terkait barang "${laporan.nama_barang}" yang dilaporkan hilang.`);
      } else {
        setClaimMessage(`Halo, saya ingin mengklaim barang "${laporan.nama_barang}" ini karena sesuai dengan barang milik saya.`);
      }
    }
    setIsClaimModalOpen(true);
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimMessage.trim()) {
      setClaimError('Pesan atau keterangan wajib diisi.');
      return;
    }

    setIsSubmittingClaim(true);
    setClaimError(null);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiBase}/laporan/${id}/contact`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pesan: claimMessage.trim(),
          pengirim_nama: claimName.trim() || undefined,
          pengirim_kontak: claimContact.trim() || undefined,
        }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(json?.message || 'Gagal mengirim pesan klaim.');
      }

      const isFoundInfo = laporan?.jenis_laporan === 'hilang';
      const returnedTicket = isFoundInfo
        ? null
        : json.data?.ticket_number || json.data?.nomor_tiket || `TKT-${Date.now()}-${id}`;

      setClaimResult(
        json.data
          ? {
              ...json.data,
              ticket_number: isFoundInfo ? null : json.data.ticket_number || json.data.nomor_tiket || returnedTicket,
            }
          : {
              interaction_type: isFoundInfo ? 'info_temuan' : 'klaim',
              ticket_number: returnedTicket,
              pesan_klaim: claimMessage,
              instruksi: isFoundInfo
                ? 'Informasi temuan Anda telah dicatat di sistem admin. Jika barang sudah diamankan, silakan titipkan ke Ruang Guru / Pos Satpam SMK Tri Ratna.'
                : 'Permintaan Anda telah dicatat di sistem admin. Silakan hubungi bagian Tata Usaha / Kesiswaan sekolah.',
            }
      );
    } catch (err: unknown) {
      setClaimError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim klaim.');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  const imageUrl = laporan ? getImageUrl(laporan.foto_barang) : null;
  const isOwner = Boolean(currentUserId && laporan && Number(currentUserId) === Number(laporan.id_user));
  const isLostReport = laporan?.jenis_laporan === 'hilang';

  return (
    <div className="min-h-screen bg-gray-50/60 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Kembali ke Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 active:scale-[0.98] transition-all cursor-pointer shadow-2xs"
          >
            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            <span>{isCopied ? 'Tautan Disalin! ✓' : 'Bagikan'}</span>
          </button>
        </div>

        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-5">
                <div className="w-full aspect-[4/3] bg-gray-200 rounded-2xl" />
              </div>
              <div className="md:col-span-7 space-y-4">
                <div className="h-4 bg-gray-200 rounded w-1/4" />
                <div className="h-8 bg-gray-200 rounded w-3/4" />
                <div className="h-5 bg-gray-200 rounded w-1/2" />
                <div className="pt-6 border-t border-gray-100 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-5/6" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            </div>
          </div>
        )}

        {!isLoading && isError && (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 sm:p-14 text-center max-w-xl mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Laporan Tidak Ditemukan</h1>
            <p className="text-sm text-gray-500 mb-6">
              {errorMessage || 'Laporan barang yang Anda tuju mungkin sudah dihapus atau tidak tersedia.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={fetchDetail}
                className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Coba Lagi
              </button>
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Ke Dashboard
              </Link>
            </div>
          </div>
        )}

        {!isLoading && !isError && laporan && (
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
            <div className="p-6 sm:p-10">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
                <div className="md:col-span-5 flex flex-col gap-4">
                  <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 border border-gray-100">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={laporan.nama_barang}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                          const fallback = e.currentTarget.parentElement?.querySelector('.image-fallback');
                          if (fallback) (fallback as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}

                    <div
                      className={`image-fallback w-full h-full ${imageUrl ? 'hidden' : 'flex'
                        } flex-col items-center justify-center bg-gray-50 text-gray-400 p-6 text-center`}
                    >
                      <svg className="w-12 h-12 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span className="text-sm font-medium text-gray-500">Tidak ada foto barang</span>
                      <span className="text-xs text-gray-400 mt-1">Pelapor tidak mengunggah foto untuk laporan ini</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100/80 text-xs text-blue-900 leading-relaxed space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Prosedur Pengambilan Barang</span>
                    </p>
                    <p className="text-blue-800">
                      Seluruh proses serah-terima dan klaim diverifikasi langsung di Ruang Guru SMK Tri Ratna demi keamanan.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-7 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <span className="text-xs font-bold tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md uppercase">
                        {laporan.kategori || 'Lain-lain'}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {isOwner && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                            Laporan Anda
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${laporan.jenis_laporan === 'ditemukan'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-rose-100 text-rose-700'
                            }`}
                        >
                          {laporan.jenis_laporan === 'ditemukan' ? 'Laporan: Ditemukan' : 'Laporan: Hilang'}
                        </span>
                        <StatusBadge status={laporan.status_barang} />
                      </div>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-snug tracking-tight mb-4">
                      {laporan.nama_barang}
                    </h1>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 py-4 border-y border-gray-100 text-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 font-medium">Lokasi Kejadian</p>
                          <p className="font-semibold text-gray-800">{laporan.lokasi_kejadian || '-'}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 font-medium">Tanggal Kejadian</p>
                          <p className="font-semibold text-gray-800">{formatDate(laporan.tanggal_kejadian)}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 font-medium">Tipe Laporan</p>
                          <p className="font-semibold text-gray-800 capitalize">
                            {laporan.jenis_laporan === 'hilang' ? 'Barang Hilang' : 'Barang Ditemukan'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 font-medium">Dilaporkan Oleh</p>
                          <p className="font-semibold text-gray-800">{laporan.nama_pelapor || 'Warga Sekolah'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <h2 className="text-sm font-bold text-gray-900 mb-2">Deskripsi &amp; Ciri Khusus</h2>
                      <div className="p-4 rounded-2xl bg-gray-50/70 border border-gray-100 text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                        {laporan.deskripsi || 'Tidak ada deskripsi rinci yang disertakan.'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-gray-100 space-y-3">
                    {isOwner ? (
                      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-amber-900 space-y-0.5">
                          <p className="font-bold">Laporan Ini Dibuat Oleh Anda</p>
                          <p className="text-amber-800/90">
                            Anda tidak dapat mengklaim atau mengirim info temuan pada laporan sendiri.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href="/laporan-saya"
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-xs text-center"
                          >
                            Kelola di Laporan Saya
                          </Link>
                          <Link
                            href="/dashboard"
                            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs transition-all text-center"
                          >
                            Kembali
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <button
                          type="button"
                          onClick={handleOpenClaimModal}
                          className="flex-1 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-all duration-150 shadow-sm shadow-blue-500/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                          </svg>
                          <span>
                            {isLostReport
                              ? 'Beri Informasi Temuan'
                              : 'Klaim Barang Ini'}
                          </span>
                        </button>

                        <Link
                          href="/dashboard"
                          className="px-6 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-sm transition-all text-center"
                        >
                          Kembali
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {isClaimModalOpen && !isOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {isLostReport
                    ? 'Beri Informasi Temuan'
                    : 'Klaim Kepemilikan Barang'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Laporan: <span className="font-semibold text-gray-800">{laporan?.nama_barang}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsClaimModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {claimError && (
              <div className="my-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {claimError}
              </div>
            )}

            {claimResult ? (
              claimResult.interaction_type === 'info_temuan' || isLostReport || !claimResult.ticket_number ? (
                <div className="py-6 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-gray-900">Informasi Temuan Terkirim</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Terima kasih telah membantu! Informasi Anda telah dicatat dan diteruskan ke admin serta pembuat laporan.
                    </p>
                  </div>

                  <div className="text-left text-xs text-gray-600 bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-1.5">
                    <p className="font-semibold text-blue-900">Langkah Selanjutnya:</p>
                    <p>1. Jika barang fisiknya sudah Anda amankan, silakan titipkan ke Ruang Guru / Pos Satpam SMK Tri Ratna.</p>
                    <p>2. Sebutkan nama barang yang ditemukan agar petugas piket dapat menghubungkan dengan pemiliknya.</p>
                    <p>3. Admin atau pelapor akan menindaklanjuti melalui kontak yang Anda cantumkan.</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsClaimModalOpen(false)}
                    className="w-full mt-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Selesai
                  </button>
                </div>
              ) : (
                <div className="py-6 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto">
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-gray-900">Tiket Klaim Berhasil Dibuat</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Silakan simpan nomor tiket ini untuk verifikasi langsung di sekolah.
                    </p>
                  </div>

                  <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl inline-flex flex-col items-center gap-1.5 max-w-full">
                    <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider">
                      Nomor Tiket Pengambilan
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-blue-700 text-base sm:text-lg select-all">
                        {claimResult.ticket_number}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined' && claimResult.ticket_number) {
                            navigator.clipboard.writeText(claimResult.ticket_number);
                            setIsTicketCopied(true);
                            setTimeout(() => setIsTicketCopied(false), 2000);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors shadow-xs cursor-pointer"
                        title="Salin nomor tiket"
                      >
                        {isTicketCopied ? 'Tersalin!' : 'Salin'}
                      </button>
                    </div>
                  </div>

                  <div className="text-left text-xs text-gray-600 bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-1.5">
                    <p className="font-semibold text-blue-900">Langkah Selanjutnya:</p>
                    <p>1. Datangi Ruang Guru / Tata Usaha SMK Tri Ratna.</p>
                    <p>2. Tunjukkan nomor tiket di atas kepada petugas piket.</p>
                    <p>3. Cocokkan ciri barang untuk verifikasi serah terima.</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsClaimModalOpen(false)}
                    className="w-full mt-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Selesai
                  </button>
                </div>
              )
            ) : (
              <form onSubmit={handleSubmitClaim} className="space-y-4 py-4">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Nama <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Kontak / Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={claimContact}
                    onChange={(e) => setClaimContact(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    {isLostReport
                      ? 'Informasi Lokasi / Kondisi Temuan'
                      : 'Keterangan / Bukti Ciri Khusus'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={claimMessage}
                    onChange={(e) => setClaimMessage(e.target.value)}
                    placeholder={
                      isLostReport
                        ? 'Jelaskan di mana dan kapan Anda melihat/menemukan barang ini, kondisinya, atau apakah sudah dititipkan di Ruang Guru / Pos Satpam.'
                        : 'Jelaskan ciri khusus barang (seperti warna detail, nomor seri, isi, stiker) untuk membuktikan kepemilikan.'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-y"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsClaimModalOpen(false)}
                    disabled={isSubmittingClaim}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmittingClaim}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingClaim && (
                      <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    )}
                    <span>
                      {isLostReport
                        ? 'Kirim Informasi Temuan'
                        : 'Kirim Permintaan Klaim'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <footer className="border-t border-gray-100 bg-white py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© 2026 Lost &amp; Found SMK Tri Ratna. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}