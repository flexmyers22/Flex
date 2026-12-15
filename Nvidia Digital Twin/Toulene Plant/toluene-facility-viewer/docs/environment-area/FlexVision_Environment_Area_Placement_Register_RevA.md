# Flex-Vision Environment Area Placement Register — Rev A

**Status:** Proposed · schematic · not surveyed<br />
**Source:** [FlexVision_Digital_Twin_Environment_Area_PRD_RevA.md](./FlexVision_Digital_Twin_Environment_Area_PRD_RevA.md), drawing `Enviroment_layout_1232026.pdf`<br />
**Code:** `lib/environment-areas.ts`

## Drawing bands (upright page)

| Band | Left | Center | Right |
|------|------|--------|-------|
| Upper | Urban Farm above Turf Field | Grocery | Generation Field (provisional) |
| Middle | Wood Court | Production Floor | Bess AI Data (provisional) |
| Lower | Baseball Diamond | Parking Lot | School |

## Stable IDs and schematic markers

Convention: marker `[E, N]` → scene `[x, z]`. Production Floor sits on the existing facility origin. Distances are **not** calibrated.

| Area ID | Name | Marker [E,N] | Footprint [W×D] | Inferred outline | Evidence |
|---------|------|--------------|-----------------|------------------|----------|
| AREA-01 | Urban Farm | [-70, 70] | 28×22 | No | Drawing-observed |
| AREA-02 | Turf Field | [-70, 42] | 28×20 | No | Drawing-observed |
| AREA-03 | Grocery | [0, 70] | 30×22 | No | Drawing-observed |
| AREA-04 | Generation Field | [70, 70] | 30×22 | Yes (right-edge clip) | Proposed |
| AREA-05 | Wood Court | [-70, 0] | 28×28 | No | Drawing-observed |
| AREA-06 | Production Floor | [0, 0] | 46×36 | No | Drawing-observed |
| AREA-07 | Bess AI Data | [70, 0] | 30×28 | Yes (right-edge clip) | Proposed |
| AREA-08 | Baseball Diamond | [-70, -55] | 30×28 | No | Drawing-observed |
| AREA-09 | Parking Lot | [0, -55] | 34×26 | No | Drawing-observed |
| AREA-10 | School | [70, -55] | 30×26 | Yes (right-edge clip) | Proposed |

## Viewer behavior

- Campus pads render in the plant viewer 3D scene; select from **Areas → Environment areas**.
- AREA-06 drills into the existing facility shell / room zones / exterior process pads.
- Right-edge areas show an inferred-outline ring until a complete scan or CAD is supplied.
- Physical dimensions, north, elevations, roads and cross-area utility links remain **Unknown**.

## Related

- Facility zones remain in `lib/room-zones.ts` and `docs/property-buildout/FlexVision_Site_Placement_Register_RevA.md`.
- Site extents: `lib/site-dimensions.ts` marker envelope updated for campus span.
