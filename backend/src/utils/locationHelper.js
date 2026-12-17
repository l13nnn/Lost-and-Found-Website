const DEFAULT_SCHOOL_LOCATIONS = [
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
  'Toilet'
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
  'XII'
]);

const DEFAULT_LOCATION_MAP = new Map(
  DEFAULT_SCHOOL_LOCATIONS.map((loc) => [loc.toLowerCase(), loc])
);

const cleanWhitespace = (str) => String(str || '').replace(/\s+/g, ' ').trim();

const formatLocationTitleCase = (str) => {
  return cleanWhitespace(str)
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

const normalizeLocationArea = (raw) => {
  let cleaned = cleanWhitespace(raw);
  if (!cleaned) return '';

  // Strip accidental leading Indonesian preposition like "di kantin" -> "kantin"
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

const parseLocationParts = (fullLocation) => {
  const cleaned = cleanWhitespace(fullLocation);
  if (!cleaned) return { area: '', detail: '' };

  const separatorIndex = cleaned.indexOf(' — ');
  if (separatorIndex !== -1) {
    const rawArea = cleaned.slice(0, separatorIndex);
    const rawDetail = cleaned.slice(separatorIndex + 3);
    return {
      area: normalizeLocationArea(rawArea),
      detail: cleanWhitespace(rawDetail)
    };
  }

  return {
    area: normalizeLocationArea(cleaned),
    detail: ''
  };
};

const normalizeFullLocation = (fullLocation) => {
  const { area, detail } = parseLocationParts(fullLocation);
  if (!area) return '';
  return detail ? `${area} — ${detail}` : area;
};

const mergeAndDeduplicateLocations = (rawLocations = []) => {
  const map = new Map();

  for (const loc of DEFAULT_SCHOOL_LOCATIONS) {
    map.set(loc.toLowerCase(), loc);
  }

  const customList = [];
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

  return [...DEFAULT_SCHOOL_LOCATIONS, ...customList];
};

module.exports = {
  DEFAULT_SCHOOL_LOCATIONS,
  normalizeLocationArea,
  parseLocationParts,
  normalizeFullLocation,
  mergeAndDeduplicateLocations
};
