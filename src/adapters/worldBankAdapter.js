import axios from 'axios';
import logger from '../utils/logger.js';

const INDICATORS = [
  { id: 'ER.H2O.FWST.ZS', label: 'Level of water stress', unit: '%' },
  { id: 'ER.H2O.FWAG.ZS', label: 'Freshwater withdrawal for agriculture', unit: '% of total' },
  { id: 'SH.H2O.SMDW.ZS', label: 'Safely managed drinking water', unit: '% of population' },
];

export default {
  name: 'world-bank',
  dimensions: ['water_stress'],

  async search(queryPlan, options) {
    const countryCode = queryPlan.countryCode;
    if (!countryCode) return [];

    const results = [];

    for (const indicator of INDICATORS) {
      try {
        const url = `https://api.worldbank.org/v2/country/${countryCode}/indicator/${indicator.id}`;
        const resp = await axios.get(url, {
          params: { format: 'json', per_page: 5, mrv: 1 },
          timeout: 10000,
        });

        const data = resp.data?.[1];
        if (data && data.length > 0) {
          const latest = data.find(d => d.value !== null) || data[0];
          if (latest?.value !== null && latest?.value !== undefined) {
            results.push({
              title: `${indicator.label}: ${countryCode}`,
              url: `https://data.worldbank.org/indicator/${indicator.id}?locations=${countryCode}`,
              rawValue: Math.round(latest.value * 100) / 100,
              unit: indicator.unit,
              source: 'World Bank Open Data',
              sourceType: 'research',
              adapterScore: 0.7,
              directData: true,
              observedAt: `${latest.date}-01-01`,
              language: 'en',
              meta: { indicator: indicator.id, countryName: latest.country?.value },
            });
          }
        }
      } catch (err) {
        logger.warn(`World Bank query failed for ${indicator.id}:`, err.message);
      }
    }

    return results;
  },
};
