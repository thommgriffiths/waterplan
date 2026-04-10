# Public APIs & Data Sources for Water Security in Mexico
## Comprehensive Inventory for Industrial Water Risk Assessment

---

## 1. GLOBAL WATER RISK FRAMEWORKS

### 1.1 WRI Aqueduct Water Risk Atlas (v4.0)
- **URL**: https://www.wri.org/aqueduct
- **Data access**: GIS downloads (Shapefile, GeoJSON), Google Earth Engine (`WRI/Aqueduct_Water_Risk/V4/baseline_annual`), GitHub repo (`wri/Aqueduct40`)
- **What it provides**: 13 water risk indicators covering quantity, quality, and reputational risk. Includes baseline water stress, water depletion, interannual variability, seasonal variability, groundwater table decline, and more. Future projections through 2080 under 3 climate scenarios (SSP1/RCP2.6, SSP3/RCP7.0, SSP5/RCP8.5).
- **Granularity**: Sub-basin level (HydroSHEDS 6 catchments), aggregated also to country/province.
- **Usefulness**: ⭐⭐⭐⭐⭐ — This is likely the **single most important source** for the Waterplan task. Provides exactly the "water stress score" dimension mentioned in the exercise spec. Open data under CC BY 4.0. Covers Mexicali, Monterrey, and Chandler directly. Updated ~every 4-5 years (last update Aug 2023).
- **Limitations**: Not a REST API per se; more of a downloadable dataset + web tool. Limited applicability at very local levels. Does not account for inter-basin transfers or fossil groundwater.

### 1.2 FAO AQUASTAT
- **URL**: https://www.fao.org/aquastat/en/
- **Data access**: Web query interface, CSV/Excel downloads, Dashboard at `fao.org/aquastat/statistics`
- **What it provides**: 180+ variables on water resources, withdrawal by sector, wastewater, irrigation, pressure indicators. Country-level data for Mexico including total renewable water resources, water stress (SDG 6.4.2), water use efficiency.
- **Granularity**: Mostly national level, some sub-national.
- **Usefulness**: ⭐⭐⭐⭐ — Excellent for national-level context and regulatory/comparison data. Less useful for site-specific risk but critical for understanding Mexico's macro water picture. Free and open.

### 1.3 World Bank Water Data & API
- **URL**: https://wbwaterdata.org/ and https://api.worldbank.org/v2/
- **Data access**: Full REST API. Example: `https://api.worldbank.org/v2/country/MEX/indicator/ER.H2O.FWST.ZS?format=json`
- **What it provides**: Development indicators including safely managed drinking water (%), water stress, renewable internal freshwater resources per capita, and more. Also hosts AQUASTAT data through their platform.
- **Key indicators for Mexico**: `ER.H2O.FWST.ZS` (water stress), `SH.H2O.SMDW.ZS` (safely managed drinking water), `ER.H2O.FWAG.ZS` (freshwater withdrawal for agriculture).
- **Usefulness**: ⭐⭐⭐⭐ — Proper REST API with JSON/XML responses, easy to automate. Good for macro indicators. Can combine with Climate Data API for forward-looking projections.

---

## 2. MEXICAN GOVERNMENT SOURCES

### 2.1 CONAGUA — Sistema Nacional de Información del Agua (SINA)
- **URL**: https://sinav30.conagua.gob.mx:8080/
- **Data access**: Web interface, CSV/Shapefile downloads. 53 information modules across 6 sections.
- **What it provides**: Reservoir volumes (daily updates for 210 dams), groundwater aquifer status (653 aquifers), water quality monitoring from 5,000+ stations, water concessions data, drought monitor, precipitation data from automatic/conventional weather stations.
- **Usefulness**: ⭐⭐⭐⭐⭐ — The most comprehensive Mexico-specific water data source. Critical for all 3 dimensions (stress, incidents, regulations). The drought monitor data is particularly relevant. Not a clean REST API though — mostly downloadable files and web views.

### 2.2 CONAGUA — Datos Abiertos (Open Data Portal)
- **URL**: https://datos.gob.mx/busca/organization/conagua
- **Data access**: CKAN-based platform with API. `https://datos.gob.mx/busca/api/3/action/package_search?q=conagua`
- **What it provides**: Climatological station data (automatic & conventional), drought risk by municipality, water availability, concession data, flood hazard maps, water bodies catalog, dam monitoring.
- **Usefulness**: ⭐⭐⭐⭐ — Has an actual API (CKAN standard), making it automatable. Contains drought risk maps at municipal level, which is directly relevant for Mexicali and Monterrey. Data quality can be inconsistent.

### 2.3 CONAGUA — Servicio Meteorológico Nacional (SMN)
- **URL**: https://smn.conagua.gob.mx/es/
- **Data access**: Downloadable data, some web services.
- **What it provides**: Real-time and historical precipitation, temperature, wind data from the national weather station network. Satellite imagery. Tropical cyclone bulletins. Climate normals.
- **Usefulness**: ⭐⭐⭐ — Useful for precipitation context and drought monitoring. Not the easiest to scrape/automate, but essential local weather data.

### 2.4 REPDA (Registro Público de Derechos de Agua) / LOCREPDA
- **URL**: https://sigagis.conagua.gob.mx/locrepda20/
- **Data access**: GIS web application, some downloadable data via SINA.
- **What it provides**: 550,000+ water concession titles, including industrial use concessions, volumes granted, location, and type of use. Being replaced by a new "National Water Registry" under the 2025 water law reforms.
- **Usefulness**: ⭐⭐⭐⭐ — Critical for the **regulatory dimension**. Shows who has water rights in a given area and how much volume is committed. Helps assess competition for water resources near industrial sites. Web-based interface, not a clean API.
- **Note**: Mexico approved major water law reforms in Dec 2025, shortening concession terms from 30 to 15 years and creating new water-related criminal offenses. A new Unified Digital Portal for Water Procedures was launched in March 2025.

### 2.5 datos.gob.mx General Platform
- **URL**: https://datos.gob.mx/busca/dataset?q=agua
- **Data access**: CKAN API
- **What it provides**: Broader open data from Mexican government agencies. Search for water-related datasets from CONAGUA, SEMARNAT, INEGI, and others.
- **Usefulness**: ⭐⭐⭐ — Aggregator. Good entry point to discover additional datasets. API is standard CKAN.

---

## 3. SATELLITE & REMOTE SENSING

### 3.1 NASA GRACE / GRACE-FO (Gravity Recovery and Climate Experiment)
- **URL**: https://nasagrace.unl.edu/ and https://gracefo.jpl.nasa.gov/
- **Data access**: Weekly drought indicator maps (GeoTIFF), data via NASA Earthdata portal. Also available through Google Earth Engine.
- **What it provides**: Groundwater storage anomalies, soil moisture drought indicators, and shallow groundwater drought indicators. Global coverage at 0.25° resolution (global) and 0.125° (CONUS). Continuous record back to 1948 through model assimilation.
- **Usefulness**: ⭐⭐⭐⭐⭐ — Provides the **only satellite-based view of groundwater changes** at scale. Directly relevant for understanding aquifer depletion in northern Mexico (Mexicali, Monterrey). Weekly updates. Used in the U.S. Drought Monitor and has global coverage including Mexico.

### 3.2 Google Earth Engine (GEE)
- **URL**: https://earthengine.google.com/
- **Data access**: Python and JavaScript APIs.
- **What it provides**: Multi-petabyte catalog including: WRI Aqueduct 4.0 layers, JRC Global Surface Water (1984-2021 water extent changes), GRACE water mass anomalies, MODIS evapotranspiration, Landsat/Sentinel imagery for NDWI calculations, CHIRPS precipitation, soil moisture datasets.
- **Key datasets for Mexico**: `WRI/Aqueduct_Water_Risk/V4`, `JRC/GSW1_4/GlobalSurfaceWater`, `NASA/GRACE/MASS_GRIDS`, MODIS ET, CHIRPS precipitation.
- **Usefulness**: ⭐⭐⭐⭐⭐ — The ultimate aggregator for satellite-derived water data. Free for research/nonprofit. Enables custom analysis of any location in Mexico at high resolution. Can compute NDWI, soil moisture, precipitation anomalies, surface water changes, etc. programmatically.

### 3.3 JRC Global Surface Water Dataset
- **URL**: Available via GEE (`JRC/GSW1_4/GlobalSurfaceWater`)
- **What it provides**: Maps of surface water location and temporal distribution from 1984-2021 using Landsat imagery. Includes occurrence, change, seasonality, recurrence, and transition bands at 30m resolution.
- **Usefulness**: ⭐⭐⭐ — Useful for tracking shrinking water bodies near industrial sites over time. Less directly relevant than groundwater data for Mexicali/Monterrey but good for visual evidence.

---

## 4. WEATHER & CLIMATE APIs

### 4.1 Open-Meteo
- **URL**: https://open-meteo.com/
- **Data access**: Free REST API, no key required. `https://api.open-meteo.com/v1/forecast?latitude=32.66&longitude=-115.47&daily=precipitation_sum`
- **What it provides**: Current weather, 16-day forecast, 80+ years of historical data (1940-present), climate projections (1950-2050), soil moisture variables, evapotranspiration.
- **Usefulness**: ⭐⭐⭐⭐⭐ — **Best free weather API** for this use case. No registration needed. Provides precipitation, soil moisture, and evapotranspiration data for any coordinate in Mexico. Historical data enables trend analysis. Climate API enables forward-looking projections.

### 4.2 OpenWeatherMap
- **URL**: https://openweathermap.org/api
- **Data access**: REST API with free tier (1,000 calls/day). API key required.
- **What it provides**: Current weather, forecasts, 47+ years of historical data, accumulated precipitation, air pollution. Statistical API provides climate averages.
- **Usefulness**: ⭐⭐⭐ — Good alternative/complement to Open-Meteo. The accumulated precipitation API is useful for drought assessment. Free tier is somewhat limited for production use.

### 4.3 Drought.gov / Climate Engine API
- **URL**: https://www.drought.gov/data-download
- **Data access**: GeoTIFF downloads, XYZ map tiles, Climate Engine API.
- **What it provides**: Daily drought indices (SPI, SPEI, EDDI, Percent of Normal Precipitation) from multiple foundational datasets (NOAA, NASA). Standardized to 1991-2020 reference period. **Includes Mexico** — the North American Drought Monitor is produced in collaboration with Mexico's National Meteorological Service and CONAGUA.
- **Usefulness**: ⭐⭐⭐⭐ — Specifically designed for drought monitoring with daily updates. The Climate Engine API makes it automatable. Mexico is included in the North American Drought Monitor.

---

## 5. NEWS, CONFLICT & INCIDENT MONITORING

### 5.1 GDELT Project (Global Database of Events, Language, and Tone)
- **URL**: https://www.gdeltproject.org/
- **Data access**: Multiple APIs (DOC, GEO, Stability Dashboard), BigQuery integration, raw CSV downloads. Also has a new MCP server at `gdelt-cloud-mcp.fastmcp.app`.
- **What it provides**: 300+ categories of events (protests, conflicts, diplomatic exchanges) georeferenced, dating back to 1979, updated every 15 minutes. Stability Dashboard API provides instability measures and protest tracking by country/region. Tone analysis of global media coverage.
- **Key for Mexico water**: Can query for protest events near Mexicali, Monterrey, etc. related to water. GDELT themes include "WATER_SECURITY", "PROTEST", "ENV_WATERSCARCITY". The Stability Dashboard API (`api.gdeltproject.org/api/v1/dash_stabilitytimeline`) can track instability trends.
- **Usefulness**: ⭐⭐⭐⭐⭐ — **Best source for the "Incidents/Conflicts" dimension**. Automated, real-time, georeferenced. Can find the Mexicali 2018 brewery protest, water shutoff protests in Monterrey, etc. Free and open. BigQuery integration enables complex queries.

### 5.2 GDELT Cloud (Enhanced/Commercial)
- **URL**: https://gdeltcloud.com/
- **Data access**: REST API and MCP server. API key required.
- **What it provides**: Enhanced GDELT with AI-coded conflict classifications, CAMEO+ event taxonomy, entity networks. Purpose-built skills for geopolitical analysis.
- **Usefulness**: ⭐⭐⭐ — More structured than raw GDELT for conflict analysis. Paid service but could be valuable for production deployment.

---

## 6. COMMODITY & MARKET DATA

### 6.1 CME Nasdaq Veles California Water Index (NQH2O) Futures
- **URL**: https://www.cmegroup.com/markets/equities/nasdaq/nasdaq-veles-california-water-index.html
- **Data access**: CME market data APIs (requires subscription for live data), free delayed quotes.
- **What it provides**: Water futures prices based on California water rights transactions. Weekly benchmark spot price of water in $/acre-foot. Historical price data since 2018.
- **Usefulness**: ⭐⭐⭐ — While California-specific, this is the **only tradeable water price benchmark** in the world. Price movements reflect North American water scarcity sentiment and correlate with conditions in nearby Baja California (Mexicali). Rising prices signal increasing regional water stress. Useful as a proxy/signal.

### 6.2 Agricultural Commodity Prices (indirect signal)
- **Sources**: Various commodity APIs (Alpha Vantage, Quandl/Nasdaq Data Link)
- **What it provides**: Corn, wheat, cotton prices which are indirect signals of irrigation water demand.
- **Usefulness**: ⭐⭐ — Indirect but potentially insightful. Rising ag commodity prices → increased irrigation demand → more water stress in agricultural regions like Mexicali.

---

## 7. TRANSBOUNDARY & BILATERAL SOURCES

### 7.1 IBWC (International Boundary and Water Commission)
- **URL**: https://www.ibwc.gov/water-data/
- **Data access**: Downloadable bulletins, real-time streamflow data, reservoir reports.
- **What it provides**: Rio Grande flow data, transboundary aquifer studies (Hueco Bolson, Mesilla Basin), reservoir levels for Amistad and Falcon dams, bilateral water delivery records.
- **Usefulness**: ⭐⭐⭐⭐ — **Critical for the US-Mexico border dimension** (Mexicali is a border city). IBWC tracks water treaty obligations between the two countries. The Colorado River delivery data directly affects Mexicali's water supply.

### 7.2 USGS Water Data APIs
- **URL**: https://api.waterdata.usgs.gov/
- **Data access**: Full REST API (OGC-compliant). No key required.
- **What it provides**: Real-time streamflow, historical daily data, water quality, flood impact locations. Primarily US territory but includes cross-border monitoring stations.
- **Usefulness**: ⭐⭐⭐ — Relevant for Chandler, AZ directly. Also useful for understanding upstream water conditions that affect Mexicali (Colorado River basin stations). Clean, well-documented API.

### 7.3 US Drought Monitor
- **URL**: https://droughtmonitor.unl.edu/
- **Data access**: Web services, GIS data downloads, GeoJSON.
- **What it provides**: Weekly drought severity classifications (D0-D4) for the US. Integrated with GRACE satellite data.
- **Usefulness**: ⭐⭐⭐ — Directly relevant for Chandler, AZ. Also contextualizes conditions in the broader Colorado River basin affecting Mexicali.

---

## 8. REGULATORY & LEGAL INFORMATION

### 8.1 SEMARNAT Official Standards (NOMs)
- **URL**: https://www.mexlaws.com/SEMARNAT/semarnat.htm (English translations)
- **Data access**: PDF documents, no API.
- **What it provides**: Official Mexican Standards for water discharge limits (NOM-001-SEMARNAT-1996, now replaced by 2022 version), water quality for human consumption (NOM-127-SSA1), environmental impact assessment requirements.
- **Usefulness**: ⭐⭐⭐⭐ — Essential for the **regulatory dimension**. Not automatable via API but content can be scraped. The 2025 water law reform creates significant new regulatory requirements.

### 8.2 Diario Oficial de la Federación (DOF)
- **URL**: https://www.dof.gob.mx/
- **Data access**: Search interface, some API endpoints.
- **What it provides**: Official gazette where all water-related regulations, decrees, and standards are published. Includes the December 2025 water law reform, veda (prohibition) zones, and concession decrees.
- **Usefulness**: ⭐⭐⭐ — The authoritative source for regulatory changes. Can be monitored for new water regulations affecting industrial use.

---

## 9. SUPPLEMENTARY / NICHE SOURCES

### 9.1 Pacific Institute — World's Water Data
- **URL**: https://www.worldwater.org/
- **What it provides**: Water conflict chronology database, tables on water resources by country, water-related disease data.
- **Usefulness**: ⭐⭐⭐ — The water conflict chronology is valuable for the incidents dimension. Curated and reliable.

### 9.2 OECD Environment Statistics
- **URL**: Via OECD.Stat API
- **What it provides**: Comparative water metrics for OECD member states (Mexico is a member). Water withdrawal, wastewater generation, water pricing.
- **Usefulness**: ⭐⭐ — Good for benchmarking Mexico against other countries. Less useful for site-specific assessment.

### 9.3 RepRisk API
- **URL**: https://www.reprisk.com/ (commercial)
- **What it provides**: ESG risk data including water-related incidents, controversies, and regulatory actions affecting companies and specific locations.
- **Usefulness**: ⭐⭐⭐ — Directly targets corporate water risk. Commercial/paid service. Could complement GDELT for the incidents dimension.

### 9.4 CDP (Carbon Disclosure Project) Water Security Data
- **URL**: https://www.cdp.net/
- **What it provides**: Corporate water security disclosures. Companies report water withdrawal, risks, and management strategies by facility location.
- **Usefulness**: ⭐⭐ — Useful for understanding what other companies in the same regions report as water risks. Not a real-time API.

### 9.5 GloFAS (Global Flood Awareness System) — Copernicus
- **URL**: https://www.globalfloods.eu/
- **Data access**: API via Copernicus Climate Data Store.
- **What it provides**: Flood forecasts up to 30 days ahead, global coverage.
- **Usefulness**: ⭐⭐ — Relevant for flood risk (opposite of drought but still a water risk dimension). Covers Mexico.

### 9.6 Mexico's INEGI (National Statistics Institute)
- **URL**: https://www.inegi.org.mx/
- **Data access**: INEGI API for census and economic data.
- **What it provides**: Population data, economic activity by municipality, industrial census. Useful for contextualizing water demand vs. supply.
- **Usefulness**: ⭐⭐⭐ — Provides the demand-side context. How many people and industries are competing for water in a given municipality.

---

## RECOMMENDED PRIORITY STACK

For the Waterplan tool, I'd recommend combining sources in this priority order:

| Dimension | Primary Source | Secondary Source | Validation |
|-----------|---------------|------------------|------------|
| **Water Stress** | WRI Aqueduct 4.0 | CONAGUA SINA + GRACE-FO | Open-Meteo precipitation |
| **Incidents/Conflicts** | GDELT API | Web scraping (Reuters, local news) | Pacific Institute conflict DB |
| **Regulations** | SEMARNAT NOMs + DOF | CONAGUA REPDA/LOCREPDA | Mexico water law databases |
| **Weather Context** | Open-Meteo API | Drought.gov Climate Engine | CONAGUA SMN |
| **Market Signal** | CME NQH2O (proxy) | World Bank indicators | FAO AQUASTAT |

### Key Technical Notes:
- **Most automatable**: Open-Meteo, World Bank API, USGS API, GDELT API, datos.gob.mx CKAN API
- **Requires download/parsing**: WRI Aqueduct, CONAGUA SINA, GRACE-FO, IBWC
- **Requires scraping**: SEMARNAT NOMs, DOF, REPDA/LOCREPDA
- **Requires paid access**: CME live data, RepRisk, CDP, GDELT Cloud
- **Best for multi-source validation**: GEE (aggregates many of the above in one platform)
