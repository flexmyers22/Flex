# Site placement register — Rev A

**Date:** 2026-12-01  
**Status:** Proposed / relative markers / not surveyed  
**Slab:** 100 × 100 centered at origin (edge ±50 X, ±50 Z)

Environment size, slab size, and campus-area footprints are editable in the dashboard and saved per browser. Changing environment dimensions proportionally scales the campus-area positions and footprints; individual zone placements remain separate.

## Layout intent

**Front = north (+Z)** toward vehicle parking; **main door on north face**.  
**Toluene LINE on the east side** of the building (outside +X wall).

| Ring | Contents |
|------|----------|
| Exterior north (front) | Vehicle parking · main door · front egress / board |
| Interior | Process equipment, ECAD, logistics, cabinets, extruder, rover |
| Exterior east (side) | Toluene LINE + FEED · DISC · XFMR / BESS power station |
| Exterior west / SW | Wall pallet + MAVS terrain pads |

## Zone markers `[E, N]` → `[x, z]`

### Interior

| ID | Marker | Note |
|----|--------|------|
| SHELL | [0, 0] | Slab center |
| BOARD | [0, -16.5] | South back wall (learning board) |
| Z-EGRESS-070 | [0, 15] | North front door approach |
| Z-ROOM-001 | [-16, -14] | SW access |
| Z-ECAD-010 | [-8, -14] | |
| Z-LOG-020 | [0, -12] | |
| Z-PROD-030 | [10, -12] | Clear of equipment row |
| Z-CAB-040 | [16, -14] | SE cabinets |
| EXTRUDE | [14, 0] | East interior |
| ROVER | [18, 10] | East interior parking |
| Z-MAT-050 | [-16, 12] | NW materials |
| Z-INSPECT-060 | [-8, 12] | |
| Z-UTIL-080 | [10, 12] | NE utilities |

### Exterior

| ID | Marker | Note |
|----|--------|------|
| VEHICLE | [0, 30] | **Front** parking (defines building front) |
| LINE | [28, 0] | East **side** toluene production line |
| FEED | [28, 6] | Process feed at east-side line |
| DISC | [32, 10] | Between BESS yard and east LINE |

Corridor: `BESS [40,14] → DISC [32,10] → FEED [28,6] / LINE [28,0]`  
Front: `VEHICLE [0,30] → north door → interior`
| XFMR | [32, 8] | East power yard |
| BBMS | [40, 2] | Behind XFMR |
| BESS | [40, 14] | BESS skid / yard center |
| PCS | [36.5, 12.5] | PCS in BESS yard (clickable) |
| BAT-RACK | [43.5, 12.5] | Battery rack (clickable) |
| BMS-001 | [43.5, 15.5] | Battery BMS in BESS yard (clickable) |
| WALL-PALLET | [-30, -22] | SW staging |
| TERRAIN-DRY | [-42, 22] | West |
| TERRAIN-SNOW | [-42, 0] | West |
| TERRAIN-ICE | [-42, -20] | West |
