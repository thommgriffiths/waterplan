import axios from 'axios';
import logger from '../utils/logger.js';

export default {
  name: 'open-meteo',
  dimensions: ['water_stress'],

  async search(queryPlan, options) {
    if (!queryPlan.coordQuery) {
      logger.debug('Open-Meteo: no coordinates, skipping');
      return [];
    }

    const { lat, lon } = queryPlan.coordQuery;
    const results = [];

    try {
      const now = new Date();
      const endDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const apiParams = {
        latitude: lat,
        longitude: lon,
        daily: 'precipitation_sum,et0_fao_evapotranspiration',
        start_date: startDate,
        end_date: endDate,
        timezone: 'auto',
      };

      const resp = await axios.get('https://archive-api.open-meteo.com/v1/archive', {
        params: apiParams,
        timeout: 10000,
      });

      const apiUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,et0_fao_evapotranspiration&start_date=${startDate}&end_date=${endDate}&timezone=auto`;

      const daily = resp.data?.daily;
      if (daily?.precipitation_sum) {
        const precip = daily.precipitation_sum.filter(v => v !== null);
        const totalPrecip = precip.reduce((a, b) => a + b, 0);
        const avgDaily = totalPrecip / precip.length;
        const annualPrecip = Math.round(avgDaily * 365);

        results.push({
          title: `Annual precipitation estimate for ${lat.toFixed(2)}, ${lon.toFixed(2)}`,
          url: apiUrl,
          rawValue: annualPrecip,
          unit: 'mm/year',
          source: 'Open-Meteo Climate API',
          sourceType: 'research',
          adapterScore: 0.8,
          directData: true,
          observedAt: endDate,
          language: 'en',
          meta: { lat, lon, period: `${startDate} to ${endDate}` },
        });
      }

      if (daily?.et0_fao_evapotranspiration) {
        const et = daily.et0_fao_evapotranspiration.filter(v => v !== null);
        const avgET = et.reduce((a, b) => a + b, 0) / et.length;
        const annualET = Math.round(avgET * 365);

        results.push({
          title: `Annual evapotranspiration estimate for ${lat.toFixed(2)}, ${lon.toFixed(2)}`,
          url: apiUrl,
          rawValue: annualET,
          unit: 'mm/year',
          source: 'Open-Meteo Climate API',
          sourceType: 'research',
          adapterScore: 0.7,
          directData: true,
          observedAt: endDate,
          language: 'en',
          meta: { lat, lon },
        });
      }
    } catch (err) {
      logger.warn('Open-Meteo query failed:', err.message);
    }

    return results;
  },
};
