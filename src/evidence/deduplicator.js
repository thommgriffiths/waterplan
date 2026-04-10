import normalizeText from '../utils/normalizeText.js';

export function deduplicateEvidence(records) {
  const seen = new Map();

  for (const record of records) {
    const key = record.canonicalUrl || record.url || `direct:${record.sourceName}:${record.title}`;

    if (seen.has(key)) {
      const existing = seen.get(key);
      if (tierRank(record.trustTier) > tierRank(existing.trustTier) ||
          record.internalScore > existing.internalScore) {
        seen.set(key, record);
      }
    } else {
      seen.set(key, record);
    }
  }

  return Array.from(seen.values());
}

function tierRank(tier) {
  return tier === 'high' ? 3 : tier === 'medium' ? 2 : 1;
}
