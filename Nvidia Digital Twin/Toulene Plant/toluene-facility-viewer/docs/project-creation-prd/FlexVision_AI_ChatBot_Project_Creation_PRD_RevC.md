# Digital Twin and Toluene Plant Workspace — Project Creation PRD

**Revision:** C  
**Date:** 2026-12-02  
**Target project:** `C:\Users\myers\OneDrive\Desktop\Flex-Vision\Website Development\AI ChatBot`  
**Current preview shown:** `http://127.0.0.1:3010`  
**Status:** Proposed product requirements; implementation and process data require verification in Cursor.

## 1. Product summary

Create a local-first, extensible digital twin workspace for a photopolymer film and plastic production facility. The model represents a site that can expand or change over time; its terrain, buildings, areas, process lines, utility infrastructure, and equipment are versioned data rather than fixed coordinates baked into the viewer.

The facility concept includes production of photopolymer film/plastic and a solvent or gas-based stripping process for removing selected materials or layers. Toluene is one process/material context already represented in the prototype. The twin is intended to let users define recipes, stage a production run, learn how each equipment station works, record run observations, and review final production and equipment analytics. It is an engineering and learning workspace; it does not issue commands to physical plant equipment.

Weather context is captured each day and aligned with run records. External weather is one explanatory input. On-site environmental and machine sensors, material lots, recipe settings, maintenance state, and operator observations are needed to assess actual performance. The product must not claim a weather-to-performance prediction until that relationship has been validated against collected data.

Rosebud AI is an intended aid for generating facility movement code. Generated movement is imported as a proposal, checked against the twin's coordinate frame, bounds, collision rules, and revision, then reviewed by a person before it can change the digital scene. The product must not assume Rosebud AI has a deployed API or that generated code is safe for physical equipment.

## 2. Current prototype context

The supplied screenshot shows a Next.js-like workspace named “Toluene CUDA Smart Facility - AI ChatBot,” with `app`, `components`, `data`, `docs`, `n8n`, `public`, and `lib` folders; a local preview on port 3010; and a 3D plant viewer with a Plant AI Chat button. The exact source code and dependency versions have not been inspected in this task.

| Screenshot observation | PRD interpretation |
|---|---|
| Toluene Production Floor | Current demo title; facility/product naming should be configurable. |
| Running 5/5, Load 5.18 MW, Alarms 0 | Displayed sample values; telemetry source, timestamp, quality, and live/simulated status are unknown. Never label verified live data without provenance. |
| Facility slab 100 × 100; environment 500 × 500; campus area span ~170 × 150 | Proposed relative dimensions shown in viewer; units and survey calibration are not established. |
| `surveyed=false`, “relative units (not calibrated)” | Preserve this status visibly until surveyed dimensions and coordinate datum are provided. |
| T101 Toluene Feed Tank and P101 Feed Pump | Existing example assets; equipment tags and operating status need source validation. |
| Plant AI Chat moved a learning board to `[0, -16, 5]`, south/back wall | Example of a scene placement proposal; coordinate units, axis orientation, and persistence require confirmation. |
| CSS warning about `mask-image` compatibility | Track as a browser-compatibility issue, not evidence that core functionality is broken. |

## 3. Goals

1. Represent an expandable facility, terrain, and site layout with explicit units, coordinate frame, survey status, and revision history.
2. Provide a configurable equipment and process-line library where each station supports instruction, simulation or staged run records, and analytics.
3. Capture production recipes, material lots, run steps, process observations, outputs, quality checks, downtime, and provenance in structured records.
4. Add daily external weather observations/forecasts and site environmental measurements as time-aligned run context.
5. Support AI-assisted planning and Rosebud-generated digital movement through reviewable, reversible scene proposals.
6. Preserve the local development workflow and produce documentation/data structures that can be implemented in Cursor.

## 4. Non-goals and safety boundary

- No direct PLC, BMS, burner, pump, valve, process, or other physical equipment control.
- No recipe recommendation that is treated as approved process instruction; recipes remain user-authored and reviewed.
- No inferred chemical process parameters, solvent recovery design, emissions limits, hazardous-area classification, or electrical ratings. These require facility engineering documents and qualified review.
- No claim that outside weather alone explains machine uptime, product quality, or process safety.
- No unreviewed execution of AI- or Rosebud-generated code against physical equipment.
- No assumption that weather, telemetry, Rosebud AI, n8n, or database integrations are already deployed.

## 5. Users and core workflows

### Facility planner
- Creates a site and sets coordinate frame, units, terrain extent, elevations, boundary, and survey status.
- Adds or revises buildings, utility corridors, production zones, and equipment without losing prior layout versions.
- Reviews a proposed layout change in the viewer before accepting it.

### Operator or learner
- Opens an equipment station to read its purpose, components, safe operating overview, prerequisites, and learning steps.
- Starts a training/simulated run or records an authorized run using an approved recipe and material lot.
- Records actual observations, exceptions, and evidence; cannot mistake a simulation for live plant status.

### Engineer or analyst
- Compares runs by recipe revision, material lot, station, weather context, indoor conditions, machine state, and outcome.
- Reviews missing data, anomalies, and quality metrics before drawing conclusions.
- Exports run and facility data for analysis.

### Digital-twin maintainer
- Imports scene movement generated with Rosebud AI, previews it, resolves frame/unit differences, validates bounds and collisions, and accepts or rejects the proposal.
- Reviews source, author, timestamp, and revision before applying changes.

## 6. Product requirements

### 6.1 Facility, growth, and terrain

- The scene must be data-driven and support multiple sites, buildings, floors, process areas, equipment, and outdoor assets.
- Site extents, terrain extents, elevation, boundaries, and zones must be editable and versioned. Expanding the site must not require replacing hard-coded camera or object positions.
- Each scene must declare a coordinate reference: origin/datum, axis directions, rotation convention, unit scale, and whether coordinates are surveyed, estimated, or illustrative.
- Industrial dimensions use inches in engineering records unless a source drawing requires another unit; renderer coordinates may use a separate explicit unit with deterministic conversion. Never silently mix units.
- Terrain should support a baseline elevation surface and optional imported survey/terrain data, with source, resolution, vertical datum, and date. Unknown terrain is marked illustrative.
- Buildings/floors and site changes retain revision, effective date, author, source/evidence, and a reversible change record.
- The viewer needs fit-to-site, orbit/pan/zoom, layer visibility, area selection, equipment selection, and reset view/placement functions.
- Provide an area-based placement workflow with snap settings, site bounds, collision feedback, and preview/commit steps.

### 6.2 Plant process and equipment stations

- Provide a configurable equipment registry with stable tag/UUID, station name, process role, area, location, manufacturer/model when known, lifecycle status, operating state, source, and confidence/provenance.
- The initial library may include current demo tags T101 and P101 but must not assume that those tags are verified plant assets.
- Model the conceptual material flow at a high level: feed/material receipt → photopolymer film/plastic production stages → finishing/stripping station using a user-defined solvent or gas process → collection/inspection/output. This is a conceptual map pending process-flow diagrams and engineering review.
- Equipment stations are teachable: each can contain learning objectives, illustrated parts, prerequisites, operating concepts, hazard references, guided simulated steps, quiz/checklist, and completion record. Mark training content as draft/approved and identify its source.
- Stations support run records with recipe ID/revision, input material lot, operator, start/end times, station sequence, target values, actual observations, units, sensor/source references, interruptions, output lot, quality checks, waste/byproduct fields where supplied, and evidence attachments.
- All recipe/process details are user-supplied or source-linked. Missing values remain TBD/Unknown; do not generate executable process settings.
- Distinguish `Simulated`, `Planned`, `Training`, and `Live data` states across the UI and exports.

### 6.3 Daily weather and environment context

- Set a facility location using latitude/longitude and time zone; protect precise location as configuration data.
- Retrieve external current conditions and forecasts through a server-side AccuWeather adapter when configured. Keep credentials out of client code and source control.
- Store each weather response as a timestamped snapshot with provider, endpoint/product, location, units, retrieval time, observation/forecast time, response quality/status, and the original or normalized payload according to retention policy.
- Show daily weather alongside each production run by local facility date, with clear distinction between observed values and forecasts.
- Map only available provider fields. Candidate context includes outdoor temperature, relative humidity, precipitation, wind speed/direction, pressure, and condition code; field availability and units must be confirmed for the subscribed AccuWeather plan and endpoint.
- Add optional on-site environmental sensor records (for example indoor temperature/humidity and local ventilation/airflow measurements) as a separate data source. External weather must not substitute for required indoor or process instrumentation.
- Permit comparisons and visualizations of weather/environment context against run duration, downtime, quality outcomes, and equipment events. Label these as exploratory associations until validated.
- Handle missing weather data, provider errors, quota limits, stale observations, and location mismatch without blocking manual run entry. Cache snapshots and expose data freshness.
- Prefer archiving daily observations internally for a consistent historical record. Do not assume a historical-weather endpoint or retention entitlement; verify API plan and terms before implementation.

### 6.4 Research note: AccuWeather API

Research checked against AccuWeather’s official developer documentation and plan pages on 2026-12-02:

- Facility coordinates can be resolved to an AccuWeather location record and `locationKey` using the [Location Search by Coordinates endpoint](https://developer.accuweather.com/core-weather/geoposition-locations). The weather endpoints are location-key based; store the selected key and location metadata with the facility configuration and provide a way to verify/update it.
- The [Current Weather Conditions API](https://developer.accuweather.com/core-weather/location-key-currentconditions) returns current conditions for a location key. Current response fields and unit options must be mapped from the API schema rather than guessed.
- The [Daily Weather Forecast API](https://developer.accuweather.com/core-weather/location-key-daily) documents 1, 5, 7, 10, or 15-day endpoint variants. Which variants are usable depends on subscription entitlement.
- The [Hourly Weather Forecast API](https://developer.accuweather.com/core-weather/location-key-hourly) documents 1, 12, 24, 72, or 120-hour variants. The documented history API also offers previously recorded hourly conditions for the past 6 or 24 hours: [Historical Weather API](https://developer.accuweather.com/core-weather/historical). Verify endpoint access and retention for the subscribed account.
- The current [AccuWeather plan page](https://developer.accuweather.com/documentation/overview) lists a 14-day trial with 500 daily Core Weather API calls; Starter at $2/month with 15,000 monthly calls and current conditions, 12-hour and 5-day forecasts; Standard at $25/month with 225,000 calls and 5-day forecasts/indices; Prime at $250/month with 1.8 million calls and 72-hour/10-day forecasts; Elite at $500/month with 2.4 million calls and 120-hour/15-day forecasts. Enterprise is custom. These displayed prices and plan details are time-sensitive; confirm current terms, permitted use, attribution, quotas, and overage costs before selecting a plan or shipping an integration.
- The developer quick start documents the `https://dataservice.accuweather.com` service host, forecast URL patterns, and API-key authentication. The current endpoint pages describe an `Authorization: Bearer YOUR_API_KEY` header. Keep the credential server-side; confirm the exact auth method, host, and parameter requirements for the selected endpoint when implementing.
- To support a daily production log, archive the facility's scheduled observation snapshots in the application's own time-series/run records. AccuWeather API access is for weather context; it does not provide indoor process measurements, machine state, or a validated model of production performance.

References: [AccuWeather Developer Overview and Plans](https://developer.accuweather.com/documentation/overview), [Core Weather Quick Start](https://developer.accuweather.com/documentation/core-weather-quick-start), and [Data Service Terms of Use](https://developer.accuweather.com/documentation/terms-of-use).

### 6.5 Production analytics

- Dashboard must show run count, output quantity/unit, yield where required inputs exist, cycle/run duration, downtime, quality checks/pass rate, and data completeness.
- KPI definitions must include formula, source fields, unit, time window, and whether values are measured, derived, or simulated.
- Support filtering and grouping by site/floor/area/station, recipe revision, material lot, date, operator, and weather/environment snapshot.
- Show trend plots and downloadable tabular records; do not imply causality from correlation.
- Preserve immutable source observations and identify derived metric version and calculation timestamp.
- Missing or inconsistent units should be flagged and excluded from calculations rather than silently coerced.

### 6.6 AI chat and generated movement

- Chat receives only relevant facility/run context, with source citations or record IDs in answers where available.
- Separate informational answers from proposed scene changes. Every proposal includes target asset, before/after coordinates, frame, units, bounds/collision result, source prompt or generated artifact, and scene revision.
- Require explicit user review and acceptance before changing the digital twin. Record rejected and accepted proposals for audit/revert.
- Rosebud AI generated movement code is treated as untrusted input. Use a narrow, documented scene-movement schema or sandboxed import; reject unknown operations and external side effects.
- A movement proposal may animate or reposition digital objects only. Physical machine motion remains outside scope.
- If a spatial frame, scale, or asset identity is unknown, ask for clarification in the product flow or leave the proposal uncommitted.

### 6.7 Integration and export

- Expose versioned, authenticated server endpoints for facilities, assets, runs, recipe metadata, weather snapshots, proposals, and analytics.
- Keep AccuWeather secrets server-side. Add request timeouts, validation, rate-limit handling, structured logs, and redaction of secrets/location where appropriate.
- n8n may later orchestrate scheduled weather capture, approved imports, and report/export tasks. Treat n8n as optional until its local instance, credentials, workflow ownership, and data store are confirmed.
- Export JSON and CSV with schema version, units, provenance, and timestamps; support Markdown engineering summaries. Maintain a documented import/export schema.
- Keep visualization/render state separate from engineering source records so the site can grow and change without corrupting equipment/run history.

## 7. Suggested architecture

```mermaid
flowchart TD
  A[Digital twin viewer and workspaces] --> B[Versioned facility and production API]
  B --> C[Facility, asset, recipe and run records]
  B --> D[Weather adapter and daily snapshots]
  B --> E[AI context and scene proposal service]
  E --> F[User review and scene revision]
  B --> G[Analytics and exports]
  H[Rosebud generated movement artifact] --> E
  I[Optional n8n schedules] --> B
```

### Suggested project organization

Adapt to the existing repository after inspecting it in Cursor; these are logical responsibilities, not an instruction to overwrite its current structure.

```text
app/                    viewer, facility, station, run and analytics routes
components/             scene, equipment inspector, weather panel, run forms
lib/                    API clients, unit conversion, validation, auth helpers
data/                    versioned demo records and schema examples
docs/                    PRD, data dictionary, safety boundary, API notes
n8n/                     optional workflow exports and setup documentation
```

Keep API keys and secrets out of `data/`, docs, browser bundles, and checked-in workflow exports.

## 8. Core records (minimum)

| Record | Required fields |
|---|---|
| Facility | ID, name, location reference, time zone, coordinate frame, unit policy, terrain/site extents, survey status, revision, provenance |
| SiteFeature | ID, type, geometry/source, elevation, parent area, coordinate frame, revision, status |
| Area/Floor | ID, name, floor/elevation, polygon/bounds, intended use, revision |
| EquipmentStation | Stable ID/tag, role, area, transform, model/source, state and state source, learning module status |
| Recipe | ID/revision, intended product/material, authored steps/parameters, units, approval status, source; no inferred values |
| MaterialLot | ID, material identity, supplier/source, received date, quantity/unit, certificate/evidence, status |
| ProductionRun | ID, recipe revision, lots, station sequence, timestamps, operator, targets/actuals, output, quality, events, evidence, run mode |
| WeatherSnapshot | Provider/product, coordinate, observed/retrieved timestamps, normalized fields/units, raw reference, freshness/status |
| EnvironmentObservation | Sensor ID, location, timestamp, metric, value/unit, quality, calibration/source |
| SceneProposal | ID, source, scene revision, asset, before/after transform, units/frame, validation, approval, revert link |
| AnalyticsMetric | Name/formula version, value/unit, source records, window, measured/derived/simulated status |

## 9. Acceptance criteria

1. A user can expand site and terrain boundaries and add another building/area/equipment station without changing application source constants; prior revisions remain reviewable.
2. The viewer prominently identifies illustrative, unsurveyed, and calibrated geometry and displays the configured units and coordinate frame.
3. A user can open an equipment learning station, complete a training/simulated run, save a run record, and distinguish that record from live data.
4. A user can create a production-run record tied to a recipe revision and material lot, with unknown fields preserved and unit/source validation applied.
5. Daily weather snapshots can be associated with local-date run records; provider failures and stale data are visible and do not prevent manual work.
6. Analytics show source definitions and distinguish raw, derived, and simulated values; weather comparisons do not assert causality.
7. AccuWeather credentials remain server-side; configuration and data freshness are visible without exposing secrets.
8. A Rosebud movement artifact can be previewed, checked for frame, units, bounds, and collision, then accepted, rejected, or reverted with an audit record.
9. No chat, n8n workflow, or generated movement can directly actuate real plant equipment.
10. Exports preserve schema version, provenance, units, and timestamps.

## 10. Delivery sequence

1. Inspect current Cursor repository, package scripts, data structures, viewer coordinate handling, chat flow, local server, and environment variables. Record what exists before changing it.
2. Establish facility/site/terrain schemas, coordinate/unit conversions, revisions, and scalable layout editing.
3. Formalize asset and station registry, learning content states, run/recipe/material records, and simulated-vs-live status.
4. Add run history and transparent baseline analytics using seeded/demo data clearly labeled as simulated.
5. Implement AccuWeather adapter after confirming facility location, location-key mapping, API plan/entitlements, field access, terms, and secure server configuration; persist snapshots and show freshness.
6. Add environment sensor ingestion as a separately scoped integration once sensors and protocol are identified.
7. Add constrained Rosebud artifact import, movement schema, preview and approval workflow.
8. Add optional n8n schedules and exports after endpoints, credentials, storage, and operator ownership are agreed.
9. Validate against surveyed facility drawings, approved process documentation, and representative run data before calling the twin real-world calibrated or using it for operational decisions.

## 11. Risks and unresolved inputs

| Question or risk | Current status / next evidence |
|---|---|
| Exact photopolymer film process, products, and unit operations | Concept described by owner; obtain approved process flow and equipment list. |
| Solvent/gas stripping scope and meaning of “outside of the toluene” | Wording is ambiguous; document intended process and boundary in a reviewed flow diagram. |
| Site boundary, terrain survey, floor elevations and coordinate datum | Unknown; viewer currently labels geometry unsurveyed/relative. |
| Facility location and time zone for AccuWeather | Not provided; required before fetching site-specific weather. |
| AccuWeather account/API key, location key, plan, quota, permitted use, required fields, and data-retention terms | Unknown; confirm in account and provider terms before integration. |
| Historical weather coverage | Not assumed; plan for local daily snapshot archival and investigate provider entitlement. |
| On-site sensors, BMS/PLC tags, protocols, and calibration | Unknown; requires tag list and approved integration scope. |
| Equipment inventory and verified T101/P101 tags | Screenshot examples only; confirm from source documents. |
| Production recipe, target values, acceptance limits and output metrics | Unknown; owner/engineering to provide approved definitions. |
| Rosebud AI API, artifact format and rights/hosting | Not verified; begin with manual file import and schema validation. |
| Persistence/database and authentication | Existing project implementation not inspected; determine from repository. |
| Meaning of displayed 5/5, 5.18 MW and zero alarms | Unknown source and quality; keep demo/unverified until traced. |
| Electrical/BMS drawings | Prior reference is a separate school refurbishment; do not apply its ratings to this plant. Obtain current as-built/one-line documents and qualified review. |

## 12. Research and implementation references

- AccuWeather official docs: [Plans and API coverage](https://developer.accuweather.com/documentation/overview), [Quick Start](https://developer.accuweather.com/documentation/core-weather-quick-start), [Coordinate-to-location search](https://developer.accuweather.com/core-weather/geoposition-locations), [Current Conditions](https://developer.accuweather.com/core-weather/location-key-currentconditions), [Daily Forecast](https://developer.accuweather.com/core-weather/location-key-daily), [Hourly Forecast](https://developer.accuweather.com/core-weather/location-key-hourly), [Historical hourly conditions](https://developer.accuweather.com/core-weather/historical), [Terms of Use](https://developer.accuweather.com/documentation/terms-of-use). Plan access, quotas, attribution, fields, and retention are subject to current provider terms.
- n8n documentation: [Webhook node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/) and [Schedule Trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/) as candidate integration patterns; deployment and credentials are unverified.
- Rosebud AI: integration capability and supported artifact/API contract have not been verified for this project. Treat as a code-generation source pending a tested, explicit file/schema interface.

## 13. Revision history

| Revision | Date | Change |
|---|---|---|
| A | 2026-12-02 | Initial PRD grounded in the viewer screenshot and current workspace context. |
| B | 2026-12-02 | Expanded product vision to photopolymer film/plastic and solvent/gas stripping concept; added extensible terrain/site model, teachable stations, production runs and analytics, QWeather research and snapshot requirements, and reviewed Rosebud movement workflow. |
| C | 2026-12-02 | Replaced QWeather research with AccuWeather API research, location-key and endpoint workflow, current plan/horizon details, authentication notes, and historical hourly-data caveats. |
