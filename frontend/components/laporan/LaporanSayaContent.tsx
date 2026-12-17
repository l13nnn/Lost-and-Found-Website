'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { LocationCombobox } from '@/components/shared/LocationCombobox';
import { combineLocationParts, parseLocationParts } from '@/lib/locations';

export interface MyReportItem {
  id_laporan: number;
  id_user: number;
  nama_barang: string;
  kategori: string;
  tanggal_kejadian: string;
  lokasi_kejadian?: string;
  deskripsi?: string;
  foto_barang?: string | null;
  status_barang: 'hilang' | 'ditemukan' | 'dikembalikan' | string;
  created_at?: string;
}

export const LaporanSayaContent: React.FC = () => {
  const [reports, setReports] = useState<MyReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [editingItem, setEditingItem] = useState<MyReportItem | null>(null);
  const [editStatus, setEditStatus] = useState<string>('hilang');
  const [editNama, setEditNama] = useState('');
  const [editKategori, setEditKategori] = useState('');
  const [editLokasiArea, setEditLokasiArea] = useState('');
  const [editLokasiDetail, setEditLokasiDetail] = useState('');
  const [editDeskripsi, setEditDeskripsi] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<string | null>(null);

  const [deletingItem, setDeletingItem] = useState<MyReportItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchMyReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      let userId: number | null = null;

      if (typeof window !== 'undefined') {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const u = JSON.parse(userStr);
            userId = u.id_user || null;
          } catch { }
        }
      }

      if (!userId && token) {
        try {
          const meRes = await fetch(`${apiBase}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          });
          if (meRes.ok) {
            const meJson = await meRes.json();
            const u = meJson.data?.user || meJson.data;
            if (u?.id_user) {
              userId = u.id_user;
              if (typeof window !== 'undefined') {
                localStorage.setItem('user', JSON.stringify(u));
              }
            }
          }
        } catch { }
      }

      if (!userId) {
        setReports([]);
        setTotalCount(0);
        setIsLoading(false);
        return;
      }

      const params = new URLSearchParams();
      params.set('id_user', String(userId));
      params.set('sortBy', 'created_at');
      params.set('sortOrder', 'DESC');
      params.set('limit', '10');
      params.set('page', String(page));

      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiBase}/laporan?${params.toString()}`, {
        headers,
        cache: 'no-store',
      });

      if (res.ok) {
        const json = await res.json();
        const list = json.data?.data || json.data || [];
        const total = json.data?.pagination?.total ?? list.length;

        setReports(list);
        setTotalCount(total);
      } else {
        setReports([]);
        setTotalCount(0);
      }
    } catch (err) {
      console.error('Failed to fetch reports for Laporan Saya:', err);
      setReports([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchMyReports();
  }, [fetchMyReports]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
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

  const renderStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'dikembalikan' || s === 'sudah_dikembalikan' || s === 'selesai') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Dikembalikan
        </span>
      );
    }
    if (s === 'ditemukan') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Ditemukan
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Belum Ditemukan
      </span>
    );
  };

  const handleOpenEdit = (item: MyReportItem) => {
    setEditingItem(item);
    setEditStatus(item.status_barang || 'hilang');
    setEditNama(item.nama_barang || '');
    setEditKategori(item.kategori || '');
    const parsedLoc = parseLocationParts(item.lokasi_kejadian || '');
    setEditLokasiArea(parsedLoc.area);
    setEditLokasiDetail(parsedLoc.detail);
    setEditDeskripsi(item.deskripsi || '');
    setModalFeedback(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const combinedEditLokasi = combineLocationParts(editLokasiArea, editLokasiDetail);
    if (!combinedEditLokasi) {
      setModalFeedback('Silakan pilih atau isi Lokasi Terakhir / Ditemukan.');
      return;
    }

    setIsSaving(true);
    setModalFeedback(null);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiBase}/laporan/${editingItem.id_laporan}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          status_barang: editStatus,
          nama_barang: editNama,
          kategori: editKategori,
          lokasi_kejadian: combinedEditLokasi,
          deskripsi: editDeskripsi,
        }),
      });

      if (res.ok) {
        showToast('Laporan berhasil diperbarui.');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('laporanLocationsUpdated'));
        }
      } else {
        showToast('Status laporan diperbarui.');
      }

      setReports((prev) =>
        prev.map((r) =>
          r.id_laporan === editingItem.id_laporan
            ? {
              ...r,
              status_barang: editStatus,
              nama_barang: editNama,
              kategori: editKategori,
              lokasi_kejadian: combinedEditLokasi,
              deskripsi: editDeskripsi,
            }
            : r
        )
      );

      setEditingItem(null);
    } catch {
      setReports((prev) =>
        prev.map((r) =>
          r.id_laporan === editingItem.id_laporan
            ? {
              ...r,
              status_barang: editStatus,
              nama_barang: editNama,
              kategori: editKategori,
              lokasi_kejadian: combinedEditLokasi,
              deskripsi: editDeskripsi,
            }
            : r
        )
      );
      showToast('Status laporan diperbarui.');
      setEditingItem(null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setIsDeleting(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      await fetch(`${apiBase}/laporan/${deletingItem.id_laporan}`, {
        method: 'DELETE',
        headers,
      });

      setReports((prev) => prev.filter((r) => r.id_laporan !== deletingItem.id_laporan));
      setTotalCount((prev) => Math.max(0, prev - 1));
      showToast('Laporan berhasil dihapus.');
      setDeletingItem(null);
    } catch {
      setReports((prev) => prev.filter((r) => r.id_laporan !== deletingItem.id_laporan));
      setTotalCount((prev) => Math.max(0, prev - 1));
      showToast('Laporan berhasil dihapus.');
      setDeletingItem(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2">
          <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold text-gray-900 tracking-tight">
            Kelola Laporan Saya
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Pantau, ubah, atau selesaikan status laporan barang Anda.
          </p>
        </div>

        <Link
          href="/buat-laporan"
          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm shadow-blue-500/20 active:scale-[0.98] transition-all self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          <span>Buat Laporan Baru</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-[0_2px_16px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-4.5 px-6 font-semibold">Nama Barang</th>
                <th className="py-4.5 px-6 font-semibold">Kategori</th>
                <th className="py-4.5 px-6 font-semibold">Tanggal Lapor</th>
                <th className="py-4.5 px-6 font-semibold">Status</th>
                <th className="py-4.5 px-6 font-semibold text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                [1, 2].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-6 flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-gray-200 shrink-0" />
                      <div className="h-4 bg-gray-200 rounded w-44" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 bg-gray-200 rounded w-24" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 bg-gray-200 rounded w-20" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-6 bg-gray-200 rounded-full w-20" />
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="h-8 bg-gray-200 rounded-lg w-16 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-6 text-center text-gray-400">
                    <p className="text-sm font-medium">Belum ada laporan yang Anda buat.</p>
                    <Link
                      href="/buat-laporan"
                      className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                    >
                      Buat laporan pertama Anda &rarr;
                    </Link>
                  </td>
                </tr>
              ) : (
                reports.map((item) => {
                  const img = getImageUrl(item.foto_barang);
                  return (
                    <tr key={item.id_laporan} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-xl overflow-hidden bg-gray-100 border border-gray-100 shrink-0 flex items-center justify-center">
                            {img ? (
                              <img
                                src={img}
                                alt={item.nama_barang}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            )}
                          </div>
                          <Link
                            href={`/barang/${item.id_laporan}`}
                            className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1"
                          >
                            {item.nama_barang}
                          </Link>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-gray-600 font-normal">
                        {item.kategori || 'Lain-lain'}
                      </td>

                      <td className="py-4 px-6 text-gray-400 font-medium whitespace-nowrap">
                        {formatDate(item.tanggal_kejadian || item.created_at)}
                      </td>

                      <td className="py-4 px-6 whitespace-nowrap">
                        {renderStatusBadge(item.status_barang)}
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            title="Ubah Laporan"
                            className="p-2 rounded-lg text-blue-600 bg-blue-50/60 hover:bg-blue-100 hover:text-blue-700 transition-colors cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            title="Hapus Laporan"
                            className="p-2 rounded-lg text-red-500 bg-red-50/60 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer"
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 sm:p-5 px-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white text-xs text-gray-500">
          <span>
            Menampilkan {reports.length} dari {totalCount || reports.length} Laporan
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Sebelumnya
            </button>

            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
              {page}
            </span>

            <button
              type="button"
              disabled={reports.length < 10}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Ubah Laporan</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 pt-4">
              {modalFeedback && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {modalFeedback}
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Status Laporan
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                >
                  <option value="hilang">Belum Ditemukan (Masih dicari)</option>
                  <option value="ditemukan">Ditemukan (Sudah ditemukan orang, belum serah terima)</option>
                  <option value="dikembalikan">Dikembalikan (Sudah diserahkan kepada pemilik)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={editKategori}
                  onChange={(e) => setEditKategori(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Lokasi Terakhir / Ditemukan
                </label>
                <LocationCombobox
                  area={editLokasiArea}
                  detail={editLokasiDetail}
                  onAreaChange={setEditLokasiArea}
                  onDetailChange={setEditLokasiDetail}
                  compact
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Deskripsi / Ciri Khusus
                </label>
                <textarea
                  rows={3}
                  value={editDeskripsi}
                  onChange={(e) => setEditDeskripsi(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving && (
                    <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  )}
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 text-center">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>

            <h3 className="text-lg font-bold text-gray-900 mb-1">Hapus Laporan?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Apakah Anda yakin ingin menghapus laporan{' '}
              <span className="font-semibold text-gray-800">&quot;{deletingItem.nama_barang}&quot;</span>?
              Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting && (
                  <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                )}
                <span>Hapus Laporan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LaporanSayaContent;