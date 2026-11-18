'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cantik.felixt.my.id/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const isRemembered = localStorage.getItem('remember_device') === 'true';
      const savedEmail = localStorage.getItem('remembered_email');
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');

      const isSessionActive = sessionStorage.getItem('session_active') === 'true';
      if (!isRemembered && !isSessionActive && token) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } else if (isRemembered && token && user) {
        router.replace('/dashboard');
        return;
      }

      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(isRemembered);
      } else if (isRemembered) {
        setRememberMe(true);
      }
    } catch {
    } finally {
      setIsCheckingAuth(false);
    }
  }, [router]);

  const triggerToast = (title: string, message: string, type: 'success' | 'error') => {
    setToast({ title, message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const isValidEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (emailError) setEmailError('');
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (passwordError) setPasswordError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    let valid = true;
    setEmailError('');
    setPasswordError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Alamat email wajib diisi.');
      valid = false;
    } else if (!isValidEmail(trimmedEmail)) {
      setEmailError('Masukkan alamat email yang valid.');
      valid = false;
    }

    if (!password) {
      setPasswordError('Kata sandi wajib diisi.');
      valid = false;
    }

    if (!valid) return;

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.message || 'Login gagal. Periksa kembali email dan kata sandi Anda.';
        if (errorMsg.toLowerCase().includes('email') || errorMsg.toLowerCase().includes('tidak ditemukan')) {
          setEmailError(errorMsg);
        } else if (errorMsg.toLowerCase().includes('sandi') || errorMsg.toLowerCase().includes('password')) {
          setPasswordError(errorMsg);
        }
        triggerToast('Login Gagal', errorMsg, 'error');
        setIsLoading(false);
        return;
      }

      const token = data.data?.token || data.token;
      const user = data.data?.user || data.user;

      if (token) {
        localStorage.setItem('token', token);
      }
      if (user) {
        const userEmail = user.email;
        const persistentAvatar = typeof window !== 'undefined' && userEmail
          ? (localStorage.getItem(`user_avatar_${userEmail}`) || (user.id_user ? localStorage.getItem(`user_avatar_${user.id_user}`) : null))
          : null;
        const resolvedAvatar = user.foto_profil || user.avatarUrl || persistentAvatar || '';
        user.avatarUrl = resolvedAvatar;
        user.foto_profil = resolvedAvatar;

        localStorage.setItem('user', JSON.stringify(user));
        if (resolvedAvatar && userEmail) {
          localStorage.setItem(`user_avatar_${userEmail}`, resolvedAvatar);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('userProfileUpdated', { detail: user }));
        }
      }

      if (typeof window !== 'undefined') {
        if (rememberMe) {
          localStorage.setItem('remember_device', 'true');
          localStorage.setItem('remembered_email', trimmedEmail);
          sessionStorage.setItem('session_active', 'true');
        } else {
          localStorage.removeItem('remember_device');
          localStorage.removeItem('remembered_email');
          sessionStorage.setItem('session_active', 'true');
        }
      }

      triggerToast('Login Berhasil', 'Selamat datang kembali!', 'success');

      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    } catch (err) {
      console.error('Login error:', err);
      triggerToast('Koneksi Gagal', 'Tidak dapat terhubung ke server backend.', 'error');
      setIsLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white font-inter">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-medium">Memeriksa sesi login...</p>
        </div>
      </div>
    );
  }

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

      <section className="w-full md:w-1/2 min-h-[40vh] md:min-h-screen bg-gradient-to-br from-blue-600 to-blue-900 p-8 lg:p-16 text-white flex flex-col justify-between relative overflow-hidden">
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
            Temukan Kembali Barang <br className="hidden sm:inline" />
            Yang Hilang
          </h1>
          <p className="text-blue-100/90 text-sm lg:text-xs leading-relaxed font-normal">
            Jangan biarkan barangmu hilang begitu saja. Laporkan barang yang hilang atau{' '}
            <br className="hidden sm:inline" />
            barang yang ditemukan dan bantu untuk mengembalikannya kepada pemiliknya{' '}
            <br className="hidden sm:inline" />
            melalui Lost & Found Website.
          </p>
        </div>
      </section>

      <section className="w-full md:w-1/2 min-h-[60vh] md:min-h-screen p-8 lg:p-20 flex flex-col justify-center bg-white">
        <div className="max-w-md w-full mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Lost & Found</h2>
            <p className="text-sm text-slate-500 mt-1">Temukan Kembali Barang Yang Hilang</p>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-white text-blue-600 shadow-sm transition-all duration-200"
            >
              Masuk
            </button>
            <Link
              href="/register"
              className="flex-1 py-2.5 text-sm font-medium rounded-lg text-slate-500 hover:text-slate-800 transition-all duration-200 text-center"
            >
              Daftar
            </Link>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Alamat Email
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  placeholder="e.g. user123@gmail.com"
                  className={`w-full px-4 py-3.5 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${emailError ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                />
              </div>
              {emailError && (
                <p className="text-xs text-red-500 mt-1.5 flex items-center space-x-1">
                  <span>⚠</span>
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Kata Sandi
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                >
                  Lupa Sandi?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={handlePasswordChange}
                  placeholder="••••••••••••"
                  className={`w-full pl-4 pr-10 py-3.5 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${passwordError ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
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
              {passwordError && (
                <p className="text-xs text-red-500 mt-1.5 flex items-center space-x-1">
                  <span>⚠</span>
                  <span>{passwordError}</span>
                </p>
              )}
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
              className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200 flex items-center justify-center space-x-2 mt-2 disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? 'Mengarahkan...' : 'Masuk Sekarang'}
            </button>
          </form>

          <p className="text-xs text-center text-slate-500 mt-8">
            Belum punya akun?{' '}
            <Link
              href="/register"
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
            >
              Daftar di sini
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}