# Public APIs & Data Sources for Water Security Assessment in Mexico

Here is a comprehensive list of public APIs, web services, geospatial services, and open data portals that provide relevant data for assessing water security in Mexico. These focus on water availability/quantity, stress/scarcity, quality, drought monitoring, reservoir levels, precipitation/forecasts, aquifers, and water use rights/concessions (key for industrial purposes and regulations). I prioritized programmatic or semi-programmatic access (REST APIs, web services, CKAN, ArcGIS REST, or easy downloadable/scriptable datasets) based on current public sources from CONAGUA and related entities.

I did not discard borderline options (e.g., general weather APIs or satellite platforms) because the final tool can combine them for multi-source validation, cross-checking, or indirect indicators (e.g., precipitation deficits signaling stress, or concession data revealing industrial competition/conflicts). No highly specific APIs were found for water-related "incidents/conflicts" (strikes/protests) or prediction markets/commodities forums directly tied to Mexican water security—these would rely on general news APIs or indirect economic data. Water futures exist (e.g., California on CME) but not for Mexico.

Aviation/maritime sources are mostly indirect via weather/port monitoring.

---

## 1. CONAGUA ArcGIS REST MapServer Services

- **Purpose:** Provides geospatial layers for aquifers, hydrological basins/regions, water bodies, REPDA water rights/concessions/allocations, dams/reservoirs, and related infrastructure.

- **Usefulness:** Extremely relevant for industrial water risk—query specific locations (e.g., Mexicali/Monterrey plants) for legal water concessions, extraction volumes, pressure degrees, and regulatory status. Supports regulations dimension and potential conflicts over industrial use. Fully programmatic via standard ArcGIS REST (query/export features). Scalable and verifiable.

---

## 2. SMN (Servicio Meteorológico Nacional) Web Services / API

*(under CONAGUA; e.g., https://smn.conagua.gob.mx/es/web-service-api and PronosticoPorMunicipiosGZ)*

- **Purpose:** Weather data including precipitation (historical/forecasts), temperature, and drought-related indicators per municipality or nationally. Includes short-term precipitation forecasts and climatological normals.

- **Usefulness:** Directly feeds into water stress and drought monitoring (rainfall deficits signal scarcity). Ideal for real-time/forecast components in industrial planning (e.g., factory operations in arid zones like northern Mexico). JSON/GZ formats, public web service access. Complements static risk maps with dynamic data.

---

## 3. Plataforma Nacional de Datos Abiertos (datos.gob.mx) CKAN API

- **Purpose:** National open data catalog with CONAGUA datasets on aquifers/groundwater availability, hydrological/climatological stations (BANDAS/SIH data), drought programs (PRONACOSE), water quality, renewable water volumes, and statistics.

- **Usefulness:** Programmatic REST API for discovering, searching, and downloading datasets (CSV, XLS, JSON, etc.). Perfect for bulk historical data on water quantity/stress/quality. Enables automated verification and multi-source cross-checks for locations like Monterrey or Mexicali. Free, open, and machine-readable.

---

## 4. Google Earth Engine (GEE) API

*(https://earthengine.google.com/ — Python/JS client libraries)*

- **Purpose:** Hosts global datasets including WRI Aqueduct v4.0 water risk layers (water stress, depletion, drought risk, interannual/seasonal variability, groundwater table decline, etc., with baseline + future projections to 2080). Also includes satellite-derived data (GRACE for groundwater, Landsat/Sentinel for surface water extent, CHIRPS precipitation, soil moisture, drought indices).

- **Usefulness:** Gold standard for water stress/scarcity analysis at high resolution. Programmatic scripting for any Mexican location/factory—extract metrics, validate against CONAGUA data, and generate future scenarios for industrial risk. Scalable to 1,000+ locations; supports automated verification via spatial queries. Excellent for avoiding hallucinations by using authoritative satellite/model outputs.

---

## 5. WRI Aqueduct Water Risk Atlas Data

*(downloads via https://www.wri.org/applications/aqueduct/water-risk-atlas/ or GitHub repo for Aqueduct 4.0)*

- **Purpose:** Static CSV datasets (global, including detailed Mexico coverage) with water stress, depletion, quality risks, flood/drought risks, and future projections.

- **Usefulness:** Direct, high-quality indicators for the "water stress" dimension. Not a live API but easily scriptable downloads + GitHub data dictionary. Use in combination with GEE or CONAGUA for validation. Ideal baseline for industrial site assessments (e.g., Extremely High stress scores).

---

## 6. CONAGUA SINA Portal (Sistema Nacional de Información del Agua)

- **Purpose:** Interactive geovisors/maps for water resources status, dams/reservoir monitoring, water quality (RENAMECA), aquifers, basins, renewable water, drought indicators, precipitation, hydrometric stations, and REPDA uses/pressure.

- **Usefulness:** Comprehensive official source for current/historical status across all three dimensions (stress, quality/incidents via emergencies, regulations via uses). Not a full REST API but supports downloads/exports and manual/scriptable scraping where needed. Real-time elements (e.g., dam levels) are highly relevant for industrial operations in water-stressed regions.

---

## 7. CONAGUA BANDAS / SIH

*(Banco Nacional de Datos de Aguas Superficiales / Sistema de Información Hidrológica)*

- **Purpose:** Historical and observed data from hydrometric/climatological stations (streamflow, water levels, quality).

- **Usefulness:** Detailed observed data for validating water availability/stress at local scales. Downloadable CSV/XLS/KMZ; scriptable for automation. Strong for quantity and quality verification in industrial contexts.

---

## 8. CONAGUA REPDA (Registro Público de Derechos de Agua)

*(https://app.conagua.gob.mx/ConsultaRepda.aspx, accessible via portals/ArcGIS layers)*

- **Purpose:** Public registry of water concessions, allocations, permits, and industrial/extraction rights.

- **Usefulness:** Core for the "regulations" dimension—query industrial water use rights, volumes, and potential conflicts/over-allocation near plants. Supports traceability and multi-source checks (e.g., cross with Aqueduct stress levels). Queryable/web-accessible; ties directly to legal/industrial risk.

---

## Additional / Indirect but Useful Options

- **INEGI Open Data / Cartography** (via datos.gob.mx CKAN or INEGI systems): Hydrology, hydrography, and climatology maps/stats. Supplementary geospatial context for water infrastructure and uses.

- **International Boundary and Water Commission (IBWC) Data:** Transboundary river/reservoir data (e.g., Rio Grande, Amistad/Falcon dams) for northern Mexico border regions. Public downloads/web data.

- **General Weather/Precipitation APIs** (e.g., OpenWeatherMap, or SMN extensions): Forecasts and historicals for indirect drought signals. Aviation weather (METAR via SMN) could flag operational impacts.

- **No strong hits** for maritime/port-specific water security APIs (beyond general weather) or Mexican water prediction/commodities markets. Global drought monitors (e.g., North American Drought Monitor) provide maps but limited APIs.

---

## Overall Recommendations for the Tool

These sources are highly complementary: Use **GEE/Aqueduct + CONAGUA ArcGIS/CKAN** for stress/quantity (multi-source validation), **REPDA/SINA** for regulations, and **SMN/BANDAS** for dynamic/observed data. Most support scripting (Python requests, geopandas, earthengine-api) for automation, caching, and excerpt validation. Data is mostly official/government-backed, reducing hallucination risks. For scalability (1,000 locations), prioritize **GEE + CKAN bulk downloads** with local caching. This directly supports the exercise's multi-source, verifiable output requirements.
