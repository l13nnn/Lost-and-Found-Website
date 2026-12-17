export const DEFAULT_SCHOOL_LOCATIONS = [
  'Parkiran',
  'Cetya',
  'Lobby',
  'Kantin',
  'Perpustakaan',
  'Lapangan Bawah',
  'Lab Multimedia',
  'Lab Komputer 1',
  'Lab Komputer 2',
  'Studio Foto',
  'Ruang Kelas 10 AK',
  'Ruang Kelas 10 DKV',
  'Ruang Kelas 10 RPL',
  'Ruang Kelas 11 AK',
  'Ruang Kelas 11 DKV 1',
  'Ruang Kelas 11 DKV 2',
  'Ruang Kelas 11 RPL',
  'Ruang Kelas 12 AK',
  'Ruang Kelas 12 DKV',
  'Ruang Kelas 12 RPL',
  'Ruang Guru',
  'Lapangan Atas',
  'Toilet',
];

const UPPERCASE_ACRONYMS = new Set([
  'UKS',
  'TU',
  'BK',
  'OSIS',
  'WC',
  'RPL',
  'DKV',
  'AK',
  'MPR',
  'VIP',
  'ATM',
  'SMA',
  'SMK',
  'SMP',
  'SD',
  'IT',
  'II',
  'III',
  'IV',
  'VI',
  'VII',
  'VIII',
  'IX',
  'XI',
  'XII',
]);

const DEFAULT_LOCATION_MAP = new Map<string, string>(
  DEFAULT_SCHOOL_LOCATIONS.map((loc) => [loc.toLowerCase(), loc])
);

export const cleanLocationWhitespace = (str: string): string => {
  return String(str || '').replace(/\s+/g, ' ').trim();
};

export const formatLocationTitleCase = (str: string): string => {
  return cleanLocationWhitespace(str)
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (UPPERCASE_ACRONYMS.has(upper)) {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export const normalizeLocationArea = (raw: string): string => {
  let cleaned = cleanLocationWhitespace(raw);
  if (!cleaned) return '';

  // Strip accidental leading Indonesian preposition e.g. "di kantin" -> "kantin"
  const withoutDi = cleaned.replace(/^di\s+(?=\S)/i, '').trim();
  if (withoutDi) {
    cleaned = withoutDi;
  }

  const exactDefault = DEFAULT_LOCATION_MAP.get(cleaned.toLowerCase());
  if (exactDefault) {
    return exactDefault;
  }

  return formatLocationTitleCase(cleaned);
};

export const parseLocationParts = (fullLocation: string): { area: string; detail: string } => {
  const cleaned = cleanLocationWhitespace(fullLocation);
  if (!cleaned) return { area: '', detail: '' };

  const separatorIndex = cleaned.indexOf(' — ');
  if (separatorIndex !== -1) {
    const rawArea = cleaned.slice(0, separatorIndex);
    const rawDetail = cleaned.slice(separatorIndex + 3);
    return {
      area: normalizeLocationArea(rawArea),
      detail: cleanLocationWhitespace(rawDetail),
    };
  }

  return {
    area: normalizeLocationArea(cleaned),
    detail: '',
  };
};

export const combineLocationParts = (area: string, detail?: string): string => {
  const normalizedArea = normalizeLocationArea(area);
  if (!normalizedArea) return '';
  const cleanedDetail = cleanLocationWhitespace(detail || '');
  return cleanedDetail ? `${normalizedArea} — ${cleanedDetail}` : normalizedArea;
};

export const mergeAndDeduplicateLocations = (
  rawLocations: string[] = [],
  baseLocations: string[] = DEFAULT_SCHOOL_LOCATIONS
): string[] => {
  const map = new Map<string, string>();

  for (const loc of baseLocations) {
    const clean = cleanLocationWhitespace(loc);
    if (clean) {
      map.set(clean.toLowerCase(), clean);
    }
  }

  const customList: string[] = [];
  for (const raw of rawLocations) {
    const { area } = parseLocationParts(raw);
    if (!area || area.length > 80) continue;

    const key = area.toLowerCase();
    if (!map.has(key)) {
      map.set(key, area);
      customList.push(area);
    }
  }

  customList.sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));

  const baseList = Array.from(baseLocations);
  return [...baseList, ...customList];
};

export const fetchAvailableLocations = async (apiBase?: string): Promise<string[]> => {
  const baseUrl = apiBase || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${baseUrl}/laporan/locations`, { cache: 'no-store' });
    if (!res.ok) return [...DEFAULT_SCHOOL_LOCATIONS];

    const json = await res.json();
    const list: unknown = json?.data?.locations ?? json?.locations;
    if (Array.isArray(list)) {
      return mergeAndDeduplicateLocations(
        list.filter((item): item is string => typeof item === 'string')
      );
    }
    return [...DEFAULT_SCHOOL_LOCATIONS];
  } catch {
    return [...DEFAULT_SCHOOL_LOCATIONS];
  }
};
