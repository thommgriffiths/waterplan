import axios from 'axios';
import logger from '../utils/logger.js';

const SITES_NEAR = {
  'US': {
    'Arizona': ['09401000', '09402500', '09394500'],
  },
};

export default {
  name: 'usgs',
  dimensions: ['water_stress'],

  async search(queryPlan, options) {
    if (queryPlan.countryCode !== 'US') return [];

    const sites = findSites(queryPlan);
    if (sites.length === 0) return [];

    const results = [];

    try {
      const endDate = new Date().toISOString().slice(0, 10);
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const resp = await axios.get('https://waterservices.usgs.gov/nwis/dv/', {
        params: {
          format: 'json',
          sites: sites.join(','),
          startDT: startDate,
          endDT: endDate,
          parameterCd: '00060',
          siteStatus: 'active',
        },
        timeout: 15000,
      });

      const timeSeries = resp.data?.value?.timeSeries || [];
      for (const ts of timeSeries) {
        const siteName = ts.sourceInfo?.siteName || 'Unknown site';
        const values = ts.values?.[0]?.value || [];
        const recent = values.filter(v => v.value !== null && v.value !== '');
        if (recent.length === 0) continue;

        const avgFlow = recent.reduce((s, v) => s + parseFloat(v.value), 0) / recent.length;
        const siteCode = ts.sourceInfo?.siteCode?.[0]?.value || '';

        results.push({
          title: `Streamflow at ${siteName}`,
          url: `https://waterdata.usgs.gov/nwis/uv?site_no=${siteCode}`,
          rawValue: Math.round(avgFlow * 100) / 100,
          unit: 'cubic feet/sec (avg 30-day)',
          source: 'USGS Water Services',
          sourceType: 'government',
          adapterScore: 0.8,
          directData: true,
          observedAt: endDate,
          language: 'en',
          meta: { siteCode, siteName, period: `${startDate} to ${endDate}` },
        });
      }
    } catch (err) {
      logger.warn('USGS query failed:', err.message);
    }

    return results;
  },
};

function findSites(queryPlan) {
  if (queryPlan.countryCode !== 'US') return [];
  const stateEntries = SITES_NEAR['US'] || {};
  for (const [stateName, sites] of Object.entries(stateEntries)) {
    const queries = queryPlan.queries?.join(' ').toLowerCase() || '';
    if (queries.includes(stateName.toLowerCase())) return sites;
  }
  return [];
}
