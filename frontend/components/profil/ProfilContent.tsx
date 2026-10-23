'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface UserProfile {
  id_user: number;
  nama_lengkap: string;
  email: string;
  nama_role?: string;
  created_at?: string;
  avatarUrl?: string;
  foto_profil?: string;
  nomor_telepon?: string;
  kelas_jurusan?: string;
}

export const ProfilContent: React.FC = () => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'profil' | 'keamanan' | 'aktivitas'>('profil');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [nomorTelepon, setNomorTelepon] = useState('');
  const [kelasJurusan, setKelasJurusan] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string>('');

  const [isSaving, setIsSaving] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  const [reportCount, setReportCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        let currentUser: UserProfile = {
          id_user: 123,
          nama_lengkap: 'User 123',
          email: 'user@example.com',
          nama_role: 'USER MEMBER',
          created_at: '2024-09-24',
          avatarUrl: '',
          nomor_telepon: '081234567890',
          kelas_jurusan: 'XII RPL 1',
        };

        const cached = localStorage.getItem('user');
        let parsedCached: Partial<UserProfile> = {};
        if (cached) {
          try {
            parsedCached = JSON.parse(cached);
            currentUser = { ...currentUser, ...parsedCached };
          } catch { }
        }

        const userEmail = parsedCached.email || currentUser.email;
        const persistentAvatar = typeof window !== 'undefined' && userEmail
          ? (localStorage.getItem(`user_avatar_${userEmail}`) || (currentUser.id_user ? localStorage.getItem(`user_avatar_${currentUser.id_user}`) : null))
          : null;

        if (persistentAvatar && !currentUser.avatarUrl) {
          currentUser.avatarUrl = persistentAvatar;
        }

        if (token) {
          const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
          const res = await fetch(`${apiBase}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          }).catch(() => null);

          if (res && res.ok) {
            const json = await res.json();
            const fetched = json.data?.user || json.data || json.user;
            if (fetched) {
              const fetchedEmail = fetched.email || userEmail;
              const savedAvatar = typeof window !== 'undefined'
                ? (fetched.foto_profil || fetched.avatarUrl || parsedCached.avatarUrl || localStorage.getItem(`user_avatar_${fetchedEmail}`) || persistentAvatar || '')
                : '';

              currentUser = {
                ...currentUser,
                ...fetched,
                avatarUrl: savedAvatar,
                foto_profil: savedAvatar,
                nomor_telepon: parsedCached.nomor_telepon || currentUser.nomor_telepon || '',
                kelas_jurusan: parsedCached.kelas_jurusan || currentUser.kelas_jurusan || '',
              };
              localStorage.setItem('user', JSON.stringify(currentUser));
              if (savedAvatar && fetchedEmail) {
                localStorage.setItem(`user_avatar_${fetchedEmail}`, savedAvatar);
              }
            }
          }
        }

        const effectiveAvatar = currentUser.foto_profil || currentUser.avatarUrl || persistentAvatar || '';

        if (isMounted) {
          setUser(currentUser);
          setNamaLengkap(currentUser.nama_lengkap || 'Irene Djaya');
          setEmail(currentUser.email || 'irenedjaya288@gmail.com');
          setNomorTelepon(currentUser.nomor_telepon || '085772320060');
          setKelasJurusan(currentUser.kelas_jurusan || 'XII RPL 1');
          setAvatarPreview(effectiveAvatar);
          if (effectiveAvatar) {
            window.dispatchEvent(new CustomEvent('userProfileUpdated', {
              detail: { ...currentUser, avatarUrl: effectiveAvatar }
            }));
          }
        }

        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const resReports = await fetch(`${apiBase}/laporan?id_user=${currentUser.id_user}`, {
          cache: 'no-store',
        }).catch(() => null);

        if (resReports && resReports.ok) {
          const json = await resReports.json();
          const list = json.data?.data || json.data || [];
          if (isMounted) {
            setReportCount(list.length);
            const resolved = list.filter((r: { status_barang?: string }) => r.status_barang === 'dikembalikan').length;
            setResolvedCount(resolved);
          }
        } else if (isMounted) {
          setReportCount(2);
          setResolvedCount(1);
        }
      } catch (err) {
        console.warn('Failed to load profile:', err);
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleFieldChange = (field: string, value: string) => {
    setIsChanged(true);
    if (field === 'nama') setNamaLengkap(value);
    if (field === 'email') setEmail(value);
    if (field === 'telepon') setNomorTelepon(value);
    if (field === 'kelas') setKelasJurusan(value);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Ukuran foto maksimal 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const base64Url = loadEvent.target?.result as string;
        if (base64Url) {
          setAvatarPreview(base64Url);
          setIsChanged(true);
          if (typeof window !== 'undefined' && (email || user?.email)) {
            const targetEmail = email || user?.email;
            if (targetEmail) {
              localStorage.setItem(`user_avatar_${targetEmail}`, base64Url);
            }
          }
          showToast('Foto profil dipilih. Jangan lupa klik "Simpan Perubahan Profil"!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!namaLengkap.trim()) {
      showToast('Nama lengkap tidak boleh kosong.');
      return;
    }

    setIsSaving(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        await fetch(`${apiBase}/auth/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            nama_lengkap: namaLengkap.trim(),
            email: email.trim(),
            foto_profil: avatarPreview,
          }),
        }).catch((err) => console.warn('Backend update error:', err));
      }

      const updated = {
        ...user!,
        nama_lengkap: namaLengkap.trim(),
        email: email.trim(),
        nomor_telepon: nomorTelepon.trim(),
        kelas_jurusan: kelasJurusan.trim(),
        avatarUrl: avatarPreview,
        foto_profil: avatarPreview,
      };
      setUser(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(updated));
        if (updated.email) {
          localStorage.setItem(`user_avatar_${updated.email}`, avatarPreview);
        }
        if (updated.id_user) {
          localStorage.setItem(`user_avatar_${updated.id_user}`, avatarPreview);
        }
        window.dispatchEvent(new CustomEvent('userProfileUpdated', { detail: updated }));
        window.dispatchEvent(new Event('storage'));
      }
      setIsChanged(false);
      showToast('Profil & foto berhasil disimpan!');
    } catch (err) {
      console.error('Failed to save profile:', err);
      showToast('Gagal menyimpan profil.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForm = () => {
    if (!user) return;
    setNamaLengkap(user.nama_lengkap || '');
    setEmail(user.email || '');
    setNomorTelepon(user.nomor_telepon || '');
    setKelasJurusan(user.kelas_jurusan || '');
    setAvatarPreview(user.avatarUrl || user.foto_profil || '');
    setIsChanged(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 6) {
      setPasswordError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsSavingPassword(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${apiBase}/auth/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            password: newPassword,
          }),
        }).catch(() => null);

        if (res && !res.ok) {
          const json = await res.json().catch(() => null);
          setPasswordError(json?.message || 'Gagal mengubah kata sandi.');
          return;
        }
      }

      setPasswordSuccess('Kata sandi berhasil diperbarui!');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Kata sandi berhasil disimpan.');
      setTimeout(() => setPasswordSuccess(null), 3000);
    } catch {
      setPasswordError('Terjadi kesalahan saat menghubungi server.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      const currentEmail = email || user?.email;
      const currentAvatar = avatarPreview || user?.avatarUrl || user?.foto_profil;
      if (currentEmail && currentAvatar) {
        localStorage.setItem(`user_avatar_${currentEmail}`, currentAvatar);
      }
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    showToast('Berhasil keluar.');
    setTimeout(() => {
      router.push('/');
    }, 400);
  };

  const formatJoinDate = (dateStr?: string) => {
    if (!dateStr) return 'September 2026';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    } catch {
      return 'September 2026';
    }
  };

  const displayName = user?.nama_lengkap || 'User 123';
  const roleName = user?.nama_role === 'admin' ? 'Administrator' : 'Siswa';

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2">
          <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="pb-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Pengaturan Profil
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Kelola data diri, kontak narahubung, dan keamanan akun Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 relative">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
            </div>

            <div className="px-6 pb-6 text-center relative -mt-12">
              <div className="relative inline-block mx-auto">
                <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white p-1 border-2 border-white shadow-md mx-auto">
                  <img
                    src={avatarPreview || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'}
                    alt={displayName}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>

                <label
                  htmlFor="avatar-upload"
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105 active:scale-95"
                  title="Ganti Foto Profil"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                    />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <h2 className="mt-3 text-lg font-bold text-gray-900 leading-snug">
                {displayName}
              </h2>

              <div className="flex items-center justify-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  {roleName}
                </span>
              </div>

              <p className="text-xs text-gray-500 mt-2 truncate">{email || 'user@example.com'}</p>

              <div className="text-[11px] text-gray-400 mt-2 flex items-center justify-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Bergabung sejak {formatJoinDate(user?.created_at)}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-gray-100 text-center">
                <Link
                  href="/laporan-saya"
                  className="p-2.5 rounded-2xl bg-gray-50/80 hover:bg-blue-50/60 border border-gray-100 hover:border-blue-200 transition-all group"
                >
                  <span className="text-lg font-black text-gray-900 group-hover:text-blue-600 block">
                    {reportCount}
                  </span>
                  <span className="text-[11px] text-gray-500 font-medium">Laporan Saya</span>
                </Link>

                <div className="p-2.5 rounded-2xl bg-gray-50/80 border border-gray-100">
                  <span className="text-lg font-black text-emerald-600 block">
                    {resolvedCount}
                  </span>
                  <span className="text-[11px] text-gray-500 font-medium">Selesai</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200/80 p-2 shadow-xs space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('profil')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeTab === 'profil'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <div className="flex-1 text-left">
                <div className="font-bold">Informasi Pribadi</div>
                <div className={`text-[11px] font-normal ${activeTab === 'profil' ? 'text-blue-100' : 'text-gray-400'}`}>
                  Nama, kontak &amp; identitas
                </div>
              </div>
              <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('keamanan')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeTab === 'keamanan'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <div className="flex-1 text-left">
                <div className="font-bold">Keamanan &amp; Kata Sandi</div>
                <div className={`text-[11px] font-normal ${activeTab === 'keamanan' ? 'text-blue-100' : 'text-gray-400'}`}>
                  Perbarui kata sandi akun
                </div>
              </div>
              <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('aktivitas')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeTab === 'aktivitas'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div className="flex-1 text-left">
                <div className="font-bold">Aktivitas Laporan</div>
                <div className={`text-[11px] font-normal ${activeTab === 'aktivitas' ? 'text-blue-100' : 'text-gray-400'}`}>
                  Riwayat pelaporan barang
                </div>
              </div>
              <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>

            <div className="pt-2 mt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Keluar dari Akun</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">

          {activeTab === 'profil' && (
            <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-gray-100 gap-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 tracking-tight">
                    Informasi Data Diri
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Pastikan nama dan nomor kontak Anda valid agar mudah dihubungi saat ada penemuan barang.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Akun Terverifikasi
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                      Nama Lengkap <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        required
                        value={namaLengkap}
                        onChange={(e) => handleFieldChange('nama', e.target.value)}
                        placeholder="Contoh: Irene Tanuwidjaja"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all bg-white"
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Nama yang akan ditampilkan pada laporan Anda.
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                      Alamat Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        placeholder="email@sekolah.sch.id"
                        className="w-full pl-10 pr-20 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all bg-white"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        Akun Utama
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Digunakan untuk notifikasi verifikasi laporan.
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                      Nomor WhatsApp / Kontak
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                      </div>
                      <input
                        type="tel"
                        value={nomorTelepon}
                        onChange={(e) => handleFieldChange('telepon', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all bg-white font-mono"
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Digunakan oleh guru untuk notifikasi dan verifikasi tiket klaim barang.
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                      Kelas / Unit Organisasi
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        value={kelasJurusan}
                        onChange={(e) => handleFieldChange('kelas', e.target.value)}
                        placeholder="Contoh: XII Rekayasa Perangkat Lunak 1"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all bg-white"
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Memudahkan satpam atau guru mengenali pemilik barang.
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-gray-100">
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1.5 uppercase tracking-wider">
                      Instansi / Sekolah
                    </label>
                    <div className="px-4 py-2.5 rounded-xl bg-gray-50/80 border border-gray-200/70 text-sm font-medium text-gray-600 flex items-center justify-between">
                      <span>SMK Tri Ratna Jakarta</span>
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1.5 uppercase tracking-wider">
                      Peran Hak Akses
                    </label>
                    <div className="px-4 py-2.5 rounded-xl bg-gray-50/80 border border-gray-200/70 text-sm font-medium text-gray-600 flex items-center justify-between">
                      <span>{roleName}</span>
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        Sistem
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-gray-100">
                  <div className="text-xs text-gray-500 flex items-center gap-1.5">
                    {isChanged ? (
                      <span className="text-amber-600 font-semibold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                        Ada perubahan yang belum disimpan
                      </span>
                    ) : (
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Semua data profil sudah terbarui
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {isChanged && (
                      <button
                        type="button"
                        onClick={handleResetForm}
                        className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        Batal
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={isSaving || !isChanged}
                      className={`flex-1 sm:flex-initial px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm ${isChanged
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25 active:scale-95 cursor-pointer'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200/60'
                        }`}
                    >
                      {isSaving && (
                        <svg className="animate-spin w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      )}
                      <span>Simpan Perubahan Profil</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'keamanan' && (
            <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="pb-5 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 tracking-tight">
                  Keamanan &amp; Kata Sandi
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Gunakan kata sandi yang kuat dan ubah secara berkala untuk menjaga akun Anda tetap aman.
                </p>
              </div>

              {passwordError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <svg className="w-4 h-4 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <svg className="w-4 h-4 shrink-0 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showNewPass ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1.5 uppercase tracking-wider">
                    Ulangi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Masukkan kembali kata sandi baru"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showConfirmPass ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isSavingPassword}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer"
                  >
                    {isSavingPassword && (
                      <svg className="animate-spin w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    )}
                    <span>Perbarui Kata Sandi</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'aktivitas' && (
            <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="pb-5 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 tracking-tight">
                    Ringkasan Aktivitas
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Statistik pelaporan barang hilang dan penemuan yang Anda buat.
                  </p>
                </div>

                <Link
                  href="/laporan-saya"
                  className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <span>Buka Kelola Laporan</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50/40 border border-blue-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                      Total Laporan Dibuat
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-4 text-3xl font-black text-gray-900">
                    {reportCount}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Barang yang pernah Anda laporkan hilang atau temukan di sekolah.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/40 border border-emerald-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Selesai Dikembalikan
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-4 text-3xl font-black text-emerald-700">
                    {resolvedCount}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Laporan yang telah tuntas dan diserahkan ke pemilik sah.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-600">
                <span>Ingin menambahkan laporan barang hilang atau temuan baru?</span>
                <Link
                  href="/buat-laporan"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-center transition-colors self-start sm:self-auto"
                >
                  + Buat Laporan Baru
                </Link>
              </div>
            </div>
          )}

        </div>
      </div>

      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl border border-gray-100 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>

            <h3 className="text-base font-bold text-gray-900 mb-1">Keluar dari Akun?</h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Anda perlu masuk kembali untuk membuat laporan atau mengelola laporan barang Anda.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilContent;
