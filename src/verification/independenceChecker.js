import normalizeText from '../utils/normalizeText.js';
import stringSimilarity from 'string-similarity';

export function areIndependent(a, b) {
  // Different root domains
  const domainA = extractDomain(a.url);
  const domainB = extractDomain(b.url);
  if (domainA && domainB && domainA === domainB) return false;

  // Same content hash = duplicate content
  if (a.contentHash && b.contentHash && a.contentHash === b.contentHash) return false;

  // High excerpt similarity = possible syndication
  if (a.excerpt && b.excerpt) {
    const sim = stringSimilarity.compareTwoStrings(
      normalizeText(a.excerpt),
      normalizeText(b.excerpt)
    );
    if (sim > 0.90) return false;
  }

  return true;
}

function extractDomain(url) {
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    const parts = host.split('.');
    return parts.length > 2 ? parts.slice(-2).join('.') : host;
  } catch {
    return null;
  }
}
