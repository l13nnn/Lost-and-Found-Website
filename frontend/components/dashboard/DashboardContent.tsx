'use client';

import React, { useState } from 'react';
import { HeroSearch } from './HeroSearch';
import { SummaryCards } from './SummaryCards';
import { RecentReports } from './RecentReports';

export const DashboardContent: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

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

  return (
    <div className="space-y-6 sm:space-y-8">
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
