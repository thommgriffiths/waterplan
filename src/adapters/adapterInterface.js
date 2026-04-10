import logger from '../utils/logger.js';

export function wrapAdapter(adapter) {
  if (!adapter.name || typeof adapter.name !== 'string') {
    throw new Error('Adapter must have a string "name" property');
  }
  if (typeof adapter.search !== 'function') {
    throw new Error(`Adapter "${adapter.name}" must have an async "search" method`);
  }
  if (!Array.isArray(adapter.dimensions)) {
    throw new Error(`Adapter "${adapter.name}" must have a "dimensions" array`);
  }

  return {
    name: adapter.name,
    dimensions: adapter.dimensions,

    async search(query, options) {
      try {
        const results = await adapter.search(query, options);
        if (!Array.isArray(results)) {
          logger.warn(`Adapter "${adapter.name}" returned non-array, coercing to []`);
          return [];
        }
        return results.map(r => validateOutput(r, adapter.name));
      } catch (err) {
        logger.error(`Adapter "${adapter.name}" threw:`, err.message);
        return [];
      }
    },
  };
}

function validateOutput(item, adapterName) {
  if (!item.title) item.title = '(untitled)';
  if (!item.source) item.source = adapterName;
  if (!item.sourceType) item.sourceType = 'research';
  if (typeof item.adapterScore !== 'number') item.adapterScore = 0.5;
  if (typeof item.directData !== 'boolean') item.directData = false;
  return item;
}
