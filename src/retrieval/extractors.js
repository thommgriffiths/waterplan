import * as cheerio from 'cheerio';
import logger from '../utils/logger.js';

export function extractHTML(html) {
  try {
    const $ = cheerio.load(html);

    // Remove non-content elements
    $('script, style, noscript, nav, footer, header, aside, iframe, svg, form').remove();
    // Wikipedia-specific: remove sidebars, navigation boxes, reference lists
    $('.navbox, .sidebar, .infobox, .mw-references-wrap, .reflist, .mw-editsection, .toc, .hatnote, .metadata, .noprint, .sistersitebox, .mbox-small').remove();
    $('[role="navigation"]').remove();

    // Prefer main content areas
    let text = '';
    const content = $('#mw-content-text .mw-parser-output, main, article, [role="main"], .post-content, .article-body');
    if (content.length > 0) {
      text = content.first().text();
    } else {
      text = $('body').text();
    }

    // Clean up: collapse whitespace, remove citation numbers like [1], [edit]
    text = text
      .replace(/\[edit\]/g, '')
      .replace(/\[\d+\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return text;
  } catch (err) {
    logger.warn('HTML extraction failed:', err.message);
    return '';
  }
}

export async function extractPDF(buffer) {
  try {
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    return (data.text || '').replace(/\s+/g, ' ').trim();
  } catch (err) {
    logger.warn('PDF extraction failed:', err.message);
    return '';
  }
}

export function extractPlain(text) {
  return text.replace(/\s+/g, ' ').trim();
}
