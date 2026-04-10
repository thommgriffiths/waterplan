const FRESHNESS_DECAY = {
  water_stress: { preferred: 5, hard: 10 },
  incidents: { preferred: 2, hard: 5 },
  regulations: { preferred: 3, hard: 10 },
};

export function scoreEvidence(evidence, location, dimension) {
  let score = 0;

  // Trust tier weight (0-0.3)
  score += evidence.trustTier === 'high' ? 0.3 : evidence.trustTier === 'medium' ? 0.2 : 0.1;

  // Freshness (0-0.25)
  score += freshnessScore(evidence.observedAt, dimension) * 0.25;

  // Verification status (0-0.25)
  const vs = evidence.verification?.status;
  if (vs === 'EXACT_MATCH' || vs === 'NORMALIZED_MATCH') score += 0.25;
  else if (vs === 'FUZZY_MATCH') score += 0.15;
  else if (vs === 'pending' || evidence.directData) score += 0.2;

  // Adapter base score as minor factor (0-0.1)
  score += (evidence.internalScore || 0.5) * 0.1;

  // Direct data gets a small boost (structured APIs are reliable)
  if (evidence.directData) score += 0.1;

  return Math.min(1, Math.round(score * 100) / 100);
}

function freshnessScore(dateStr, dimension) {
  if (!dateStr) return 0.3;
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return 0.3;
  const decay = FRESHNESS_DECAY[dimension] || FRESHNESS_DECAY.water_stress;
  const ageYears = (Date.now() - parsed) / (365.25 * 24 * 60 * 60 * 1000);
  if (ageYears <= decay.preferred) return 1;
  if (ageYears >= decay.hard) return 0;
  return 1 - (ageYears - decay.preferred) / (decay.hard - decay.preferred);
}
