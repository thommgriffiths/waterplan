export function regulationQueries(loc) {
  const queries = [
    `water regulation industrial permit ${loc.name} ${loc.state}`,
    `water law policy industrial use ${loc.name} ${loc.country}`,
  ];
  if (loc.language === 'es') {
    queries.push(`regulación agua uso industrial concesión ${loc.name} ${loc.state}`);
    queries.push(`ley agua permiso extracción industrial ${loc.state} México`);
  }
  if (loc.countryCode === 'US') {
    queries.push(`water rights groundwater permit ${loc.state} industrial`);
  }
  return {
    queries,
    coordQuery: loc.lat && loc.lon ? { lat: loc.lat, lon: loc.lon } : null,
    countryCode: loc.countryCode,
  };
}
