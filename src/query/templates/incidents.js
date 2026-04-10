export function incidentQueries(loc) {
  const queries = [
    `water protest conflict crisis ${loc.name}`,
    `water dispute shortage contamination ${loc.name} ${loc.state}`,
  ];
  if (loc.language === 'es') {
    queries.push(`protesta conflicto agua crisis ${loc.name}`);
    queries.push(`desabasto hídrico corte agua ${loc.name}`);
  }
  return {
    queries,
    gdeltThemes: ['WATER_SECURITY', 'ENV_WATERSCARCITY', 'PROTEST'],
    coordQuery: loc.lat && loc.lon ? { lat: loc.lat, lon: loc.lon } : null,
    countryCode: loc.countryCode,
  };
}
