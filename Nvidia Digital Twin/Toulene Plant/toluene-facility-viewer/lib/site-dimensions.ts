/**
 * Facility / site extents used by the plant viewer.
 * Relative plan units (treated as meters in the scene). Not surveyed.
 * Status: Proposed — verify against a calibrated underlay before construction use.
 */

export const SITE_DIMENSIONS = {
  status: "PROPOSED" as const,
  surveyed: false,
  units: "relative_m",
  /** Interior floor slab centered at world origin. */
  facilitySlab: {
    widthX: 100,
    depthZ: 100,
    halfX: 50,
    halfZ: 50,
    thicknessY: 0.04,
  },
  /** Outer shell wall stand-in on the slab edge. Front faces vehicle parking (+Z / north). */
  shell: {
    wallHeight: 3.6,
    wallThickness: 0.28,
    doorGapWidth: 3.2,
    /** Door on north face toward VEHICLE; toluene LINE on east side. */
    doorFace: "north" as const,
    frontFace: "north" as const,
    status: "PROPOSED" as const,
  },
  /** Ground plane / site envelope (environment campus overall). */
  terrain: {
    widthX: 500,
    depthZ: 500,
  },
  /** Exterior wall-panel staging pallet (outside the slab). */
  wallPallet: {
    zoneId: "WALL-PALLET",
    marker: [-30, -22] as [number, number],
    panelCount: 8,
    panelWidth: 2.4,
    panelHeight: 3.0,
    panelThickness: 0.12,
  },
  /** Rough site envelope including Environment Area PRD Rev A campus pads (Proposed). */
  markerEnvelope: {
    minX: -85,
    maxX: 85,
    minZ: -69,
    maxZ: 81,
    note: "Default Environment Area PRD campus footprint span; editable dimensions may change this. Not surveyed.",
  },
} as const

export const SITE_OVERVIEW_TARGET: [number, number, number] = [-42, 0, 0]
export const SITE_OVERVIEW_CAMERA_POSITION: [number, number, number] = [-42, 230, 230]

export function siteSizeSummary() {
  const { facilitySlab, terrain, markerEnvelope, surveyed, status } = SITE_DIMENSIONS
  return {
    status,
    surveyed,
    facilitySlab_m: `${facilitySlab.widthX} × ${facilitySlab.depthZ}`,
    terrain_m: `${terrain.widthX} × ${terrain.depthZ}`,
    markerEnvelope_m: `${markerEnvelope.maxX - markerEnvelope.minX} × ${markerEnvelope.maxZ - markerEnvelope.minZ} (span)`,
  }
}
