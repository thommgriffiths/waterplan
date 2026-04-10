const DIMENSION_LABELS = {
  water_stress: { icon: '\u{1F4A7}', label: 'Water Stress' },
  incidents: { icon: '\u26A0\uFE0F', label: 'Incidents' },
  regulations: { icon: '\u{1F4DC}', label: 'Regulations' },
};

export function formatReport(reports) {
  const lines = [];
  const now = new Date().toISOString();

  lines.push('# Water Risk Research Report');
  lines.push(`Generated: ${now}`);
  lines.push(`Locations processed: ${reports.length}`);
  lines.push('');

  for (const report of reports) {
    lines.push('---');
    lines.push('');
    const loc = report.location;
    lines.push(`\u{1F4CD} Location: ${loc.name}, ${loc.state}, ${loc.country}`);
    lines.push('');

    for (const dimension of ['water_stress', 'incidents', 'regulations']) {
      const { icon, label } = DIMENSION_LABELS[dimension];
      const dimEvidence = report.evidence.filter(e => e.dimension === dimension);

      lines.push(`  ${icon} Dimension: ${label}`);

      if (dimEvidence.length === 0) {
        lines.push(`    No data found for this dimension.`);
        lines.push('');
        continue;
      }

      for (const ev of dimEvidence) {
        lines.push(`    Data: "${formatData(ev)}"`);
        lines.push(`    Source: ${ev.url || 'N/A'}`);
        lines.push(`    Excerpt: "${formatExcerpt(ev)}"`);
        lines.push(`    Validation: ${formatValidation(ev)}`);
        lines.push('');
      }
    }
  }

  // Summary
  lines.push('---');
  lines.push('');
  lines.push('Summary:');
  for (const report of reports) {
    const loc = report.location;
    const total = report.evidence.length;
    const verified = report.evidence.filter(isVerified).length;
    const failed = report.evidence.filter(isFailed).length;
    lines.push(`  ${loc.name}: ${verified}/${total} sources verified, ${failed} failed`);
  }
  lines.push('');

  return lines.join('\n');
}

function formatData(ev) {
  if (ev.directData && ev.rawValue != null) {
    return `${ev.title}: ${ev.rawValue} ${ev.unit || ''}`.trim();
  }
  // Use title as the Data summary, distinct from the verbatim Excerpt
  return ev.title || ev.excerpt || 'N/A';
}

function formatExcerpt(ev) {
  if (ev.directData && ev.rawValue != null) {
    return `${ev.rawValue} ${ev.unit || ''}`.trim();
  }
  if (ev.excerpt) {
    if (ev.excerpt.length > 400) {
      const trimmed = ev.excerpt.slice(0, 400);
      const lastSpace = trimmed.lastIndexOf(' ');
      return (lastSpace > 200 ? trimmed.slice(0, lastSpace) : trimmed) + '...';
    }
    return ev.excerpt;
  }
  return 'N/A';
}

function formatValidation(ev) {
  if (ev.directData) {
    return '\u2705 VERIFIED (structured API)';
  }

  const status = ev.verification?.status;
  switch (status) {
    case 'EXACT_MATCH':
    case 'NORMALIZED_MATCH':
      return '\u2705 MATCH FOUND';
    case 'FUZZY_MATCH': {
      const score = ev.verification.score ? ` (score: ${ev.verification.score})` : '';
      return `\u2705 FUZZY MATCH${score}`;
    }
    case 'NOT_FOUND':
      return '\u274C FAILED VALIDATION: Excerpt not found in source content';
    case 'FETCH_FAILED':
      return `\u274C FAILED VALIDATION: ${ev.verification?.error || 'Could not fetch URL'}`;
    default:
      return '\u274C FAILED VALIDATION';
  }
}

function isVerified(ev) {
  if (ev.directData) return true;
  const s = ev.verification?.status;
  return s === 'EXACT_MATCH' || s === 'NORMALIZED_MATCH' || s === 'FUZZY_MATCH';
}

function isFailed(ev) {
  if (ev.directData) return false;
  const s = ev.verification?.status;
  return s === 'NOT_FOUND' || s === 'FETCH_FAILED' || !s;
}
