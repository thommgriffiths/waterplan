# Water Risk Research CLI — Implementation Plan v2

> Supersedes `deprecated/Implementation-plan-v01.md`.  
> Incorporates all corrections from the functional team analysis (`deprecated/implementation-plan-analysis.md`) and integrates the curated API inventory from `api-sources-*.md`.

---

## 1. Design Philosophy

The system is an **evidence-processing and claim-verification engine**, not a search-and-snippet matcher.

v1 centered the pipeline on `SearchResult → scrape URL → validate snippet`. That model is too narrow. Our curated API sources return structured indicators (WRI Aqueduct scores), geospatial layers (CONAGUA GIS), time series (USGS streamflow), event databases (GDELT), and regulatory records (REPDA concessions) — most of which have no "snippet" at all. The architecture must treat **all evidence shapes as first-class**, not force everything through a title/url/snippet contract.

Three non-negotiable principles:

1. **Evidence, not results.** The internal contract is `EvidenceRecord`, not `SearchResult`. Evidence carries provenance, trust tier, geography precision, freshness, and content hash.
2. **Claims require multi-source support.** The two-source minimum is enforced at the **claim level**, not the dimension level. A claim may only be emitted if backed by ≥2 independent evidence records (or explicitly flagged as single-source provisional).
3. **Per-dimension research strategies.** Water stress is metric/geospatial-driven. Incidents are event/news-driven. Regulations are jurisdiction/document-driven. Each dimension has its own query strategy, preferred source types, freshness policy, and validation requirements.

---

## 2. Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                         CLI Layer                            │
│                        (index.js)                            │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│                  Input Normalization                          │
│               (locationNormalizer.js)                         │
│  Resolve: country, state, municipality, lat/lon,             │
│           basin/aquifer, jurisdiction, aliases                │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│                     Orchestrator                             │
│                   (researcher.js)                            │
│  For each location × dimension:                              │
│    1. Select research strategy                               │
│    2. Build queries via QueryStrategy                        │
│    3. Fan out to SourceManager (adapters)                    │
│    4. Normalize into EvidenceRecords                         │
│    5. Retrieve & extract content where needed                │
│    6. Verify evidence                                        │
│    7. Construct claims from evidence bundles                 │
│    8. Return LocationReport                                  │
└──┬──────────┬──────────┬──────────┬──────────┬──────────────┘
   │          │          │          │          │
   ▼          ▼          ▼          ▼          ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐
│ Source  │ │Retriev-│ │Evidence│ │ Claim  │ │  Verify  │
│Manager │ │  er    │ │Normal- │ │Builder │ │          │
│        │ │        │ │izer   │ │        │ │          │
└──┬─────┘ └────────┘ └────────┘ └────────┘ └──────────┘
   │
   ▼
┌──────────────────────────────────────────────────────────────┐
│                      Adapter Layer                           │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │
│  │  WRI        │ │  CONAGUA    │ │  GDELT      │  ...       │
│  │  Aqueduct   │ │  SIGA GIS   │ │  Events     │            │
│  └─────────────┘ └─────────────┘ └─────────────┘            │
│  Each adapter normalizes one source into AdapterOutput       │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Project Structure

```
water-risk-tool/
├── src/
│   ├── index.js                        # CLI entry, arg parsing, top-level flow
│   ├── researcher.js                   # Orchestrates per-location research
│   │
│   ├── location/
│   │   └── locationNormalizer.js        # Resolve/normalize location metadata
│   │
│   ├── query/
│   │   ├── queryStrategy.js            # Per-dimension query strategy dispatcher
│   │   └── templates/
│   │       ├── waterStress.js          # Query templates for water stress
│   │       ├── incidents.js            # Query templates for incidents
│   │       └── regulations.js          # Query templates for regulations
│   │
│   ├── adapters/
│   │   ├── adapterInterface.js         # Contract validation wrapper
│   │   ├── mockAdapter.js              # Reference mock for testing
│   │   ├── wriAqueductAdapter.js       # WRI Aqueduct 4.0 (GIS/CSV data)
│   │   ├── conaguaSigaAdapter.js       # CONAGUA SIGA GIS ArcGIS REST
│   │   ├── conaguaCkanAdapter.js       # datos.gob.mx CKAN API
│   │   ├── gdeltAdapter.js            # GDELT event/article search
│   │   ├── openMeteoAdapter.js        # Open-Meteo precipitation/drought
│   │   ├── worldBankAdapter.js        # World Bank indicators API
│   │   ├── usgsAdapter.js             # USGS Water Services (Chandler AZ)
│   │   └── webSearchAdapter.js        # Generic web search fallback
│   │
│   ├── sources/
│   │   ├── sourceManager.js            # Loads adapters, fans out queries, merges
│   │   └── sourceRegistry.js           # Dimension → adapter routing config
│   │
│   ├── evidence/
│   │   ├── evidenceNormalizer.js        # Raw adapter output → EvidenceRecord
│   │   ├── deduplicator.js             # Multi-level dedup (URL, content hash, semantic)
│   │   └── relevanceScorer.js          # Internal scoring (not adapter-native scores)
│   │
│   ├── retrieval/
│   │   ├── retriever.js                # Fetch URL → content, with fallback chain
│   │   └── extractors.js              # Per-content-type extraction (HTML, PDF, text)
│   │
│   ├── verification/
│   │   ├── excerptVerifier.js          # 3-pass text matching (exact, normalized, fuzzy)
│   │   ├── metadataVerifier.js         # Geography/date/jurisdiction alignment
│   │   └── independenceChecker.js      # Are two evidence items truly independent?
│   │
│   ├── claims/
│   │   ├── claimBuilder.js             # Construct claims from evidence bundles
│   │   └── claimTemplates.js           # Per-dimension claim templates
│   │
│   ├── output/
│   │   ├── formatter.js                # Markdown report
│   │   ├── writer.js                   # Stdout + file output
│   │   └── auditLog.js                # JSONL structured run artifacts
│   │
│   └── utils/
│       ├── logger.js                   # Leveled logging (debug/info/warn/error)
│       ├── retry.js                    # Generic retry with backoff
│       ├── normalizeText.js            # Shared text normalization
│       └── errors.js                   # Custom error classes
│
├── config/
│   ├── default.json                    # Timeouts, thresholds, adapter list, strategies
│   └── adapters.json                   # Per-adapter config (API keys, base URLs, limits)
│
├── locations.json                      # Input locations
├── output/                             # Generated reports
├── tests/
│   ├── unit/
│   │   ├── excerptVerifier.test.js
│   │   ├── queryStrategy.test.js
│   │   ├── evidenceNormalizer.test.js
│   │   ├── deduplicator.test.js
│   │   ├── relevanceScorer.test.js
│   │   ├── claimBuilder.test.js
│   │   ├── formatter.test.js
│   │   └── locationNormalizer.test.js
│   ├── integration/
│   │   ├── fullPipeline.test.js        # End-to-end with mock adapter
│   │   └── adapterContract.test.js     # Contract tests for all adapters
│   └── fixtures/
│       ├── pages/                      # Real HTML/PDF snapshots for extraction tests
│       └── evidence/                   # Deterministic evidence for golden-file tests
│
├── package.json
└── README.md
```

---

## 4. Internal Data Contracts

### 4.1 `AdapterOutput` — What an adapter returns

Each adapter returns an array of these. This is the boundary between "unknown source shape" and "known internal logic."

```js
/**
 * @typedef {Object} AdapterOutput
 * @property {string}   title          - Title or label of the data point
 * @property {string}   [url]          - URL to the source (optional for structured APIs)
 * @property {string}   [snippet]      - Text excerpt if source is document-based
 * @property {*}        [rawValue]     - Raw structured value (e.g., stress score 4.8)
 * @property {string}   [unit]         - Unit for rawValue (e.g., "score 0-5", "m³/year")
 * @property {string}   source         - Human-readable source name
 * @property {string}   sourceType     - "government" | "ngo" | "research" | "news" | "market"
 * @property {string}   [observedAt]   - ISO date when the data was observed/measured
 * @property {string}   [publishedAt]  - ISO date when the data was published
 * @property {string}   [jurisdiction] - Jurisdiction (e.g., "Mexico/Baja California/Mexicali")
 * @property {string}   [language]     - ISO language code (e.g., "es", "en")
 * @property {number}   adapterScore   - Adapter-native relevance, 0-1 (raw, not comparable)
 * @property {boolean}  directData     - true if data is authoritative and needs no scrape
 * @property {Object}   [meta]         - Adapter-specific raw response for debugging
 */
```

**Key change from v1:** `directData` flag. When an adapter returns structured data from an authoritative API (e.g., WRI Aqueduct stress score), the retrieval/scraping step is skipped — the data is its own evidence. The pipeline branches on this flag.

### 4.2 `EvidenceRecord` — Normalized evidence flowing through the pipeline

```js
/**
 * @typedef {Object} EvidenceRecord
 * @property {string}   id              - Unique evidence ID (uuid)
 * @property {string}   dimension       - "water_stress" | "incidents" | "regulations"
 * @property {string}   sourceName      - Human-readable source name
 * @property {string}   sourceType      - "government" | "ngo" | "research" | "news" | "market"
 * @property {string}   trustTier       - "high" | "medium" | "low"
 * @property {string}   [url]           - Source URL (if applicable)
 * @property {string}   [canonicalUrl]  - Normalized URL (stripped tracking params, etc.)
 * @property {string}   title           - Title of the evidence
 * @property {string}   [excerpt]       - Text excerpt (for document-based evidence)
 * @property {*}        [rawValue]      - Structured value (for metric-based evidence)
 * @property {string}   [unit]          - Unit of rawValue
 * @property {string}   [observedAt]    - When the underlying data was observed
 * @property {string}   [publishedAt]   - When the source was published
 * @property {string}   [jurisdiction]  - Resolved jurisdiction string
 * @property {string}   locationMatch   - "exact" | "municipality" | "state" | "country" | "basin"
 * @property {string}   language        - ISO language code
 * @property {string}   retrievalMethod - "api" | "scrape" | "download" | "cached"
 * @property {string}   extractionMethod - "structured" | "html" | "pdf" | "plain"
 * @property {Object}   verification    - { status, method, score?, errorDetail? }
 * @property {string}   [contentHash]   - SHA-256 of fetched content (for dedup/audit)
 * @property {number}   internalScore   - Recomputed relevance score (0-1)
 * @property {Object}   [rawMeta]       - Pass-through from adapter
 */
```

### 4.3 `ClaimRecord` — A constructed, evidence-backed statement

```js
/**
 * @typedef {Object} ClaimRecord
 * @property {string}   id                  - Unique claim ID
 * @property {string}   dimension           - "water_stress" | "incidents" | "regulations"
 * @property {string}   claimText           - The asserted statement
 * @property {string}   claimType           - "metric" | "event" | "regulatory" | "general"
 * @property {number}   confidence          - 0-1 aggregate confidence
 * @property {string[]} supportingEvidence  - IDs of supporting EvidenceRecords
 * @property {string[]} contradictingEvidence - IDs of contradicting EvidenceRecords
 * @property {number}   supportCount        - Number of independent supporting sources
 * @property {number}   exactVerifications  - Count of exact/normalized excerpt matches
 * @property {number}   approxVerifications - Count of fuzzy-only matches
 * @property {string}   status              - "supported" | "provisional" | "contested" | "unverified"
 */
```

**Claim statuses:**
- `supported` — ≥2 independent evidence items with at least one exact/normalized verification
- `provisional` — only 1 evidence item, or only fuzzy verifications
- `contested` — evidence items disagree (surfaced explicitly in report)
- `unverified` — evidence found but verification failed or was not possible

### 4.4 `LocationReport` — Aggregated per location

```js
/**
 * @typedef {Object} LocationReport
 * @property {Object}          location   - Normalized location object
 * @property {ClaimRecord[]}   claims     - All claims, grouped by dimension
 * @property {EvidenceRecord[]} evidence  - All evidence records
 * @property {Object}          summary    - { total, supported, provisional, contested, unverified, dataGaps }
 * @property {string[]}        dataGaps   - Dimensions or sub-topics with insufficient evidence
 */
```

---

## 5. Module Specifications

### 5.1 `location/locationNormalizer.js`

Preprocesses each input location into a normalized, enriched object. This is critical for query quality and evidence-location matching.

```js
/**
 * @param {Object} rawLocation - e.g. { name: "Mexicali", region: "Baja California", country: "Mexico" }
 * @returns {Object} normalized location
 */
function normalizeLocation(rawLocation) {
  return {
    name,                // "Mexicali"
    state,               // "Baja California"
    country,             // "Mexico"
    countryCode,         // "MX"
    lat, lon,            // Approximate coordinates for API queries
    basin,               // e.g., "Colorado River Basin" (if derivable)
    aquifer,             // e.g., "Acuífero del Valle de Mexicali" (if derivable)
    jurisdictionPath,    // "Mexico/Baja California/Mexicali"
    aliases,             // ["Mexicali", "Valle de Mexicali"]
    language,            // Primary language: "es" for Mexico, "en" for USA
  };
}
```

For MVP, this can be a static lookup table for the three target locations. The structure allows later extension to geocoding APIs.

### 5.2 `query/queryStrategy.js`

Dispatches to per-dimension query strategies. Each strategy generates locale-aware, multilingual query variants.

```js
/**
 * @param {Object} location - Normalized location
 * @param {string} dimension - "water_stress" | "incidents" | "regulations"
 * @returns {QueryPlan} - { queries: string[], adapterHints: Object }
 */
function buildQueryPlan(location, dimension) { ... }
```

**Water Stress queries** — metric-focused:
- `water stress scarcity risk {name} {state}` (EN)
- `estrés hídrico escasez riesgo {name} {state}` (ES for Mexico)
- `water risk baseline depletion {name} {country}`
- `groundwater aquifer decline {aquifer}` (if known)
- Coordinate-based queries for APIs that accept lat/lon (Open-Meteo, WRI Aqueduct)

**Incidents queries** — event-focused:
- `water protest conflict crisis {name}` (EN)
- `protesta conflicto agua crisis {name}` (ES)
- `water dispute shortage contamination {name} {state}`
- `desabasto hídrico corte agua {name}` (ES, local terms)
- GDELT theme filters: `WATER_SECURITY`, `PROTEST`, `ENV_WATERSCARCITY`
- Temporal focus: last 10 years

**Regulations queries** — jurisdiction-aware:
- `water regulation industrial permit {name} {state}` (EN)
- `regulación agua uso industrial concesión {name} {state}` (ES)
- `water law concession extraction groundwater {state} {country}`
- `NOM SEMARNAT agua descarga industrial` (Mexican standards)
- `veda zona reserva agua {state}` (prohibition/reserve zones)
- REPDA queries filtered by municipality and industrial use type

### 5.3 `adapters/adapterInterface.js`

Validates and wraps adapters at registration time. Same philosophy as v1 but updated for the `AdapterOutput` contract.

```js
/**
 * wrapAdapter(adapterModule) →
 *   1. Checks adapterModule exposes: { name: string, dimensions: string[], search: async fn }
 *   2. Returns wrapped version that:
 *      a. Validates each output has at minimum: title, source, sourceType
 *      b. Coerces missing adapterScore to 0.5
 *      c. Coerces missing directData to false
 *      d. Catches adapter exceptions → returns [] + logs error
 *   3. Never crashes the pipeline
 */
```

New: adapters declare which dimensions they serve via `dimensions: string[]`.

### 5.4 Curated API Adapters

These are the actual adapters for our curated sources. Each is a module exporting `{ name, dimensions, search }`.

#### `wriAqueductAdapter.js` — Water Stress (Primary)

- **Source:** WRI Aqueduct 4.0 dataset
- **Access:** Pre-downloaded GIS data (GeoJSON/CSV from GitHub repo `wri/Aqueduct40`), or GEE queries
- **Returns:** `directData: true` — stress scores, depletion indices, future projections
- **Dimensions:** `['water_stress']`
- **Fields mapped:**
  - `rawValue` → baseline water stress score (0-5)
  - `unit` → "BWS score 0-5"
  - `observedAt` → dataset version date (Aug 2023 for v4)
  - `sourceType` → "research"
  - `trustTier` → "high" (peer-reviewed, CC BY 4.0)
- **Notes:** Sub-basin (HydroSHEDS 6) granularity. Covers all three target locations directly. Lookup by coordinates.

#### `conaguaSigaAdapter.js` — Water Stress, Regulations (Primary)

- **Source:** CONAGUA SIGA GIS ArcGIS REST services
- **Access:** REST queries to `sigagis.conagua.gob.mx/ArcGIS/rest/services/`
- **Returns:** `directData: true` — aquifer availability, veda zones, REPDA concession layers
- **Dimensions:** `['water_stress', 'regulations']`
- **Key services:**
  - `Acuiferos/MapServer` — aquifer availability (disponibilidad)
  - `LocREPDA/MapServer` — water concessions, discharge points, industrial uses
  - Drought layers
- **Fields mapped:**
  - `rawValue` → availability/concession volumes
  - `jurisdiction` → mapped from GIS attributes
  - `sourceType` → "government"
  - `trustTier` → "high" (federal primary publisher)
- **Notes:** Spatial queries by coordinates. JSON responses. No auth required.

#### `conaguaCkanAdapter.js` — Water Stress, Regulations

- **Source:** datos.gob.mx CKAN API (CONAGUA datasets)
- **Access:** REST to `datos.gob.mx/api/3/action/package_search?q=...`
- **Returns:** Mix of `directData` (structured datasets) and document references
- **Dimensions:** `['water_stress', 'regulations']`
- **Notes:** Good for discovering drought risk by municipality, water availability, concession datasets. Data quality can be inconsistent — treat as secondary validation.

#### `gdeltAdapter.js` — Incidents (Primary)

- **Source:** GDELT Project APIs
- **Access:** REST APIs (DOC API, GEO API, Stability Dashboard)
- **Returns:** `directData: false` — events with URLs to source articles requiring scrape/verification
- **Dimensions:** `['incidents']`
- **Fields mapped:**
  - `title` → event/article title
  - `url` → source article URL
  - `snippet` → article excerpt from GDELT
  - `observedAt` → event date
  - `sourceType` → "news"
  - `trustTier` → "medium" (automated extraction, may include duplicates)
- **Key query patterns:**
  - Theme filters: `WATER_SECURITY`, `PROTEST`, `ENV_WATERSCARCITY`
  - Geospatial filtering by lat/lon
  - Stability timeline for trend data
- **Notes:** Best source for the Mexicali 2018 brewery protest, Monterrey water shutoffs. Updated every 15 minutes. Free and open.

#### `openMeteoAdapter.js` — Water Stress (Secondary/Validation)

- **Source:** Open-Meteo API
- **Access:** Free REST, no key. `api.open-meteo.com/v1/...`
- **Returns:** `directData: true` — precipitation, soil moisture, evapotranspiration
- **Dimensions:** `['water_stress']`
- **Fields mapped:**
  - `rawValue` → precipitation sum, soil moisture, ET₀
  - `unit` → "mm", "m³/m³", etc.
  - `observedAt` → date of measurement
  - `sourceType` → "research"
  - `trustTier` → "high" (well-maintained, reanalysis-backed)
- **Notes:** Coordinate-based queries. Historical data from 1940. No rate limits for reasonable use. Excellent for drought context and trend validation.

#### `worldBankAdapter.js` — Water Stress (Validation)

- **Source:** World Bank Water Data API
- **Access:** REST to `api.worldbank.org/v2/country/{code}/indicator/{id}?format=json`
- **Returns:** `directData: true` — country-level water indicators
- **Dimensions:** `['water_stress']`
- **Key indicators:**
  - `ER.H2O.FWST.ZS` — water stress level
  - `SH.H2O.SMDW.ZS` — safely managed drinking water
  - `ER.H2O.FWAG.ZS` — freshwater withdrawal for agriculture
- **Notes:** Country-level granularity only — useful as macro context, not site-specific. No auth.

#### `usgsAdapter.js` — Water Stress (Chandler AZ)

- **Source:** USGS Water Services
- **Access:** REST to `waterservices.usgs.gov/nwis/...`
- **Returns:** `directData: true` — streamflow, water levels
- **Dimensions:** `['water_stress']`
- **Notes:** US territory only, directly relevant for Chandler AZ. Also useful for Colorado River basin data affecting Mexicali. Clean, well-documented API. No auth.

#### `webSearchAdapter.js` — All dimensions (Fallback)

- **Source:** Generic web search (scraping search results or using a search API)
- **Returns:** `directData: false` — URLs + snippets requiring scrape/verification
- **Dimensions:** `['water_stress', 'incidents', 'regulations']`
- **Notes:** Fallback when curated APIs don't return enough evidence. Lower trust tier. Results must be scraped and verified.

### 5.5 `sources/sourceManager.js`

Same responsibilities as v1, with these changes:

1. Adapters declare their dimensions — `sourceManager` routes automatically.
2. Fan-out is still parallel via `Promise.allSettled()`.
3. **Per-adapter timeout** from config. One failing adapter never blocks others.
4. No cross-adapter relevance comparison at this stage — raw `adapterScore` is passed through. Internal scoring happens downstream in `relevanceScorer.js`.
5. Results are **not deduplicated here** — that happens in `deduplicator.js` with richer logic.

### 5.6 `evidence/evidenceNormalizer.js`

Converts raw `AdapterOutput[]` into `EvidenceRecord[]`. This is where provenance metadata is attached.

```js
/**
 * @param {AdapterOutput[]} outputs - Raw adapter results
 * @param {string} dimension
 * @param {string} adapterName
 * @returns {EvidenceRecord[]}
 */
function normalize(outputs, dimension, adapterName) {
  // For each output:
  //   1. Generate unique ID
  //   2. Assign trustTier based on sourceType (government/research → high, news → medium, etc.)
  //   3. Normalize URL (strip tracking params, normalize protocol)
  //   4. Set retrievalMethod based on directData flag
  //   5. Set extractionMethod based on data shape
  //   6. Initialize verification as pending
  //   7. Return EvidenceRecord
}
```

**Trust tier assignment:**

| sourceType | Default trustTier |
|---|---|
| government | high |
| research | high |
| ngo | medium |
| news | medium |
| market | low |

### 5.7 `evidence/deduplicator.js`

Three-level deduplication (a key improvement over v1's URL-only dedup):

1. **Canonical URL normalization** — strip query params (`utm_*`, tracking), normalize `http`/`https`, `www`/non-`www`, trailing slashes.
2. **Content-hash similarity** — if two evidence items have `contentHash` set and they match, they are duplicates regardless of URL (catches mirrors, syndicated articles, PDF/HTML versions of the same document).
3. **Claim-level semantic overlap** — if two evidence items have nearly identical `excerpt` or `rawValue` from different URLs on the same domain, flag as potential duplicate. Use normalized text comparison with a high threshold (≥0.95 Dice).

When duplicates are found, keep the one with the higher `trustTier`, then the higher `internalScore`.

### 5.8 `evidence/relevanceScorer.js`

Recomputes a comparable internal score for each `EvidenceRecord`. Adapter-native scores are **not directly comparable** across sources (a 0.9 from GDELT means something different than 0.9 from a web search). 

```js
/**
 * @param {EvidenceRecord} evidence
 * @param {Object} location - Normalized location
 * @param {string} dimension
 * @returns {number} internalScore 0-1
 */
function score(evidence, location, dimension) {
  // Weighted factors:
  //   trustTier weight        (high=0.3, medium=0.2, low=0.1)
  //   freshness               (newer = higher, per-dimension decay curve)
  //   locationMatch quality   (exact > municipality > state > country > basin)
  //   dimension match         (does sourceType match dimension expectations?)
  //   language match           (matches location's primary language?)
  //   verification status     (verified > unverified > failed)
  //   adapterScore (minor)    (scaled down, used only as tiebreaker)
}
```

**Freshness decay curves (per dimension):**
- Water stress: slow decay — data from last 5 years is acceptable, 10+ years penalized
- Incidents: fast decay — last 2 years most relevant, 5+ years heavily penalized
- Regulations: medium decay — current law is critical, but historical context (3-5 years) still relevant

### 5.9 `retrieval/retriever.js`

Fetches a URL and returns content. Only called for evidence where `directData === false`.

**Retrieval policy (ordered fallback chain):**

1. Direct HTTP fetch (axios, realistic User-Agent, 10s timeout)
2. Retry with alternate headers (different Accept, stripped Referer)
3. If HTML response has near-empty body after extraction → flag as `DYNAMIC_CONTENT`
4. Classify as retrieval-failed with reason

```js
/**
 * @param {string} url
 * @returns {Promise<RetrievalResult>}
 *
 * @typedef {Object} RetrievalResult
 * @property {boolean} ok
 * @property {string}  text       - Extracted text (empty on failure)
 * @property {string}  mimeType
 * @property {number}  httpStatus
 * @property {string}  contentHash - SHA-256 of raw response body
 * @property {string}  [error]     - Error classification
 */
```

**Error classification** (same as v1):

| Condition | `error` value |
|---|---|
| 200 + text extracted | — (ok) |
| 200 + empty body | `EMPTY_BODY` |
| 200 + body but no text after extraction | `DYNAMIC_CONTENT` |
| 403 | `ACCESS_DENIED` |
| 404 | `NOT_FOUND` |
| 429 | `RATE_LIMITED` |
| 5xx | `SERVER_ERROR` |
| Timeout | `TIMEOUT` |
| DNS/connection fail | `UNREACHABLE` |
| Unsupported MIME type | `UNSUPPORTED_FORMAT:{mime}` |

### 5.10 `retrieval/extractors.js`

Content-type-specific text extraction. **PDF is supported in MVP** (required for regulations).

```js
const extractors = {
  'text/html':        extractHTML,   // cheerio: strip noise, prefer main/article
  'application/pdf':  extractPDF,   // pdf-parse: extract text
  'text/plain':       extractPlain, // return as-is
  'default':          null          // unsupported
};
```

**HTML extraction** (using cheerio):
1. Load into cheerio
2. Remove: `script`, `style`, `noscript`, `nav`, `footer`, `header`, `aside`, `iframe`
3. Prefer content from `main`, `article`, or `[role="main"]` if present
4. Fall back to `body`
5. Collapse whitespace
6. Return

**PDF extraction** (using pdf-parse):
1. Parse buffer with `pdf-parse`
2. Return extracted text
3. If extraction fails or returns empty, return `{ ok: false, error: 'PDF_PARSE_FAILED' }`

### 5.11 `verification/excerptVerifier.js`

Three-pass text verification. Same approach as v1, but with stricter tier separation.

```js
/**
 * @param {string} excerpt
 * @param {string} pageText
 * @returns {VerificationResult}
 *
 * @typedef {Object} VerificationResult
 * @property {string} status   - "EXACT_MATCH" | "NORMALIZED_MATCH" | "FUZZY_MATCH" | "NOT_FOUND"
 * @property {string} method   - "exact" | "normalized" | "fuzzy"
 * @property {number} [score]  - Similarity score (fuzzy only)
 */
```

**Pass 1 — Exact:** `pageText.includes(excerpt)`
**Pass 2 — Normalized:** `normalizeText(pageText).includes(normalizeText(excerpt))`
**Pass 3 — Fuzzy sliding window:** Dice coefficient via `string-similarity`, threshold configurable (default 0.82)

**Critical rule:** Fuzzy matches are **never equivalent** to exact/normalized matches. In the final report and in confidence scoring:
- Exact/normalized → full verification credit
- Fuzzy → partial credit only, visibly flagged
- Approximate matches alone do **not** satisfy the two-source minimum for `supported` status — at least one source must have exact/normalized verification

### 5.12 `verification/metadataVerifier.js`

Checks whether evidence metadata aligns with the target location and dimension. This is a deterministic check, not text matching.

```js
/**
 * @param {EvidenceRecord} evidence
 * @param {Object} location - Normalized location
 * @param {string} dimension
 * @returns {MetadataVerification}
 *
 * Checks:
 *   - Does jurisdiction/locationMatch align with the target location?
 *   - Is observedAt/publishedAt within the dimension's freshness window?
 *   - Does sourceType match expected types for the dimension?
 */
```

### 5.13 `verification/independenceChecker.js`

Determines whether two evidence items are truly independent sources (not syndicated copies, mirrors, or derivative content).

```js
/**
 * @param {EvidenceRecord} a
 * @param {EvidenceRecord} b
 * @returns {boolean} true if independent
 *
 * Checks:
 *   - Different root domains
 *   - Different content hashes (if both available)
 *   - Excerpt similarity below 0.90 (catches syndication)
 *   - Not the same report cited by two aggregators
 */
```

### 5.14 `claims/claimBuilder.js`

Constructs claims from evidence bundles. Even without AI, this produces normalized claim statements using templates.

```js
/**
 * @param {EvidenceRecord[]} evidenceBundle - Related evidence items for one sub-topic
 * @param {string} dimension
 * @param {Object} location
 * @returns {ClaimRecord}
 */
function buildClaim(evidenceBundle, dimension, location) {
  // 1. Select claim template based on dimension and evidence shape
  // 2. Fill template with strongest evidence values
  // 3. Check support count (independent sources with verification)
  // 4. Detect contradictions (conflicting rawValues or excerpts)
  // 5. Assign confidence score
  // 6. Assign status (supported/provisional/contested/unverified)
  // 7. Return ClaimRecord
}
```

### 5.15 `claims/claimTemplates.js`

Deterministic templates for constructing claim text from evidence. No AI required.

```js
const templates = {
  water_stress: {
    metric: (value, unit, source) =>
      `Baseline water stress: ${value} ${unit} (${source})`,
    qualitative: (level, source) =>
      `Water stress classified as ${level} (${source})`,
    trend: (direction, period, source) =>
      `Water stress ${direction} over ${period} (${source})`,
  },
  incidents: {
    event: (type, date, detail) =>
      `${type} reported in ${date}: ${detail}`,
    ongoing: (description, since) =>
      `Ongoing: ${description} (since ${since})`,
  },
  regulations: {
    regime: (instrument, jurisdiction, detail) =>
      `${instrument} in ${jurisdiction}: ${detail}`,
    concession: (status, detail) =>
      `Water concession status: ${status} — ${detail}`,
    reform: (law, date, impact) =>
      `Regulatory change (${date}): ${law} — ${impact}`,
  },
};
```

### 5.16 `researcher.js` — Orchestrator

The main pipeline per location. Knows the flow but delegates every step.

```js
async function processLocation(location, sourceManager, config) {
  const normalizedLocation = locationNormalizer.normalize(location);
  const dimensions = ['water_stress', 'incidents', 'regulations'];
  const allClaims = [];
  const allEvidence = [];

  for (const dimension of dimensions) {
    const { claims, evidence } = await processDimension(
      normalizedLocation, dimension, sourceManager, config
    );
    allClaims.push(...claims);
    allEvidence.push(...evidence);
  }

  return {
    location: normalizedLocation,
    claims: allClaims,
    evidence: allEvidence,
    summary: buildSummary(allClaims),
    dataGaps: identifyGaps(allClaims, dimensions),
  };
}
```

**`processDimension` flow:**

```
1. Build query plan via queryStrategy (dimension-specific, multilingual)
2. Fan out queries to sourceManager → AdapterOutput[]
3. Normalize → EvidenceRecord[]  (via evidenceNormalizer)
4. Deduplicate                   (via deduplicator)
5. Score internally              (via relevanceScorer)
6. Take top N by internalScore   (N = config per dimension)
7. For each evidence where directData === false:
     a. Retrieve content          (via retriever)
     b. Extract text              (via extractors)
     c. Verify excerpt            (via excerptVerifier)
8. For all evidence:
     a. Check metadata alignment  (via metadataVerifier)
9. Group evidence into bundles by sub-topic
10. For each bundle:
     a. Check source independence (via independenceChecker)
     b. Build claim               (via claimBuilder)
11. Return { claims, evidence }
```

**Conflict handling:** When evidence items within a bundle disagree (e.g., one source says stress is "high", another says "extremely high"), the claim is marked `contested` and both values are surfaced in the report.

**Data gap detection:** If a dimension produces zero claims, or only `unverified` claims, it is flagged as a data gap in the report.

### 5.17 `output/formatter.js`

Builds Markdown matching the assignment spec format, enhanced with the richer data model.

```markdown
# Water Risk Research Report
Generated: {ISO timestamp}
Locations processed: {n}
Overall: {supported}/{total} claims supported, {provisional} provisional, {contested} contested

---

## Location: {name}, {state}, {country}

### Water Stress

**Claim 1:** "{claimText}"
- **Status:** SUPPORTED (2 sources, confidence 0.91)
- **Source 1:** [{sourceName}]({url}) [{trustTier}]
  - Excerpt: "{excerpt}"
  - Verification: EXACT MATCH
- **Source 2:** [{sourceName}]({url}) [{trustTier}]
  - Value: {rawValue} {unit}
  - Verification: DIRECT DATA (structured API)

**Claim 2:** "{claimText}"
- **Status:** PROVISIONAL (1 source)
- ...

### Incidents
...

### Regulations
...

### Data Gaps
- {any dimensions or sub-topics with insufficient evidence}

---
```

### 5.18 `output/auditLog.js`

Emits structured JSONL for every run. One line per event. Essential for debugging, reproducibility, and scale.

```js
// Each line is a JSON object with:
{
  runId,              // unique run ID
  timestamp,          // ISO
  event,              // "query_sent" | "adapter_response" | "evidence_created" | "retrieval_attempted"
                      //   | "verification_result" | "claim_built" | "error"
  locationName,
  dimension,
  adapterName,        // (if applicable)
  url,                // (if applicable)
  duration,           // ms
  resultCount,        // (if applicable)
  status,             // (if applicable)
  errorDetail,        // (if applicable)
}
```

Written to `output/audit-{runId}.jsonl`.

### 5.19 `output/writer.js`

Handles output destinations.

```js
async function write(markdown, auditLines, config) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  // Write Markdown report
  console.log(markdown);
  await fs.writeFile(path.join(config.outputDir, `report-${timestamp}.md`), markdown);

  // Write audit log
  await fs.writeFile(
    path.join(config.outputDir, `audit-${timestamp}.jsonl`),
    auditLines.map(JSON.stringify).join('\n')
  );
}
```

### 5.20 `index.js` — Entry Point

```js
// 1. Load config (config/default.json + config/adapters.json)
// 2. Load locations from locations.json (or --input path)
// 3. Initialize SourceManager with configured adapters
// 4. For each location (sequential):
//      report = await researcher.processLocation(location, sourceManager, config)
//      reports.push(report)
// 5. markdown = formatter.formatReport(reports)
// 6. auditLines = auditLog.getLines()
// 7. writer.write(markdown, auditLines, config)
// 8. Exit 0 if all locations have ≥1 supported claim per dimension, else exit 1
```

**CLI arguments:**
- `--input <path>` — location file, default `./locations.json`
- `--output <dir>` — output directory, default `./output`
- `--verbose` — log level debug
- `--dimension <name>` — process only one dimension (for testing)
- `--dry-run` — show query plans without executing

---

## 6. Configuration

### `config/default.json`

```json
{
  "retrieval": {
    "timeoutMs": 10000,
    "maxRedirects": 3,
    "userAgent": "Mozilla/5.0 (compatible; WaterRiskResearchBot/2.0)"
  },
  "retry": {
    "maxRetries": 2,
    "baseDelayMs": 1000
  },
  "verification": {
    "fuzzyThreshold": 0.82
  },
  "research": {
    "maxEvidencePerDimension": 5,
    "minSourcesPerClaim": 2,
    "queryVariants": 3
  },
  "freshness": {
    "water_stress": { "preferredMaxAgeYears": 5, "hardMaxAgeYears": 10 },
    "incidents": { "preferredMaxAgeYears": 2, "hardMaxAgeYears": 5 },
    "regulations": { "preferredMaxAgeYears": 3, "hardMaxAgeYears": 10 }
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
      "name": "wri-aqueduct",
      "module": "./adapters/wriAqueductAdapter.js",
      "enabled": true,
      "config": { "dataDir": "./data/aqueduct" }
    },
    {
      "name": "conagua-siga",
      "module": "./adapters/conaguaSigaAdapter.js",
      "enabled": true,
      "config": { "baseUrl": "https://sigagis.conagua.gob.mx/ArcGIS/rest/services" }
    },
    {
      "name": "conagua-ckan",
      "module": "./adapters/conaguaCkanAdapter.js",
      "enabled": true,
      "config": { "baseUrl": "https://datos.gob.mx/api/3/action" }
    },
    {
      "name": "gdelt",
      "module": "./adapters/gdeltAdapter.js",
      "enabled": true,
      "config": {}
    },
    {
      "name": "open-meteo",
      "module": "./adapters/openMeteoAdapter.js",
      "enabled": true,
      "config": { "baseUrl": "https://api.open-meteo.com/v1" }
    },
    {
      "name": "world-bank",
      "module": "./adapters/worldBankAdapter.js",
      "enabled": true,
      "config": { "baseUrl": "https://api.worldbank.org/v2" }
    },
    {
      "name": "usgs",
      "module": "./adapters/usgsAdapter.js",
      "enabled": true,
      "config": { "baseUrl": "https://waterservices.usgs.gov/nwis" }
    },
    {
      "name": "web-search",
      "module": "./adapters/webSearchAdapter.js",
      "enabled": true,
      "config": {}
    },
    {
      "name": "mock",
      "module": "./adapters/mockAdapter.js",
      "enabled": false,
      "config": {}
    }
  ]
}
```

### `sources/sourceRegistry.js` — Dimension routing

```json
{
  "water_stress": {
    "adapters": ["wri-aqueduct", "conagua-siga", "open-meteo", "world-bank", "usgs", "web-search"],
    "minSources": 2,
    "preferredSourceTypes": ["government", "research"]
  },
  "incidents": {
    "adapters": ["gdelt", "web-search"],
    "minSources": 2,
    "preferredSourceTypes": ["news", "ngo"]
  },
  "regulations": {
    "adapters": ["conagua-siga", "conagua-ckan", "web-search"],
    "minSources": 2,
    "preferredSourceTypes": ["government"]
  }
}
```

---

## 7. Testing Strategy

### Unit Tests

| Module | What to test |
|---|---|
| `queryStrategy` | Correct query generation per dimension × location × language |
| `excerptVerifier` | Exact, normalized, fuzzy at various thresholds; edge cases (empty, unicode, very short) |
| `normalizeText` | Quote replacement, whitespace, unicode normalization |
| `adapterInterface` | Rejects bad adapters, coerces defaults, catches exceptions |
| `evidenceNormalizer` | Correct trust tier assignment, URL normalization, field mapping |
| `deduplicator` | URL dedup, content-hash dedup, high-similarity excerpt dedup |
| `relevanceScorer` | Scoring factors, freshness decay curves, cross-dimension consistency |
| `claimBuilder` | Template filling, support counting, status assignment, contradiction detection |
| `independenceChecker` | Same-domain rejection, syndication detection, content-hash comparison |
| `formatter` | Output matches expected Markdown structure |
| `locationNormalizer` | Correct resolution for all 3 target locations |

### Integration Tests

- **Full pipeline with mock adapter** — all 3 locations, all 3 dimensions, assertions on claim statuses and evidence counts
- **Adapter contract tests** — each real adapter is tested against the `AdapterOutput` contract with fixture inputs
- **Golden-file tests** — final Markdown output compared against committed snapshots

### Fixture-based Tests

- `tests/fixtures/pages/` — real HTML and PDF page snapshots for extraction and verification testing
- `tests/fixtures/evidence/` — deterministic evidence sets for claim-building tests

### Edge Case Tests

- False-positive fuzzy matches (unrelated text with coincidental similarity)
- Source independence failures (syndicated articles, mirrors)
- Conflicting evidence (contradictory metric values)
- Stale evidence (beyond freshness threshold)
- Multilingual content
- PDF-only regulatory content

### Test runner

`node --test` (built-in, zero dependencies).

---

## 8. Scalability Design

For 1,000 locations:

1. **Job decomposition:** Each `location × dimension` is an independent work unit.
2. **Parallel execution:** Use `p-limit` with configurable concurrency (default 3 locations in parallel, adapters already parallel within each).
3. **Checkpointing:** After each location completes, write partial results to `output/partial/`. On restart, skip completed locations.
4. **Persistent cache:** File-based cache in `.cache/` keyed by SHA-256 of (adapter + query) or URL. TTL configurable per source type (default 24h). Check before fetch; write after success.
5. **Budget controls:** Max fetches per dimension, max query variants, max retries per run. Configurable in `default.json`.
6. **Rate limiting:** Per-adapter concurrency caps and request-per-second limits in `adapters.json`.
7. **Idempotent reruns:** Same input + same cache → same output. Audit log enables exact reproducibility.
8. **Partial result tolerance:** If some locations fail entirely, emit results for the rest and report failures.

---

## 9. Dependencies

| Package | Purpose | Required for |
|---|---|---|
| `axios` | HTTP client | Retrieval, adapter API calls |
| `cheerio` | HTML → text | Extractors |
| `pdf-parse` | PDF → text | Extractors (MVP requirement) |
| `string-similarity` | Dice coefficient | Excerpt verification |
| `dotenv` | Environment variable loading | API keys |
| `uuid` | Evidence/claim ID generation | Evidence, claims |

6 runtime dependencies. No framework, no TypeScript, no build step.

**Dev dependencies:** None for MVP (Node.js built-in test runner).

---

## 10. Post-MVP Add-ons

| Add-on | Where it plugs in | Notes |
|---|---|---|
| **Caching** | `retriever.js`, `sourceManager.js` | File-based, SHA-256 keyed, TTL configurable |
| **CSV export** | `output/csvWriter.js` | Flatten claims into rows |
| **PDF export** | `output/pdfWriter.js` | Markdown → PDF via `md-to-pdf` |
| **AI summarization** | `claimBuilder.js` | LLM generates claim text from evidence bundle |
| **AI self-critique** | `verification/` | LLM checks: "Does this evidence support this claim?" |
| **Headless browser** | `retriever.js` fallback | Puppeteer for dynamic content, lazy-loaded |
| **Geocoding** | `locationNormalizer.js` | API-based coordinate/jurisdiction resolution |
| **GRACE-FO adapter** | `adapters/` | NASA groundwater anomaly data |
| **IBWC adapter** | `adapters/` | Transboundary Colorado River/Rio Grande data |
| **Parallel locations** | `index.js` | `p-limit` concurrency for 1,000-location scale |

---

## 11. Migration Notes from v1

| v1 concept | v2 replacement | Why |
|---|---|---|
| `SearchResult` | `AdapterOutput` + `EvidenceRecord` | Evidence model supports structured data, not just search snippets |
| `data = snippet` | `ClaimRecord` with templates | Claims are constructed statements, not raw snippets |
| `relevance` (adapter-native) | `internalScore` (recomputed) | Adapter scores are not comparable across sources |
| URL-only dedup | 3-level dedup (URL, content-hash, semantic) | Catches mirrors, syndication, tracking-param variants |
| Single `queryBuilder` | Per-dimension `queryStrategy` | Dimension-aware, locale-aware, multilingual |
| PDF unsupported in MVP | `pdf-parse` in MVP | Regulations are PDF-heavy |
| Logs only | Logs + JSONL audit | Structured observability for debugging and reproducibility |
| `exampleAdapter` only | 7+ real curated API adapters | Curated sources are the product, not an afterthought |
| `validationStatus` | `verification` object + claim `status` | Separates excerpt verification from claim-level confidence |
| No conflict handling | Claim status `contested` | Contradictions are surfaced, not silently ignored |
| No freshness | Per-dimension freshness decay | Incidents need recency; stress metrics tolerate age |
