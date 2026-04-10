import logger from '../utils/logger.js';

/**
 * Curated sources adapter — returns known authoritative URLs for our target locations.
 * These are stable, scrapable pages known to contain relevant water risk information.
 * The retriever will scrape them and the verifier will extract+verify excerpts.
 */

const CURATED_SOURCES = {
  mexicali: {
    water_stress: [
      {
        title: 'Mexicali — Geography and Climate',
        url: 'https://en.wikipedia.org/wiki/Mexicali',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Colorado River Water Supply',
        url: 'https://en.wikipedia.org/wiki/Colorado_River',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    incidents: [
      {
        title: 'Mexicali Brewery Water Dispute',
        url: 'https://en.wikipedia.org/wiki/Constellation_Brands',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Water Crisis Issues in Mexico',
        url: 'https://en.wikipedia.org/wiki/Water_supply_and_sanitation_in_Mexico',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    regulations: [
      {
        title: 'Water Rights and Regulation in Mexico',
        url: 'https://en.wikipedia.org/wiki/Water_supply_and_sanitation_in_Mexico',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Colorado River Compact — Binational Treaty',
        url: 'https://en.wikipedia.org/wiki/Colorado_River_Compact',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
  },
  monterrey: {
    water_stress: [
      {
        title: 'Monterrey — Climate and Geography',
        url: 'https://en.wikipedia.org/wiki/Monterrey',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Nuevo León State — Water Resources',
        url: 'https://en.wikipedia.org/wiki/Nuevo_Le%C3%B3n',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    incidents: [
      {
        title: 'Monterrey — Recent Water Issues',
        url: 'https://en.wikipedia.org/wiki/Monterrey',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Water Supply and Sanitation Challenges in Mexico',
        url: 'https://en.wikipedia.org/wiki/Water_supply_and_sanitation_in_Mexico',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    regulations: [
      {
        title: 'Water Resources Management in Mexico',
        url: 'https://en.wikipedia.org/wiki/Water_resources_management_in_Mexico',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Mexican Water Regulation Framework',
        url: 'https://en.wikipedia.org/wiki/Water_supply_and_sanitation_in_Mexico',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
  },
  chandler: {
    water_stress: [
      {
        title: 'Chandler, Arizona — Geography and Climate',
        url: 'https://en.wikipedia.org/wiki/Chandler,_Arizona',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Arizona Water Resources',
        url: 'https://en.wikipedia.org/wiki/Arizona',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    incidents: [
      {
        title: 'Colorado River Water Conflicts',
        url: 'https://en.wikipedia.org/wiki/Colorado_River',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Arizona Drought Emergency',
        url: 'https://en.wikipedia.org/wiki/Drought_in_the_United_States',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
    regulations: [
      {
        title: 'Central Arizona Project — Water Infrastructure',
        url: 'https://en.wikipedia.org/wiki/Central_Arizona_Project',
        source: 'Wikipedia',
        sourceType: 'research',
      },
      {
        title: 'Colorado River Compact — Interstate Water Law',
        url: 'https://en.wikipedia.org/wiki/Colorado_River_Compact',
        source: 'Wikipedia',
        sourceType: 'research',
      },
    ],
  },
};

export default {
  name: 'curated-sources',
  dimensions: ['water_stress', 'incidents', 'regulations'],

  async search(queryPlan, options) {
    const { dimension } = options;

    const queryText = (queryPlan.queries || []).join(' ').toLowerCase();
    let locationKey = null;
    for (const key of Object.keys(CURATED_SOURCES)) {
      if (queryText.includes(key)) {
        locationKey = key;
        break;
      }
    }

    if (!locationKey) {
      logger.debug('Curated sources: no matching location');
      return [];
    }

    const sources = CURATED_SOURCES[locationKey]?.[dimension] || [];
    logger.debug(`Curated sources: ${sources.length} URLs for ${locationKey}/${dimension}`);

    return sources.map(s => ({
      title: s.title,
      url: s.url,
      snippet: null,
      source: s.source,
      sourceType: s.sourceType,
      adapterScore: 0.7,
      directData: false,
      language: 'en',
      meta: { curated: true },
    }));
  },
};
