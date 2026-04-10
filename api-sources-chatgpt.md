# Public APIs for Industrial Water-Security Assessment in Mexico

## Executive summary

Industrial water-security assessments in Mexico typically require fusing five signal families: (a) **regulatory allocation and legal rights** (concessions, permitted withdrawals, protected/restricted zones), (b) **physical availability** (aquifer availability, basin runoff, river flows, reservoir storage, drought indices), (c) **water quality constraints** (surface water quality, discharge points, treatment coverage), (d) **near-term operational risk** (weather and short-term forecasts), and (e) **leading indicators** (satellite hydrology, news/incident streams, commodity/logistics proxies). Mexico’s strongest primary public sources are CONAGUA’s geospatial services and hydrometeorological repositories, the national open-data portal(s), and INEGI’s statistical and geospatial APIs. citeturn1view2turn35search1turn0search17turn30view0

At the state/city level, some of the most “industrial-ready” datasets are those that quantify **consumption, failures, and service disruptions** (e.g., Mexico City’s SACMEX incident reports and consumption at block level), because they provide both (i) demand proxies and (ii) infrastructure stress signals. citeturn41view0turn41view1

Internationally, the most useful public APIs for Mexico water-security work are: NASA’s Earthdata metadata + access ecosystem (CMR + STAC), NASA POWER (point-based meteorology/climatology), Copernicus Data Space APIs (catalog & download access to Sentinel/Copernicus datasets), NOAA’s Climate Data Online API (historical station datasets), and USGS Water Services (high-quality hydrology for cross-border basins and for benchmarking/feature engineering). citeturn36search0turn36search1turn36search7turn36search2turn42search28

Finally, “alternative data” APIs can be defensible *screening inputs* (not substitutes for hydrologic measurements): global news/event extraction (GDELT), prediction-market pricing for water-related outcomes (Polymarket), market/commodity datasets (Nasdaq Data Link, FAOSTAT), and logistics telemetry (OpenSky aviation, MarineTraffic AIS) to proxy supply-chain or drought-response behaviors. citeturn42search1turn43search1turn43search2turn43search30turn42search2turn42search3

## What matters for industrial water-security decisions

A practical industrial water-security model usually decomposes risk into **hazard × exposure × vulnerability**:

- **Hazard**: hydroclimate anomalies and constraints (meteorological drought, hydrologic drought, flood risk, heatwaves increasing demand, groundwater depletion signals).
- **Exposure**: where assets and suppliers are located, what water sources they rely on (municipal, surface, groundwater, reuse), and how concentrated their demand is.
- **Vulnerability**: legal constraints (concessions, “veda” zones), infrastructure fragility (leaks/outages), and quality/treatment limitations.

Mexico’s official ecosystem already contains many of these layers in machine-queryable forms, especially via CONAGUA geoservices (ArcGIS REST/WMS) and open-data catalogs. citeturn35search1turn35search2turn30view0

A key governance point: several widely used global risk products (e.g., Aqueduct) are explicitly positioned as **screening-level** tools; they can prioritize where to do local studies but should not be treated as site-specific engineering water-balance truth. citeturn43search20turn43search4

```mermaid
flowchart TD
  A[Asset & supplier locations\n(plant, mine, data center, fab, farms)] --> B[Geocoding to admin areas\n(state/municipio/colonia) + basins/aquifers]
  B --> C[Regulatory layer\n(concessions, protected zones,\nallocation rules)]
  B --> D[Physical availability\n(aquifer availability,\nrunoff/flows, reservoirs)]
  B --> E[Quality constraints\n(surface water quality,\ndischarge/treatment)]
  B --> F[Near-term ops risk\n(weather + forecast)]
  B --> G[Remote sensing\n(soil moisture, GRACE,\nevapotranspiration proxies)]
  C --> H[Industrial water-security scores\n(nowcast + near-term forecast)]
  D --> H
  E --> H
  F --> H
  G --> H
  H --> I[Decisions\n(intake planning, storage,\ncontingency sourcing,\ncapex, supplier diversification)]
```

## Mexican public data APIs and portals

### CONAGUA systems and geospatial APIs

**CONAGUA “Datos Abiertos” hub (index of systems).** CONAGUA publicly lists multiple operational information systems (SINA, REPDA, SIH, groundwater SIGA GIS, reservoir monitoring, etc.), which function as entry points to machine-readable data layers and downloads. citeturn1view2turn12view2

#### CONAGUA SIGA GIS ArcGIS Services Directory (high-value for “official geospatial truth”)

CONAGUA exposes a large catalog of ArcGIS services (MapServer and related services), including aquifers, basins, “vedas/reservas/reglamentos,” reservoirs (“Presas”), water-quality layers, drought layers, and REPDA-related map services. This is one of the single most useful official sources because it provides **national coverage** with GIS-native access patterns (REST and often WMS). citeturn35search1turn35search3turn35search2

- Provider: CONAGUA (SIGA GIS) citeturn35search1  
- Base endpoints:
  - ArcGIS REST directory: `https://sigagis.conagua.gob.mx/ArcGIS/rest/services` citeturn35search1  
  - JSON service listing: `https://sigagis.conagua.gob.mx/ArcGIS/rest/services/?f=json&pretty=true` citeturn35search3  
- Auth: None indicated for directory browsing (public). citeturn35search1turn35search3  
- Formats/interfaces: REST and SOAP; many services also advertise WMS support. citeturn35search2  
- Example service (aquifer availability): `https://sigagis.conagua.gob.mx/ArcGIS/rest/services/Acuiferos/MapServer` citeturn35search2  
- Data types/fields: service-specific; typically polygon layers for aquifers/basins, plus attributes describing administrative IDs and hydrologic metrics. The aquifer MapServer explicitly references **disponibilidad** and DOF-based updates in its description. citeturn35search2  
- Geographic coverage/granularity: national; generally polygons at aquifer/basin/administrative scales. (Extents in service metadata show Mexico-wide coverage.) citeturn35search2  
- Update frequency/latency: varies by layer; some are explicitly tied to dated DOF publications and have documented update dates in metadata (example aquifer layer includes DOF references and a recorded update date). citeturn35search2  
- Reliability/quality assessment: **High authority** (primary federal publisher), but **timeliness must be checked per layer** using metadata dates and DOF references; treat as official baseline for zoning/availability screening, then validate locally for engineering decisions. citeturn35search2  
- Industrial usefulness:
  - Screening and constraint mapping: aquifer/basin availability, protected/regulated zones, drought layers.
  - GIS overlay for asset siting, supplier mapping, and “permitability” checks.
  - Feature engineering for risk scores (e.g., aquifer availability + drought context layers). citeturn35search1turn35search2turn35search13  

**Sample calls (patterns; adjust layer numbers/filters using the ArcGIS directory UI).** citeturn35search1turn35search3turn35search2
```bash
# List available SIGA GIS services as JSON
curl "https://sigagis.conagua.gob.mx/ArcGIS/rest/services/?f=json&pretty=true"

# Get service metadata (example: Acuiferos MapServer)
curl "https://sigagis.conagua.gob.mx/ArcGIS/rest/services/Acuiferos/MapServer?f=pjson"

# WMS capabilities (only for services that advertise WMS)
curl "https://sigagis.conagua.gob.mx/ArcGIS/rest/services/Acuiferos/MapServer/WMSServer?request=GetCapabilities&service=WMS"
```

#### REPDA geoservices (allocation/rights/proxy-demand layer)

Even when REPDA is accessed via map services, it is critical for industrial water-security because it is the closest public proxy for **who is legally entitled to withdraw water, where, and for what use** (subject to REPDA’s own fields and caveats). CONAGUA’s SIGA GIS includes “LocREPDA” map services describing REPDA-derived layers (e.g., surface/groundwater uses and discharge points). citeturn35search5turn35search7turn9view3

- Example (LocREPDA MapServer): `https://sigagis.conagua.gob.mx/ArcGIS/rest/services/LocREPDA/MapServer` citeturn35search5  
- What it covers (from layer listing/description): discharges of wastewater, groundwater uses, surface-water uses, federal zones, rivers, etc. citeturn35search5  
- Cross-check note: in some contexts, REPDA data are also published in ArcGIS FeatureServer layers (machine-queryable feature data). citeturn9view3turn35search0  

**Sample call (discover layers first in the service page):** citeturn35search5
```bash
curl "https://sigagis.conagua.gob.mx/ArcGIS/rest/services/LocREPDA/MapServer?f=pjson"
```

### Hydrometeorological and station data repositories

#### SIH (Sistema de Información Hidrológica) station datasets

The SIH site publishes hydrometric and climatological station datasets organized as downloadable files (including station catalogs and per-station files). While this is not always a parameterized “API,” its structure is machine-ingestable and is often the most direct way to build time series for precipitation, flows, etc., if other APIs are unavailable. citeturn2view1turn3view0turn3view1

- Provider: CONAGUA SIH citeturn2view1  
- Endpoints (download directories):
  - Climatological station files index: `https://sih.conagua.gob.mx/basedatos/Climas/` citeturn3view1  
  - Hydrometric station files index: `https://sih.conagua.gob.mx/basedatos/Hidros/` citeturn3view0  
- Auth: none indicated. citeturn3view0turn3view1  
- Formats: station catalog links and station datasets are presented as downloadable resources (commonly CSV). citeturn3view0turn3view1  
- Geographic coverage: Mexico-wide station network (climatological and hydrometric). citeturn3view0turn3view1  
- Update frequency: varies by station/product; treat as repository-style, not guaranteed low-latency streaming. citeturn3view0turn3view1  
- Industrial usefulness: historical and quasi-operational time series for precipitation/flows that can be used to compute drought indicators, hydrologic seasonality, and operational thresholds for basins feeding industrial water sources. citeturn3view0turn3view1  

### National open-data portals and “catalog APIs”

#### datos.gob.mx CKAN API (federal open data catalog + some live resources)

Mexico’s national portal operates a CKAN API endpoint (`/api/3/action/...`) which returns dataset and resource metadata. This is critical because it can be used to programmatically discover relevant water datasets (e.g., aquifers, basins, infrastructure, concessions, water quality) and then retrieve the underlying resource URLs. citeturn30view0turn25view1turn12view2

- Provider: Gobierno de México open data portal (CKAN instance) citeturn30view0turn12view2  
- Endpoint pattern:
  - `https://www.datos.gob.mx/api/3/action/package_search`
  - `https://www.datos.gob.mx/api/3/action/package_show?id=<dataset_name>`
  - `https://www.datos.gob.mx/api/3/action/datastore_search?resource_id=<resource_uuid>` citeturn30view0turn25view1  
- Auth: public for read; CKAN supports API tokens for operations requiring authorization. citeturn25view1  
- Data returned: dataset metadata (title, notes, tags, organization) and resource metadata including `format`, `datastore_active`, and `original_url` for the underlying file/API. citeturn30view0  
- Update frequency: dataset-specific; check `metadata_modified` per dataset and the underlying resource’s `last_modified/original_url`. citeturn30view0  
- Reliability: authority varies by publishing institution; CKAN metadata are generally reliable for discovery, but the *resource URL* may point to external systems requiring separate QA (e.g., institutional data repositories). citeturn30view0  
- Industrial usefulness: automate a “Mexico water data registry” by harvesting CKAN metadata for keywords (agua, acuífero, presa, sequía, calidad, concesión, etc.), then version-control the discovered resources.

**Sample CKAN requests (generic):** citeturn25view1turn30view0
```bash
# Search datasets (metadata-level). Use rows= / start= to page.
curl "https://www.datos.gob.mx/api/3/action/package_search"

# Fetch one dataset metadata by id/name (replace <id>)
curl "https://www.datos.gob.mx/api/3/action/package_show?id=<dataset_id_or_name>"
```

#### State and city open-data portals with APIs

A practical approach is to treat **CKAN** and **DKAN** as “platform APIs,” then enumerate state/city portals that run them.

- CKAN’s Action API provides standardized methods to list/search datasets and retrieve dataset/resource metadata. citeturn25view1turn20search7  
- Nuevo León’s statewide portal is explicitly CKAN-based and includes water-related organizations (e.g., “Servicios de Agua…” as a publishing organization), making it a high-value state-level source. citeturn24view0turn21view0turn25view0  
- Puebla’s portal exposes dataset-level API documentation endpoints consistent with DKAN-style datastore/query patterns. citeturn26search10turn26search2  

##### Nuevo León CKAN portal (state level)

- Portal browsing: `https://catalogodatos.nl.gob.mx/dataset/` citeturn24view0  
- CKAN API root (returns version): `https://catalogodatos.nl.gob.mx/api/3` citeturn25view0  
- General CKAN docs link from the portal: users are pointed to CKAN API docs. citeturn24view0turn25view1  
- Industrial usefulness: state-level datasets (including those from water-related state institutions) that can complement federal datasets for localized operational monitoring. citeturn24view0  

##### Mexico City open data with SACMEX operational datasets

Mexico City’s portal contains multiple directly water-relevant datasets maintained by the water utility and planning institutions, including incident reports (complaints/outages/leaks) and consumption at block (“manzana”) resolution. citeturn41view0turn41view1turn40search15

Key SACMEX datasets (downloads via the portal; API access may depend on portal configuration and dataset “datastore” status):

- **Reportes de agua** (citizen reports about drainage, potable water, treated water; includes “fugas,” “falta de agua,” “mala calidad,” etc.). It is explicitly described as **daily information** and **updated monthly**. citeturn41view0  
- **Consumo de agua** (bimonthly billing/consumption at block level). citeturn41view1  
- Additional “Agua” tagged datasets include historical leak points, rivers, wetlands, capture systems for rainwater, and more, which can be used as contextual exposure/vulnerability layers. citeturn41view3turn40search15  

**Example (download resources through the dataset pages):** citeturn41view0turn41view1
```text
Dataset page: https://datos.cdmx.gob.mx/dataset/reportes-de-agua
Dataset page: https://datos.cdmx.gob.mx/dataset/consumo-agua
```

##### Puebla DKAN-style dataset APIs (state level)

Puebla’s open data portal exposes endpoints labeled “Dataset API” with documented query routes (e.g., datastore query endpoints via GET/POST). citeturn26search10turn26search6  
This is relevant if Puebla hosts water datasets (or if you use the portal’s API style as a replicable pattern across DKAN deployments). citeturn26search2turn26search10

##### Guanajuato specialty APIs

Guanajuato’s “Presupuesto Abierto” portal publishes an “API’s” page and an “API Info” landing page; while not water-specific, it can provide public spending signals correlated with water infrastructure investments (treatment plants, aqueducts, drought response). citeturn26search9turn26search15  

Separately, “Observatorio Guanajuato” offers an API key flow and a URL generator; such specialized APIs can be mined for local socioeconomic covariates used in water-demand modeling. citeturn26search18  

## International hydrology, weather, and climate APIs

### NOAA Climate Data Online API (historical climate/station data)

NOAA’s NCEI Climate Data Online (CDO) provides an API with an explicit token requirement and published rate limits (5 requests/second; 10,000 requests/day per token). citeturn36search2turn36search6turn36search35

- Provider: NOAA NCEI (CDO) citeturn36search2  
- Base URL: `https://www.ncei.noaa.gov/cdo-web/api/v2/{endpoint}` citeturn36search2  
- Auth: token (requested via email). citeturn36search6  
- Formats: JSON responses. citeturn36search2  
- Usefulness for Mexico industrial water security:
  - Baseline climate normals and historical variability (precipitation, temperature) for risk models.
  - Benchmarking against local station networks; filling gaps for remote areas.

**Sample call pattern (token in header):** citeturn36search2
```bash
curl -H "token: <YOUR_NOAA_TOKEN>" \
  "https://www.ncei.noaa.gov/cdo-web/api/v2/datasets"
```

### USGS Water Services (cross-border hydrology; high-quality hydrologic time series)

USGS Water Services provide time-series hydrology (instantaneous values, daily values, etc.) in JSON/XML/tab-delimited formats and document typical measurement/telemetry timing (often 15-minute readings transmitted hourly for near-real-time). This is most relevant for Mexico when analyzing **shared basins** (e.g., Colorado River, Río Bravo/Rio Grande) and for feature engineering/benchmarking. citeturn42search8turn42search34turn42search0turn42search4

- Provider: entity["organization","United States Geological Survey","us federal science agency"] (USGS Water Services) citeturn42search28turn42search8  
- Instantaneous Values (IV) details: supports streamflow and other parameters; JSON/XML/RDB formats. citeturn42search0  
- Daily Values (DV) details: daily statistical data; WaterML/XML + JSON + RDB. citeturn42search4turn42search12  
- Industrial usefulness:
  - Cross-border supply risk: flows/levels upstream of binational allocations.
  - Calibration data for hydrologic models and drought triggers.

**Sample calls (illustrative—choose real site IDs and parameter codes):** citeturn42search0turn42search4
```bash
# IV service example structure (replace parameters)
curl "https://waterservices.usgs.gov/nwis/iv/?format=json&sites=01646500&period=P7D&parameterCd=00060"

# DV service example structure (replace parameters)
curl "https://waterservices.usgs.gov/nwis/dv/?format=json&sites=01646500&startDT=2025-01-01&endDT=2025-02-01&parameterCd=00060"
```

USGS is also publishing “modernized” OGC-style APIs with OpenAPI docs and JSON schemas, which can reduce integration friction for enterprise systems. citeturn42search16turn42search20turn42search31

## Earth observation and remote-sensing APIs

image_group{"layout":"carousel","aspect_ratio":"16:9","query":["GRACE groundwater anomaly map Mexico","Copernicus Sentinel-2 drought Mexico image","Aqueduct water stress map Mexico","MODIS NDVI drought Mexico"],"num_per_query":1}

### NASA Earthdata discovery and access (CMR + STAC ecosystem)

NASA’s Common Metadata Repository (CMR) is a spatial/temporal metadata registry with multiple APIs supporting programmatic search and access patterns (including native CMR API and STAC wrappers). This is a foundational “index API” for finding global remote-sensing datasets relevant to Mexico water security (GRACE groundwater anomalies, SMAP soil moisture, MODIS evapotranspiration proxies, etc.). citeturn36search0turn36search12turn36search4

- Provider: NASA Earthdata / EOSDIS (CMR) citeturn36search0turn36search12  
- Documentation entry points:
  - Overview: CMR APIs and their role as uniform metadata access. citeturn36search0turn36search12  
  - Search API docs (deep paging guidance via “Search After”). citeturn36search4  
- Auth: depends on dataset access; CMR ingest docs describe bearer token usage for authenticated actions, indicating the broader ecosystem’s token-based controls when needed. citeturn36search8  
- Formats: JSON and other metadata encodings, plus STAC catalogs/APIs (where used). citeturn36search12turn36search20  
- Industrial usefulness:
  - Incorporate leading indicators that precede measured hydrologic impacts (soil moisture anomalies, groundwater storage trend proxies, vegetation stress).
  - Provide spatially continuous data to complement sparse station networks.

**Sample conceptual call patterns (consult NASA docs for dataset-specific parameters and auth):** citeturn36search0turn36search4
```text
CMR search documentation: https://cmr.earthdata.nasa.gov/search/site/docs/search/api
CMR developer portal: https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/cmr-api
```

### NASA POWER API (point-based meteorology/climatology)

NASA POWER provides RESTful APIs delivering analysis-ready meteorology and climatology, which can be valuable for industrial site screening and long-horizon baseline features (precipitation, temperature, humidity, wind, etc.). citeturn36search1turn36search13turn36search9

- Provider: NASA POWER citeturn36search1  
- Docs: API overview and request tutorials. citeturn36search1turn36search9turn36search13  
- Auth: not emphasized as required in the overview docs (generally treated as public data services). citeturn36search1  
- Formats: designed to retrieve/subset/convert to analysis-ready formats. citeturn36search1  
- Industrial usefulness:
  - Uniform baselines across Mexico (useful when local station coverage is inconsistent).
  - Inputs for water demand models (heat), drought screening, and renewable-energy/water nexus work.

**Documentation link (and where to get OpenAPI specs):** citeturn36search1turn36search5
```text
POWER API Overview: https://power.larc.nasa.gov/docs/services/api/
Interactive docs landing (OpenAPI links): https://power.larc.nasa.gov/api/pages/
```

### Copernicus Data Space Ecosystem APIs (Sentinel & Copernicus datasets)

The Copernicus Data Space Ecosystem provides free access to Sentinel mission data and offers multiple APIs, including catalog APIs (OData-based catalogue) and other access interfaces. Documentation explicitly positions these as developer-facing HTTP endpoints for interacting with the ecosystem. citeturn36search11turn36search7turn36search19turn36search3

Additionally, Copernicus documentation highlights Sentinel Hub APIs as a mechanism to retrieve and process satellite data over an AOI/time range. citeturn36search15turn36search36

- Provider: entity["organization","Copernicus Data Space Ecosystem","eu earth observation platform"] citeturn36search11  
- API documentation overview: citeturn36search7  
- OData catalogue documentation: citeturn36search3turn36search19  
- Sentinel Hub API documentation: citeturn36search36turn36search15  
- Auth: depends on API/product; the documentation suite describes API access and integration patterns (follow the official auth guidance per API). citeturn36search7turn36search36  
- Industrial usefulness:
  - High-resolution land surface monitoring (drought impacts, crop stress, watershed condition).
  - Change detection around reservoirs, rivers, irrigated areas, and industrial footprints—especially where ground data are sparse.

## Market, logistics, prediction-market, and “alternative signal” APIs

These sources are best treated as **risk indicators**, not hydrology. They are most defensible when used to detect emerging disruptions (news), quantify expectations (prediction markets), or proxy behavior (logistics).

### Global news/event extraction: GDELT

GDELT is positioned as an open, near-real-time global graph of news media, and its documentation hub aggregates manuals and codebooks. This can be used to build structured “water incident” signals (drought declarations, rationing, protests, infrastructure failures). citeturn42search29turn42search1turn42search5

- Provider: entity["organization","GDELT Project","global news data initiative"] citeturn42search29turn42search1  
- Docs hub: citeturn42search1  
- Usefulness:
  - Early warnings: localized reporting about outages, rationing, contamination events.
  - Supplier risk: mining news about upstream facilities/watersheds.
- Quality assessment: broad coverage but includes well-known risks of media bias, duplication, and extraction errors; use it as a triage layer and cross-check with official sources.

### Prediction markets: Polymarket (public market data APIs)

Polymarket’s documentation states that the Gamma API and Data API are fully public without authentication; the CLOB API has both public and authenticated endpoints. It also documents explicit rate limits and base URLs per API. citeturn43search1turn43search5turn43search35

- Provider: entity["company","Polymarket","prediction market platform"] citeturn43search9turn43search1  
- Base URLs (as documented): Gamma, Data, and CLOB base URLs are listed along with rate limits. citeturn43search35  
- Endpoints (examples): events/markets discovery, prices/orderbooks, trades/open interest. citeturn43search5turn43search35  
- Industrial usefulness:
  - Measure “collective expectation” on drought/flood-related outcomes relevant to supply chains, energy, agriculture (indirect demand pressure on water).
- Caveat: prediction-market pricing is not hydrology; it’s an expectations signal and can be noisy or manipulated.

**Docs links and example patterns:** citeturn43search1turn43search5turn43search35
```text
API intro: https://docs.polymarket.com/api-reference/introduction
Market data overview: https://docs.polymarket.com/market-data/overview
Rate limits & base URLs: https://docs.polymarket.com/api-reference/rate-limits
```

### Market and commodity datasets: Nasdaq Data Link

Nasdaq Data Link provides data APIs (documentation emphasizes multiple API types and integration options) and notes that dataset update frequencies vary (often daily; sometimes hourly to annual depending on dataset). citeturn43search2turn43search18

- Provider: entity["company","Nasdaq Data Link","market and alternative data platform"] citeturn43search2  
- Docs: citeturn43search2  
- Industrial usefulness for water security:
  - Commodity proxies for water demand pressure (agriculture, energy, mining inputs).
  - Financial stress proxies that correlate with infrastructure investment capacity.
- Limits/cost: varies by dataset plan; many datasets require keys/subscriptions.

### Agriculture/food-demand proxy datasets: FAOSTAT APIs

FAO has announced an API developer portal intended to provide tools/APIs, documentation, sample queries, and integration guidance, improving programmatic access to FAOSTAT data. citeturn43search30turn43search11  
FAOSTAT also maintains an API codebase providing programmatic web services access to the FAOSTAT database. citeturn43search7

- Provider: entity["organization","Food and Agriculture Organization of the United Nations","un agency"] citeturn43search30turn43search11  
- Usefulness:
  - Demand-side context: crop production patterns, irrigated-intensity proxies, and food system pressures that can translate into water withdrawals (especially agriculture-driven basins).
- Caveat: typically not operational/real-time; best for structural drivers and scenario context. citeturn43search30  

### Aviation logistics telemetry: OpenSky Network API

OpenSky documents a REST API with a root URL and notes about rate limits/limitations; its FAQ also states that commercial use requires consent (important for industrial deployment). citeturn42search10turn42search14turn42search2

- Provider: entity["organization","OpenSky Network","air traffic data network"] citeturn42search2turn42search10  
- Root URL: `https://opensky-network.org/api` citeturn42search10  
- Industrial usefulness:
  - Proxy disruptions (e.g., drought affecting industrial output and freight patterns) and emergency response mobilization patterns.
- Legal note: commercial use requires consent per FAQ; do not assume “open” equals “commercially free.” citeturn42search14  

### Maritime logistics telemetry: MarineTraffic AIS APIs

MarineTraffic publishes AIS API documentation with an OpenAPI specification and a catalog of endpoints (positions, historical tracks, AOI queries). Documentation also indicates the service is “Property of Kpler,” signaling a commercial service (plan accordingly). citeturn42search3turn42search7turn42search11

- Provider: entity["company","MarineTraffic","ais maritime data provider"] citeturn42search3turn42search7  
- Industrial usefulness:
  - Detect supply chain stress responses (rerouting, port congestion) related to water-driven production disruptions.
  - Track shipments of water-intensive commodities.

## Comparative table of key APIs

The table below focuses on “no-code discoverability” (clear docs + stable endpoints) and direct usefulness to industrial water-security analysis.

| Domain | API / Portal | What you get | Coverage / granularity | Auth | Formats | Update / latency | Limits / cost | Industrial water-security usefulness |
|---|---|---|---|---|---|---|---|---|
| Regulatory + availability (official) | CONAGUA SIGA GIS ArcGIS REST directory citeturn35search1 | Aquifers, basins, drought layers, reservoirs, REPDA map layers, etc. citeturn35search3turn35search5 | National; GIS layers (aquifer/basin/admin polygons) citeturn35search2 | None indicated citeturn35search1 | REST/SOAP; many WMS citeturn35search2 | Layer-specific; metadata includes dated updates for some layers citeturn35search2 | Public | Core constraint/availability layer for screening + GIS overlays |
| Open-data discovery (official catalog) | datos.gob.mx CKAN Action API citeturn30view0 | Dataset+resource metadata + resource URLs citeturn30view0 | National; cross-institution citeturn12view2 | None for read; tokens for restricted actions citeturn25view1 | JSON citeturn25view1turn30view0 | Dataset-specific (check metadata_modified) citeturn30view0 | Public | Build/maintain a living inventory of water datasets and URLs |
| Station time series repository | SIH (Climas/Hidros folders) citeturn3view0turn3view1 | Station catalogs + per-station datasets | National station networks citeturn2view1 | None indicated | Downloadable resources (often CSV) citeturn3view0turn3view1 | Product/station-specific | Public | Time-series features (precip/flows) for drought/seasonality modeling |
| City utility operations | SACMEX “Reportes de agua” dataset citeturn41view0 | Daily incident reports (leaks, no water, bad quality, etc.) citeturn41view0 | Mexico City; can disaggregate by colonia/alcaldía + coordinates citeturn41view0 | None indicated | CSV download citeturn41view0 | Updated monthly; daily records citeturn41view0 | Public | High-signal for service reliability risk and demand pressure |
| City demand proxy | SACMEX “Consumo de agua” dataset citeturn41view1 | Bimonthly consumption/billing at block level citeturn41view1 | Mexico City; manzana-level citeturn41view1 | None indicated | CSV/XLSX downloads citeturn41view1 | Bimonthly (as described) citeturn41view1 | Public | Demand mapping; stress detection when paired with supply signals |
| National statistics | INEGI Indicadores API citeturn0search17turn0search3 | Economic/sector indicators time series | National/varies by series | Token required (INEGI API key) citeturn0search17 | JSON (typical) citeturn0search17 | Series-specific | Public with key | Demand-side covariates (industrial production, population, etc.) |
| Economic geography | INEGI DENUE API citeturn0search29turn0search6 | Establishments/POIs by activity | National; point-level establishments | Token/key typically required citeturn0search29 | JSON (typical) citeturn0search29 | Periodic updates | Public with key | Asset/supplier exposure mapping; demand proxies by sector |
| Geospatial basemaps | INEGI WMS services citeturn9view0turn9view1 | WMS layers (admin boundaries etc.) | National; map layers | None indicated citeturn9view0 | WMS citeturn9view0 | Map-service dependent | Public | Standard baselayers for joining hydrology to admin units |
| Global EO discovery | NASA Earthdata CMR APIs citeturn36search0turn36search12 | Search across NASA EO collections/granules | Global; dataset-dependent | Varies; supports bearer tokens for some actions citeturn36search8 | Metadata APIs; STAC wrappers noted citeturn36search12turn36search20 | Varies | Public + auth when needed | Remote-sensing features (GRACE/SMAP/MODIS, etc.) |
| Point meteorology/climatology | NASA POWER API citeturn36search1 | Meteorology + climatology ARD | Global; point queries citeturn36search13 | Not emphasized as required citeturn36search1 | REST outputs (ARD) citeturn36search1 | Varies | Public | Fast baseline features for drought/heat demand models |
| Sentinel/Copernicus access | Copernicus Data Space APIs overview citeturn36search7turn36search11 | Catalog + data access interfaces | Global; EO products | Depends on API | OData + others (per docs) citeturn36search3turn36search19 | Varies | Free access emphasized citeturn36search11 | High-res monitoring; complements sparse ground networks |
| Historical climate | NOAA CDO API citeturn36search2 | Weather/climate observations datasets | Global but dataset-dependent | Token citeturn36search2turn36search6 | JSON citeturn36search2 | Dataset-dependent | 5 req/s; 10k/day citeturn36search2 | Backfill and benchmarking features |
| Cross-border hydrology | USGS Water Services (IV/DV) citeturn42search0turn42search4 | Streamflow/levels time series | US sites (useful for shared basins) | None for basic use | JSON/XML/RDB citeturn42search0turn42search4 | IV often 15-min; hourly transmit typical citeturn42search34 | Public | Shared basin risk signals; calibration/benchmarking |
| Global incident/news signal | GDELT docs hub citeturn42search1 | News-derived events/doc search | Global | Public | CSV/feeds/APIs described citeturn42search1turn42search5 | Near-real-time | Public | Early warnings; reputational/regulatory discourse |
| Water-risk screening dataset | WRI Aqueduct v4 (GEE dataset page) citeturn43search12turn43search0 | Water risk indicators framework | Global | GEE access model | Earth Engine dataset | Periodic model updates | Public dataset | Prioritize regions/assets for deeper study (screening) |
| Prediction-market signal | Polymarket public data APIs citeturn43search1turn43search35 | Events/markets/prices/oi/trades | Global topics | Gamma/Data: none; CLOB trading needs auth citeturn43search1 | REST | Near-real-time market data | Rate limits published citeturn43search35 | Expectations signal for water-related outcomes (weakly coupled) |
| Commodities & alt data | Nasdaq Data Link docs citeturn43search2turn43search18 | Market/alt datasets | Global | Key/subscription varies | REST/SDKs | Dataset-dependent | Varies | Demand/cost proxies; scenario context |
| Food/ag demand | FAOSTAT API portal + GitHub citeturn43search30turn43search7 | Agricultural datasets | Global/national | API model via portal | REST web services | Periodic | Public | Structural demand drivers (ag pressure on basins) |
| Aviation proxy | OpenSky REST API citeturn42search10turn42search14 | State vectors/flights/tracks | Global network | Limits; commercial use requires consent citeturn42search14 | REST | Near-real-time | Limited + consent | Logistics/disruption proxy |
| Maritime proxy | MarineTraffic AIS APIs citeturn42search3turn42search7 | Vessel positions/tracks/AOI | Global | API key (commercial) | OpenAPI/REST | Near-real-time | Paid tiers common | Supply-chain disruption proxy |

## Local reference file

The following file is available in your workspace (useful as an internal reference for your process documentation, not as a primary data source for APIs):

```text
sandbox:/mnt/data/Practical Case FDE.pdf
```