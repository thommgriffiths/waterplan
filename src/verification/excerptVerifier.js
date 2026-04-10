import stringSimilarity from 'string-similarity';
import normalizeText from '../utils/normalizeText.js';

const DEFAULT_FUZZY_THRESHOLD = 0.82;

export function verifyExcerpt(excerpt, pageText, options = {}) {
  if (!excerpt || !pageText) {
    return { status: 'NOT_FOUND', method: null, score: null };
  }

  // Pass 1: exact match
  if (pageText.includes(excerpt)) {
    return { status: 'EXACT_MATCH', method: 'exact', score: 1.0 };
  }

  // Pass 2: normalized match
  const normExcerpt = normalizeText(excerpt);
  const normPage = normalizeText(pageText);
  if (normPage.includes(normExcerpt)) {
    return { status: 'NORMALIZED_MATCH', method: 'normalized', score: 1.0 };
  }

  // Pass 3: fuzzy sliding window
  const threshold = options.fuzzyThreshold || DEFAULT_FUZZY_THRESHOLD;
  const fuzzyResult = fuzzyMatch(normExcerpt, normPage, threshold);
  if (fuzzyResult.score >= threshold) {
    return { status: 'FUZZY_MATCH', method: 'fuzzy', score: fuzzyResult.score };
  }

  return { status: 'NOT_FOUND', method: 'fuzzy', score: fuzzyResult.score };
}

function fuzzyMatch(excerpt, text, threshold) {
  const windowSize = excerpt.length;
  const step = Math.max(1, Math.floor(windowSize / 3));
  let bestScore = 0;

  if (text.length < windowSize * 0.5) {
    bestScore = stringSimilarity.compareTwoStrings(excerpt, text);
    return { score: Math.round(bestScore * 100) / 100 };
  }

  const minWindow = Math.floor(windowSize * 0.8);
  const maxWindow = Math.ceil(windowSize * 1.2);

  for (let size = minWindow; size <= maxWindow; size += Math.max(1, Math.floor((maxWindow - minWindow) / 3))) {
    for (let i = 0; i <= text.length - size; i += step) {
      const window = text.slice(i, i + size);
      const score = stringSimilarity.compareTwoStrings(excerpt, window);
      if (score > bestScore) {
        bestScore = score;
        if (score >= threshold) {
          return { score: Math.round(bestScore * 100) / 100 };
        }
      }
    }
  }

  return { score: Math.round(bestScore * 100) / 100 };
}
