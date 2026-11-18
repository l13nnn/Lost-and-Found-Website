'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

interface UserProfile {
  id_user: number;
  nama_lengkap: string;
  email: string;
  nama_role?: string;
  avatarUrl?: string;
  foto_profil?: string;
}

export const UserMenu: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserFromStorage = useCallback(() => {
    if (typeof window === 'undefined') return null;
    try {
      const cached = localStorage.getItem('user');
      if (cached) {
        return JSON.parse(cached) as UserProfile;
      }
    } catch {
    }
    return null;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const localUser = loadUserFromStorage();
    if (localUser && isMounted) {
      if (!localUser.avatarUrl && typeof window !== 'undefined' && localUser.email) {
        localUser.avatarUrl = localStorage.getItem(`user_avatar_${localUser.email}`) || localUser.foto_profil || '';
      }
      setUser(localUser);
      setLoading(false);
    }

    const fetchUserProfile = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        if (!token) {
          if (!localUser && isMounted) {
            setUser({
              id_user: 0,
              nama_lengkap: 'Pengguna',
              email: '',
              nama_role: 'Siswa',
            });
          }
          if (isMounted) setLoading(false);
          return;
        }

        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${apiBase}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });

        if (res.ok) {
          const json = await res.json();
          const userData = json.data?.user || json.data || json.user;
          if (isMounted && userData) {
            const latestCached = loadUserFromStorage();
            const persistent = typeof window !== 'undefined' && userData.email
              ? (localStorage.getItem(`user_avatar_${userData.email}`) || (userData.id_user ? localStorage.getItem(`user_avatar_${userData.id_user}`) : null))
              : null;
            const resolvedAvatar = userData.foto_profil || latestCached?.avatarUrl || persistent || userData.avatarUrl || '';
            const updated = {
              ...latestCached,
              ...userData,
              avatarUrl: resolvedAvatar,
              foto_profil: resolvedAvatar,
            };
            setUser(updated);
            localStorage.setItem('user', JSON.stringify(updated));
          }
        } else if (!localUser && isMounted) {
          setUser({
            id_user: 0,
            nama_lengkap: 'Pengguna',
            email: '',
            nama_role: 'Siswa',
          });
        }
      } catch (err) {
        console.error('Failed to fetch user profile:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchUserProfile();

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserProfile>;
      if (customEvent.detail) {
        const detail = customEvent.detail;
        const resolvedAvatar = detail.avatarUrl || detail.foto_profil || '';
        setUser({
          ...detail,
          avatarUrl: resolvedAvatar,
          foto_profil: resolvedAvatar,
        });
      } else {
        const updated = loadUserFromStorage();
        if (updated) {
          const email = updated.email;
          const persistent = (typeof window !== 'undefined' && email)
            ? (localStorage.getItem(`user_avatar_${email}`) || '')
            : '';
          const resolvedAvatar = updated.avatarUrl || updated.foto_profil || persistent || '';
          setUser({
            ...updated,
            avatarUrl: resolvedAvatar,
            foto_profil: resolvedAvatar,
          });
        }
      }
    };

    window.addEventListener('userProfileUpdated', handleProfileUpdate);
    window.addEventListener('storage', handleProfileUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener('userProfileUpdated', handleProfileUpdate);
      window.removeEventListener('storage', handleProfileUpdate);
    };
  }, [loadUserFromStorage]);

  const displayName = user?.nama_lengkap || 'Pengguna';
  const roleName = user?.nama_role?.toLowerCase() === 'admin' ? 'ADMIN' : 'SISWA';
  const avatarUrl = user?.avatarUrl || user?.foto_profil || '';

  return (
    <Link
      href="/profil"
      className="flex items-center gap-3 group hover:opacity-90 transition-opacity text-right"
    >
      <div className="flex flex-col items-end">
        <span className="text-sm font-bold text-gray-800 leading-tight group-hover:text-blue-600 transition-colors">
          {displayName}
        </span>
        <span className="text-[10px] font-bold tracking-wider text-blue-600 bg-blue-50 border border-blue-100/80 px-1.5 py-0.5 rounded mt-0.5">
          {roleName}
        </span>
      </div>

      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-blue-50 border border-gray-200/60 flex items-center justify-center text-blue-700 font-bold text-sm shadow-xs shrink-0">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm">
            {displayName.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    </Link>
  );
};

export default UserMenu;