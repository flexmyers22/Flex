"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Activity, ChevronDown, CircuitBoard, ClipboardList, FileSpreadsheet, FolderOpen, Layers, LoaderCircle, MessageSquare, Play, Zap } from "lucide-react"
import {
  PLANT_EQUIPMENT,
  type PlantRunResult,
  activeFaults,
  applyPlantRun,
} from "@/lib/plant-data"
import { EquipmentList } from "@/components/equipment-list"
import { EquipmentDetail } from "@/components/equipment-detail"
import { RoverReplay } from "@/components/rover-replay"
import { MavsRegressionPanel } from "@/components/mavs-regression-panel"
import type { NormalizedRun } from "@/lib/mavs-replay"
import { TRANSFORMER_RATING, TRANSFORMER_RATING_LINES } from "@/lib/electrical-rating"
import { BASE_LAYOUT, ROOM_ZONES, ZONE_ASSETS, assetsInZone, roomZoneById } from "@/lib/room-zones"
import {
  ENVIRONMENT_AREAS,
  ENVIRONMENT_LAYOUT,
  environmentAreaById,
  isEnvironmentAreaId,
} from "@/lib/environment-areas"
import {
  AREA_LAYOUT_STORAGE_KEY,
  LEGACY_AREA_LAYOUT_STORAGE_KEY,
  applyEquipmentPlacements,
  parseSavedAreaLayout,
  scaleAreaLayout,
  serializeAreaLayout,
  type AreaFootprintMap,
  type ControllerIdMap,
  type PlacementMap,
  type Size2D,
} from "@/lib/placement"
import { ELECTRICAL_EDGES, ELECTRICAL_NODES } from "@/lib/electrical-connections"
import { SITE_DIMENSIONS } from "@/lib/site-dimensions"

const PlantScene = dynamic(
  () => import("@/components/scene/plant-scene").then((m) => m.PlantScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading 3D facility…
      </div>
    ),
  },
)

interface RunResponse {
  run?: PlantRunResult
  csvPath?: string | null
  error?: string
}

interface EngineeringBoardView {
  linked: boolean
  docsPath?: string
  docsLabel?: string
  docsNote?: string
  entries?: { name: string; kind: string }[]
  tracker?: {
    title: string
    revision: string
    path: string
    bytes: number
    workPackages: { id: string; intent: string; state: string }[]
    gates: { id: string; milestone: string }[]
    liveUrl: string
  }
  fieldToFlow?: {
    title: string
    revision: string
    path: string
    deck: string
    deckBytes: number
    files: string[]
    readme: string
    poemLines: string[]
  }
  projectCreationPrd?: {
    title: string
    revision: string
    path: string
    bytes: number
    files: string[]
    summary: string
  } | null
  error?: string
}

function defaultAreaFootprints(): AreaFootprintMap {
  return ENVIRONMENT_AREAS.reduce<AreaFootprintMap>((footprints, area) => {
    footprints[area.id] = [...area.footprint]
    return footprints
  }, {})
}

export function FacilityDashboard() {
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [areaId, setAreaId] = useState<string | null>(null)
  const [leftView, setLeftView] = useState("facility")
  const [run, setRun] = useState<PlantRunResult | null>(null)
  const [csvPath, setCsvPath] = useState<string | null>(null)
  const [tankLevel, setTankLevel] = useState(72)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [replay, setReplay] = useState<NormalizedRun | null>(null)
  const [roverPose, setRoverPose] = useState<{ x_m: number; y_m: number } | null>(null)
  const [board, setBoard] = useState<EngineeringBoardView | null>(null)
  const [terrainId, setTerrainId] = useState<string | null>(null)
  const [placeMode, setPlaceMode] = useState(false)
  const [equipmentPlacements, setEquipmentPlacements] = useState<PlacementMap>({})
  const [areaPlacements, setAreaPlacements] = useState<PlacementMap>({})
  const [controllerIds, setControllerIds] = useState<ControllerIdMap>({})
  const [environmentSize, setEnvironmentSize] = useState<Size2D>({
    widthX: SITE_DIMENSIONS.terrain.widthX,
    depthZ: SITE_DIMENSIONS.terrain.depthZ,
  })
  const [facilitySlabSize, setFacilitySlabSize] = useState<Size2D>({
    widthX: SITE_DIMENSIONS.facilitySlab.widthX,
    depthZ: SITE_DIMENSIONS.facilitySlab.depthZ,
  })
  const [areaFootprints, setAreaFootprints] = useState<AreaFootprintMap>(defaultAreaFootprints)
  const [layoutReady, setLayoutReady] = useState(false)
  const [layoutError, setLayoutError] = useState<string | null>(null)
  const [selectedElectricalId, setSelectedElectricalId] = useState<string | null>(null)

  const equipment = useMemo(() => {
    const base = run ? applyPlantRun(PLANT_EQUIPMENT, run) : PLANT_EQUIPMENT
    return applyEquipmentPlacements(base, equipmentPlacements)
  }, [run, equipmentPlacements])

  const placeItem = useCallback((id: string, x: number, z: number) => {
    const isEquipment = PLANT_EQUIPMENT.some((unit) => unit.tag === id)
    if (isEquipment) {
      setEquipmentPlacements((current) => ({ ...current, [id]: { x, z } }))
      return
    }
    setAreaPlacements((current) => ({ ...current, [id]: { x, z } }))
  }, [])

  const resizeEnvironment = useCallback((nextSize: Size2D) => {
    if (nextSize.widthX === environmentSize.widthX && nextSize.depthZ === environmentSize.depthZ) return
    const scaled = scaleAreaLayout(
      ENVIRONMENT_AREAS,
      areaPlacements,
      areaFootprints,
      environmentSize,
      nextSize,
    )
    setAreaPlacements(scaled.placements)
    setAreaFootprints(scaled.areaFootprints)
    setEnvironmentSize(nextSize)
  }, [areaFootprints, areaPlacements, environmentSize])

  const resetLayoutState = useCallback(() => {
    setEquipmentPlacements({})
    setAreaPlacements({})
    setControllerIds({})
    setEnvironmentSize({
      widthX: SITE_DIMENSIONS.terrain.widthX,
      depthZ: SITE_DIMENSIONS.terrain.depthZ,
    })
    setFacilitySlabSize({
      widthX: SITE_DIMENSIONS.facilitySlab.widthX,
      depthZ: SITE_DIMENSIONS.facilitySlab.depthZ,
    })
    setAreaFootprints(defaultAreaFootprints())
  }, [])

  const hasCustomLayout =
    Object.keys(equipmentPlacements).length > 0 ||
    Object.keys(areaPlacements).length > 0 ||
    Object.keys(controllerIds).length > 0 ||
    environmentSize.widthX !== SITE_DIMENSIONS.terrain.widthX ||
    environmentSize.depthZ !== SITE_DIMENSIONS.terrain.depthZ ||
    facilitySlabSize.widthX !== SITE_DIMENSIONS.facilitySlab.widthX ||
    facilitySlabSize.depthZ !== SITE_DIMENSIONS.facilitySlab.depthZ ||
    ENVIRONMENT_AREAS.some((area) => {
      const footprint = areaFootprints[area.id] ?? area.footprint
      return footprint[0] !== area.footprint[0] || footprint[1] !== area.footprint[1]
    })

  const handleResponse = useCallback(async (res: Response) => {
    const data = (await res.json()) as RunResponse
    if (!res.ok || !data.run) throw new Error(data.error ?? `Plant run failed (${res.status})`)
    setRun(data.run)
    setCsvPath(data.csvPath ?? null)
    setError(null)
  }, [])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AREA_LAYOUT_STORAGE_KEY) ??
        window.localStorage.getItem(LEGACY_AREA_LAYOUT_STORAGE_KEY)
      if (saved) {
        const layout = parseSavedAreaLayout(saved)
        setAreaPlacements(layout.placements)
        setControllerIds(layout.controllerIds)
        if (layout.version === 2) {
          setEnvironmentSize(layout.environmentSize)
          setFacilitySlabSize(layout.facilitySlabSize)
          setAreaFootprints(layout.areaFootprints)
        }
      }
      setLayoutReady(true)
    } catch (e) {
      setLayoutError(`Saved environment layout could not be loaded: ${(e as Error).message}`)
    }
  }, [])

  useEffect(() => {
    if (!layoutReady) return
    try {
      window.localStorage.setItem(
        AREA_LAYOUT_STORAGE_KEY,
        serializeAreaLayout({
          placements: areaPlacements,
          controllerIds,
          environmentSize,
          facilitySlabSize,
          areaFootprints,
        }),
      )
      window.localStorage.removeItem(LEGACY_AREA_LAYOUT_STORAGE_KEY)
      setLayoutError(null)
    } catch (e) {
      setLayoutError(`Environment layout could not be saved: ${(e as Error).message}`)
    }
  }, [layoutReady, areaPlacements, controllerIds, environmentSize, facilitySlabSize, areaFootprints])

  useEffect(() => {
    fetch("/api/plant-run")
      .then(handleResponse)
      .catch((e: Error) => setError(e.message))
  }, [handleResponse])

  useEffect(() => {
    fetch("/api/mavs-replay")
      .then(async (response) => {
        const body = (await response.json()) as NormalizedRun & { error?: string }
        if (!response.ok) throw new Error(body.error ?? "The rover replay could not be loaded.")
        setReplay(body)
      })
      .catch(() => setReplay(null))
  }, [])

  useEffect(() => {
    if (areaId !== "BOARD") return
    fetch("/api/engineering-board")
      .then(async (response) => {
        const body = (await response.json()) as EngineeringBoardView & { error?: string }
        if (!response.ok) throw new Error(body.error ?? "The engineering board could not be loaded.")
        setBoard(body)
      })
      .catch((error: Error) => setBoard({ linked: false, error: error.message }))
  }, [areaId])

  const runPlantFlow = useCallback(async () => {
    setRunning(true)
    try {
      await handleResponse(
        await fetch("/api/plant-run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tankLevelPct: tankLevel }),
        }),
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setRunning(false)
    }
  }, [handleResponse, tankLevel])

  const selectUnit = useCallback((tag: string | null) => {
    setSelectedTag(tag)
    setSelectedElectricalId(null)
    if (tag) {
      setAreaId(null)
      setInspectorOpen(true)
    }
  }, [])

  const selectTransformer = useCallback(() => {
    setSelectedTag(null)
    setSelectedElectricalId(null)
    setAreaId("XFMR")
    setInspectorOpen(true)
  }, [])

  const selected = useMemo(
    () => equipment.find((e) => e.tag === selectedTag) ?? null,
    [equipment, selectedTag],
  )

  const kpis = useMemo(() => {
    const running = equipment.filter((e) => e.status === "running").length
    const alarms = equipment.reduce((n, e) => n + activeFaults(e).length, 0)
    const power = equipment.reduce((n, e) => n + e.energy.powerKw, 0)
    return { running, alarms, power }
  }, [equipment])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* Header */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <CircuitBoard className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-sm font-semibold leading-tight text-balance">
              Toluene Production Floor
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/ai-chat"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11px] font-semibold text-foreground"
            aria-label="Open plant viewer AI chat"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Plant AI chat
          </Link>
          <Kpi icon={<Activity className="h-3.5 w-3.5" />} label="Running" value={`${kpis.running}/${equipment.length}`} />
          <Kpi icon={<Zap className="h-3.5 w-3.5" />} label="Load" value={`${(kpis.power / 1000).toFixed(2)} MW`} />
          <Kpi
            icon={<Zap className="h-3.5 w-3.5" />}
            label="Alarms"
            value={String(kpis.alarms)}
            danger={kpis.alarms > 0}
          />
        </div>
      </header>

      {/* Main viewport with floating HUD panels */}
      <main className="relative flex-1">
        <div className="absolute inset-0">
          <PlantScene
            equipment={equipment}
            selectedTag={selectedTag}
            onSelect={selectUnit}
            areaId={areaId}
            onSelectArea={(id) => {
              setSelectedTag(null)
              setAreaId(id)
              if (id !== "BESS" && id !== "PCS" && id !== "BAT-RACK") setSelectedElectricalId(null)
              if (id?.startsWith("TERRAIN-")) setTerrainId(id)
            }}
            rover={roverPose}
            roverPath={replay?.poses}
            terrainId={terrainId}
            environmentSize={environmentSize}
            facilitySlabSize={facilitySlabSize}
            areaFootprints={areaFootprints}
            placeMode={placeMode}
            areaPlacements={areaPlacements}
            onPlace={placeItem}
            selectedElectricalId={selectedElectricalId}
            onSelectElectrical={(zoneId, componentId) => {
              setSelectedTag(null)
              setAreaId(zoneId)
              setSelectedElectricalId(componentId)
              setInspectorOpen(true)
            }}
          />
        </div>

        {/* Overlay layer */}
        <div className="pointer-events-none absolute inset-0 p-3">
          <div className="pointer-events-auto flex w-64 max-h-full flex-col gap-3 self-start overflow-y-auto">
            <section className="rounded-lg border border-border bg-card/90 p-3 backdrop-blur-md">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="left-view">
                View
              </label>
              <select
                id="left-view"
                aria-label="Left side panels"
                className="mt-2 w-full rounded-md border border-border bg-secondary px-2 py-1.5 text-xs text-foreground"
                value={leftView}
                onChange={(event) => setLeftView(event.target.value)}
              >
                <option value="facility">Facility view</option>
                <option value="flow">Plant flow</option>
                <option value="legend">Status</option>
                <option value="rover">Plant rover</option>
              </select>
              <label className="mt-3 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="motion-mode">
                Motion
              </label>
              <select
                id="motion-mode"
                aria-label="Environment motion mode"
                className="mt-2 w-full rounded-md border border-border bg-secondary px-2 py-1.5 text-xs text-foreground"
                value={placeMode ? "place" : "navigate"}
                onChange={(event) => setPlaceMode(event.target.value === "place")}
              >
                <option value="navigate">Navigate (mouse orbit)</option>
                <option value="place">Place (click or drag item)</option>
              </select>
              {placeMode && (
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Drag a zone or prep asset to move it, or click a zone then click the ground (1 m snap). Use Navigate to orbit. Layouts save in this browser; coordinates are Proposed, not surveyed.
                </p>
              )}
              {layoutError && (
                <div role="alert" className="mt-2 rounded-md border border-destructive/40 p-2 text-[10px] text-destructive">
                  <p>{layoutError}</p>
                  <button
                    type="button"
                    className="mt-1 underline"
                    onClick={() => {
                      try {
                        window.localStorage.removeItem(AREA_LAYOUT_STORAGE_KEY)
                        window.localStorage.removeItem(LEGACY_AREA_LAYOUT_STORAGE_KEY)
                        resetLayoutState()
                        setLayoutError(null)
                        setLayoutReady(true)
                      } catch (e) {
                        setLayoutError(`Saved environment layout could not be cleared: ${(e as Error).message}`)
                      }
                    }}
                  >
                    Clear saved layout and retry
                  </button>
                </div>
              )}
              {hasCustomLayout && (
                <button
                  type="button"
                  className="mt-2 w-full rounded-md border border-border px-2 py-1 text-[10px] text-foreground"
                  onClick={() => {
                    try {
                      window.localStorage.removeItem(LEGACY_AREA_LAYOUT_STORAGE_KEY)
                      resetLayoutState()
                    } catch (e) {
                      setLayoutError(`Previous environment layout could not be cleared: ${(e as Error).message}`)
                    }
                  }}
                >
                  Reset layout data
                </button>
              )}
              <SiteSizeEditor
                environmentSize={environmentSize}
                facilitySlabSize={facilitySlabSize}
                areaFootprints={areaFootprints}
                areaPlacements={areaPlacements}
                onEnvironmentSizeChange={resizeEnvironment}
                onFacilitySlabSizeChange={setFacilitySlabSize}
                onAreaFootprintChange={(id, footprint) => {
                  setAreaFootprints((current) => ({ ...current, [id]: footprint }))
                }}
              />
              <label className="mt-3 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="room-area">
                Areas
              </label>
              <AreaSelect
                areaId={areaId}
                onSelect={(id) => {
                  if (id === "XFMR") {
                    selectTransformer()
                    return
                  }
                  setAreaId(id)
                }}
              />
              {areaId && (
                <ControllerLinkPanel
                  areaId={areaId}
                  controllerId={controllerIds[areaId] ?? ""}
                  onChange={(value) => {
                    setControllerIds((current) => {
                      const next = { ...current }
                      if (value.trim()) next[areaId] = value.trim()
                      else delete next[areaId]
                      return next
                    })
                  }}
                />
              )}
            </section>
            <section className="overflow-hidden rounded-lg border border-border bg-card/90 backdrop-blur-md">
              <button
                type="button"
                aria-expanded={inspectorOpen}
                onClick={() => setInspectorOpen((open) => !open)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Equipment Inspector
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-foreground">
                    {selected?.tag ?? (areaId === "XFMR" ? "XFMR" : "None")}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${inspectorOpen ? "rotate-180" : ""}`} />
                </span>
              </button>
              {inspectorOpen && (
                <div className="max-h-[min(70vh,40rem)] overflow-y-auto border-t border-border">
                  <div className="border-b border-border p-3">
                    <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <Layers className="h-3.5 w-3.5" />
                      Plant Units
                    </h2>
                    <EquipmentList
                      equipment={equipment}
                      selectedTag={selectedTag}
                      onSelect={(tag) => selectUnit(tag)}
                    />
                    <TransformerUnit selected={areaId === "XFMR"} onSelect={selectTransformer} />
                  </div>
                  {selected ? (
                    <EquipmentDetail equipment={selected} />
                  ) : areaId === "XFMR" ? (
                    <TransformerNotes />
                  ) : (
                    <p className="px-4 py-3 text-xs text-muted-foreground">Select a plant unit to inspect.</p>
                  )}
                </div>
              )}
            </section>
            {isEnvironmentAreaId(areaId) && <EnvironmentAreaPanel areaId={areaId} />}
            {areaId === "BOARD" && <EngineeringBoardPanel board={board} />}
            {(areaId === "XFMR" || areaId === "BBMS" || areaId === "BESS" || areaId === "PCS" || areaId === "BAT-RACK" || areaId === "FEED" || areaId === "DISC") && (
              <ElectricalArchitecturePanel areaId={areaId} selectedElectricalId={selectedElectricalId} />
            )}
            {leftView === "flow" && (
              <RunPanel
                run={run}
                csvPath={csvPath}
                tankLevel={tankLevel}
                onTankLevel={setTankLevel}
                running={running}
                error={error}
                onRun={runPlantFlow}
              />
            )}
            {leftView === "legend" && <Legend />}
            {replay && (
              <div className={leftView === "rover" ? "" : "hidden"}>
                <RoverReplay run={replay} onPose={setRoverPose} />
              </div>
            )}
            {leftView === "rover" && (
              <MavsRegressionPanel
                terrainId={terrainId}
                onSelectTerrain={(id) => {
                  setTerrainId(id)
                  setAreaId(id)
                }}
              />
            )}
          </div>
        </div>

        {/*
          Button explainer, hidden from the page:
          Drag to orbit · scroll to zoom · click a unit to inspect
        */}
      </main>
    </div>
  )
}

function AreaSelect({ areaId, onSelect }: { areaId: string | null; onSelect: (id: string | null) => void }) {
  return (
    <select
      id="room-area"
      aria-label="Areas in the environment"
      className="mt-2 w-full rounded-md border border-border bg-secondary px-2 py-1.5 text-xs text-foreground"
      value={areaId ?? "overview"}
      onChange={(event) => onSelect(event.target.value === "overview" ? null : event.target.value)}
    >
      <option value="overview">Campus overview</option>
      <optgroup label="Environment areas">
        {ENVIRONMENT_AREAS.map((item) => (
          <option key={item.id} value={item.id}>
            {item.id} · {item.name}{item.inferredOutline ? " (inferred)" : ""}
          </option>
        ))}
      </optgroup>
      <optgroup label="North row">
        {ROOM_ZONES.filter((item) => item.marker[1] < 0 && !item.exterior && item.id !== "BOARD").map((item) => (
          <option key={item.id} value={item.id}>{item.id} · {item.name}</option>
        ))}
      </optgroup>
      <optgroup label="Equipment install prep">
        {ZONE_ASSETS.filter((asset) => asset.installPrepPosition).map((asset) => (
          <option key={asset.assetId} value={asset.assetId}>
            {asset.assetId} · {asset.manufacturer} {asset.model}
          </option>
        ))}
      </optgroup>
      <optgroup label="Plate processing">
        <option value="EXTRUDE">Plate processing line · EVO 5 IP target</option>
      </optgroup>
      <optgroup label="Wall">
        {ROOM_ZONES.filter((item) => item.id === "BOARD").map((item) => (
          <option key={item.id} value={item.id}>Engineering tracker board</option>
        ))}
      </optgroup>
      <optgroup label="South row">
        {ROOM_ZONES.filter((item) => item.marker[1] > 2 && !item.exterior && item.id !== "ROVER" && item.id !== "BOARD" && item.id !== "EXTRUDE").map((item) => (
          <option key={item.id} value={item.id}>{`${item.id} · ${item.name}`}</option>
        ))}
      </optgroup>
      <optgroup label="Rover">
        {ROOM_ZONES.filter((item) => item.id === "ROVER").map((item) => (
          <option key={item.id} value={item.id}>Rover parking</option>
        ))}
      </optgroup>
      <optgroup label="Outside">
        {ROOM_ZONES.filter((item) => item.exterior && !item.id.startsWith("TERRAIN-")).map((item) => (
          <option key={item.id} value={item.id}>
            {item.id === "VEHICLE" ? "Vehicle parking" : item.id === "LINE" ? "Toluene Production Line (exterior)" : `${item.id} · ${item.name}`}
          </option>
        ))}
      </optgroup>
      <optgroup label="MAVS terrain">
        {ROOM_ZONES.filter((item) => item.id.startsWith("TERRAIN-")).map((item) => (
          <option key={item.id} value={item.id}>{item.name}</option>
        ))}
      </optgroup>
    </select>
  )
}

function EnvironmentAreaPanel({ areaId }: { areaId: string | null }) {
  const area = environmentAreaById(areaId)
  if (!area) return null
  return (
    <section className="rounded-lg border border-border bg-card/90 p-3 backdrop-blur-md">
      <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Layers className="h-3.5 w-3.5" />
        Environment area
      </h2>
      <p className="text-sm font-semibold text-foreground">{area.id} · {area.name}</p>
      <p className="mt-1 text-xs text-muted-foreground">{area.description}</p>
      <dl className="mt-2 space-y-1 font-mono text-[10px] text-foreground">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Source label</dt>
          <dd>{area.sourceLabel}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Band / column</dt>
          <dd>{area.band} / {area.column}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Marker [E,N]</dt>
          <dd>[{area.marker[0]}, {area.marker[1]}]</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Evidence</dt>
          <dd>{area.evidence}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Outline</dt>
          <dd>{area.inferredOutline ? "Inferred (scan clip)" : "Drawing-observed"}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Layout</dt>
          <dd>{ENVIRONMENT_LAYOUT.id} · {ENVIRONMENT_LAYOUT.revision}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[10px] text-muted-foreground">
        {area.facilityDrillDown
          ? "Production Floor · drill into facility zones below. Surveyed size Unknown."
          : `${area.prototypeUse}. Physical dimensions Unknown.`}
      </p>
      {area.facilityDrillDown && (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Use the facility optgroups (North row, Outside, …) for zone and equipment drill-down.
        </p>
      )}
    </section>
  )
}

function EngineeringBoardPanel({ board }: { board: EngineeringBoardView | null }) {
  const zone = roomZoneById("BOARD")
  return (
    <section className="rounded-lg border border-border bg-card/90 p-3 backdrop-blur-md">
      <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <ClipboardList className="h-3.5 w-3.5" />
        Engineering Board
      </h2>
      <p className="text-sm font-semibold text-foreground">{zone?.name}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{zone?.description}</p>
      {!board ? (
        <p className="mt-2 text-[11px] text-muted-foreground">Loading the engineering board…</p>
      ) : board.linked && board.tracker ? (
        <div className="mt-3 space-y-3 text-[11px]">
          <div>
            <p className="font-semibold text-foreground">{board.tracker.title}</p>
            <p className="text-muted-foreground">{board.tracker.revision} · {board.tracker.bytes.toLocaleString()} bytes</p>
          </div>
          <div>
            <p className="mb-1 font-semibold text-foreground">Work packages</p>
            <ul className="space-y-1">
              {board.tracker.workPackages.map((item) => (
                <li key={item.id} className="rounded border border-border px-2 py-1">
                  <span className="font-mono text-foreground">{item.id}</span>
                  <span className="ml-2 text-muted-foreground">{item.state}</span>
                  <p className="mt-0.5 text-foreground">{item.intent}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 font-semibold text-foreground">Gates</p>
            <ul className="space-y-1 font-mono text-foreground">
              {board.tracker.gates.map((item) => (
                <li key={item.id}>{item.id} · {item.milestone}</li>
              ))}
            </ul>
          </div>
          {board.fieldToFlow && (
            <div>
              <p className="mb-1 font-semibold text-foreground">{board.fieldToFlow.title}</p>
              <p className="text-muted-foreground">
                {board.fieldToFlow.revision} · {board.fieldToFlow.deck} · {board.fieldToFlow.deckBytes.toLocaleString()} bytes
              </p>
              <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-foreground">
                {board.fieldToFlow.files.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <blockquote className="mt-2 space-y-0.5 border-l border-border pl-2 text-muted-foreground italic">
                {board.fieldToFlow.poemLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </blockquote>
            </div>
          )}
          {board.projectCreationPrd && (
            <div>
              <p className="mb-1 font-semibold text-foreground">{board.projectCreationPrd.title}</p>
              <p className="text-muted-foreground">
                {board.projectCreationPrd.revision} · {board.projectCreationPrd.bytes.toLocaleString()} bytes
              </p>
              <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-foreground">
                {board.projectCreationPrd.files.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              {board.projectCreationPrd.summary ? (
                <p className="mt-2 text-muted-foreground">{board.projectCreationPrd.summary}</p>
              ) : null}
            </div>
          )}
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
              <FolderOpen className="h-3.5 w-3.5" />
              {board.docsLabel}
            </p>
            <p className="text-muted-foreground">{board.docsNote}</p>
            <p className="mt-1 break-all font-mono text-[10px] text-foreground" title={board.docsPath}>{board.docsPath}</p>
            <ul className="mt-2 max-h-40 space-y-0.5 overflow-y-auto">
              {(board.entries ?? []).map((entry) => (
                <li key={entry.name} className="truncate text-foreground">
                  <span className="font-mono text-[10px] text-muted-foreground">{entry.kind}</span> {entry.name}
                </li>
              ))}
            </ul>
          </div>
          <a className="inline-block text-foreground underline" href={board.tracker.liveUrl} target="_blank" rel="noreferrer">
            Live tracker space
          </a>
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-[var(--status-fault)]">{board.error ?? "The Engineering Docs link is not available."}</p>
      )}
    </section>
  )
}

function TransformerUnit({ selected, onSelect }: { selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="mt-2 flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left"
      style={{
        borderColor: selected ? "var(--primary)" : "var(--border)",
        background: selected ? "color-mix(in oklch, var(--primary) 12%, transparent)" : "var(--card)",
      }}
    >
      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#aeb4bf]" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-semibold text-foreground">XFMR</span>
          <span className="font-mono text-[10px] uppercase text-muted-foreground">Proposed</span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">Power transformer</span>
        <span className="block truncate font-mono text-[10px] text-foreground">
          {TRANSFORMER_RATING.voltageV} V · {TRANSFORMER_RATING.phases} phase · {TRANSFORMER_RATING.amperageA} A
        </span>
      </span>
    </button>
  )
}

function TransformerNotes() {
  const zone = roomZoneById("XFMR")
  return (
    <div className="space-y-3 px-4 py-4">
      <div>
        <p className="font-mono text-lg font-bold text-primary">XFMR</p>
        <h2 className="mt-1 text-sm font-medium text-foreground">{zone?.name ?? "Power transformer"}</h2>
        <p className="mt-2 text-pretty text-xs leading-relaxed text-muted-foreground">{zone?.description}</p>
      </div>
      <TransformerRating />
      <p className="text-[10px] text-muted-foreground">
        Smart-facility one-line: GRID-POC → XFMR → SWGR → BUS (Proposed). Building BMS yard (BBMS) and Battery BMS / BESS yard sit outside behind the transformer.
      </p>
      <p className="font-mono text-[10px] text-muted-foreground">
        {zone?.status} · {zone?.provenance} · {BASE_LAYOUT.id} · {assetsInZone("XFMR").length} recorded assets
      </p>
    </div>
  )
}

function SiteSizeEditor({
  environmentSize,
  facilitySlabSize,
  areaFootprints,
  areaPlacements,
  onEnvironmentSizeChange,
  onFacilitySlabSizeChange,
  onAreaFootprintChange,
}: {
  environmentSize: Size2D
  facilitySlabSize: Size2D
  areaFootprints: AreaFootprintMap
  areaPlacements: PlacementMap
  onEnvironmentSizeChange: (size: Size2D) => void
  onFacilitySlabSizeChange: (size: Size2D) => void
  onAreaFootprintChange: (id: string, footprint: [number, number]) => void
}) {
  const bounds = ENVIRONMENT_AREAS.reduce(
    (result, area) => {
      const position = areaPlacements[area.id] ?? { x: area.marker[0], z: area.marker[1] }
      const footprint = areaFootprints[area.id] ?? area.footprint
      return {
        minX: Math.min(result.minX, position.x - footprint[0] / 2),
        maxX: Math.max(result.maxX, position.x + footprint[0] / 2),
        minZ: Math.min(result.minZ, position.z - footprint[1] / 2),
        maxZ: Math.max(result.maxZ, position.z + footprint[1] / 2),
      }
    },
    { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity },
  )

  return (
    <section className="mt-3 rounded-md border border-border bg-secondary/40 px-2 py-2">
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Environment & area sizes
      </h2>
      <SizePairEditor
        label="Environment"
        size={environmentSize}
        onChange={onEnvironmentSizeChange}
      />
      <SizePairEditor
        label="Facility slab"
        size={facilitySlabSize}
        minimumWidth={SITE_DIMENSIONS.shell.doorGapWidth + 0.1}
        onChange={onFacilitySlabSizeChange}
      />
      <dl className="mt-2 space-y-0.5 font-mono text-[10px] text-foreground">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Campus area span</dt>
          <dd>{(bounds.maxX - bounds.minX).toFixed(1)} × {(bounds.maxZ - bounds.minZ).toFixed(1)}</dd>
        </div>
      </dl>
      <p className="mt-1 text-[10px] text-muted-foreground">
        {SITE_DIMENSIONS.status} · surveyed={String(SITE_DIMENSIONS.surveyed)} · relative units (not calibrated)
      </p>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Resizing the environment scales campus area positions and footprints proportionally. The slab is independent.
      </p>
      <details className="mt-2 border-t border-border pt-2">
        <summary className="cursor-pointer text-[10px] font-semibold text-foreground">
          Campus area footprints
        </summary>
        <div className="mt-2 space-y-2">
          {ENVIRONMENT_AREAS.map((area) => (
            <SizePairEditor
              key={area.id}
              label={`${area.id} · ${area.name}`}
              size={{
                widthX: (areaFootprints[area.id] ?? area.footprint)[0],
                depthZ: (areaFootprints[area.id] ?? area.footprint)[1],
              }}
              onChange={(size) => onAreaFootprintChange(area.id, [size.widthX, size.depthZ])}
            />
          ))}
        </div>
      </details>
    </section>
  )
}

function SizePairEditor({
  label,
  size,
  minimumWidth = 0.1,
  onChange,
}: {
  label: string
  size: Size2D
  minimumWidth?: number
  onChange: (size: Size2D) => void
}) {
  return (
    <fieldset className="mt-2">
      <legend className="text-[10px] font-medium text-foreground">{label}</legend>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <DimensionInput
          label="Width (m)"
          ariaLabel={`${label} width (m)`}
          value={size.widthX}
          minimum={minimumWidth}
          onCommit={(widthX) => onChange({ ...size, widthX })}
        />
        <DimensionInput
          label="Depth (m)"
          ariaLabel={`${label} depth (m)`}
          value={size.depthZ}
          minimum={0.1}
          onCommit={(depthZ) => onChange({ ...size, depthZ })}
        />
      </div>
    </fieldset>
  )
}

function DimensionInput({
  label,
  ariaLabel,
  value,
  minimum,
  onCommit,
}: {
  label: string
  ariaLabel: string
  value: number
  minimum: number
  onCommit: (value: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    setDraft(String(value))
    setInvalid(false)
  }, [value])

  function commit() {
    const next = Number(draft)
    if (!draft.trim() || !Number.isFinite(next) || next < minimum) {
      setInvalid(true)
      return
    }
    onCommit(next)
    setInvalid(false)
  }

  return (
    <label className="block text-[9px] text-muted-foreground">
      {label}
      <input
        type="number"
        min={minimum}
        step="0.1"
        value={draft}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        className="mt-0.5 w-full rounded border border-border bg-background px-1.5 py-1 font-mono text-[10px] text-foreground"
      />
      {invalid && <span className="text-destructive">Enter a size of at least {minimum} m.</span>}
    </label>
  )
}

function ControllerLinkPanel({
  areaId,
  controllerId,
  onChange,
}: {
  areaId: string
  controllerId: string
  onChange: (value: string) => void
}) {
  return (
    <div className="mt-3 rounded-md border border-border p-2">
      <label
        htmlFor="area-controller-id"
        className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
      >
        Logical controller ID · {areaId}
      </label>
      <input
        id="area-controller-id"
        type="text"
        value={controllerId}
        onChange={(event) => onChange(event.target.value)}
        placeholder="e.g. CTRL-AREA-01"
        className="mt-1 w-full rounded-md border border-border bg-secondary px-2 py-1.5 font-mono text-xs text-foreground"
      />
      <p className="mt-1 text-[10px] text-muted-foreground">
        Metadata only. This does not connect to or command a live controller.
      </p>
    </div>
  )
}

function ElectricalArchitecturePanel({
  areaId,
  selectedElectricalId = null,
}: {
  areaId: string
  selectedElectricalId?: string | null
}) {
  const bessYard = areaId === "BESS" || areaId === "PCS" || areaId === "BAT-RACK"
  const nodes = ELECTRICAL_NODES.filter((node) =>
    bessYard
      ? node.zoneId === "BESS" || node.zoneId === "PCS" || node.zoneId === "BAT-RACK" || node.parent === "BESS-001"
      : node.zoneId === areaId,
  )
  const nodeIds = new Set(nodes.map((node) => node.id))
  const edges = ELECTRICAL_EDGES.filter((edge) => nodeIds.has(edge.from) || nodeIds.has(edge.to))
  return (
    <section className="rounded-lg border border-border bg-card/90 p-3 backdrop-blur-md">
      <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Zap className="h-3.5 w-3.5" />
        {bessYard ? "BESS yard" : "Electrical architecture"}
      </h2>
      <p className="mt-1 text-[10px] text-muted-foreground">
        {bessYard
          ? "Clickable BESS components behind XFMR. BUS → BESS → PCS → BAT-RACK → BMS. Proposed · not surveyed."
          : "Proposed connections from n8n BMS Digital Plan Rev B. Not surveyed. Not for construction."}
      </p>
      {selectedElectricalId && bessYard && (
        <p className="mt-1 font-mono text-[10px] text-primary">Selected · {selectedElectricalId}</p>
      )}
      <ul className="mt-2 space-y-1 font-mono text-[10px] text-foreground">
        {nodes.map((node) => (
          <li key={node.id} className={selectedElectricalId === node.id ? "text-primary" : undefined}>
            {node.id} · {node.label} · {node.status}
          </li>
        ))}
      </ul>
      {edges.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
          {edges.map((edge) => (
            <li key={edge.id}>
              {edge.from} → {edge.to} · {edge.type}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function TransformerRating() {
  return (
    <div className="space-y-1">
      <dl className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[10px] text-foreground">
        {TRANSFORMER_RATING_LINES.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[10px] text-muted-foreground">
        Recorded on the {TRANSFORMER_RATING.source}. The commercial and residential figures have no unit named on that sheet.
      </p>
    </div>
  )
}

function Kpi({
  icon,
  label,
  value,
  danger,
}: {
  icon: React.ReactNode
  label: string
  value: string
  danger?: boolean
}) {
  return (
    <div
      className="flex items-center gap-2 rounded-md border px-2.5 py-1.5"
      style={{
        borderColor: danger ? "var(--status-fault)" : "var(--border)",
        background: danger ? "color-mix(in oklch, var(--status-fault) 12%, transparent)" : "var(--secondary)",
      }}
    >
      <span style={{ color: danger ? "var(--status-fault)" : "var(--primary)" }}>{icon}</span>
      <div className="leading-none">
        <div className="text-[10px] text-muted-foreground">{label}</div>
        <div
          className="font-mono text-sm font-semibold"
          style={{ color: danger ? "var(--status-fault)" : "var(--foreground)" }}
        >
          {value}
        </div>
      </div>
    </div>
  )
}

function RunPanel({
  run,
  csvPath,
  tankLevel,
  onTankLevel,
  running,
  error,
  onRun,
}: {
  run: PlantRunResult | null
  csvPath: string | null
  tankLevel: number
  onTankLevel: (v: number) => void
  running: boolean
  error: string | null
  onRun: () => void
}) {
  const reactor = run?.units.find((u) => u.equipment_tag === "R101")?.outputs
  const pass = run ? run.summary.alarms === 0 : null
  return (
    <div className="rounded-lg border border-border bg-card/85 p-3 backdrop-blur-md">
      <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Play className="h-3.5 w-3.5" />
        Plant Flow Run
      </h2>
      <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        Tank level
        <span className="font-mono text-foreground">{tankLevel}%</span>
      </label>
      <input
        type="range"
        min={0}
        max={100}
        value={tankLevel}
        onChange={(e) => onTankLevel(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--primary)]"
        aria-label="Tank level percent"
      />
      <button
        type="button"
        onClick={onRun}
        disabled={running}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity disabled:opacity-60"
      >
        {running ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
        {running ? "Running plant flow…" : "Run Plant Flow"}
      </button>

      {run && (
        <dl className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px]">
          <dt className="text-muted-foreground">Run</dt>
          <dd className="truncate text-right text-foreground" title={run.run_id}>
            {run.run_id.replace("RUN-", "")}
          </dd>
          <dt className="text-muted-foreground">Feed</dt>
          <dd className="text-right text-foreground">{run.summary.feed_rate_lb_hr.toLocaleString()} lb/hr</dd>
          <dt className="text-muted-foreground">Conversion</dt>
          <dd className="text-right text-foreground">{run.summary.reactor_conversion_pct}%</dd>
          {reactor && (
            <>
              <dt className="text-muted-foreground">Benzene</dt>
              <dd className="text-right text-foreground">{Number(reactor.benzene_lb_hr).toLocaleString()} lb/hr</dd>
              <dt className="text-muted-foreground">Xylene</dt>
              <dd className="text-right text-foreground">{Number(reactor.xylene_lb_hr).toLocaleString()} lb/hr</dd>
            </>
          )}
          <dt className="text-muted-foreground">Result</dt>
          <dd
            className="text-right font-semibold"
            style={{ color: pass ? "var(--status-run)" : "var(--status-fault)" }}
          >
            {pass ? "PASS" : "FAIL"}
          </dd>
        </dl>
      )}
      {csvPath && (
        <p
          className="mt-2 flex items-center gap-1.5 truncate text-[10px] text-muted-foreground"
          title={csvPath}
        >
          <FileSpreadsheet className="h-3 w-3 shrink-0" />
          {csvPath.split(/[\\/]/).slice(-2).join("/")}
        </p>
      )}
      {error && <p className="mt-2 text-[11px] text-[var(--status-fault)]">{error}</p>}
    </div>
  )
}

function Legend() {
  const items = [
    { label: "Running", token: "var(--status-run)" },
    { label: "Standby", token: "var(--status-standby)" },
    { label: "Fault", token: "var(--status-fault)" },
    { label: "Idle", token: "var(--status-idle)" },
  ]
  return (
    <div className="rounded-lg border border-border bg-card/85 p-3 backdrop-blur-md">
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Status Legend
      </h2>
      <ul className="grid grid-cols-2 gap-1.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-xs text-foreground">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: i.token, boxShadow: `0 0 6px ${i.token}` }}
            />
            {i.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
