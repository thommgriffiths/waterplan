# Water Risk Research CLI

A Node.js command-line tool that automates water risk research for industrial locations. It gathers data from multiple public APIs and web sources, extracts relevant information, and **automatically verifies every data point against its original source** — producing a structured Markdown report with full traceability.

## Prerequisites

- **Node.js 18+** ([download](https://nodejs.org/))
- No API keys required — all data sources are free and public

## Installation

```bash
git clone <repo-url>
cd waterplan
npm install
```

## Usage

```bash
# Run with default locations (Mexicali, Monterrey, Chandler)
node src/index.js

# Verbose mode — see every API call, verification result, and scoring detail
node src/index.js --verbose

# Use a custom locations file
node src/index.js --input my-locations.json
```

The tool prints the full report to the console and saves it alongside a JSONL audit log in the `output/` directory.

A typical run takes **1–2 minutes** (external API calls + rate-limit pacing).

## Input Format

Locations are defined in `locations.json`:

```json
[
  { "name": "Mexicali", "region": "Baja California", "country": "Mexico", "type": "Plant" },
  { "name": "Monterrey", "region": "Nuevo León", "country": "Mexico", "type": "Plant" },
  { "name": "Chandler", "region": "Arizona", "country": "USA", "type": "Factory" }
]
```

The three MVP locations are pre-configured with coordinates, watershed data, and jurisdiction metadata. New locations can be added to `locations.json` — the tool will attempt to resolve them, but locations without entries in `src/location/locationNormalizer.js` will have limited geographic precision.

## Output Format

The report follows the structure specified in the assignment:

```
📍 Location: Mexicali, Baja California, Mexico

  💧 Dimension: Water Stress
    Data: "Colorado River Water Supply"
    Source: https://en.wikipedia.org/wiki/Colorado_River
    Excerpt: "After entering Mexico, the Colorado approaches the mostly dry
             Colorado River Delta at the tip of the Gulf of California..."
    Validation: ✅ MATCH FOUND

  ⚠️ Dimension: Incidents
    Data: "Mexicali Brewery Water Dispute"
    Source: https://en.wikipedia.org/wiki/Constellation_Brands
    Excerpt: "In 2018 Constellation Brands was involved in a water rights dispute
             over a proposed manufacturing facility in the city of Mexicali..."
    Validation: ✅ MATCH FOUND
```

Each data point shows four fields:

| Field | Description |
|-------|-------------|
| **Data** | Summary of the finding |
| **Source** | URL where the information was found |
| **Excerpt** | Verbatim text extracted from the source |
| **Validation** | Result of fetching the URL and checking the excerpt exists in the page content |

Validation outcomes:
- `✅ MATCH FOUND` — excerpt verified in the source page
- `✅ VERIFIED (structured API)` — data obtained from a structured API response
- `✅ FUZZY MATCH` — excerpt matched via Dice coefficient (threshold ≥ 0.82)
- `❌ FAILED VALIDATION` — URL unreachable or excerpt not found in page content

## What It Investigates

For each location, three dimensions are researched:

| Dimension | What it covers | Primary sources |
|-----------|---------------|-----------------|
| **Water Stress** | Precipitation, water scarcity indicators, streamflow | Open-Meteo, World Bank, USGS, Wikipedia |
| **Incidents** | Water disputes, protests, drought crises | GDELT, Wikipedia |
| **Regulations** | Water compacts, regulatory frameworks, institutions | GDELT, Wikipedia |

Every dimension is backed by **at least 2 independent sources**. Each dimension includes both structured API data and document-based evidence with URL + excerpt verification.

## Data Sources

| Source | What it provides | Access |
|--------|-----------------|--------|
| [Open-Meteo Historical API](https://open-meteo.com) | Daily precipitation and evapotranspiration for any coordinate | Free REST API, no key |
| [World Bank Open Data](https://data.worldbank.org) | Country-level water stress, agricultural withdrawal, drinking water indicators | Free REST API, no key |
| [USGS Water Services](https://waterservices.usgs.gov) | Real-time streamflow at US monitoring stations | Free REST API, no key |
| [GDELT Project](https://api.gdeltproject.org) | Global news article search for water-related events | Free REST API, no key (rate-limited) |
| Curated Wikipedia pages | Pre-selected authoritative articles per location and dimension | HTTP fetch + HTML extraction |

## How Verification Works

The tool uses two verification methods depending on the source type:

**Structured APIs** (Open-Meteo, World Bank, USGS): Data is fetched directly from REST endpoints and parsed from JSON responses. The values are inherently verified — they come from the authoritative source's own API.

**Document sources** (Wikipedia, news articles): The tool fetches the web page, extracts the text content (stripping navigation, sidebars, and metadata using cheerio), locates a relevant excerpt using keyword scoring, and then verifies the excerpt exists in the page using a 3-pass strategy:

1. **Exact match** — substring search in the page text
2. **Normalized match** — case-insensitive, whitespace-collapsed comparison
3. **Fuzzy match** — sliding-window Dice coefficient (string-similarity library, threshold 0.82)

If the URL is unreachable or the excerpt cannot be found, the data point is flagged as `❌ FAILED VALIDATION`.

## Architecture Overview

```
locations.json
  → Location normalizer (coordinates, basin, jurisdiction)
    → Per-dimension query strategy (multilingual for Mexico)
      → Source adapters (parallel fan-out via Promise.allSettled)
        → Evidence normalization (trust tier, freshness, provenance)
          → Retrieval & HTML/PDF extraction
            → Excerpt verification (exact → normalized → fuzzy)
              → Markdown report + JSONL audit log
```

**Key design decisions:**

- **Adapter pattern** — Each data source is a pluggable module behind a stable interface. Adding a new source means adding one file and registering it.
- **Graceful degradation** — A failing adapter or unreachable URL never crashes the pipeline. Warnings are logged, zero results contributed, processing continues.
- **Evidence-driven** — The internal model works with normalized evidence records carrying provenance, trust tier, and verification status — not raw search results.
- **Audit trail** — Every API call, fetch attempt, and verification result is logged to a JSONL file in `output/` for full traceability.

## Project Structure

```
src/
  index.js                  # CLI entry point and adapter registration
  researcher.js             # Core orchestrator (per-location, per-dimension pipeline)
  adapters/                 # Source adapters (GDELT, Open-Meteo, World Bank, USGS, curated)
  claims/                   # Claim construction from evidence bundles
  evidence/                 # Normalization, deduplication, relevance scoring
  location/                 # Location normalization (coords, basin, jurisdiction)
  output/                   # Report formatter, file writer, audit log
  query/                    # Query strategy with per-dimension templates
  retrieval/                # URL fetching and content extraction (HTML, PDF)
  sources/                  # Source registry and parallel adapter manager
  utils/                    # Logger, text normalization, retry logic
  verification/             # Excerpt verification, metadata checks, source independence
config/
  default.json              # Runtime settings (timeouts, thresholds, limits)
  adapters.json             # Adapter configuration
locations.json              # Input locations to research
```

## Configuration

Runtime settings are in `config/default.json`:

| Setting | Default | Description |
|---------|---------|-------------|
| `retrieval.timeoutMs` | 15000 | HTTP request timeout per URL |
| `verification.fuzzyThreshold` | 0.82 | Minimum Dice coefficient for fuzzy match |
| `research.maxEvidencePerDimension` | 5 | Max data points per dimension |
| `research.minSourcesPerClaim` | 2 | Required independent sources per claim |

## Tech Stack

| Dependency | Purpose |
|-----------|---------|
| [axios](https://www.npmjs.com/package/axios) | HTTP requests to APIs and web pages |
| [cheerio](https://www.npmjs.com/package/cheerio) | HTML parsing and content extraction |
| [pdf-parse](https://www.npmjs.com/package/pdf-parse) | PDF text extraction |
| [string-similarity](https://www.npmjs.com/package/string-similarity) | Dice coefficient for fuzzy excerpt matching |
| [dotenv](https://www.npmjs.com/package/dotenv) | Environment variable loading (reserved for future API keys) |

No build step. No framework. No AI models. Pure Node.js with ESM modules.
