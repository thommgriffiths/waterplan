import { waterStressQueries } from './templates/waterStress.js';
import { incidentQueries } from './templates/incidents.js';
import { regulationQueries } from './templates/regulations.js';

const strategies = {
  water_stress: waterStressQueries,
  incidents: incidentQueries,
  regulations: regulationQueries,
};

export function buildQueryPlan(location, dimension) {
  const builder = strategies[dimension];
  if (!builder) throw new Error(`Unknown dimension: ${dimension}`);
  return builder(location);
}
