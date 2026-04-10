export function verifyMetadata(evidence, location, dimension) {
  const checks = [];

  // Geography alignment
  if (evidence.url || evidence.excerpt || evidence.title) {
    const text = [evidence.title, evidence.excerpt, evidence.url].filter(Boolean).join(' ').toLowerCase();
    const locTerms = [location.name, location.state, location.country]
      .filter(Boolean)
      .map(t => t.toLowerCase());
    const geoMatch = locTerms.some(term => text.includes(term));
    checks.push({ check: 'geography', passed: geoMatch });
  }

  // Freshness check
  if (evidence.observedAt) {
    const parsed = new Date(evidence.observedAt).getTime();
    const ageYears = Number.isNaN(parsed) ? Infinity : (Date.now() - parsed) / (365.25 * 24 * 60 * 60 * 1000);
    const limits = { water_stress: 10, incidents: 5, regulations: 10 };
    checks.push({ check: 'freshness', passed: ageYears <= (limits[dimension] || 10) });
  }

  return {
    passed: checks.length === 0 || checks.every(c => c.passed),
    checks,
  };
}
