export function waterStressQueries(loc) {
  const queries = [
    `water stress scarcity risk ${loc.name} ${loc.state}`,
    `water risk baseline depletion ${loc.name} ${loc.country}`,
  ];
  if (loc.language === 'es') {
    queries.push(`estrés hídrico escasez riesgo agua ${loc.name} ${loc.state}`);
    queries.push(`sequía disponibilidad agua ${loc.name}`);
  }
  if (loc.aquifer) {
    queries.push(`groundwater aquifer decline ${loc.aquifer}`);
  }
  return {
    queries,
    coordQuery: loc.lat && loc.lon ? { lat: loc.lat, lon: loc.lon } : null,
    countryCode: loc.countryCode,
  };
}
