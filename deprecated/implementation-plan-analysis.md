## Executive verdict

Functional-team-A built a decent technical scaffold, but not yet a sufficiently rigorous research system. The current plan is closer to “adapterized search-and-validate snippets” than to a robust “evidence-driven water-risk intelligence pipeline.” That difference matters.

The Waterplan task is not just about collecting search results and checking whether a snippet exists on a page. It is about generating supported, high-confidence statements across three different dimensions, with multi-source corroboration, failure visibility, and a credible path to scale. The plan partially addresses this, but it leaves several key questions unresolved: what exactly counts as a “researched item,” how evidence is ranked, how conflicting sources are reconciled, how stale or weak sources are penalized, how non-search APIs fit the model, and how the system avoids producing low-value but technically “validated” outputs.  

## What functional-team-A got right

The adapter-first design is the best part of the proposal. Treating external sources as pluggable adapters behind internal contracts is the correct architectural move given that APIs will be supplied later and may vary heavily in structure. That separation between core orchestration and source-specific translation is sound. 

The module decomposition is also good. Splitting query building, source management, scraping, validation, formatting, and retry logic is appropriate. The separation gives testable seams and lowers the cost of replacing or extending parts later. 

The proposal also correctly recognizes that one failing source must not collapse the whole run, and that validation must be a first-class stage rather than an optional post-processing step. That matches the practical case directly.  

The inclusion of testing strategy, caching, PDF output, and headless-browser fallback as future extensions is directionally correct as well. Those are relevant to the evaluation criteria around robustness, scalability, and failure handling.  

## Core critique: the plan models the wrong center of gravity

The biggest issue is conceptual.

The plan centers the system around `SearchResult -> scrape URL -> validate snippet`. That is useful, but too search-engine-centric. The assignment is not fundamentally about validating snippets. It is about producing reliable research outputs for water risk. Snippet validation is one verification method, not the domain model.

That distinction matters because your curated APIs may not look like web-search outputs at all. Some may return structured indicators, time series, geospatial layers, regulatory records, event feeds, commodity signals, or documents with metadata but no ready-made snippet. Functional-team-A notices this late, in the “open questions” section, but it should have been a first-order design choice, not an afterthought. 

In other words: the current plan is extensible at the adapter level, but the internal evidence model is still too narrow.

## Critical missing concept: evidence, not results

The internal contract should not stop at `SearchResult`. It needs an evidence-layer abstraction.

Instead of treating all adapters as returning the same search-like object, the architecture should distinguish at least these evidence shapes:

* document evidence: URL + excerpt + extracted text
* structured metric evidence: indicator name, value, unit, timestamp, geography, provenance
* event evidence: incident type, date, location granularity, severity, source
* regulatory evidence: jurisdiction, instrument type, issuing body, effective date, applicability
* derived evidence: synthesized statement backed by one or more raw evidence items

Without this, the plan forces everything into title/url/snippet/relevance, which will become lossy and awkward the moment you plug in real APIs that are not search APIs.

A better internal flow is:

`AdapterOutput -> NormalizedEvidence -> ClaimBuilder -> EvidenceVerifier -> Report`

not merely:

`SearchResult -> scrape -> string match -> report`

That is the most important structural enhancement I would insist on.

## Critical ambiguity: what is a “researched item”?

The prompt requires “at least 2 different sources for each researched item.” Functional-team-A never defines what a researched item is in the report model. Is it each claim? each dimension? each bullet point? each source entry?

That is not a minor wording issue. It directly affects system behavior.

A strong design should define this explicitly:

* A researched item is one claim asserted in the final report.
* A claim may be emitted only if it has at least two independent supporting evidence items, unless explicitly flagged as a single-source provisional finding.
* Each claim should carry support count, source diversity, and validation status.

Right now, the orchestrator seems to collect top results per dimension and emit them individually. That risks satisfying “multi-source” only at the dimension level rather than at the claim level, which may fail the spirit of the task.  

## The `data = snippet` choice is too weak

The plan explicitly states that for MVP, the `data` field equals the snippet, and the excerpt and claim are identical until AI is added. That is convenient, but weak. It produces a report that may look valid while contributing almost no intelligence value. It also blurs the difference between:

* a claim
* a quote
* a snippet returned by a source API
* evidence extracted from a page

Those must be separate concepts.

Even without AI, the system should have a deterministic claim-building layer that can produce simple normalized claims from evidence. For example:

* “Baseline water stress classified as extremely high”
* “Local conflict reported regarding industrial water use in 2018”
* “Industrial water extraction subject to permit regime under state/federal regulation”

That does not require an LLM. It requires a claim template plus domain-specific extraction rules.

Otherwise the report becomes a list of snippets, not a research artifact.

## Source quality and provenance are under-modeled

The plan has `source` and `relevance`, but that is not enough.

For this task, source governance should be explicit. Each evidence item should carry:

* source type: government / NGO / research / news / market / forum / derived
* trust tier: high / medium / low
* publication date
* observed date
* geography precision: exact facility / municipality / state / country / basin
* access method: API / direct scrape / search-result redirect / cached
* language
* content type
* extraction method
* validation method
* version/hash of fetched content

Without this, traceability remains shallow.

If Waterplan cares about decisions affecting industrial sustainability and operations, then provenance cannot stop at “human-readable source name.” 

## Relevance scoring is too naive

The plan accepts adapter-provided relevance and defaults missing values to 0.5. That is not robust enough.

Adapter-native relevance scores are rarely comparable across APIs. A 0.9 from one provider may mean something totally different from 0.9 from another. Functional-team-A uses that value for ranking and deduplication, which creates a cross-source comparability problem. 

A better model would separate:

* adapter score
* internal ranking score
* evidence confidence score

And the internal score should be recomputed using shared heuristics such as:

* source trust tier
* freshness
* geography match quality
* dimension match quality
* document type
* title/body concordance
* presence of exact location mentions
* presence of domain keywords
* successful excerpt verification
* source duplication or syndication penalties

Otherwise the pipeline risks privileging arbitrary provider scores.

## Deduplication by URL is insufficient

This is another notable weakness.

Deduplicating only by URL misses:

* syndicated articles on different domains
* the same government bulletin mirrored in PDF and HTML
* API and webpage representations of the same underlying document
* distinct URLs for the same article because of tracking/query params
* multiple URLs on the same domain for the same incident

Deduplication needs at least three levels:

* canonical URL normalization
* content-hash similarity
* claim-level semantic similarity

Otherwise the system may overcount evidence diversity.

## QueryBuilder is underpowered and overly generic

The query strategy is simplistic: two variants per dimension with generic English phrases. That is not enough for Mexico and Arizona, and it is not enough for regulations. Functional-team-A already acknowledges language issues, but this should have been built into the design rather than left as an open question. 

For this problem, query construction should be dimension-aware and locale-aware. At minimum:

* bilingual support for Mexico: English and Spanish query templates
* jurisdiction-aware regulation queries: state, federal, agency, permit, water rights, industrial discharge, extraction, groundwater, drought emergency
* incident queries with temporal variants: strike, protest, shortage, rationing, conflict, contamination, legal dispute, industrial shutdown
* hydrological synonyms: aquifer, basin, reservoir, drought, allocation, concession, abstraction, groundwater, desalination, canal, transfer
* facility/entity expansion if known

Also, generic “water protest conflict crisis {name}” can easily produce weak results for a city but miss highly relevant local terms.

A better design would have a `QueryStrategy` per dimension and geography, not a single static builder.

## Missing domain layer

This plan is technically modular but not domain-aware enough.

There should be a clear domain service or rules layer that defines, for each dimension:

* what counts as relevant evidence
* what fields are expected
* how to classify severity
* what freshness window matters
* what source types are preferred
* how to convert evidence into claim language
* what minimum support threshold applies

For example:

Water stress is usually more metric/geospatial and less article-driven.
Incidents are more event/news/timeline-driven.
Regulations are more jurisdiction/document-driven.

These three dimensions should not be handled through almost identical mechanics. The plan treats them too uniformly.

## Validation strategy is useful but incomplete

The three-pass validator is a decent technical mechanism for excerpt matching, but it is still narrow.

It validates whether an excerpt exists, not whether the excerpt supports the claim strongly enough, nor whether the excerpt was extracted from the relevant portion of the source, nor whether the page content is boilerplate noise with a coincidental match.  

A more rigorous validation stack should include:

* fetch validation: did we retrieve the intended resource?
* content extraction validation: was meaningful body text extracted?
* excerpt presence validation: is the excerpt present?
* claim-support validation: does the evidence support the claim?
* metadata validation: is the geography/date/jurisdiction aligned?
* source independence validation: are the two supporting sources actually distinct?

The proposal mentions AI self-critique as a post-MVP idea. I would not make claim-support validation optional. Even if you do not use an LLM, there should be a deterministic intermediate check on geography/date/entity alignment.

## Fuzzy matching can produce false confidence

This is one of the most risky choices in the current plan.

Allowing fuzzy excerpt matches with a threshold like 0.82 is operationally useful, but dangerous in a high-trust context. A fuzzy match should never be treated as equivalent to an exact or normalized match. It must remain visibly downgraded in the final report and in scoring. 

I would require three explicit categories in output:

* exact verified
* normalized verified
* approximate match only

And approximate matches should not count fully toward the minimum two-source support threshold unless paired with at least one stronger confirmation.

## Unsupported PDFs in MVP is not acceptable for this use case

Functional-team-A leaves PDF extraction as unsupported for MVP, with later support via `pdf-parse`. That is too weak for regulations in particular. Regulatory and government content is often PDF-heavy. If regulations are a mandatory dimension, PDF support is not a nice-to-have. It is part of baseline capability.  

I would push back hard on this. PDF extraction should be in MVP.

## Dynamic-content handling is too shallow

The practical case explicitly says the review will discuss strategies for dynamic content and bot blocks. The plan only mentions Puppeteer as a later fallback if extracted HTML is empty. That is not enough.  

The team should define an explicit retrieval policy:

1. direct HTTP fetch
2. retry with alternate headers
3. try reader-mode extraction
4. headless rendering for JS-heavy pages
5. respect robots/legal constraints
6. classify as retrieval-failed with reason

They should also specify whether they are persisting fetched content snapshots for reproducibility.

## The plan is missing observability

For a tool that will be reviewed on robustness and scalability, logs alone are not enough.

You want structured run artifacts:

* run ID
* location ID
* dimension
* query variant
* adapter name
* request timing
* result counts
* fetch status
* extraction length
* validation outcome
* failure reason
* evidence chosen vs discarded

This should be emitted as JSONL or a machine-readable audit file. It is essential for debugging, reproducibility, and later scaling.

## Scalability discussion is too light

The practical case explicitly asks how the flow would adapt to 1,000 locations. Functional-team-A mentions future parallelization with `p-limit`, caching, and per-adapter concurrency, but that is only a small part of the answer.  

A stronger answer would discuss:

* job decomposition: one location × dimension as a work unit
* checkpointing and resumability
* persistent cache keyed by adapter/query/url/content hash
* budget controls: max fetches per dimension, max query variants, max retries
* provider quotas and adaptive backoff
* snapshot storage for fetched evidence
* idempotent reruns
* queue-based execution
* partial result tolerance
* cost accounting per source and per location

The current plan reads more like “we can parallelize later” than “we have thought through scale.”

## Testing is better than average, but still incomplete

The inclusion of unit and integration tests is positive, but the test plan is still centered on code behavior rather than research correctness. 

The team should also add:

* golden-file tests for final markdown output
* contract tests for adapters
* fixture-based tests for real HTML and PDF pages
* conflict-resolution tests where sources disagree
* stale-source tests
* multilingual query tests
* false-positive fuzzy-match tests
* source-independence tests
* end-to-end tests with deterministic cached evidence

Most importantly, there should be acceptance tests phrased in business language, not only module language.

## Missing conflict-resolution policy

This is a major omission.

What happens if one source says water stress is “high” and another says “extremely high”? What if one news source reports an incident and another debunks it? What if a regulation is proposed but not effective?

The system needs a claim resolution policy, for example:

* prefer authoritative structured indicators over secondary reporting for water stress
* prefer primary legal/regulatory documents over summaries
* prefer direct reporting plus corroboration for incidents
* surface disagreement explicitly when unresolved
* attach confidence and disagreement notes to claims

Without this, the pipeline may silently emit contradictory bullets.

## Missing freshness policy

Freshness matters differently by dimension:

* water stress indicators may be somewhat stable but still versioned
* incidents are often highly time-sensitive
* regulations require effective-date awareness

The architecture should include per-dimension freshness thresholds and downgrade stale evidence automatically. The current plan does not. That is a gap.

## Missing geography resolution and normalization

Locations like “Plant in Mexicali, Mexico” are not enough on their own. The system should explicitly resolve each input into normalized geography:

* country
* state/province
* municipality/city
* lat/lon if available
* watershed/basin if derivable
* aliases / spelling variants

Otherwise both query quality and evidence relevance suffer.

This should be an explicit preprocessing stage.

## Missing final report semantics

The current markdown format is readable, but it is not yet decision-friendly. It mostly lists data points. A stronger output should include, per dimension:

* concise synthesized finding
* confidence
* support count
* evidence list
* validation breakdown
* unresolved issues
* missing-data note if applicable

And per location:

* overall summary
* risk flags
* research coverage note
* data gaps

The practical case asks for structured and professional output. A list of validated snippets is only the floor. 

## Recommended revised architecture

I would ask functional-team-A to evolve the design into this layered model:

1. **Input normalization layer**

   * normalize location
   * resolve jurisdiction and aliases
   * optional geocoding / metadata enrichment

2. **Research planning layer**

   * per-dimension strategy
   * per-dimension source routing
   * multilingual query generation
   * budget and fallback policy

3. **Source adapter layer**

   * curated API adapters
   * document/search adapters
   * structured-indicator adapters
   * event/news adapters
   * regulation/document adapters

4. **Evidence normalization layer**

   * convert all raw source outputs into `EvidenceRecord`
   * attach provenance, trust tier, geography precision, freshness, extraction metadata

5. **Retrieval and extraction layer**

   * fetch content if needed
   * HTML/PDF/text extraction
   * content snapshot/hash
   * dynamic-content fallback

6. **Verification layer**

   * excerpt verification
   * geography/date/entity alignment
   * claim-support check
   * independence and deduplication checks

7. **Claim construction layer**

   * deterministic or LLM-assisted claim generation
   * evidence bundling
   * confidence scoring
   * contradiction handling

8. **Reporting layer**

   * markdown
   * JSON
   * audit log
   * optional CSV/PDF

That is the shape I would want before green-lighting implementation.

## Proposed stronger internal contracts

Instead of only `SearchResult` and `ResearchResult`, I would define:

**EvidenceRecord**

* `id`
* `dimension`
* `sourceName`
* `sourceType`
* `sourceTrustTier`
* `url`
* `canonicalUrl`
* `title`
* `excerpt`
* `rawValue`
* `unit`
* `observedAt`
* `publishedAt`
* `jurisdiction`
* `locationMatch`
* `language`
* `retrievalMethod`
* `extractionMethod`
* `validation`
* `contentHash`
* `rawMeta`

**ClaimRecord**

* `id`
* `dimension`
* `claimText`
* `claimType`
* `confidence`
* `supportingEvidenceIds`
* `contradictingEvidenceIds`
* `supportCount`
* `exactVerificationCount`
* `approximateVerificationCount`
* `status`

This would make the system much more future-proof for your curated APIs.

## Specific feedback to send to functional-team-A

You can give them this, almost verbatim:

The adapter-based separation is good and should be preserved.
The system, however, should be redesigned around normalized evidence and claims, not around search snippets.
Define what a researched item is and enforce two-source support at the claim level, not merely at the dimension level.
Separate claim generation from excerpt extraction. Do not use `data = snippet` as the conceptual model, even for MVP.
Support structured APIs as first-class citizens, not as a late exception.
Add PDF support to MVP, especially for regulations.
Do not treat adapter-native relevance scores as globally comparable. Re-rank internally.
Expand provenance fields substantially.
Implement conflict resolution, freshness scoring, geography normalization, and source independence checks.
Treat fuzzy matches as downgraded evidence, not full validation.
Add observability artifacts and acceptance tests oriented to research quality, not only code behavior.
Introduce per-dimension research strategies rather than a single generic query pattern.
Plan for multilingual queries and jurisdiction-aware regulation retrieval from the start.

## Bottom line

Functional-team-A has produced a useful starting architecture, but it is still too close to a generic “search + scrape + snippet match” pipeline. For this assignment, and especially under your constraint that curated APIs will be supplied later, the system should be repositioned as an evidence-processing and claim-verification engine.

That is the key upgrade.

Preserve the modularity. Replace the center.

If you want, I can turn this into a cleaner review memo addressed directly to “functional-team-A,” with severity levels, actionable change requests, and a proposed v2 architecture outline.
