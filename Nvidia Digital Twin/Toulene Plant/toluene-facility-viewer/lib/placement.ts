/** Relative placement and size values. Not surveyed coordinates. */

export type PlacementMap = Record<string, { x: number; z: number }>
export type ControllerIdMap = Record<string, string>
export type Size2D = { widthX: number; depthZ: number }
export type AreaFootprintMap = Record<string, [number, number]>

export interface SavedAreaLayoutV1 {
  version: 1
  placements: PlacementMap
  controllerIds: ControllerIdMap
}

export interface SavedAreaLayoutV2 {
  version: 2
  placements: PlacementMap
  controllerIds: ControllerIdMap
  environmentSize: Size2D
  facilitySlabSize: Size2D
  areaFootprints: AreaFootprintMap
}

export type SavedAreaLayout = SavedAreaLayoutV1 | SavedAreaLayoutV2

export const AREA_LAYOUT_STORAGE_KEY = "flexvision.environment-layout.v2"
export const LEGACY_AREA_LAYOUT_STORAGE_KEY = "flexvision.environment-layout.v1"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readPlacements(value: unknown): PlacementMap {
  if (!isRecord(value)) throw new Error("Saved layout placements must be an object.")

  const placements: PlacementMap = {}
  for (const [id, point] of Object.entries(value)) {
    if (!id || !isRecord(point) || typeof point.x !== "number" || !Number.isFinite(point.x) ||
      typeof point.z !== "number" || !Number.isFinite(point.z)) {
      throw new Error(`Saved layout has an invalid placement for "${id}".`)
    }
    placements[id] = { x: point.x, z: point.z }
  }
  return placements
}

function readControllerIds(value: unknown): ControllerIdMap {
  if (!isRecord(value)) throw new Error("Saved controller links must be an object.")

  const controllerIds: ControllerIdMap = {}
  for (const [targetId, controllerId] of Object.entries(value)) {
    if (!targetId || typeof controllerId !== "string") {
      throw new Error(`Saved layout has an invalid controller link for "${targetId}".`)
    }
    if (controllerId.trim()) controllerIds[targetId] = controllerId.trim()
  }
  return controllerIds
}

function readSize(value: unknown, label: string): Size2D {
  if (!isRecord(value) || typeof value.widthX !== "number" || !Number.isFinite(value.widthX) ||
    value.widthX <= 0 || typeof value.depthZ !== "number" || !Number.isFinite(value.depthZ) ||
    value.depthZ <= 0) {
    throw new Error(`Saved layout has an invalid ${label}.`)
  }
  return { widthX: value.widthX, depthZ: value.depthZ }
}

function readAreaFootprints(value: unknown): AreaFootprintMap {
  if (!isRecord(value)) throw new Error("Saved area footprints must be an object.")

  const areaFootprints: AreaFootprintMap = {}
  for (const [id, footprint] of Object.entries(value)) {
    if (!id || !Array.isArray(footprint) || footprint.length !== 2 ||
      typeof footprint[0] !== "number" || !Number.isFinite(footprint[0]) || footprint[0] <= 0 ||
      typeof footprint[1] !== "number" || !Number.isFinite(footprint[1]) || footprint[1] <= 0) {
      throw new Error(`Saved layout has an invalid area footprint for "${id}".`)
    }
    areaFootprints[id] = [footprint[0], footprint[1]]
  }
  return areaFootprints
}

export function parseSavedAreaLayout(serialized: string): SavedAreaLayout {
  const value: unknown = JSON.parse(serialized)
  if (!isRecord(value)) {
    throw new Error("Saved layout has an unsupported format version.")
  }

  if (value.version === 1) {
    return {
      version: 1,
      placements: readPlacements(value.placements),
      controllerIds: readControllerIds(value.controllerIds),
    }
  }

  if (value.version !== 2) throw new Error("Saved layout has an unsupported format version.")

  return {
    version: 2,
    placements: readPlacements(value.placements),
    controllerIds: readControllerIds(value.controllerIds),
    environmentSize: readSize(value.environmentSize, "environment size"),
    facilitySlabSize: readSize(value.facilitySlabSize, "facility slab size"),
    areaFootprints: readAreaFootprints(value.areaFootprints),
  }
}

export function serializeAreaLayout(
  layout: Omit<SavedAreaLayoutV2, "version">,
): string {
  return JSON.stringify({ ...layout, version: 2 } satisfies SavedAreaLayoutV2)
}

export function scaleAreaLayout(
  areas: Array<{ id: string; marker: [number, number]; footprint: [number, number] }>,
  placements: PlacementMap,
  areaFootprints: AreaFootprintMap,
  currentEnvironmentSize: Size2D,
  nextEnvironmentSize: Size2D,
): { placements: PlacementMap; areaFootprints: AreaFootprintMap } {
  const dimensions = [
    currentEnvironmentSize.widthX,
    currentEnvironmentSize.depthZ,
    nextEnvironmentSize.widthX,
    nextEnvironmentSize.depthZ,
  ]
  if (!dimensions.every((dimension) => Number.isFinite(dimension) && dimension > 0)) {
    throw new Error("Environment dimensions must be positive finite values.")
  }

  const scaleX = nextEnvironmentSize.widthX / currentEnvironmentSize.widthX
  const scaleZ = nextEnvironmentSize.depthZ / currentEnvironmentSize.depthZ
  const scaledPlacements = { ...placements }
  const scaledFootprints = { ...areaFootprints }

  for (const area of areas) {
    const position = placements[area.id] ?? { x: area.marker[0], z: area.marker[1] }
    const footprint = areaFootprints[area.id] ?? area.footprint
    scaledPlacements[area.id] = { x: position.x * scaleX, z: position.z * scaleZ }
    scaledFootprints[area.id] = [footprint[0] * scaleX, footprint[1] * scaleZ]
  }

  return { placements: scaledPlacements, areaFootprints: scaledFootprints }
}

export function snapMeter(value: number, step = 1) {
  return Math.round(value / step) * step
}

export function applyEquipmentPlacements<T extends { tag: string; position: [number, number, number] }>(
  units: T[],
  placements: PlacementMap,
): T[] {
  return units.map((unit) => {
    const placed = placements[unit.tag]
    if (!placed) return unit
    return {
      ...unit,
      position: [placed.x, unit.position[1], placed.z] as [number, number, number],
    }
  })
}
