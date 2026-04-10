import axios from 'axios';
import logger from '../utils/logger.js';

const GDELT_DOC_URL = 'https://api.gdeltproject.org/api/v2/doc/doc';
const QUERY_DELAY_MS = 2000;

export default {
  name: 'gdelt',
  dimensions: ['water_stress', 'incidents', 'regulations'],

  async search(queryPlan, options) {
    const { dimension } = options;
    const results = [];

    // Use only 1 query to avoid rate limits
    const queriesToRun = queryPlan.queries.slice(0, 1);

    for (let i = 0; i < queriesToRun.length; i++) {
      const q = queriesToRun[i];
      if (i > 0) await delay(QUERY_DELAY_MS);

      try {
        const timespan = dimension === 'incidents' ? '5years' : '3years';

        // GDELT DOC API uses URL query string directly
        const queryStr = encodeURIComponent(q);
        const url = `${GDELT_DOC_URL}?query=${queryStr}&mode=artlist&format=json&maxrecords=10&timespan=${timespan}&sort=DateDesc`;

        logger.debug(`GDELT query: ${q}`);
        const resp = await axios.get(url, { timeout: 15000 });

        const articles = resp.data?.articles || [];
        for (const article of articles) {
          results.push({
            title: article.title || '(no title)',
            url: article.url,
            snippet: null,
            source: 'GDELT / ' + (article.domain || 'unknown'),
            sourceType: 'news',
            adapterScore: 0.6,
            directData: false,
            observedAt: parseGdeltDate(article.seendate),
            language: (article.language || '').toLowerCase().startsWith('spanish') ? 'es' : 'en',
            meta: { domain: article.domain, sourcecountry: article.sourcecountry },
          });
        }

        logger.debug(`GDELT returned ${articles.length} articles for "${q}"`);
      } catch (err) {
        const status = err.response?.status;
        if (status === 429) {
          logger.warn(`GDELT rate limited, waiting before next query`);
          await delay(5000);
        } else {
          logger.warn(`GDELT query failed for "${q}": ${err.message}`);
        }
      }
    }

    return results;
  },
};

function parseGdeltDate(dateStr) {
  if (!dateStr) return null;
  try {
    const cleaned = dateStr.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z');
    return new Date(cleaned).toISOString();
  } catch {
    return null;
  }
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}
