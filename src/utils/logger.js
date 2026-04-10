const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

let currentLevel = LEVELS.info;

function setLevel(level) {
  currentLevel = LEVELS[level] ?? LEVELS.info;
}

function log(level, ...args) {
  if (LEVELS[level] >= currentLevel) {
    const prefix = `[${level.toUpperCase()}]`;
    const method = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log';
    console[method](prefix, ...args);
  }
}

export default {
  setLevel,
  debug: (...args) => log('debug', ...args),
  info: (...args) => log('info', ...args),
  warn: (...args) => log('warn', ...args),
  error: (...args) => log('error', ...args),
};
