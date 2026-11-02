'use client';

import React, { useState, useEffect } from 'react';
import { HeroSearch } from './HeroSearch';
import { SummaryCards } from './SummaryCards';
import { RecentReports } from './RecentReports';
import { AdminDashboardContent } from './admin/AdminDashboardContent';

export const DashboardContent: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  useEffect(() => {
    const checkRole = () => {
      try {
        const cached = localStorage.getItem('user');
        if (cached) {
          const u = JSON.parse(cached);
          setIsAdmin(u?.nama_role?.toLowerCase() === 'admin');
        }
      } catch {}
    };

    checkRole();
    window.addEventListener('userProfileUpdated', checkRole);
    window.addEventListener('storage', checkRole);

    return () => {
      window.removeEventListener('userProfileUpdated', checkRole);
      window.removeEventListener('storage', checkRole);
    };
  }, []);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedLocation('');
  };

  const handleSearchSubmit = () => {
    const el = document.getElementById('laporan-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isAdmin) {
    return <AdminDashboardContent />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      <HeroSearch
        query={searchQuery}
        onQueryChange={setSearchQuery}
        location={selectedLocation}
        onLocationChange={setSelectedLocation}
        onSearchSubmit={handleSearchSubmit}
      />
      <SummaryCards />
      <RecentReports
        searchQuery={searchQuery}
        selectedLocation={selectedLocation}
        onResetFilters={handleResetFilters}
      />
    </div>
  );
};

export default DashboardContent;
