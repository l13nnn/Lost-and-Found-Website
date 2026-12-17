'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LocationCombobox } from '@/components/shared/LocationCombobox';
import { combineLocationParts } from '@/lib/locations';

export interface FormValues {
  jenis_laporan: 'hilang' | 'ditemukan';
  status_barang?: 'hilang' | 'ditemukan' | 'dikembalikan';
  nama_barang: string;
  kategori: string;
  lokasi_kejadian: string;
  tanggal_kejadian: string;
  deskripsi: string;
}

const KATEGORI_OPTIONS = [
  'Elektronik & Gadget',
  'Dompet & Tas',
  'Kunci & Aksesoris',
  'Dokumen & Kartu',
  'Pakaian & Sepatu',
  'Alat Tulis & Buku',
  'Lainnya',
];

const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const BuatLaporanForm: React.FC = () => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [jenisLaporan, setJenisLaporan] = useState<'hilang' | 'ditemukan'>('hilang');
  const [statusBarang, setStatusBarang] = useState<'hilang' | 'ditemukan' | 'dikembalikan'>('hilang');
  const [namaBarang, setNamaBarang] = useState('');
  const [kategori, setKategori] = useState('Elektronik & Gadget');
  const [lokasiArea, setLokasiArea] = useState('');
  const [lokasiDetail, setLokasiDetail] = useState('');
  const [tanggalKejadian, setTanggalKejadian] = useState(getTodayDateString);

  const handleSelectJenis = (type: 'hilang' | 'ditemukan') => {
    setJenisLaporan(type);
    if (type === 'hilang') {
      if (statusBarang !== 'dikembalikan') {
        setStatusBarang('hilang');
      }
    } else {
      if (statusBarang === 'hilang') {
        setStatusBarang('ditemukan');
      }
    }
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return 'Pilih Tanggal';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const [deskripsi, setDeskripsi] = useState('');
  const [fotoBarang, setFotoBarang] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Hanya file foto/gambar yang diperbolehkan (PNG, JPG, JPEG).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Ukuran file maksimal adalah 10MB.');
      return;
    }

    setErrorMessage(null);
    setFotoBarang(file);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleRemovePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFotoBarang(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!namaBarang.trim()) {
      setErrorMessage('Silakan isi Nama Barang.');
      return;
    }
    if (!kategori) {
      setErrorMessage('Silakan pilih Kategori barang.');
      return;
    }
    const combinedLocation = combineLocationParts(lokasiArea, lokasiDetail);
    if (!combinedLocation) {
      setErrorMessage('Silakan pilih atau isi Lokasi Terakhir / Ditemukan.');
      return;
    }
    if (!tanggalKejadian) {
      setErrorMessage('Silakan tentukan Tanggal kejadian.');
      return;
    }
    if (!deskripsi.trim()) {
      setErrorMessage('Silakan tuliskan Deskripsi / Ciri-ciri Khusus barang.');
      return;
    }

    setIsSubmitting(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      const formData = new FormData();
      formData.append('jenis_laporan', jenisLaporan);
      formData.append('status_barang', statusBarang);
      formData.append('nama_barang', namaBarang.trim());
      formData.append('kategori', kategori);
      formData.append('lokasi_kejadian', combinedLocation);
      formData.append('tanggal_kejadian', tanggalKejadian);
      formData.append('deskripsi', deskripsi.trim());

      if (fotoBarang) {
        formData.append('foto_barang', fotoBarang);
      }

      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${apiBase}/laporan`, {
        method: 'POST',
        headers,
        body: formData,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Anda harus login terlebih dahulu untuk membuat laporan.');
        }
        throw new Error(result?.message || 'Gagal menyimpan laporan ke server.');
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('laporanLocationsUpdated'));
      }
      setSuccessMessage('Laporan berhasil dikirim! Mengalihkan ke dashboard...');
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim laporan.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard');
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-10 md:p-12 shadow-[0_2px_20px_rgba(0,0,0,0.03)] border border-gray-100 max-w-[760px] w-full mx-auto">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-[28px] font-bold text-gray-900 tracking-tight">
          Buat Laporan Barang
        </h1>
        <p className="text-gray-500 text-sm sm:text-[15px] mt-1.5 leading-relaxed">
          Bantu kembalikan barang dengan menulis informasi yang sejelas-jelasnya.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 shrink-0 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-5">
          <div>
            <label className="text-sm font-bold text-gray-800 block mb-0.5">
              Jenis Laporan <span className="text-red-500">*</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSelectJenis('hilang')}
                className={`relative flex items-center gap-3.5 p-4 rounded-2xl cursor-pointer text-left transition-all ${
                  jenisLaporan === 'hilang'
                    ? 'border-2 border-blue-600 bg-blue-50/20 shadow-xs'
                    : 'border border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    jenisLaporan === 'hilang'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h4
                    className={`text-sm sm:text-[15px] font-bold ${
                      jenisLaporan === 'hilang' ? 'text-blue-600' : 'text-gray-900'
                    }`}
                  >
                    Hilang
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Pengguna kehilangan barang.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectJenis('ditemukan')}
                className={`relative flex items-center gap-3.5 p-4 rounded-2xl cursor-pointer text-left transition-all ${
                  jenisLaporan === 'ditemukan'
                    ? 'border-2 border-blue-600 bg-blue-50/20 shadow-xs'
                    : 'border border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    jenisLaporan === 'ditemukan'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <div>
                  <h4
                    className={`text-sm sm:text-[15px] font-bold ${
                      jenisLaporan === 'ditemukan' ? 'text-blue-600' : 'text-gray-900'
                    }`}
                  >
                    Ditemukan
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Pengguna menemukan barang.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-0.5">
              Status Barang <span className="text-red-500">*</span>
            </label>

            <div className="rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100 overflow-hidden shadow-xs">
              {jenisLaporan === 'hilang' && (
                <div
                  onClick={() => setStatusBarang('hilang')}
                  className={`flex items-start gap-3.5 p-4 cursor-pointer transition-colors ${
                    statusBarang === 'hilang'
                      ? 'bg-blue-50/30'
                      : 'hover:bg-gray-50/60'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                        statusBarang === 'hilang' ? 'border-blue-600' : 'border-gray-300'
                      }`}
                    >
                      {statusBarang === 'hilang' && (
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5
                      className={`text-sm font-bold leading-tight ${
                        statusBarang === 'hilang' ? 'text-blue-600' : 'text-gray-900'
                      }`}
                    >
                      Belum ditemukan
                    </h5>
                    <p className="text-xs text-gray-500 mt-1">
                      Barang yang dilaporkan hilang masih dicari.
                    </p>
                  </div>
                </div>
              )}

              <div
                onClick={() => setStatusBarang('ditemukan')}
                className={`flex items-start gap-3.5 p-4 cursor-pointer transition-colors ${
                  statusBarang === 'ditemukan'
                    ? 'bg-blue-50/30'
                    : 'hover:bg-gray-50/60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      statusBarang === 'ditemukan' ? 'border-blue-600' : 'border-gray-300'
                    }`}
                  >
                    {statusBarang === 'ditemukan' && (
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    )}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h5
                    className={`text-sm font-bold leading-tight ${
                      statusBarang === 'ditemukan' ? 'text-blue-600' : 'text-gray-900'
                    }`}
                  >
                    Ditemukan
                  </h5>
                  <p className="text-xs text-gray-500 mt-1">
                    {jenisLaporan === 'hilang'
                      ? 'Barang yang hilang sudah ditemukan, tetapi belum dikembalikan kepada pemilik.'
                      : 'Barang sudah diamankan dan menunggu serah terima kepada pemilik.'}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setStatusBarang('dikembalikan')}
                className={`flex items-start gap-3.5 p-4 cursor-pointer transition-colors ${
                  statusBarang === 'dikembalikan'
                    ? 'bg-blue-50/30'
                    : 'hover:bg-gray-50/60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      statusBarang === 'dikembalikan' ? 'border-blue-600' : 'border-gray-300'
                    }`}
                  >
                    {statusBarang === 'dikembalikan' && (
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    )}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h5
                    className={`text-sm font-bold leading-tight ${
                      statusBarang === 'dikembalikan' ? 'text-blue-600' : 'text-gray-900'
                    }`}
                  >
                    Dikembalikan
                  </h5>
                  <p className="text-xs text-gray-500 mt-1">
                    Barang sudah diserahkan kembali kepada pemiliknya.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="text-sm font-semibold text-gray-800 mb-2 block">
              Nama Barang <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={namaBarang}
              onChange={(e) => setNamaBarang(e.target.value)}
              placeholder="Masukkan nama barang spesifik (Contoh: Dompet Coach Hitam)"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/40 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-800 mb-2 block">
              Kategori <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/40 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all appearance-none cursor-pointer pr-10"
              >
                {KATEGORI_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
          <div>
            <label className="text-sm font-semibold text-gray-800 mb-2 block">
              Lokasi Terakhir / Ditemukan <span className="text-red-500">*</span>
            </label>
            <LocationCombobox
              area={lokasiArea}
              detail={lokasiDetail}
              onAreaChange={setLokasiArea}
              onDetailChange={setLokasiDetail}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-800 mb-2 block">
              Tanggal <span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => {
                const input = dateInputRef.current;
                if (input) {
                  if (typeof (input as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') {
                    try {
                      input.showPicker();
                    } catch {
                      input.focus();
                    }
                  } else {
                    input.focus();
                  }
                }
              }}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/40 text-sm text-gray-900 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-600 focus-within:bg-white transition-all cursor-pointer flex items-center justify-between relative"
            >
              <span className={tanggalKejadian ? 'text-gray-900 font-medium' : 'text-gray-400'}>
                {formatDisplayDate(tanggalKejadian)}
              </span>
              <input
                ref={dateInputRef}
                type="date"
                value={tanggalKejadian}
                onChange={(e) => setTanggalKejadian(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <svg className="w-4 h-4 text-gray-500 shrink-0 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          </div>
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-800 mb-2 block">
            Foto Barang <span className="text-red-500">*</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileChange(e.target.files[0]);
              }
            }}
          />

          {!previewUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center cursor-pointer transition-all group ${
                isDragging
                  ? 'border-blue-500 bg-blue-100/30'
                  : 'border-blue-200/90 bg-blue-50/20 hover:bg-blue-50/40 hover:border-blue-300'
              }`}
            >
              <div className="w-10 h-10 text-blue-600 mb-2 group-hover:scale-105 transition-transform flex items-center justify-center">
                <svg
                  className="w-9 h-9"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>

              <span className="text-sm font-bold text-gray-800">
                Klik untuk upload atau drag-and-drop foto
              </span>
              <span className="text-xs text-gray-400 mt-1">
                PNG, JPG up to 10MB (Disarankan foto beresolusi baik)
              </span>
            </div>
          ) : (
            <div className="relative border-2 border-blue-200 bg-blue-50/10 rounded-2xl p-4 flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {fotoBarang?.name}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {(fotoBarang ? fotoBarang.size / 1024 / 1024 : 0).toFixed(2)} MB
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                >
                  Ganti Foto
                </button>
              </div>
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                title="Hapus Foto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-800 mb-2 block">
            Deskripsi / Ciri-ciri Khusus <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={4}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Tuliskan ciri khas barang seperti warna, merk, stiker tempelan, cacat fisik, isi dompet, atau nomor seri jika ada."
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/40 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all min-h-[110px] resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-500/20 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting && (
              <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            <span>Kirim Laporan</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default BuatLaporanForm;