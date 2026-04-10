import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import logger from '../utils/logger.js';

export async function writeOutput(markdown, auditLines, config) {
  const outputDir = config?.output?.dir || './output';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  await mkdir(outputDir, { recursive: true });

  // Write Markdown report
  const reportPath = join(outputDir, `report-${timestamp}.md`);
  await writeFile(reportPath, markdown, 'utf-8');
  logger.info(`Report written to ${reportPath}`);

  // Write audit log
  if (auditLines && auditLines.length > 0) {
    const auditPath = join(outputDir, `audit-${timestamp}.jsonl`);
    await writeFile(auditPath, auditLines.map(l => JSON.stringify(l)).join('\n'), 'utf-8');
    logger.info(`Audit log written to ${auditPath}`);
  }

  return reportPath;
}
