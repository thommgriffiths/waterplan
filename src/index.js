import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { normalizeLocation } from './location/locationNormalizer.js';
import { SourceManager } from './sources/sourceManager.js';
import { processLocation } from './researcher.js';
import { formatReport } from './output/formatter.js';
import { writeOutput } from './output/writer.js';
import { AuditLog } from './output/auditLog.js';
import logger from './utils/logger.js';

// Adapters
import gdeltAdapter from './adapters/gdeltAdapter.js';
import openMeteoAdapter from './adapters/openMeteoAdapter.js';
import worldBankAdapter from './adapters/worldBankAdapter.js';
import usgsAdapter from './adapters/usgsAdapter.js';
import curatedSourcesAdapter from './adapters/curatedSourcesAdapter.js';

async function main() {
  const args = parseArgs(process.argv.slice(2));

  // Load config
  const configPath = resolve('config/default.json');
  const config = JSON.parse(await readFile(configPath, 'utf-8'));

  if (args.verbose) {
    logger.setLevel('debug');
    config.logLevel = 'debug';
  }

  logger.info('Water Risk Research CLI v2.0');
  logger.info('=============================');

  // Load locations
  const locationsPath = resolve(args.input || 'locations.json');
  const rawLocations = JSON.parse(await readFile(locationsPath, 'utf-8'));
  const locations = rawLocations.map(normalizeLocation);
  logger.info(`Loaded ${locations.length} locations from ${locationsPath}`);

  // Initialize source manager
  const sourceManager = new SourceManager();
  sourceManager.register(gdeltAdapter);
  sourceManager.register(openMeteoAdapter);
  sourceManager.register(worldBankAdapter);
  sourceManager.register(usgsAdapter);
  sourceManager.register(curatedSourcesAdapter);

  // Initialize audit log
  const auditLog = new AuditLog();
  auditLog.log('run_start', {
    locationCount: locations.length,
    adapters: ['gdelt', 'open-meteo', 'world-bank', 'usgs', 'curated-sources'],
  });

  // Process each location
  const reports = [];
  for (let i = 0; i < locations.length; i++) {
    const location = locations[i];
    if (i > 0) await new Promise(r => setTimeout(r, 3000)); // Pace between locations
    try {
      const report = await processLocation(location, sourceManager, config, auditLog);
      reports.push(report);
      logger.info(`Completed: ${location.name} — ${report.summary.supported}/${report.summary.total} claims supported`);
    } catch (err) {
      logger.error(`Failed to process ${location.name}:`, err.message);
      auditLog.log('location_error', { locationName: location.name, error: err.message });
    }
  }

  auditLog.log('run_complete', {
    locationsProcessed: reports.length,
    totalClaims: reports.reduce((s, r) => s + r.claims.length, 0),
  });

  // Format and write output
  const markdown = formatReport(reports);
  const reportPath = await writeOutput(markdown, auditLog.getLines(), config);

  // Print report to console
  console.log('\n' + markdown);

  logger.info('=============================');
  logger.info(`Run complete. Report: ${reportPath}`);

  // Exit code: 0 if all locations have at least 1 supported claim, 1 otherwise
  const allHaveSupport = reports.every(r => r.summary.supported > 0);
  process.exit(allHaveSupport ? 0 : 1);
}

function parseArgs(argv) {
  const args = { input: null, output: null, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--input' && argv[i + 1]) args.input = argv[++i];
    else if (argv[i] === '--output' && argv[i + 1]) args.output = argv[++i];
    else if (argv[i] === '--verbose' || argv[i] === '-v') args.verbose = true;
  }
  return args;
}

main().catch(err => {
  logger.error('Fatal error:', err);
  process.exit(1);
});
