'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [demoCode, setDemoCode] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string; type: 'success' | 'error' } | null>(null);

  const triggerToast = (title: string, message: string, type: 'success' | 'error') => {
    setToast({ title, message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const isValidEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      newErrors.email = 'Alamat email wajib diisi.';
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = 'Masukkan alamat email yang valid.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        triggerToast('Gagal Mengirim Kode', data.message || 'Email tidak ditemukan.', 'error');
        setErrors({ email: data.message || 'Alamat email tidak terdaftar.' });
        setIsLoading(false);
        return;
      }

      if (data.data?.reset_code) {
        setDemoCode(data.data.reset_code);
        setCode(data.data.reset_code); 
      }

      triggerToast('Kode Terkirim', 'Kode verifikasi telah dibuat.', 'success');
      setStep(2);
    } catch (err) {
      console.error('Forgot password error:', err);
      triggerToast('Koneksi Gagal', 'Tidak dapat terhubung ke server backend.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email.trim() || isLoading) return;
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.data?.reset_code) {
          setDemoCode(data.data.reset_code);
          setCode(data.data.reset_code);
        }
        triggerToast('Kode Baru Terkirim', 'Kode verifikasi baru berhasil dibuat.', 'success');
      } else {
        triggerToast('Gagal Mengirim Ulang', data.message || 'Terjadi kesalahan.', 'error');
      }
    } catch (err) {
      console.error('Resend error:', err);
      triggerToast('Koneksi Gagal', 'Tidak dapat terhubung ke server backend.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      newErrors.code = 'Kode verifikasi wajib diisi.';
    } else if (trimmedCode.length < 4) {
      newErrors.code = 'Masukkan kode verifikasi yang lengkap.';
    }

    if (!password) {
      newErrors.password = 'Kata sandi baru wajib diisi.';
    } else if (password.length < 6) {
      newErrors.password = 'Kata sandi minimal 6 karakter.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Kata sandi tidak cocok.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          code: trimmedCode,
          password: password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        triggerToast('Gagal Mengubah Sandi', data.message || 'Kode verifikasi salah atau kadaluarsa.', 'error');
        setErrors({ code: data.message || 'Kode verifikasi tidak valid.' });
        setIsLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('remembered_email', email.trim());
      }

      triggerToast('Berhasil', 'Kata sandi berhasil diperbarui!', 'success');
      setStep(3);
    } catch (err) {
      console.error('Reset password error:', err);
      triggerToast('Koneksi Gagal', 'Tidak dapat terhubung ke server backend.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row font-inter bg-white overflow-x-hidden">
      {toast && (
        <div className="fixed top-5 right-5 z-50 max-w-sm w-full bg-white rounded-xl shadow-lg border border-slate-100 p-4 flex items-center space-x-3 transition-all duration-300">
          <div
            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${toast.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
              }`}
          >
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
            Kembalikan Akses Ke Akun Anda
          </h1>
          <p className="text-blue-100/90 text-sm leading-relaxed font-normal">
            Jangan khawatir jika Anda melupakan kata sandi. Cukup masukkan email terdaftar Anda, verifikasi identitas dengan kode 6-digit, dan buat kata sandi baru untuk kembali menggunakan layanan Lost & Found.
          </p>
        </div>

        <div className="relative z-10 text-xs text-blue-200/70 hidden md:block">
          © {new Date().getFullYear()} Lost & Found SMK Tri Ratna. Semua hak dilindungi.
        </div>
      </section>

      <section className="w-full md:w-1/2 min-h-[65vh] md:min-h-screen p-8 lg:p-20 flex flex-col justify-center bg-white">
        <div className="max-w-md w-full mx-auto">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors mb-6 group"
          >
            <span className="mr-1.5 transition-transform group-hover:-translate-x-1">←</span>
            Kembali ke Halaman Masuk
          </Link>

          <div className="flex items-center gap-2 mb-8">
            <div
              className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${step >= 1 ? 'bg-blue-600' : 'bg-slate-200'
                }`}
            />
            <div
              className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${step >= 2 ? 'bg-blue-600' : 'bg-slate-200'
                }`}
            />
            <div
              className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${step >= 3 ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
            />
          </div>

          {step === 1 && (
            <div>
              <div className="mb-8">
                <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">Lupa Sandi?</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Masukkan email akun yang terdaftar untuk menerima kode verifikasi pemulihan kata sandi.
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                    Alamat Email Terdaftar
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    placeholder="e.g. user123@gmail.com"
                    className={`w-full px-4 py-3.5 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.email ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-500 mt-1.5 flex items-center space-x-1">
                      <span>⚠</span>
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200 flex items-center justify-center space-x-2 mt-4 disabled:opacity-70 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      <span>Mengirim Kode...</span>
                    </>
                  ) : (
                    <span>Kirim Kode Pemulihan</span>
                  )}
                </button>
              </form>

              <p className="text-xs text-center text-slate-500 mt-8">
                Ingat kata sandi Anda?{' '}
                <Link
                  href="/"
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                >
                  Masuk sekarang
                </Link>
              </p>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">Atur Sandi Baru</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Masukkan kode verifikasi yang dikirim ke <span className="font-semibold text-slate-700">{email}</span>.
                </p>
              </div>

              {demoCode && (
                <div className="mb-5 p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold flex items-center gap-1.5 text-blue-700">
                      <span>🔑</span> Kode Verifikasi
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs">
                    Kode OTP Anda: <strong className="font-mono text-base tracking-widest text-blue-700">{demoCode}</strong>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Kode telah otomatis terisi pada kolom di bawah. Berlaku selama 15 menit.
                  </p>
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="code" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Kode Verifikasi (6 Digit)
                    </label>
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={isLoading}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors disabled:opacity-50"
                    >
                      Kirim Ulang
                    </button>
                  </div>
                  <input
                    id="code"
                    type="text"
                    maxLength={8}
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      if (errors.code) setErrors((prev) => ({ ...prev, code: '' }));
                    }}
                    placeholder="Contoh: 123456"
                    className={`w-full px-4 py-3 rounded-xl border font-mono text-center tracking-widest text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.code ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                  />
                  {errors.code && (
                    <p className="text-xs text-red-500 mt-1 flex items-center space-x-1">
                      <span>⚠</span>
                      <span>{errors.code}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                      }}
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
                  {errors.password && (
                    <p className="text-xs text-red-500 mt-1 flex items-center space-x-1">
                      <span>⚠</span>
                      <span>{errors.password}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }}
                    placeholder="Masukkan ulang kata sandi baru"
                    className={`w-full px-4 py-3 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all duration-200 ${errors.confirmPassword ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-red-500 mt-1 flex items-center space-x-1">
                      <span>⚠</span>
                      <span>{errors.confirmPassword}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200 flex items-center justify-center space-x-2 mt-4 disabled:opacity-70 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      <span>Menyimpan Sandi...</span>
                    </>
                  ) : (
                    <span>Simpan Sandi Baru</span>
                  )}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-800 mt-4 transition-colors"
              >
                Ganti alamat email
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                ✓
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Sandi Berhasil Diubah!</h2>
              <p className="text-sm text-slate-600 max-w-sm mx-auto mb-8">
                Kata sandi untuk akun <span className="font-semibold text-slate-800">{email}</span> telah berhasil diperbarui. Silakan gunakan kata sandi baru untuk masuk ke sistem.
              </p>

              <button
                type="button"
                onClick={() => router.push('/')}
                className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Masuk Sekarang</span>
                <span>→</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}