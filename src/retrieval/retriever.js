import axios from 'axios';
import { createHash } from 'crypto';
import { extractHTML, extractPDF, extractPlain } from './extractors.js';
import withRetry from '../utils/retry.js';
import logger from '../utils/logger.js';

const DEFAULT_TIMEOUT = 15000;
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function retrieve(url, config = {}) {
  const timeout = config.timeoutMs || DEFAULT_TIMEOUT;

  try {
    return await withRetry(
      () => doFetch(url, timeout),
      {
        maxRetries: config.maxRetries ?? 1,
        baseDelayMs: 1000,
        label: url,
        shouldRetry: (err) => {
          const status = err.response?.status;
          if (status === 404 || status === 403) return false;
          return true;
        },
      }
    );
  } catch (err) {
    return {
      ok: false,
      text: '',
      mimeType: null,
      httpStatus: err.response?.status || 0,
      contentHash: null,
      error: classifyError(err),
    };
  }
}

async function doFetch(url, timeout) {
  const resp = await axios.get(url, {
    timeout,
    maxRedirects: 3,
    responseType: 'arraybuffer',
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/pdf,text/plain,*/*',
      'Accept-Language': 'en-US,en;q=0.9,es;q=0.8',
    },
    validateStatus: (s) => s < 500,
  });

  if (resp.status >= 400) {
    const error = new Error(`HTTP ${resp.status}`);
    error.response = resp;
    throw error;
  }

  const mimeType = (resp.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const rawBuffer = Buffer.from(resp.data);
  const contentHash = createHash('sha256').update(rawBuffer).digest('hex');

  let text = '';
  if (mimeType.includes('pdf')) {
    text = await extractPDF(rawBuffer);
  } else if (mimeType.includes('html')) {
    text = extractHTML(rawBuffer.toString('utf-8'));
  } else if (mimeType.includes('text/plain')) {
    text = extractPlain(rawBuffer.toString('utf-8'));
  }

  if (!text || text.length < 50) {
    return {
      ok: false,
      text,
      mimeType,
      httpStatus: resp.status,
      contentHash,
      error: text.length === 0 ? 'EMPTY_BODY' : 'DYNAMIC_CONTENT',
    };
  }

  return { ok: true, text, mimeType, httpStatus: resp.status, contentHash, error: null };
}

function classifyError(err) {
  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') return 'TIMEOUT';
  if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') return 'UNREACHABLE';
  const status = err.response?.status;
  if (status === 403) return 'ACCESS_DENIED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN';
}
