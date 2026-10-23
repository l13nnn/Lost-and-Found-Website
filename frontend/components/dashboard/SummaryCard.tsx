import React from 'react';

interface SummaryCardProps {
  icon: React.ReactNode;
  iconBgClass: string;
  label: string;
  value?: number | null;
  isLoading?: boolean;
  isError?: boolean;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  icon,
  iconBgClass,
  label,
  value,
  isLoading = false,
  isError = false,
}) => {
  const formattedValue =
    typeof value === 'number'
      ? value.toLocaleString('en-US') 
      : '-';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center gap-4 shadow-xs hover:shadow-sm transition-shadow">
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconBgClass}`}
      >
        {icon}
      </div>

      <div className="flex flex-col min-w-0">
        <span className="text-xs sm:text-sm font-medium text-gray-500 truncate">
          {label}
        </span>

        {isLoading ? (
          <div className="h-7 w-20 bg-gray-200 animate-pulse rounded-md mt-1" />
        ) : isError ? (
          <span className="text-sm font-medium text-red-500 mt-1">Gagal memuat</span>
        ) : (
          <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mt-0.5">
            {formattedValue}
          </span>
        )}
      </div>
    </div>
  );
};

export default SummaryCard;
