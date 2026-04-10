import { wrapAdapter } from '../adapters/adapterInterface.js';
import { getAdaptersForDimension } from './sourceRegistry.js';
import logger from '../utils/logger.js';

export class SourceManager {
  constructor() {
    this.adapters = new Map();
  }

  register(adapter) {
    const wrapped = wrapAdapter(adapter);
    this.adapters.set(wrapped.name, wrapped);
    logger.debug(`Registered adapter: ${wrapped.name} (dimensions: ${wrapped.dimensions.join(', ')})`);
  }

  async search(queryPlan, dimension) {
    const adapterNames = getAdaptersForDimension(dimension);
    const eligible = adapterNames
      .map(name => this.adapters.get(name))
      .filter(a => a && a.dimensions.includes(dimension));

    if (eligible.length === 0) {
      logger.warn(`No adapters available for dimension "${dimension}"`);
      return [];
    }

    logger.debug(`Querying ${eligible.length} adapters for "${dimension}"`);

    const promises = eligible.map(adapter =>
      adapter.search(queryPlan, { dimension })
        .then(results => ({ adapter: adapter.name, results, error: null }))
        .catch(err => ({ adapter: adapter.name, results: [], error: err.message }))
    );

    const settled = await Promise.allSettled(promises);
    const allResults = [];

    for (const outcome of settled) {
      const { adapter, results, error } = outcome.value || outcome.reason || {};
      if (error) {
        logger.warn(`Adapter "${adapter}" failed: ${error}`);
        continue;
      }
      if (results?.length > 0) {
        logger.debug(`Adapter "${adapter}" returned ${results.length} results for "${dimension}"`);
        allResults.push(...results.map(r => ({ ...r, _adapterName: adapter })));
      }
    }

    return allResults;
  }
}
