import { randomUUID } from 'crypto';

const TRUST_TIERS = {
  government: 'high',
  research: 'high',
  ngo: 'medium',
  news: 'medium',
  market: 'low',
};

export function normalizeToEvidence(adapterOutputs, dimension) {
  return adapterOutputs.map(output => ({
    id: randomUUID(),
    dimension,
    sourceName: output.source || output._adapterName || 'unknown',
    sourceType: output.sourceType || 'research',
    trustTier: TRUST_TIERS[output.sourceType] || 'medium',
    url: output.url || null,
    canonicalUrl: output.url ? canonicalizeUrl(output.url) : null,
    title: output.title || '(untitled)',
    excerpt: output.snippet || null,
    rawValue: output.rawValue ?? null,
    unit: output.unit || null,
    observedAt: output.observedAt || null,
    publishedAt: output.publishedAt || null,
    jurisdiction: output.jurisdiction || null,
    locationMatch: 'municipality',
    language: output.language || 'en',
    retrievalMethod: output.directData ? 'api' : 'scrape',
    extractionMethod: output.directData ? 'structured' : 'pending',
    verification: { status: 'pending' },
    contentHash: null,
    internalScore: output.adapterScore || 0.5,
    directData: output.directData || false,
    rawMeta: output.meta || null,
    _adapterName: output._adapterName,
  }));
}

function canonicalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref', 'fbclid', 'gclid']
      .forEach(p => u.searchParams.delete(p));
    return u.toString();
  } catch {
    return url;
  }
}
