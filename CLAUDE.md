# Water Risk Research CLI — Project Identity

## What this is

A Node.js CLI tool that automates water risk research for industrial locations. Built for Waterplan, where decisions impact the sustainability and operations of large corporations — data quality, accuracy, and traceability are the absolute priority.

## Goal

For each input location, investigate three dimensions:

- **Water stress** — level of scarcity or physical risk in the area
- **Incidents/Conflicts** — reports of strikes, protests, or previous water-related crises
- **Regulations** — relevant local regulations regarding industrial use of the resource

Each researched claim must be backed by at least 2 independent sources with automated excerpt verification against the original source content.

## Target locations (MVP)

- Plant in Mexicali, Mexico
- Plant in Monterrey, Mexico
- Factory in Chandler, Arizona, USA

## Architecture direction

This is an **evidence-driven pipeline**, not a search-and-snippet matcher. The system centers on normalized evidence records and constructed claims — not raw search results.

### Core pipeline

```
Input normalization (location/jurisdiction)
  -> Research planning (per-dimension strategy, multilingual queries)
    -> Source adapters (curated APIs, structured data, document sources)
      -> Evidence normalization (provenance, trust tier, freshness, geography)
        -> Retrieval & extraction (HTML, PDF, plain text)
          -> Verification (excerpt match, geography/date alignment, source independence)
            -> Claim construction (evidence bundling, confidence scoring)
              -> Reporting (Markdown, audit log)
```

### Key architectural principles

- **Adapters are pluggable.** Each external data source is an adapter behind a stable internal contract. Core logic never references API-specific fields or URLs.
- **Curated APIs are first-class citizens.** Many sources return structured indicators, time series, or regulatory records — not search snippets. The evidence model must handle both document-based and structured-data evidence natively.
- **Evidence, not results.** The internal contract goes beyond `SearchResult`. Evidence records carry provenance, trust tier, geography precision, freshness, extraction method, and content hash.
- **Claims require multi-source support.** Two-source minimum is enforced at the claim level, not just at the dimension level.
- **Fuzzy matches are downgraded.** Approximate matches never count as full validation. Three explicit tiers: exact verified, normalized verified, approximate only.
- **Per-dimension research strategies.** Water stress is metric/geospatial-driven, incidents are event/news-driven, regulations are jurisdiction/document-driven. They should not be handled through identical mechanics.
- **PDF support in MVP.** Regulatory content is PDF-heavy. This is not a post-MVP add-on.

## Curated API stack (priority sources per dimension)

### Water Stress
| Priority | Source | Access |
|----------|--------|--------|
| Primary | WRI Aqueduct 4.0 | GIS downloads, GEE dataset |
| Primary | CONAGUA SINA / SIGA GIS | ArcGIS REST services |
| Secondary | NASA GRACE-FO | Earthdata, GEE |
| Secondary | Open-Meteo | Free REST API, no key |
| Validation | World Bank Water API | REST API with JSON |
| Validation | FAO AQUASTAT | Web query, CSV downloads |

### Incidents / Conflicts
| Priority | Source | Access |
|----------|--------|--------|
| Primary | GDELT Project | REST APIs, BigQuery |
| Secondary | Pacific Institute Water Conflict Chronology | Web data |
| Secondary | Web scraping (Reuters, local news) | HTTP + extraction |

### Regulations
| Priority | Source | Access |
|----------|--------|--------|
| Primary | CONAGUA REPDA / LOCREPDA | ArcGIS services, web |
| Primary | SEMARNAT NOMs | PDF documents, scraping |
| Secondary | Diario Oficial de la Federacion (DOF) | Web search, PDF |
| Secondary | datos.gob.mx CKAN API | REST API |
| Context | IBWC (transboundary) | Downloads, web data |
| Context | USGS Water Services | REST API (Chandler AZ) |

See `api-sources-claude.md`, `api-sources-chatgpt.md`, and `api-sources-grok.md` for the full curated API inventory with endpoints, auth requirements, and sample calls.

## Tech stack

- **Runtime:** Node.js (no TypeScript for MVP)
- **HTTP:** axios
- **HTML extraction:** cheerio
- **PDF extraction:** pdf-parse (required for MVP)
- **Fuzzy matching:** string-similarity (Dice coefficient)
- **Environment:** dotenv
- **Testing:** Node.js built-in test runner (`node --test`)
- **No build step.** No framework. Minimal dependencies.

## Output format

Structured Markdown (console + file), matching this shape per location:

```
Location: {name}, {region}, {country}

  Dimension: Water Stress
    Data: "{claim}"
    Source: {url}
    Excerpt: "{excerpt from source}"
    Validation: MATCH FOUND | FUZZY MATCH | FAILED VALIDATION

  Dimension: Incidents
    ...

  Dimension: Regulations
    ...
```

Each data point must show: the claim, the source URL, the excerpt attributed to that source, and the validation result of fetching the URL and checking the excerpt exists in the page content.

## Evaluation criteria (from the assignment)

- **Architecture** — choice of tools and logic behind source selection
- **Robustness** — strategies for dynamic content, bot blocks, unreachable sources
- **Data integrity** — methods to avoid hallucinations and ensure sources support claims
- **Scalability** — how the flow adapts to 1,000 locations
- **Failure handling** — decisions when information is unavailable or validation fails

## Bonus targets

- Caching system to avoid duplicate fetches/queries
- CSV or PDF consolidated report export
- AI self-critique on source relevance

## Workflow rules

- **No manual commits.** Never commit unless explicitly asked. The user reviews all changes, tests them, and then requests a commit.
- **No unnecessary files.** Prefer editing existing files. Don't create docs or READMEs unless asked.
- **Reference docs:** `Implementation-plan-v01.md` is the initial design. `implementation-plan-analysis.md` contains the functional team's corrections — those corrections take precedence where they conflict with the initial plan.
- **Sequential dimensions, parallel adapters.** Process dimensions sequentially per location; fan out adapter calls in parallel within each dimension via `Promise.allSettled`.
- **Fail gracefully.** One failing adapter or source must never crash the pipeline. Log warnings, contribute zero results, continue.
