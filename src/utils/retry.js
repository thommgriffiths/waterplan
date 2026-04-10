import logger from './logger.js';

export default async function withRetry(fn, options = {}) {
  const { maxRetries = 2, baseDelayMs = 1000, shouldRetry = () => true, label = 'operation' } = options;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !shouldRetry(err)) throw err;
      const delay = baseDelayMs * Math.pow(2, attempt);
      logger.debug(`Retrying ${label} in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`, err.message);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}
