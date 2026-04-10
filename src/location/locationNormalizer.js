const LOCATION_DB = {
  'mexicali': {
    name: 'Mexicali',
    state: 'Baja California',
    country: 'Mexico',
    countryCode: 'MX',
    lat: 32.6245,
    lon: -115.4523,
    basin: 'Colorado River Basin',
    aquifer: 'Acuifero del Valle de Mexicali',
    jurisdictionPath: 'Mexico/Baja California/Mexicali',
    aliases: ['Mexicali', 'Valle de Mexicali'],
    language: 'es',
  },
  'monterrey': {
    name: 'Monterrey',
    state: 'Nuevo León',
    country: 'Mexico',
    countryCode: 'MX',
    lat: 25.6866,
    lon: -100.3161,
    basin: 'Rio San Juan Basin',
    aquifer: 'Acuifero de Buenos Aires',
    jurisdictionPath: 'Mexico/Nuevo León/Monterrey',
    aliases: ['Monterrey', 'Zona Metropolitana de Monterrey'],
    language: 'es',
  },
  'chandler': {
    name: 'Chandler',
    state: 'Arizona',
    country: 'USA',
    countryCode: 'US',
    lat: 33.3062,
    lon: -111.8413,
    basin: 'Salt River Basin',
    aquifer: 'East Salt River Valley Sub-Basin',
    jurisdictionPath: 'USA/Arizona/Chandler',
    aliases: ['Chandler', 'Chandler AZ'],
    language: 'en',
  },
};

export function normalizeLocation(raw) {
  const key = raw.name.toLowerCase().trim();
  const known = LOCATION_DB[key];
  if (known) return { ...known, facilityType: raw.type || 'facility' };

  return {
    name: raw.name,
    state: raw.region || '',
    country: raw.country || '',
    countryCode: raw.country === 'Mexico' ? 'MX' : raw.country === 'USA' ? 'US' : '',
    lat: null,
    lon: null,
    basin: null,
    aquifer: null,
    jurisdictionPath: [raw.country, raw.region, raw.name].filter(Boolean).join('/'),
    aliases: [raw.name],
    language: raw.country === 'Mexico' ? 'es' : 'en',
    facilityType: raw.type || 'facility',
  };
}
