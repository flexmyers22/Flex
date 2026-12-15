/**
 * Digital Twin Environment Area register (PRD Rev A).
 * Schematic page-relative markers from Enviroment_layout_1232026 (2).pdf.
 * Not surveyed. Physical dimensions, north, and cross-area links remain Unknown.
 */

export type EnvironmentEvidence =
  | "Drawing-observed"
  | "Proposed"
  | "Pending"
  | "Unknown"
  | "Verified"

export type EnvironmentArea = {
  id: string
  /** Stable AREA-nn id from the PRD. */
  areaId: string
  sourceLabel: string
  name: string
  description: string
  /** Normalized page band from the upright drawing table. */
  band: "upper" | "middle" | "lower"
  column: "left" | "center" | "right"
  /**
   * Schematic footprint center in relative plan units [E, N] → scene [x, z].
   * Production Floor sits on the existing facility origin.
   */
  marker: [number, number]
  /** Approximate pad size [widthX, depthZ] for schematic placeholders. */
  footprint: [number, number]
  /**
   * True when the scan clips the right edge and the outline was closed in the viewer
   * (Generation Field, Bess AI Data, School).
   */
  inferredOutline: boolean
  evidence: EnvironmentEvidence
  status: string
  /** When true, selecting this area drills into the existing facility zones. */
  facilityDrillDown: boolean
  prototypeUse: string
}

/**
 * Ten-area campus around the Production Floor (facility slab at [0,0]).
 * Spacing is Proposed schematic only — gate distance math until calibrated.
 */
export const ENVIRONMENT_AREAS: EnvironmentArea[] = [
  {
    id: "AREA-01",
    areaId: "AREA-01",
    sourceLabel: "Urban Farm",
    name: "Urban Farm",
    description: "Selectable block with future crop, biomass and weather scenario slots.",
    band: "upper",
    column: "left",
    marker: [-70, 70],
    footprint: [28, 22],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Crop / biomass / weather scenario placeholders",
  },
  {
    id: "AREA-02",
    areaId: "AREA-02",
    sourceLabel: "Turf Field",
    name: "Turf Field",
    description: "Selectable terrain and surface placeholder under Urban Farm on the drawing left column.",
    band: "upper",
    column: "left",
    marker: [-70, 42],
    footprint: [28, 20],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Terrain / surface placeholder",
  },
  {
    id: "AREA-03",
    areaId: "AREA-03",
    sourceLabel: "Grocery",
    name: "Grocery",
    description: "Selectable building with future receiving or inventory scenario.",
    band: "upper",
    column: "center",
    marker: [0, 70],
    footprint: [30, 22],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Receiving / inventory scenario placeholder",
  },
  {
    id: "AREA-04",
    areaId: "AREA-04",
    sourceLabel: "Generation Fie…",
    name: "Generation Field",
    description: "Provisional label from clipped scan. Selectable energy-area placeholder. Outline closure inferred.",
    band: "upper",
    column: "right",
    marker: [70, 70],
    footprint: [30, 22],
    inferredOutline: true,
    evidence: "Proposed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Energy-area placeholder (label provisional)",
  },
  {
    id: "AREA-05",
    areaId: "AREA-05",
    sourceLabel: "Wood Court",
    name: "Wood Court",
    description: "Selectable court and surface placeholder. Confirm transcription and function.",
    band: "middle",
    column: "left",
    marker: [-70, 0],
    footprint: [28, 28],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Court / surface placeholder",
  },
  {
    id: "AREA-06",
    areaId: "AREA-06",
    sourceLabel: "Production Floor",
    name: "Production Floor",
    description: "Existing facility drill-down: floors, zones, equipment training and simulated production.",
    band: "middle",
    column: "center",
    marker: [0, 0],
    footprint: [100, 100],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: true,
    prototypeUse: "Facility / zones / equipment training",
  },
  {
    id: "AREA-07",
    areaId: "AREA-07",
    sourceLabel: "Bess AI Data",
    name: "Bess AI Data",
    description: "Provisional transcription. Candidate battery storage and AI compute functions pending confirmation. Outline closure inferred.",
    band: "middle",
    column: "right",
    marker: [70, 0],
    footprint: [30, 28],
    inferredOutline: true,
    evidence: "Proposed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Battery storage / AI compute candidates (unconfirmed)",
  },
  {
    id: "AREA-08",
    areaId: "AREA-08",
    sourceLabel: "Baseball Diamond",
    name: "Baseball Diamond",
    description: "Selectable field and surface placeholder.",
    band: "lower",
    column: "left",
    marker: [-70, -55],
    footprint: [30, 28],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Field / surface placeholder",
  },
  {
    id: "AREA-09",
    areaId: "AREA-09",
    sourceLabel: "Parking Lot",
    name: "Parking Lot",
    description: "Selectable paved-area placeholder with future route and charging records.",
    band: "lower",
    column: "center",
    marker: [0, -55],
    footprint: [34, 26],
    inferredOutline: false,
    evidence: "Drawing-observed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Paved area / route / charging placeholders",
  },
  {
    id: "AREA-10",
    areaId: "AREA-10",
    sourceLabel: "School",
    name: "School",
    description: "Selectable building placeholder with future training or building records. Outline closure inferred.",
    band: "lower",
    column: "right",
    marker: [70, -55],
    footprint: [30, 26],
    inferredOutline: true,
    evidence: "Proposed",
    status: "Proposed",
    facilityDrillDown: false,
    prototypeUse: "Training / building records placeholder",
  },
]

export const ENVIRONMENT_LAYOUT = {
  id: "LAYOUT-ENV-001",
  revision: "Rev A",
  status: "Proposed" as const,
  surveyed: false,
  coordinateFrame: "schematic_page_relative",
  sourceDrawing: "Enviroment_layout_1232026 (2).pdf",
  note: "Physical dimensions, scale, north, elevations, roads and cross-area links are Unknown.",
}

export function environmentAreaById(id: string | null): EnvironmentArea | null {
  if (!id) return null
  return ENVIRONMENT_AREAS.find((area) => area.id === id || area.areaId === id) ?? null
}

export function isEnvironmentAreaId(id: string | null): boolean {
  return Boolean(environmentAreaById(id))
}
