import { buildQueryPlan } from './query/queryStrategy.js';
import { normalizeToEvidence } from './evidence/evidenceNormalizer.js';
import { deduplicateEvidence } from './evidence/deduplicator.js';
import { scoreEvidence } from './evidence/relevanceScorer.js';
import { retrieve } from './retrieval/retriever.js';
import { verifyExcerpt } from './verification/excerptVerifier.js';
import { verifyMetadata } from './verification/metadataVerifier.js';
import { buildClaims } from './claims/claimBuilder.js';
import logger from './utils/logger.js';
import normalizeText from './utils/normalizeText.js';

const DIMENSIONS = ['water_stress', 'incidents', 'regulations'];

export async function processLocation(location, sourceManager, config, auditLog) {
  logger.info(`Processing: ${location.name}, ${location.state}, ${location.country}`);

  const allClaims = [];
  const allEvidence = [];

  for (let d = 0; d < DIMENSIONS.length; d++) {
    const dimension = DIMENSIONS[d];
    if (d > 0) await new Promise(r => setTimeout(r, 2000)); // Pace between dimensions
    try {
      const { claims, evidence } = await processDimension(location, dimension, sourceManager, config, auditLog);
      allClaims.push(...claims);
      allEvidence.push(...evidence);
    } catch (err) {
      logger.error(`Dimension "${dimension}" failed for ${location.name}:`, err.message);
      auditLog?.log('dimension_error', { locationName: location.name, dimension, error: err.message });
    }
  }

  const dataGaps = DIMENSIONS.filter(dim => {
    const dimClaims = allClaims.filter(c => c.dimension === dim);
    return dimClaims.length === 0 || dimClaims.every(c => c.status === 'unverified');
  }).map(dim => `${dim}: insufficient evidence`);

  return {
    location,
    claims: allClaims,
    evidence: allEvidence,
    summary: {
      total: allClaims.length,
      supported: allClaims.filter(c => c.status === 'supported').length,
      provisional: allClaims.filter(c => c.status === 'provisional').length,
      contested: allClaims.filter(c => c.status === 'contested').length,
      unverified: allClaims.filter(c => c.status === 'unverified').length,
    },
    dataGaps,
  };
}

async function processDimension(location, dimension, sourceManager, config, auditLog) {
  logger.info(`  Dimension: ${dimension}`);

  // 1. Build query plan
  const queryPlan = buildQueryPlan(location, dimension);
  auditLog?.log('query_plan', { locationName: location.name, dimension, queries: queryPlan.queries });

  // 2. Fan out to adapters
  const start = Date.now();
  const adapterResults = await sourceManager.search(queryPlan, dimension);
  auditLog?.log('adapter_response', {
    locationName: location.name,
    dimension,
    resultCount: adapterResults.length,
    duration: Date.now() - start,
  });

  if (adapterResults.length === 0) {
    logger.warn(`  No results from adapters for ${dimension}`);
    return { claims: [], evidence: [] };
  }

  // 3. Normalize to evidence records
  let evidence = normalizeToEvidence(adapterResults, dimension);

  // 4. Deduplicate
  evidence = deduplicateEvidence(evidence);

  // 5. Score and sort
  evidence.forEach(e => {
    e.internalScore = scoreEvidence(e, location, dimension);
  });
  evidence.sort((a, b) => b.internalScore - a.internalScore);

  // 6. Take top N, ensuring document-based evidence is represented
  //    The spec requires URL+excerpt verification, so each dimension must include
  //    document sources alongside any structured API data.
  const maxEvidence = config?.research?.maxEvidencePerDimension || 5;
  const docItems = evidence.filter(e => !e.directData);
  const apiItems = evidence.filter(e => e.directData);
  const minDocs = Math.min(2, docItems.length);
  const maxApi = maxEvidence - minDocs;
  evidence = [
    ...apiItems.slice(0, maxApi),
    ...docItems.slice(0, minDocs),
  ];

  // 7. Retrieve and verify document-based evidence
  for (const ev of evidence) {
    if (ev.directData) {
      ev.verification = { status: 'DIRECT_DATA', method: 'structured' };
      ev.extractionMethod = 'structured';
      logger.debug(`  [${ev.sourceName}] Direct data: ${ev.rawValue} ${ev.unit || ''}`);
      continue;
    }

    if (!ev.url) {
      ev.verification = { status: 'NOT_FOUND', error: 'No URL available' };
      continue;
    }

    // Retrieve the page
    const fetchStart = Date.now();
    const result = await retrieve(ev.url, config?.retrieval);
    auditLog?.log('retrieval_attempted', {
      locationName: location.name,
      dimension,
      url: ev.url,
      ok: result.ok,
      duration: Date.now() - fetchStart,
      error: result.error,
    });

    if (!result.ok) {
      ev.verification = { status: 'FETCH_FAILED', error: result.error };
      logger.debug(`  [${ev.sourceName}] Fetch failed: ${result.error} — ${ev.url}`);
      continue;
    }

    ev.contentHash = result.contentHash;
    ev.extractionMethod = result.mimeType?.includes('pdf') ? 'pdf' : 'html';

    // Extract relevant excerpt from page text
    if (!ev.excerpt) {
      ev.excerpt = extractRelevantExcerpt(result.text, location, dimension);
    }

    // Verify excerpt against page
    if (ev.excerpt) {
      ev.verification = verifyExcerpt(ev.excerpt, result.text, config?.verification);
      auditLog?.log('verification_result', {
        locationName: location.name,
        dimension,
        url: ev.url,
        status: ev.verification.status,
        score: ev.verification.score,
      });
      logger.debug(`  [${ev.sourceName}] Verification: ${ev.verification.status} — ${ev.url}`);
    } else {
      ev.verification = { status: 'NOT_FOUND', error: 'No relevant excerpt extracted' };
    }

    // Metadata verification
    const metaCheck = verifyMetadata(ev, location, dimension);
    if (!metaCheck.passed) {
      logger.debug(`  [${ev.sourceName}] Metadata check failed:`, metaCheck.checks);
    }
  }

  // 8. Build claims
  const claims = buildClaims(evidence, dimension, location);
  for (const claim of claims) {
    auditLog?.log('claim_built', {
      locationName: location.name,
      dimension,
      status: claim.status,
      confidence: claim.confidence,
      supportCount: claim.supportCount,
    });
  }

  logger.info(`  ${dimension}: ${evidence.length} evidence → ${claims.length} claims`);
  return { claims, evidence };
}

function extractRelevantExcerpt(pageText, location, dimension) {
  if (!pageText || pageText.length < 50) return null;

  const keywords = getKeywords(location, dimension);

  // Split into sentences, filtering out very short or noisy text
  const sentences = pageText
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 40 && s.length < 600)
    .filter(s => {
      // Filter out sentences that are mostly non-alphabetic (nav links, metadata)
      const alpha = s.replace(/[^a-zA-ZáéíóúñÁÉÍÓÚÑ\s]/g, '');
      return alpha.length / s.length > 0.5;
    });

  // Score each sentence by keyword matches
  const scored = sentences.map(sentence => {
    const lower = sentence.toLowerCase();
    let score = 0;
    let hasLocation = false;
    let hasDimension = false;
    let hasWaterAnchor = false;

    for (const kw of keywords.location) {
      if (lower.includes(kw.toLowerCase())) { score += 2; hasLocation = true; }
    }
    for (const kw of keywords.dimension) {
      if (lower.includes(kw.toLowerCase())) { score += 1; hasDimension = true; }
    }
    for (const kw of keywords.waterAnchors) {
      if (lower.includes(kw.toLowerCase())) { hasWaterAnchor = true; score += 1; break; }
    }

    return { sentence, score, hasLocation, hasDimension, hasWaterAnchor };
  });

  // Prefer sentences with water anchor + location + dimension
  scored.sort((a, b) => {
    const aWater = a.hasWaterAnchor ? 1 : 0;
    const bWater = b.hasWaterAnchor ? 1 : 0;
    if (aWater !== bWater) return bWater - aWater;
    const aBoth = a.hasLocation && a.hasDimension ? 1 : 0;
    const bBoth = b.hasLocation && b.hasDimension ? 1 : 0;
    if (aBoth !== bBoth) return bBoth - aBoth;
    return b.score - a.score;
  });

  // Require at least a water anchor word for relevance
  const best = scored.find(s => s.hasWaterAnchor && s.score >= 2);
  if (best) {
    return best.sentence.slice(0, 400);
  }

  // Fallback: any sentence with water anchor
  const fallback = scored.find(s => s.hasWaterAnchor);
  if (fallback) {
    return fallback.sentence.slice(0, 400);
  }

  return null;
}

function getKeywords(location, dimension) {
  const locationKw = [location.name];
  if (location.state) locationKw.push(location.state);
  if (location.country) locationKw.push(location.country);

  // Water-domain anchor words — at least one must be present in any valid excerpt
  const waterAnchors = ['water', 'drought', 'aquifer', 'groundwater', 'precipitation', 'rainfall', 'river', 'dam', 'reservoir', 'irrigation', 'arid', 'basin', 'watershed', 'hydro', 'agua', 'sequía', 'hídric'];

  const dimKeywords = {
    water_stress: ['water stress', 'water scarcity', 'drought', 'water risk', 'groundwater', 'aquifer', 'depletion', 'precipitation', 'arid', 'water supply', 'rainfall', 'water shortage', 'dry', 'desert', 'semi-arid'],
    incidents: ['protest', 'conflict', 'crisis', 'shortage', 'contamination', 'dispute', 'rationing', 'shutoff', 'unrest', 'opposition', 'brewery', 'water cut'],
    regulations: ['regulation', 'permit', 'concession', 'water rights', 'legislation', 'decree', 'compact', 'allocation', 'management', 'commission', 'treaty', 'act'],
  };

  return {
    location: locationKw,
    dimension: dimKeywords[dimension] || [],
    waterAnchors,
  };
}
