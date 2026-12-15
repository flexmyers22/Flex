# Environment movement

## Interaction model (live)

| Concern | Owner | Behavior |
|---------|--------|----------|
| **Environment** | Mouse + OrbitControls | Free orbit / pan through the facility (Navigate). Always available. |
| **Areas and zones** | Drag, or click select + click place | Area/zone identity remains stable; only its x/z placement changes. |
| **Equipment** | Click select + click place | Equipment remains bound to its tag; only session x/z changes. |

## Modes

| Mode | UI | Pointer |
|------|-----|---------|
| **Navigate** (default) | View / Areas as usual | Drag = camera. Click = select / inspect. |
| **Place** | Toggle in left panel | Drag an area/zone to move it, or click a zone then click the ground to place (1 m snap). Navigate remains available for orbit/pan. |

Environment dimensions, facility slab dimensions, campus area footprints, area/zone placements, and logical controller IDs are stored in this browser under a versioned local-storage key. Equipment placement remains session-only. Resizing the environment scales campus area positions and footprints proportionally; the facility slab remains independently sized. Controller IDs are metadata only and do not connect to or command a live controller. Coordinates are **Proposed**, not surveyed.

## Research artifacts

- `FlexVision_Environment_Movement_Mode_Separation_RevA.md` — why drag was reverted
- `FlexVision_Environment_Movement_Click_Place_RevB.md` — click-to-place contract
- `reference/ground-drag.tsx` — parked drag prototype (do not wire)
- `reference/placement.ts` — early snap helper snapshot
