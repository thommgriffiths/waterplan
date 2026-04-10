# Water Risk Research CLI — Implementation Plan v2

## 1. Design Philosophy

The core challenge has shifted: we must build a tool that works independently of any specific API. The APIs will arrive later, potentially with wildly different response shapes (REST, GraphQL, paginated, nested, flat). The architecture must treat **all external data sources as pluggable adapters behind stable internal interfaces**. The tool's own logic — orchestration, validation, formatting — must never reference any API-specific field name or URL pattern.

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                      CLI Layer                       │
│                    (index.js)                         │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│                  Orchestrator                        │
│               (researcher.js)                        │
│  For each location × dimension:                      │
│    1. Build query via QueryBuilder                   │
│    2. Call SourceManager (adapters)                   │
│    3. Scrape each URL                                │
│    4. Validate excerpts                              │
│    5. Return normalized results                      │
└──┬────────────┬──────────────┬───────────────────────┘
   │            │              │
   ▼            ▼              ▼
┌────────┐ ┌──────────┐ ┌───────────┐
│ Source  │ │ Scraper  │ │ Validator │
│Manager │ │          │ │           │
└──┬─────┘ └──────────┘ └───────────┘
   │
   ▼
┌─────────────────────────────────────┐
│         Adapter Layer               │
│  ┌───────────┐  ┌───────────┐       │
│  │ Adapter A │  │ Adapter B │  ...  │
│  └───────────┘  └───────────┘       │
│  Each adapter normalizes one API    │
│  into the internal SearchResult     │
│  contract.                          │
└─────────────────────────────────────┘
```

---

## 3. Project Structure

```
water-risk-tool/
├── src/
│   ├── index.js                    # CLI entry, arg parsing, top-level flow
│   ├── researcher.js               # Orchestrates per-location research
│   ├── queryBuilder.js             # Builds search queries per dimension
│   │
│   ├── adapters/
│   │   ├── adapterInterface.js     # JSDoc contract + validation helper
│   │   ├── exampleAdapter.js       # Reference implementation (mock/stub)
│   │   └── README.md              # Guide for writing new adapters
│   │
│   ├── sources/
│   │   ├── sourceManager.js        # Loads adapters, fans out queries, merges results
│   │   └── sourceRegistry.js       # Config: which adapters to use, priority, per-dimension routing
│   │
│   ├── scraper/
│   │   ├── scraper.js              # Fetches URL → plain text
│   │   └── extractors.js           # Per-content-type text extraction (HTML, PDF stub)
│   │
│   ├── validation/
│   │   └── validator.js            # Excerpt verification (exact, normalized, fuzzy)
│   │
│   ├── output/
│   │   ├── formatter.js            # Builds Markdown report
│   │   └── writer.js               # Writes to stdout / file
│   │
│   └── utils/
│       ├── logger.js               # Leveled logging (debug/info/warn/error)
│       ├── retry.js                # Generic retry with backoff
│       ├── normalizeText.js        # Shared text normalization (whitespace, unicode, case)
│       └── errors.js               # Custom error classes
│
├── config/
│   ├── default.json                # Timeouts, retry counts, fuzzy thresholds, adapter list
│   └── adapters.json               # Per-adapter config (API keys, base URLs, rate limits)
│
├── locations.json                  # Input
├── output/                         # Generated reports
├── tests/
│   ├── unit/
│   │   ├── validator.test.js
│   │   ├── queryBuilder.test.js
│   │   ├── sourceManager.test.js
│   │   └── formatter.test.js
│   └── integration/
│       └── mockAdapter.test.js     # Full pipeline with mock adapter
│
├── package.json
└── README.md
```

---

## 4. Internal Data Contracts

These are the shapes that flow through the system. Every adapter must output these. Every downstream module consumes only these. This is the most critical section — it's the seam between "unknown API" and "known tool logic."

### 4.1 `SearchResult` — What an adapter returns

```js
/**
 * @typedef {Object} SearchResult
 * @property {string}  title       - Title of the result / page
 * @property {string}  url         - Fully qualified URL to the source
 * @property {string}  snippet     - Short text excerpt returned by the API
 *                                   (will be used as the "Excerpt" candidate)
 * @property {string}  source      - Human-readable name of the API/source
 *                                   (e.g. "WRI Aqueduct API", "NewsAPI")
 * @property {number}  relevance   - Adapter's confidence score, 0-1.
 *                                   Used by SourceManager to rank/dedupe.
 *                                   If the API provides no score, default 0.5.
 * @property {Object}  [meta]      - Optional bag for adapter-specific raw data.
 *                                   Never read by core logic. Useful for debugging.
 */
```

**Why `relevance`?** Different APIs may return overlapping results. The `SourceManager` needs a way to rank and deduplicate. If an API provides a relevance/confidence score, the adapter maps it to 0-1. If not, it defaults to 0.5 and the `SourceManager` falls back to order-of-appearance.

**Why `meta`?** We don't know the API shapes yet. Adapters can stash the full raw response here so developers can inspect it during debugging without polluting the core contract.

### 4.2 `ResearchResult` — What the orchestrator produces per data point

```js
/**
 * @typedef {Object} ResearchResult
 * @property {string}  dimension       - "water_stress" | "incidents" | "regulations"
 * @property {string}  data            - The factual claim / data point
 * @property {string}  sourceUrl       - URL of the source
 * @property {string}  sourceName      - Human-readable source name
 * @property {string}  excerpt         - Text excerpt attributed to the source
 * @property {string}  validationStatus - "MATCH_FOUND" | "FUZZY_MATCH" | "NOT_FOUND"
 *                                        | "FETCH_FAILED" | "UNSUPPORTED_FORMAT"
 * @property {number}  [fuzzyScore]    - Similarity score if fuzzy matched
 * @property {string}  [errorDetail]   - Reason string if validation failed
 */
```

### 4.3 `LocationReport` — Aggregated per location

```js
/**
 * @typedef {Object} LocationReport
 * @property {Object}  location        - { name, region, country }
 * @property {ResearchResult[]} results - All data points, grouped by dimension
 * @property {Object}  summary         - { total, passed, failed, errors }
 */
```

---

## 5. Module Specifications

### 5.1 `adapters/adapterInterface.js`

This file defines and enforces the adapter contract. It's not a class to extend — it's a **validation wrapper** that any adapter is run through at registration time.

```js
// Responsibilities:
// 1. Export a JSDoc typedef (SearchResult above)
// 2. Export a function `wrapAdapter(adapterModule)` that:
//    a. Checks adapterModule exposes: { name: string, search: async function }
//    b. Returns a wrapped version whose `search()` output is validated at runtime:
//       - Throws if any result is missing title/url/snippet
//       - Coerces missing `relevance` to 0.5
//       - Coerces missing `source` to adapter.name
//    c. Catches adapter exceptions and returns [] + logs error (never crashes pipeline)
```

**Doubt: runtime validation vs TypeScript?** I chose runtime validation with a wrapper function over TypeScript interfaces. Reason: the functional team may not use TypeScript, and runtime validation catches real adapter bugs during development. If the team prefers TS, this wrapper becomes a type definition instead — the architecture doesn't change.

### 5.2 `adapters/exampleAdapter.js` — Reference Adapter

A fully functional mock adapter that returns hardcoded results. Serves three purposes:

1. Lets the team run the full pipeline end-to-end before any real API is integrated.
2. Serves as a template for writing real adapters.
3. Used in integration tests.

```js
// Exports:
module.exports = {
  name: 'example-mock',

  /**
   * @param {string} query - Search query string
   * @param {Object} options - { maxResults: number, dimension: string }
   * @returns {Promise<SearchResult[]>}
   */
  async search(query, options) {
    // Return hardcoded results based on keywords in query
    // e.g., if query contains "Mexicali" and dimension is "water_stress",
    // return mock WRI-like results
  }
};
```

### 5.3 `adapters/README.md` — Adapter Authoring Guide

A document for whoever integrates the real APIs. Contents:

1. The `SearchResult` contract with field-by-field explanation.
2. The two things an adapter must export: `name` (string) and `search` (async function).
3. How to handle: pagination (fetch all pages inside the adapter, return flat array), authentication (read keys from `config/adapters.json` via `config` param passed at init), rate limiting (adapters should respect their own limits internally; the `SourceManager` also applies a global concurrency cap).
4. Example: step-by-step walkthrough of writing an adapter for a hypothetical API.
5. Testing: how to add the adapter to the mock test suite.

### 5.4 `sources/sourceManager.js`

The brain of the source layer. It doesn't know what any API looks like — it only knows adapters.

```js
// Responsibilities:
// 1. On init: load adapter modules listed in config/adapters.json
//    Wrap each through adapterInterface.wrapAdapter()
// 2. Expose: async search(query, options) → SearchResult[]
//    a. Fan out query to all registered adapters (or filtered subset per dimension,
//       based on sourceRegistry config)
//    b. Await all results (with per-adapter timeout from config)
//    c. Merge all results into one array
//    d. Deduplicate by URL (keep highest relevance)
//    e. Sort by relevance descending
//    f. Truncate to options.maxResults
//    g. Return
```

**Key design decision: fan-out strategy.** All adapters for a given dimension receive the same query simultaneously. We `Promise.allSettled()` so one failing adapter doesn't block others. Failed adapters log a warning and contribute zero results — the pipeline continues.

**Doubt: should adapters be called sequentially with fallback, or in parallel?** Chose parallel (`Promise.allSettled`) because we want multi-source coverage, not just the first success. Every adapter that responds contributes data. This also means the pipeline is only as slow as the slowest adapter (bounded by timeout), not the sum of all.

### 5.5 `sources/sourceRegistry.js`

Configuration mapping: which adapters serve which dimensions.

```js
// Loaded from config, not hardcoded. Example config shape:
{
  "water_stress": {
    "adapters": ["wri-adapter", "wwf-adapter"],  // adapter names
    "queriesPerAdapter": 2,                       // how many query variants to send
    "minSources": 2                               // minimum distinct sources needed
  },
  "incidents": {
    "adapters": ["news-adapter", "general-search-adapter"],
    "queriesPerAdapter": 2,
    "minSources": 2
  },
  "regulations": {
    "adapters": ["gov-adapter", "general-search-adapter"],
    "queriesPerAdapter": 2,
    "minSources": 2
  }
}
```

For MVP with only the mock adapter, all dimensions route to `example-mock`. When real APIs arrive, the team edits this config file — no code changes needed.

### 5.6 `queryBuilder.js`

Generates search query strings per location × dimension. Isolated so query logic is testable and tunable without touching orchestration.

```js
/**
 * @param {Object} location - { name, region, country }
 * @param {string} dimension - "water_stress" | "incidents" | "regulations"
 * @param {number} variant - 0-based index for query variation
 * @returns {string} query string
 */
function buildQuery(location, dimension, variant) { ... }
```

**Query strategy per dimension, two variants each:**

| Dimension | Variant 0 | Variant 1 |
|---|---|---|
| water_stress | `water stress scarcity {name} {region}` | `water risk baseline {name} {country}` |
| incidents | `water protest conflict crisis {name}` | `water dispute strike shortage {name} {region}` |
| regulations | `water regulation industrial use {name} {region}` | `water law permit policy {name} {country}` |

Variants ensure we cast a wider net and increase the chance of finding 2+ distinct sources. The adapter receives the raw query string — it's up to the adapter to use it however its underlying API expects (as a search query, as keywords, as filter params, etc). **This is important**: the adapter may need to decompose or transform the query. That's the adapter's job, not `queryBuilder`'s.

### 5.7 `scraper/scraper.js`

Fetches a URL and returns plain text content. Completely independent of the adapter layer — it operates on URLs from `SearchResult.url`.

```js
/**
 * @param {string} url
 * @returns {Promise<ScrapeResult>}
 *
 * @typedef {Object} ScrapeResult
 * @property {boolean} ok
 * @property {string}  text      - Extracted visible text (empty string on failure)
 * @property {string}  mimeType  - Detected content type
 * @property {number}  httpStatus
 * @property {string}  [error]   - Error message if ok=false
 */
async function fetchText(url) { ... }
```

**Internal flow:**

1. `GET` request via `axios` with:
   - Timeout: configurable, default 10s.
   - User-Agent: realistic browser string.
   - `Accept`: `text/html,application/xhtml+xml`.
   - Follow redirects (max 3).
2. Check `Content-Type` of response.
3. Route to appropriate extractor (see below).
4. Wrap in retry logic (from `utils/retry.js`).

**Error classification:**

| HTTP Status / Error | `ok` | `error` value |
|---|---|---|
| 200 + text extracted | true | — |
| 200 + empty body | false | `EMPTY_BODY` |
| 403 | false | `ACCESS_DENIED` |
| 404 | false | `NOT_FOUND` |
| 429 | false | `RATE_LIMITED` |
| 5xx | false | `SERVER_ERROR` |
| Timeout | false | `TIMEOUT` |
| DNS/connection fail | false | `UNREACHABLE` |
| Unsupported MIME type | false | `UNSUPPORTED_FORMAT:{mime}` |

### 5.8 `scraper/extractors.js`

Content-type-specific text extraction. Separated from `scraper.js` for clarity and extensibility.

```js
// Registry of extractors by MIME type pattern
const extractors = {
  'text/html': extractHTML,       // cheerio: strip <script>, <style>, <nav>, <footer>, get .text()
  'application/pdf': extractPDF,  // MVP: returns null (unsupported). Add-on: pdf-parse
  'text/plain': extractPlain,     // Return as-is
  'default': null                 // Unsupported
};

function extractHTML(rawHTML) → string  // returns visible text
function extractPlain(rawText) → string
```

**HTML extraction detail (using cheerio):**

1. Load HTML into cheerio.
2. Remove elements: `script`, `style`, `noscript`, `nav`, `footer`, `header`, `aside`, `iframe`.
3. Get text from `body`, or from `main`/`article` if they exist (prefer narrower scope for cleaner text).
4. Collapse whitespace.
5. Return.

### 5.9 `validation/validator.js`

The core data integrity module. Three-pass validation.

```js
/**
 * @param {string} excerpt   - The snippet/excerpt to verify
 * @param {string} pageText  - Full extracted text from the page
 * @returns {ValidationResult}
 *
 * @typedef {Object} ValidationResult
 * @property {string}  status    - "MATCH_FOUND" | "FUZZY_MATCH" | "NOT_FOUND"
 * @property {string}  method    - "exact" | "normalized" | "fuzzy"
 * @property {number}  [score]   - Similarity score (only for fuzzy)
 */
function validate(excerpt, pageText) { ... }
```

**Pass 1 — Exact match:**
`pageText.includes(excerpt)` → if true, return `MATCH_FOUND`, method `exact`.

**Pass 2 — Normalized match:**
Apply `normalizeText()` to both strings (see utils below), then `includes()`.
Catches: extra whitespace, curly quotes vs straight quotes, unicode normalization, case differences.

**Pass 3 — Fuzzy sliding window:**
1. Split `pageText` into overlapping windows of `excerpt.length ± 20%` characters.
2. For each window, compute Dice coefficient against normalized excerpt using `string-similarity`.
3. Track best score.
4. If best score ≥ threshold (configurable, default 0.82), return `FUZZY_MATCH` with score.
5. Otherwise return `NOT_FOUND`.

**Doubt: sliding window granularity.** Character-level windows with step size of `excerpt.length / 2` balance accuracy and performance. For a typical 200-char excerpt against a 50,000-char page, that's ~500 comparisons — fast enough. If performance becomes an issue at scale, we can switch to sentence-level windows using a sentence splitter.

**Doubt: fuzzy threshold value.** 0.82 is a starting point. Too low → false positives (unrelated text matches). Too high → false negatives (legitimate matches with minor changes missed). Made configurable in `config/default.json` so it can be tuned after initial testing.

### 5.10 `utils/normalizeText.js`

Shared text normalization used by both validator and scraper.

```js
function normalizeText(str) {
  return str
    .normalize('NFKD')                    // Unicode normalization
    .replace(/[\u2018\u2019]/g, "'")       // Curly single quotes
    .replace(/[\u201C\u201D]/g, '"')       // Curly double quotes
    .replace(/[\u2013\u2014]/g, '-')       // En/em dashes
    .replace(/\s+/g, ' ')                  // Collapse whitespace
    .trim()
    .toLowerCase();
}
```

### 5.11 `researcher.js` — Orchestrator

This is the main pipeline per location. It knows the flow but delegates every step.

```js
/**
 * @param {Object} location
 * @param {SourceManager} sourceManager
 * @param {Object} config
 * @returns {Promise<LocationReport>}
 */
async function processLocation(location, sourceManager, config) {
  const dimensions = ['water_stress', 'incidents', 'regulations'];
  const results = [];

  for (const dimension of dimensions) {
    const dimResults = await processDimension(location, dimension, sourceManager, config);
    results.push(...dimResults);
  }

  return {
    location,
    results,
    summary: buildSummary(results)
  };
}
```

**`processDimension` flow:**

```
1. Generate query variants via queryBuilder (variant 0 and 1)
2. For each variant:
     a. Call sourceManager.search(query, { dimension, maxResults: 3 })
3. Merge results from both variants
4. Deduplicate by URL
5. Take top N by relevance (N = config.maxSourcesPerDimension, default 3)
6. For each SearchResult:
     a. Call scraper.fetchText(result.url)
     b. If fetch failed → record ResearchResult with validationStatus = "FETCH_FAILED"
     c. If fetch succeeded → call validator.validate(result.snippet, pageText)
     d. Build ResearchResult object
7. Check: did we get ≥ 2 distinct sources with successful validation?
     - If yes → done
     - If no → log warning, proceed with what we have
8. Return ResearchResult[]
```

**Doubt: what is the `data` field in `ResearchResult` without AI?** For MVP, `data` = `snippet` (the search result snippet). The excerpt and data will be identical. When AI is added, the LLM generates a synthesized `data` statement and independently selects the best `excerpt` from the page. Document this clearly in code comments so the functional team understands the planned evolution.

### 5.12 `output/formatter.js`

Builds Markdown matching the spec's format exactly.

```js
/**
 * @param {LocationReport[]} reports
 * @returns {string} Markdown string
 */
function formatReport(reports) { ... }
```

**Output structure:**

```markdown
# Water Risk Research Report
Generated: {ISO timestamp}
Locations processed: {n}
Overall validation: {passed}/{total} checks passed

---

## 📍 Location: {name}, {region}, {country}

### 💧 Water Stress

**Data point 1:**
- **Data:** "{data}"
- **Source:** [{sourceName}]({sourceUrl})
- **Excerpt:** "{excerpt}"
- **Validation:** ✅ MATCH FOUND

**Data point 2:**
- ...

### ⚠️ Incidents
...

### 📜 Regulations
...

---
(next location)
```

### 5.13 `output/writer.js`

Handles output destinations. MVP: console + file.

```js
async function write(markdown, config) {
  // Always write to stdout
  console.log(markdown);

  // Write to file
  const outPath = path.join(config.outputDir, `report-${timestamp}.md`);
  await fs.writeFile(outPath, markdown, 'utf-8');
  logger.info(`Report written to ${outPath}`);
}
```

### 5.14 `utils/retry.js`

```js
/**
 * @param {Function} fn - Async function to retry
 * @param {Object} options - { maxRetries: 2, baseDelay: 1000, shouldRetry: (err) => bool }
 */
async function withRetry(fn, options) {
  // Exponential backoff: delay = baseDelay * 2^attempt
  // shouldRetry callback lets callers skip retry for 404s (no point retrying)
  // but retry on 429/5xx/timeouts
}
```

### 5.15 `utils/errors.js`

Custom error classes for clear error handling upstream.

```js
class AdapterError extends Error { ... }     // Adapter-level failure
class ScraperError extends Error { ... }     // Fetch/parse failure
class ValidationError extends Error { ... } // Should never throw — but just in case
class ConfigError extends Error { ... }      // Missing config, bad adapter registration
```

### 5.16 `utils/logger.js`

Leveled logger. MVP: wraps `console` with `[DEBUG]`, `[INFO]`, `[WARN]`, `[ERROR]` prefixes. Log level configurable via `config/default.json` or `LOG_LEVEL` env var.

```js
// Usage:
logger.debug('Fetching URL', { url });        // Hidden unless LOG_LEVEL=debug
logger.info('Location processed', { name });  // Default visible
logger.warn('Adapter returned 0 results', { adapter, query });
logger.error('Scrape failed', { url, status });
```

### 5.17 `index.js` — Entry Point

```js
// 1. Load config (config/default.json + config/adapters.json)
// 2. Load locations from locations.json (or path from CLI arg)
// 3. Initialize SourceManager with configured adapters
// 4. For each location (sequential):
//      report = await researcher.processLocation(location, sourceManager, config)
//      reports.push(report)
// 5. markdown = formatter.formatReport(reports)
// 6. writer.write(markdown, config)
// 7. Exit with code 0 (success) or 1 (if any location had zero valid results)
```

**CLI arguments (minimal, via `process.argv` — no library needed for MVP):**

- `--input <path>` — location file, default `./locations.json`
- `--output <dir>` — output directory, default `./output`
- `--verbose` — sets log level to debug

---

## 6. Configuration Files

### `config/default.json`

```json
{
  "scraper": {
    "timeoutMs": 10000,
    "maxRedirects": 3,
    "userAgent": "Mozilla/5.0 (compatible; WaterRiskBot/1.0)"
  },
  "retry": {
    "maxRetries": 2,
    "baseDelayMs": 1000
  },
  "validation": {
    "fuzzyThreshold": 0.82
  },
  "research": {
    "maxSourcesPerDimension": 3,
    "minSourcesPerDimension": 2,
    "queryVariants": 2
  },
  "output": {
    "dir": "./output"
  },
  "logLevel": "info"
}
```

### `config/adapters.json`

```json
{
  "adapters": [
    {
      "name": "example-mock",
      "module": "./adapters/exampleAdapter.js",
      "enabled": true,
      "config": {}
    }
  ]
}
```

When real APIs arrive, the team adds entries here with API-specific config (keys, base URLs, etc.), writes the adapter file, and enables it. **Zero changes to core logic.**

---

## 7. How to Integrate a New API (Adapter Workflow)

This is the procedure the functional team follows when an API is provided:

1. **Create** `src/adapters/myNewAdapter.js`.
2. **Export** `{ name: 'my-api', search: async (query, options) => SearchResult[] }`.
3. **Inside `search`**: call the API however it needs to be called, then map every result to the `SearchResult` shape (`title`, `url`, `snippet`, `source`, `relevance`). Stash raw response in `meta` if desired.
4. **Register** in `config/adapters.json` with any API-specific config (keys, endpoints).
5. **Route** in `sourceRegistry.js`: assign the adapter to the relevant dimensions.
6. **Test**: run the pipeline with `--verbose`. The `adapterInterface` wrapper will catch any contract violations at runtime with clear error messages.

---

## 8. Testing Strategy

### Unit Tests

| Module | What to test |
|---|---|
| `queryBuilder` | Correct query generation for all dimension × variant combinations |
| `validator` | Exact match, normalized match, fuzzy match at various thresholds, edge cases (empty strings, very short excerpts, unicode) |
| `normalizeText` | Quote replacement, whitespace collapsing, unicode normalization |
| `adapterInterface` | Rejects adapters missing `name`/`search`, coerces defaults, catches thrown errors |
| `sourceManager` | Deduplication by URL, relevance sorting, handles adapter timeouts, handles all-adapters-fail |
| `formatter` | Output matches expected Markdown structure |

### Integration Test

A single test that runs the full pipeline with the mock adapter, asserting:
- All 3 locations processed.
- All 3 dimensions per location have results.
- Validation statuses are present.
- Output Markdown is parseable and complete.

### Test runner

`node --test` (Node.js built-in test runner, available since Node 18). Zero additional dependencies for testing.

---

## 9. Planned Add-ons (Post-MVP)

Each is scoped to not require changes to the core pipeline.

| Add-on | Where it plugs in | Implementation sketch |
|---|---|---|
| **Caching** | `scraper.js` wraps fetch in a cache-check. `sourceManager` wraps adapter calls in a cache-check. | File-based cache in `.cache/` directory. Key = SHA-256 of URL or query. Value = JSON with response + timestamp. TTL configurable (default 24h). Check before fetch; write after successful fetch. |
| **CSV export** | `output/` — new `csvWriter.js` alongside `writer.js` | Flatten `LocationReport[]` into rows. Use `json2csv` or manual CSV string building. One row per `ResearchResult`. |
| **PDF export** | `output/` — new `pdfWriter.js` | Convert Markdown to PDF via `md-to-pdf` or `pdfkit`. |
| **AI summarization** | `researcher.js` — after scraping, before building `ResearchResult` | Call LLM with page text + dimension context. LLM returns `{ data: string, excerpt: string }`. Replace snippet-based data/excerpt with LLM output. |
| **AI self-critique** | `researcher.js` — after AI summarization | Second LLM call: "Does this excerpt from this URL actually support this claim? Answer yes/no with reasoning." Acts as a pre-validator before the text-matching validator. |
| **Headless browser** | `scraper.js` — fallback path | If `extractHTML` returns empty/near-empty text and HTTP status was 200, retry with Puppeteer. Lazy-load Puppeteer only when needed. |
| **PDF scraping** | `extractors.js` — implement `extractPDF` | Use `pdf-parse` library. Extract text, feed to same validation pipeline. |
| **Parallel processing** | `index.js` — replace sequential loop | Use `p-limit` with configurable concurrency (default 3). Each location is an independent unit, so parallelism is trivial once rate limits are managed. |

---

## 10. Dependencies

| Package | Purpose | Required for |
|---|---|---|
| `axios` | HTTP client | Scraper |
| `cheerio` | HTML → text | Scraper/extractors |
| `string-similarity` | Dice coefficient for fuzzy matching | Validator |
| `dotenv` | Environment variable loading | API keys |

4 runtime dependencies. No framework, no TypeScript compilation, no build step.

**Dev dependencies:** None for MVP (uses Node built-in test runner).

---

## 11. Open Questions for the Functional Team

1. **API response shapes**: When APIs are provided, do they return URLs + snippets (search-engine-like), or structured data without URLs (database-like)? If the latter, the scraper/validator step may be skipped for that source, and the adapter would need to return a `directData: true` flag. The pipeline would handle this branch.

2. **Authentication patterns**: Will APIs use API keys, OAuth, or session tokens? The adapter config in `adapters.json` supports arbitrary config objects, but OAuth flows would need a separate auth module.

3. **Rate limits**: Are there known rate limits per API? The `sourceManager` can enforce per-adapter concurrency caps if configured, but we need the numbers.

4. **Language**: Some locations (Mexico) will have sources in Spanish. The current plan treats all text as opaque strings — validation works regardless of language. But query building might need language-specific variants. Should we add a `language` field to the location input?

5. **Minimum viable output**: Is the spec's format (Markdown with emoji dimensions) the final format, or should we plan for structured JSON output as well? JSON output is trivial to add (just serialize `LocationReport[]`) and would be useful for downstream tooling.