# Facility shell and site size — Rev A

**Date:** 2026-12-01  
**Status:** Proposed / not surveyed  
**Source of truth:** `lib/site-dimensions.ts`

## Verified (viewer relative sizes)

| Element | Size | Notes |
|---------|------|-------|
| Facility floor slab | **100 × 100** | Centered at origin; interior floor |
| Outer shell | Walls on slab edge, height **3.6**, door gap **3.2** on south | Starter geometry |
| Terrain / site ground | **500 × 500** | Editable environment bounds, extended for the campus layout |
| Wall pallet | Outside at **[-30, -22]** | 8 panels · 2.4 × 3.0 each |
| Campus area span | ~**170 × 150** | Derived from current area centers and footprints |

All values are **relative plan units** used as meters in the scene. They are **not** surveyed site meters until a calibrated length is attached.

The dashboard's **Environment & area sizes** editor saves environment dimensions, slab dimensions, and each campus-area footprint in this browser. Resizing the environment proportionally scales campus-area positions and footprints; slab size is independent.

## Build-out start

1. Select **SHELL** — inspect starter outer walls on the slab.
2. Select **WALL-PALLET** — exterior panel staging southwest of the building.
3. Use **Environment & area sizes** in the left panel to edit dimensions and review the live span.

## Open verification

1. Calibrate one known length against the architectural underlay / survey.
2. Confirm whether 100 × 100 is the intended building footprint or only the production floor.
3. Record parcel / property line separately from the terrain plane.
