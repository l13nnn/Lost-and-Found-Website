'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cantik.felixt.my.id/api';

export default function RegisterPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' } | null>(null);

  const triggerToast = (title: string, message: string, type: 'success' | 'error') => {
    setToast({ title, message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const isValidEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) {
      setErrors((prev) => ({ ...prev, [id]: '' }));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nama lengkap wajib diisi.';
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      newErrors.email = 'Alamat email wajib diisi.';
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = 'Masukkan alamat email yang valid.';
    }

    if (!formData.password) {
      newErrors.password = 'Kata sandi wajib diisi.';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Kata sandi minimal 6 karakter.';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama_lengkap: formData.name.trim(),
          name: formData.name.trim(),
          email: trimmedEmail,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.message || 'Pendaftaran gagal. Silakan coba lagi.';
        if (errorMsg.toLowerCase().includes('email')) {
          setErrors((prev) => ({ ...prev, email: errorMsg }));
        }
        triggerToast('Registrasi Gagal', errorMsg, 'error');
        setIsLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        if (rememberMe) {
          localStorage.setItem('remember_device', 'true');
          localStorage.setItem('remembered_email', trimmedEmail);
        } else {
          localStorage.removeItem('remember_device');
          localStorage.removeItem('remembered_email');
        }
      }

      triggerToast('Registrasi Berhasil', 'Akun berhasil dibuat! Mengalihkan ke login...', 'success');

      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (err) {
      console.error('Register error:', err);
      triggerToast('Koneksi Gagal', 'Tidak dapat terhubung ke server backend.', 'error');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row font-inter bg-white overflow-x-hidden">
      {toast && (
        <div className="fixed top-5 right-5 z-50 max-w-sm w-full bg-white rounded-xl shadow-lg border border-slate-100 p-4 flex items-center space-x-3 transition-all duration-300">
          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${toast.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
            }`}>
            {toast.type === 'success' ? '✓' : '✕'}
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-sm text-slate-900">{toast.title}</h4>
            <p className="text-xs text-slate-500 mt-0.5">{toast.message}</p>
          </div>
        </div>
      )}

      <section className="w-full md:w-1/2 min-h-[35vh] md:min-h-screen bg-gradient-to-br from-blue-600 to-blue-900 p-8 lg:p-16 text-white flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-16 -left-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm p-2">
            <Image
              src="/Vector-Search.svg"
              alt="Search Icon"
              width={24}
              height={24}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Lost & Found</span>
        </div>

        <div className="relative z-10 my-8 md:my-auto max-w-lg">
          <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight mb-4 tracking-tight">
            Temukan & Laporkan Barang <br className="hidden sm:inline" />
            Yang Hilang di Sekolah
          </h1>
          <p className="text-blue-100/90 text-sm lg:text-xs leading-relaxed font-normal">
            Bantu sesama murid untuk menemukan barang yang hilang atau laporkan barang yang kamu temukan di area sekolah.
          </p>
        </div>
      </section>

      <section className="w-full md:w-1/2 min-h-[65vh] md:min-h-screen p-8 lg:p-16 flex flex-col justify-center bg-white">
        <div className="max-w-md w-full mx-auto">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Buat Akun Baru</h2>
            <p className="text-sm text-slate-500 mt-1">Daftar untuk mengakses seluruh fitur Lost & Found</p>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
            <Link
              href="/"
              className="flex-1 py-2.5 text-sm font-medium rounded-lg text-slate-500 hover:text-slate-800 transition-all duration-200 text-center"
            >
              Masuk
            </Link>
            <button
              type="button"
              className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-white text-blue-600 shadow-sm transition-all duration-200"
            >
              Daftar
            </button>
          </div>

          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Nama Lengkap
              </label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Abigail Milka"
                className={`w-full px-4 py-3 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.name ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Alamat Email
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. user123@gmail.com"
                className={`w-full px-4 py-3 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.email ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
              />
              {errors.email && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimal 6 karakter"
                  className={`w-full pl-4 pr-10 py-3 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.password ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center justify-center focus:outline-none"
                >
                  <Image
                    src={showPassword ? '/view.svg' : '/hide.svg'}
                    alt=""
                    width={20}
                    height={20}
                    className="w-5 h-5 object-contain"
                  />
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.password}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Masukkan ulang kata sandi"
                className={`w-full px-4 py-3 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.confirmPassword ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
              />
              {errors.confirmPassword && <p className="text-xs text-red-500 mt-1.5">⚠ {errors.confirmPassword}</p>}
            </div>

            <div className="flex items-center pt-1">
              <input
                id="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 accent-blue-600 cursor-pointer"
              />
              <label htmlFor="remember" className="ml-2.5 block text-xs font-medium text-slate-600 cursor-pointer select-none">
                Ingat perangkat ini
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200 flex items-center justify-center space-x-2 mt-4 disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
            </button>
          </form>

          <p className="text-xs text-center text-slate-500 mt-6">
            Sudah punya akun?{' '}
            <Link
              href="/"
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}