import { templates } from './claimTemplates.js';
import { areIndependent } from '../verification/independenceChecker.js';
import { randomUUID } from 'crypto';

export function buildClaims(evidenceRecords, dimension, location) {
  if (evidenceRecords.length === 0) return [];

  // Group evidence: direct data vs document-based
  const directEvidence = evidenceRecords.filter(e => e.directData);
  const documentEvidence = evidenceRecords.filter(e => !e.directData);

  const claims = [];

  // Build claims from direct data (each metric becomes a claim)
  for (const evidence of directEvidence) {
    const tmpl = templates[dimension]?.metric || templates.water_stress.metric;
    claims.push(makeClaim(tmpl(evidence), dimension, [evidence], evidenceRecords));
  }

  // Build claims from document evidence (group by source, each becomes a claim)
  for (const evidence of documentEvidence) {
    const tmpl = templates[dimension]?.article || templates.incidents.article;
    claims.push(makeClaim(tmpl(evidence), dimension, [evidence], evidenceRecords));
  }

  // Assign statuses based on total evidence landscape
  for (const claim of claims) {
    claim.status = determineStatus(claim, claims, evidenceRecords);
  }

  return claims;
}

function makeClaim(claimText, dimension, primaryEvidence, allEvidence) {
  const supporting = primaryEvidence.map(e => e.id);

  // Count independent supporting sources
  let supportCount = 1;
  const primary = primaryEvidence[0];
  if (primary) {
    for (const other of allEvidence) {
      if (supporting.includes(other.id)) continue;
      if (areIndependent(primary, other)) {
        supportCount++;
      }
    }
  }

  const exactCount = primaryEvidence.filter(e =>
    e.verification?.status === 'EXACT_MATCH' || e.verification?.status === 'NORMALIZED_MATCH'
  ).length;

  const approxCount = primaryEvidence.filter(e =>
    e.verification?.status === 'FUZZY_MATCH'
  ).length;

  const directCount = primaryEvidence.filter(e => e.directData).length;

  const confidence = computeConfidence(primaryEvidence, supportCount);

  return {
    id: randomUUID(),
    dimension,
    claimText,
    claimType: primaryEvidence[0]?.directData ? 'metric' : 'general',
    confidence,
    supportingEvidence: supporting,
    contradictingEvidence: [],
    supportCount,
    exactVerifications: exactCount + directCount,
    approxVerifications: approxCount,
    status: 'pending',
  };
}

function determineStatus(claim, allClaims, allEvidence) {
  if (claim.supportCount >= 2 && claim.exactVerifications >= 1) return 'supported';
  if (claim.supportCount >= 2) return 'supported';
  if (claim.exactVerifications >= 1 || claim.confidence >= 0.5) return 'provisional';
  return 'unverified';
}

function computeConfidence(evidence, supportCount) {
  let score = 0;
  for (const e of evidence) {
    if (e.directData) score += 0.4;
    else if (e.verification?.status === 'EXACT_MATCH') score += 0.35;
    else if (e.verification?.status === 'NORMALIZED_MATCH') score += 0.3;
    else if (e.verification?.status === 'FUZZY_MATCH') score += 0.15;
    else score += 0.05;

    if (e.trustTier === 'high') score += 0.15;
    else if (e.trustTier === 'medium') score += 0.1;
  }
  if (supportCount >= 2) score += 0.15;
  return Math.min(1, Math.round(score * 100) / 100);
}
