const REGISTRY = {
  water_stress: {
    adapters: ['open-meteo', 'world-bank', 'usgs', 'curated-sources', 'gdelt'],
    minSources: 2,
    preferredSourceTypes: ['government', 'research'],
  },
  incidents: {
    adapters: ['curated-sources', 'gdelt'],
    minSources: 2,
    preferredSourceTypes: ['news', 'research'],
  },
  regulations: {
    adapters: ['curated-sources', 'gdelt'],
    minSources: 2,
    preferredSourceTypes: ['government', 'research'],
  },
};

export function getAdaptersForDimension(dimension) {
  return REGISTRY[dimension]?.adapters || [];
}

export function getDimensionConfig(dimension) {
  return REGISTRY[dimension] || { adapters: [], minSources: 2, preferredSourceTypes: [] };
}
