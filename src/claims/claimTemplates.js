export const templates = {
  water_stress: {
    metric(evidence) {
      if (evidence.rawValue != null && evidence.unit) {
        return `${evidence.title}: ${evidence.rawValue} ${evidence.unit}`;
      }
      return evidence.title;
    },
    article(evidence) {
      return evidence.excerpt
        ? trimExcerpt(evidence.excerpt, 200)
        : evidence.title;
    },
  },
  incidents: {
    article(evidence) {
      const date = evidence.observedAt ? ` (${evidence.observedAt.slice(0, 10)})` : '';
      if (evidence.excerpt) {
        return trimExcerpt(evidence.excerpt, 200) + date;
      }
      return evidence.title + date;
    },
  },
  regulations: {
    article(evidence) {
      if (evidence.excerpt) {
        return trimExcerpt(evidence.excerpt, 200);
      }
      return evidence.title;
    },
  },
};

function trimExcerpt(text, maxLen) {
  if (text.length <= maxLen) return text;
  const trimmed = text.slice(0, maxLen);
  const lastSpace = trimmed.lastIndexOf(' ');
  return (lastSpace > maxLen * 0.5 ? trimmed.slice(0, lastSpace) : trimmed) + '...';
}
