export class AdapterError extends Error {
  constructor(adapterName, message, cause) {
    super(`[${adapterName}] ${message}`);
    this.name = 'AdapterError';
    this.adapterName = adapterName;
    if (cause) this.cause = cause;
  }
}

export class RetrievalError extends Error {
  constructor(url, message, cause) {
    super(`[Retrieval] ${url}: ${message}`);
    this.name = 'RetrievalError';
    this.url = url;
    if (cause) this.cause = cause;
  }
}

export class ConfigError extends Error {
  constructor(message) {
    super(`[Config] ${message}`);
    this.name = 'ConfigError';
  }
}
