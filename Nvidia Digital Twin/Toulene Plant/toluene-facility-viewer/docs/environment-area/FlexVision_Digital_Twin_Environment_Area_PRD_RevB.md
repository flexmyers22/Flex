# Flex-Vision Digital Twin Environment Area PRD

**Revision B · December 3, 2026 · Proposed**<br />
**Product** · Plant Viewer environment and facility drill-down
**Release goal** · A navigable ten-area environment and one complete Production Floor training and simulation workflow.

## Drawing baseline

Source: Enviroment_layout_1232026 (2).pdf, page 1. The table follows the page with its lettering upright. Positions are relative to the page.

| Band | Left | Center | Right |
|---|---|---|---|
| Upper | Urban Farm above Turf Field | Grocery | “Generation Fie…” |
| Middle | Wood Court | Production Floor | “Bess AI Data” |
| Lower | Baseball Diamond | Parking Lot | School |

| Area ID | Label and interpretation | Prototype use |
|---|---|---|
| AREA-01 | Urban Farm | Selectable block with future crop, biomass and weather scenario slots |
| AREA-02 | Turf Field | Selectable terrain and surface placeholder |
| AREA-03 | Grocery | Selectable building with future receiving or inventory scenario |
| AREA-04 | “Generation Fie…” · Generation Field is provisional | Selectable energy-area placeholder |
| AREA-05 | Wood Court · confirm transcription and function | Selectable court and surface placeholder |
| AREA-06 | Production Floor | Facility, floors, zones, equipment training and simulated production |
| AREA-07 | “Bess AI Data” · provisional transcription and meaning | Selectable block with separate candidate battery storage and AI compute functions pending confirmation |
| AREA-08 | Baseball Diamond | Selectable field and surface placeholder |
| AREA-09 | Parking Lot | Selectable paved-area placeholder with future route and charging records |
| AREA-10 | School | Selectable building placeholder with future training or building records |

The scan clips right-side outlines for Generation Field, Bess AI Data and School. Mark inferred outline closures in the viewer. Physical dimensions, scale, north, elevations, site location, boundaries, roads and cross-area links are Unknown. Keep schematic geometry in normalized page coordinates. Gate distance and area calculations on measured reference geometry and an approved coordinate frame.

## Rev B · Geospatial environment design

The NVIDIA OpenUSD Day session *Digital Twins Go Geospatial With OpenUSD, 3D Tiles, and Cesium* motivates streaming large geospatial context around a composed engineering scene. The session description and Cesium’s event recap establish the design themes of data pipelines, tile streaming, scene management and performance. The following choices apply those themes to Flex-Vision. Full video playback and slide contents were unavailable during review.

| View | Implementation requirement |
|---|---|
| Site overview | Display the ten area IDs over the original drawing in schematic mode. Support layer toggles for terrain, context buildings, area outlines, approved access and utilities. Keep the drawing-native orientation identifiable. |
| Georeferenced site | Once location and survey inputs are approved, stream external terrain and context through a Cesium-compatible client. Use 3D Tiles for hierarchical geospatial content where supported. Maintain separate dataset type and provider metadata for imagery and terrain. |
| Production Floor | Select AREA-06 to open the Plant Previewer shell, zone/asset tree, property inspector and learning panel. Preserve the nine-zone registry from the Previewer PRD. Open a saved room camera and return to the same area and overview camera. |
| Google Maps navigation | Offer **Directions in Google Maps** for approved public arrival points such as a verified gate or parking entrance. Google Maps handles external navigation. In-view facility navigation follows independently approved pedestrian or logistics paths. |
| AccuWeather panel | Display daily outdoor weather log, latest observation and optional forecast for the configured site, with observation or forecast time and stale/missing state. Training uses a pinned weather snapshot and can run offline with a labeled synthetic fixture. |

### Scene, coordinates and asset pipeline

1. **Schematic mode.** Preserve source page coordinates and unknown physical dimensions. All ten blocks work offline. Suppress address-based directions and live site weather until the corresponding inputs exist.
2. **Calibrated local mode.** Use measured control points to establish a meter-scale, Z-up working frame. Record source CRS and vertical datum, survey units, origin, rotation, applied scale and a residual report. Test independent check points and an equipment reference length against approved tolerances.
3. **Georeferenced mode.** Bind the local frame to a reviewed WGS84 origin. Proposed mapping uses a local east/north/up tangent frame plus the approved site rotation. Store longitude, latitude and ellipsoid height explicitly. Record the conversion for orthometric elevations before alignment. Anchor the campus root and keep indoor assemblies in local coordinates. A change in origin requires a new frame revision and a placement regression check.

Author an OpenUSD root stage with explicit units and up-axis, versioned site/area/facility layers and deferred payloads for heavy facility interiors. Use stable area and asset IDs in the canonical registry and map them to USD prim paths by revision. Stream provider content at runtime and retain a dataset manifest with source/version or capture date when available, footprint, attribution, entitlement and last successful load. Keep contextual mesh and terrain out of equipment-clearance and production calculations unless explicitly validated for those uses.

Follow the existing component pipeline for GLB assets. Register an immutable GLB and checksum, convert to USD using a pinned profile, validate orientation, size, materials and dependency resolution, then publish to a revisioned asset store. The Cesium for Omniverse path is a proposed pilot. Runtime and browser compatibility need verification against the actual Plant Viewer stack.

### Google Maps and AccuWeather contracts

| Integration | Rev B requirement |
|---|---|
| Google Maps URLs | Store arrival point ID, linked area ID, approved public label, latitude/longitude or verified place ID, travel modes, source and review status. Build a URL-encoded directions link using `https://www.google.com/maps/dir/?api=1&destination=...`. For a place ID include both destination and `destination_place_id`. Omit origin by default and let Google Maps handle it. |
| Future embedded routing | Evaluate Google Routes API only if in-app distance, ETA or route geometry is needed. Verify billing, terms, display rights and credential restrictions before adopting it. The outbound directions link is the proposed first implementation. |
| AccuWeather | Resolve the approved site to a LocationKey. Configure the provider connection on the server and keep secrets out of scene files and logs. Set schedule, units and freshness limits during deployment. Record observation time, retrieval time, location, quality and units. Store forecasts with issue/retrieval and valid time separately from observations. |
| Weather fallback | Show last successful observation with age when retrieval fails. Show unavailable when no observation exists. Never promote fixture data to observed status. A weather change affects simulated equipment only through a versioned rule. Pin simulation input and weather-rule versions at run start. |

### Performance, acceptance and rollout

| Gate | Pass condition |
|---|---|
| B1 · Offline environment | With Google Maps, AccuWeather and tile services unavailable, all ten areas remain selectable and the Production Floor fixture opens. Provider status identifies affected layers. |
| B2 · Scene composition | Campus view opens with heavy interior payloads unloaded. Opening AREA-06 loads the required interior and restores the overview camera on return. Asset selection resolves to the same stable ID across both views. |
| B3 · Georeference | Datum and axis conversion pass a known-coordinate round trip. Independent checkpoints pass the approved horizontal and vertical tolerances, including after stage reload and origin update. |
| B4 · Directions | For each approved arrival point, confirm on desktop and mobile that the link resolves to the correct public entrance. Areas with unknown coordinates and private-only exits have no external directions action. |
| B5 · Weather and run replay | Mock success, stale data and provider outage. Verify UI/export timestamps and data types. Repeat a run after new weather arrives and confirm that its original snapshot and results are preserved. |
| B6 · Streaming benchmark | Use a fixed overview-to-floor camera sequence on the designated workstation. Record first usable view, 95th-percentile frame time, peak memory, tile request count and bytes in cold and warm runs. Approve budgets against that baseline before enabling streaming by default. Simulate provider failure and verify local fallback. |

Sequence B1–B2 first with synthetic terrain and local assets. Run B3–B6 as a connected pilot after confirming the site, access points, dataset permissions, platform compatibility and AccuWeather entitlement. Record each adapter as Proposed until its gate passes.

### Rev B references

- [NVIDIA session video](https://youtu.be/kZzoAwrMYT0) · [NVIDIA session record](https://www.nvidia.com/en-us/on-demand/session/siggraph2023-sigg23-11/) · [Cesium SIGGRAPH recap](https://cesium.com/blog/2023/08/23/siggraph-2023-trip-report/)
- [OGC 3D Tiles](https://www.ogc.org/standards/3DTiles/) · [Cesium globe anchors](https://cesium.com/learn/omniverse/omniverse-placing-objects/) · [OpenUSD payloads](https://openusd.org/25.11/glossary.html)
- [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) · [Google Routes API](https://developers.google.com/maps/documentation/routes/quick-reference)
- [Plant Previewer Workspace PRD](https://chatgpt.com/library?file_id=libfile_6f9501b0f9ec8191914f7fbe1e8c22f7&account_id=personal) · [GLB to OpenUSD Component Viewer](https://chatgpt.com/library?file_id=libfile_220b328a5ee88191b5f0fc0033d7bae8&account_id=personal) · [Environment PRD Rev A](https://chatgpt.com/library?file_id=libfile_3db1f4decbb08191b3d323ca17f932a9&account_id=personal)

## Users and scope

Planners import drawings, review labels, place geometry and publish revisions. Trainees navigate to a station, complete a lesson and run a scenario. Analysts compare production runs and export inputs and results to Microsoft Excel. The Production Floor represents the existing photopolymer-film and solvent-processing concept. The MVP uses offline fixtures and simulated equipment. Real equipment control, physical plant design and solvent operating procedures are outside scope.

## Functional requirements

| ID | Priority | Requirement |
|---|---|---|
| R01 | MVP | Provide 2D overview with all ten areas, drawing overlay, search, pan/zoom, area selection, revision and evidence panel. |
| R02 | MVP | Provide 3D schematic navigation with a flat demo terrain preset, selectable placeholders and a return to the overview. |
| R03 | MVP | Editors add, move, resize or retire areas in drafts. Approvers review and publish. Preserve stable IDs, prior revisions, evidence and historical run links. |
| R04 | MVP | Drill down from Production Floor to facility, floor, zone and station. Add floors, rooms and equipment without renumbering approved records. Link facade references at assembly level. |
| R05 | MVP | Deliver one photopolymer-film training station with equipment reference, prerequisites, guided steps, simulated checkpoints, reset and completion record. Track solvent processing as an uncalibrated simulation module with engineering references. |
| R06 | MVP | Run baseline and alternate scenarios with frozen layout, terrain, weather, inputs, model version and seed. Capture start, stop, fault and completion events. |
| R07 | MVP | Provide daily environment logs and synthetic weather fixtures. Show observation, forecast, synthetic, stale and missing states. Enable weather effects only through explicit model rules with evidence and review status. |
| R08 | MVP | Show percentages, a time-series line graph, a run table and comparison charts. Export Excel and JSON with units, inputs and calculation versions. Yield is accepted output / total output. Throughput is total output / elapsed hours. Downtime is the duration of merged downtime intervals. Zero denominators display N/A. |
| R09 | Next | Import calibrated terrain and validate scene alignment, elevations and route overlays. Keep terrain versions pinned to runs. |
| R10 | Next | Add generation assets, storage, data-center loads, facility loads and meter records after scope review. Model power, data or logistics links only with explicit approval and evidence. |
| R11 | Next | Emit one approved engineering-change event per revision for draft booklet, magazine and newsletter workflows. Include changed entities, evidence and validation status, with a separate editorial approval gate. |

## Data and workflows

| Record | Minimum fields |
|---|---|
| Source | Source ID, original file, page, SHA-256, received time, original orientation and upright-view transform |
| Layout | Layout ID, revision, parent revision, source IDs, approval state, reviewer/time, terrain revision and coordinate frame |
| Area | Stable area ID, source label, canonical name, parent, page bounds, schematic footprint, calibrated geometry reference or null, evidence and status |
| Terrain/frame | Terrain ID and revision, dataset or preset, bounds, origin, axes, datum if known, source units and conversion |
| Equipment/station | Asset ID, floor/zone/area links, equipment tag, geometry, lesson revision, data class and validation status |
| Connection | Stable ID, endpoints, type, direction, revision, evidence and approval |
| Weather | Snapshot ID, provider/location key, observation or forecast valid time, ingest time, quality, units, temperature, humidity, wind and precipitation |
| Run | Run ID, scenario/model version, pinned inputs and seed, timestamps, result status, events and KPI provenance |

Use separate evidence states (Drawing-observed, Proposed, Pending, Unknown, Verified) and release states (Draft, In review, Approved, Published, Superseded). Store timestamps in UTC and display the selected site timezone. Use meters for terrain and inches for industrial component dimensions in the engineering interface. The proposed OpenUSD stage uses explicit `metersPerUnit = 1` and Z-up. Validate imported axes and reference lengths against a measured fixture before claiming calibrated geometry.

| Candidate integration | Contract |
|---|---|
| n8n intake and publication | Authenticated intake stores the source and makes a draft. Identical request replay returns the original receipt. Conflicting reuse of an ID fails validation. Publish only after approval and schema checks. Preserve the previous active revision on failure. |
| AccuWeather | Resolve a LocationKey and store observations separately from forecasts. Pin the snapshot per run. Show missing/stale states and preserve outdoor weather separately from indoor process readings. |
| Run and analytics pipeline | Use a stable run ID through event ingestion and export. Prevent incomplete runs from entering completed comparisons. Retry transient failures without duplicate records. |
| Revision handoff | Deduplicate by layout or engineering revision and event type. Record handoff outcome and editorial review state. |

Google Maps navigation and AccuWeather are selected providers. Their deployment, n8n, Cesium/OpenUSD handoff and durable store remain Proposed. Validate capabilities in a connected pilot after completing the fixture-based workflow.

## Milestones and acceptance

| Milestone | Exit criteria |
|---|---|
| M1 · Drawing baseline | All ten IDs match the source placement and have page evidence. Three right-edge closures are flagged. Unknown physical dimensions remain null. |
| M2 · Viewer | All ten areas open in 2D and 3D. Editing a draft preserves the active published view. A previous revision remains accessible after publication. |
| M3 · Station and analytics | A trainee completes and resets one lesson while retaining completion history. Repeated runs with identical pinned inputs and seed reproduce fixture KPIs and event ordering. The alternate run matches the expected fixture delta. |
| M3 · Export check | 80 accepted units out of 100 units over 2 hours shows 80% yield and 50 units/hour in the viewer, Excel and JSON. An empty run shows N/A yield. |
| M4 · Integration pilot | Duplicate intake produces one draft. Unauthorized publication is denied. Invalid revisions preserve the published pointer. Missing weather is visible and forecasts retain their type. Simulated controls produce simulation events only. |
| M5 · Calibrated expansion | Reference length, orientation and terrain alignment pass approved tolerances. Additional areas and approved links remain independently versioned. |

## Open decisions

Confirm Wood Court, the complete generation label and the intended meaning of Bess AI Data. Supply the full right edge and a dimensioned drawing or CAD reference for calibrated work. Confirm site coordinates, timezone, terrain datum and weather cadence before enabling live weather. Select the initial station evidence, viewer stack, revision store, named approver and integration endpoints for the connected pilot. Confirm generation, storage and compute scope before modeling their utilities.

## Sources

- [Area drawing](https://chatgpt.com/library?file_id=libfile_29e457be11388191bb048c47be6f4122&account_id=personal) · Source of the ten areas and relative placements.
- [Facility Architecture PRD Rev A](https://chatgpt.com/library?file_id=libfile_f06996f914508191b3aed53e19f1c80b&account_id=personal) · Source labels, stable IDs, facade assembly reference and approval-gated plans.
- [BMS Electrical PRD Rev B](https://chatgpt.com/library?file_id=libfile_91aa07d6d9148191a33077f47cfaaf5f&account_id=personal) · Power, controls and safety boundaries and evidence requirements.
- [OpenUSD UsdGeom](https://openusd.org/release/user_guides/schemas/usdGeom/overview.html) · Stage units and up-axis metadata.
- [AccuWeather Current Conditions](https://apidev.accuweather.com/developers/current-conditions/general) and [Forecasts](https://apidev.accuweather.com/developers/forecasts/general) · LocationKey, observations and forecasts.
- [n8n Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/) · Authentication and test/production endpoints.