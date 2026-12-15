"use client"

import { useMemo, useRef } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { OrbitControls, Environment, ContactShadows, Grid } from "@react-three/drei"
import { Quaternion, Vector3 } from "three"
import { EquipmentMesh } from "./equipment-mesh"
import { GroundDrag } from "./ground-drag"
import { PipeRun } from "./pipe-run"
import { SceneLabel } from "./scene-label"
import { PlacePlane } from "./place-plane"
import { FacilityShell } from "./facility-shell"
import { WallPallet } from "./wall-pallet"
import { BessYard } from "./bess-yard"
import { PLANT_PIPES, type Equipment } from "@/lib/plant-data"
import { ROOM_ZONES, ZONE_ASSETS, roomZoneById, type ZoneAsset } from "@/lib/room-zones"
import {
  ENVIRONMENT_AREAS,
  environmentAreaById,
} from "@/lib/environment-areas"
import { MAVS_TERRAIN_SCENARIOS, terrainScenarioById } from "@/lib/mavs-regression-lab"
import {
  BESS_YARD_NODE_IDS,
  ELECTRICAL_EDGES,
  ELECTRICAL_NODES,
  electricalNodeById,
  nodeWorldPosition,
} from "@/lib/electrical-connections"
import {
  SITE_DIMENSIONS,
  SITE_OVERVIEW_CAMERA_POSITION,
  SITE_OVERVIEW_TARGET,
} from "@/lib/site-dimensions"
import type { AreaFootprintMap, Size2D } from "@/lib/placement"
import { ACCENT_HEX, FLOOR_COLOR, TERRAIN_COLOR } from "@/lib/scene-colors"

interface PlantSceneProps {
  equipment: Equipment[]
  selectedTag: string | null
  onSelect: (tag: string | null) => void
  areaId?: string | null
  onSelectArea?: (id: string) => void
  rover?: { x_m: number; y_m: number } | null
  roverPath?: { x_m: number; y_m: number }[]
  terrainId?: string | null
  environmentSize: Size2D
  facilitySlabSize: Size2D
  areaFootprints: AreaFootprintMap
  placeMode?: boolean
  areaPlacements?: Record<string, { x: number; z: number }>
  onPlace?: (id: string, x: number, z: number) => void
  selectedElectricalId?: string | null
  onSelectElectrical?: (zoneId: string, componentId: string) => void
}

export function PlantScene({
  equipment,
  selectedTag,
  onSelect,
  areaId = null,
  onSelectArea,
  rover,
  roverPath = [],
  terrainId = null,
  environmentSize,
  facilitySlabSize,
  areaFootprints,
  placeMode = false,
  areaPlacements = {},
  onPlace,
  selectedElectricalId = null,
  onSelectElectrical,
}: PlantSceneProps) {
  const byTag = (tag: string) => equipment.find((e) => e.tag === tag) as Equipment
  const terrain = terrainScenarioById(terrainId)
  const placeTarget = selectedTag ?? areaId
  const positionFor = (id: string, marker: [number, number], y: number): [number, number, number] => {
    const placed = areaPlacements[id]
    return [placed?.x ?? marker[0], y, placed?.z ?? marker[1]]
  }

  return (
    <Canvas
      shadows
      camera={{ position: SITE_OVERVIEW_CAMERA_POSITION, fov: 42 }}
      dpr={[1, 2]}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={[FLOOR_COLOR]} />
      <fog attach="fog" args={[FLOOR_COLOR, 200, 520]} />

      <ambientLight intensity={0.5} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
      <Environment preset="warehouse" />

      <Terrain surfaceTint={terrain?.tint ?? null} size={environmentSize} />
      {/* Plant floor. The slab is the facility interior. Terrain continues outside it. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[facilitySlabSize.widthX, facilitySlabSize.depthZ]} />
        <meshStandardMaterial color={FLOOR_COLOR} metalness={0.1} roughness={0.9} />
      </mesh>
      <GroundDrag
        id="SHELL"
        position={positionFor("SHELL", [0, 0], 0)}
        bounds={environmentSize}
        enabled={placeMode}
        selected={areaId === "SHELL" || areaId === "Z-ROOM-001"}
        onSelect={() => onSelectArea?.("SHELL")}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      >
        <FacilityShell
          size={facilitySlabSize}
          selected={areaId === "SHELL" || areaId === "Z-ROOM-001"}
          onSelect={() => onSelectArea?.("SHELL")}
        />
      </GroundDrag>
      <Grid
        position={[0, 0, 0]}
        args={[environmentSize.widthX, environmentSize.depthZ]}
        cellSize={1}
        cellThickness={0.6}
        cellColor="#2c3038"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#6d7380"
        fadeDistance={280}
        fadeStrength={1.5}
        infiniteGrid={false}
      />

      <ContactShadows position={[0, 0.01, 0]} opacity={0.5} scale={70} blur={2.2} far={12} />

      {/* Click-to-place ground (under units). Drag stays with OrbitControls. */}
      <PlacePlane
        enabled={placeMode}
        activeId={placeTarget}
        environmentSize={environmentSize}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      />

      {/* Pipe network */}
      {PLANT_PIPES.map((pipe) => {
        const a = byTag(pipe.from)
        const b = byTag(pipe.to)
        const active = a.status === "running" && b.status !== "idle"
        return (
          <PipeRun key={`${pipe.from}-${pipe.to}`} from={a.position} to={b.position} active={active} />
        )
      })}

      {/* Equipment units */}
      {equipment.map((eq) => (
        <EquipmentMesh
          key={eq.tag}
          equipment={eq}
          selected={selectedTag === eq.tag}
          onSelect={onSelect}
          placeMode={placeMode}
        />
      ))}

      {roverPath.length > 1 && <RoverRoute poses={roverPath} />}
      {rover && <PlantRover position={[rover.x_m, 0, rover.y_m]} />}

      <GroundDrag
        id="LINE"
        position={positionFor("LINE", roomZoneById("LINE")?.marker ?? [28, 0], 0)}
        bounds={environmentSize}
        enabled={placeMode}
        selected={areaId === "LINE"}
        onSelect={() => onSelectArea?.("LINE")}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      >
        <ProductionLine
          selected={areaId === "LINE"}
          onSelect={() => onSelectArea?.("LINE")}
          placeMode={placeMode}
        />
      </GroundDrag>
      <GroundDrag
        id="EXTRUDE"
        position={positionFor("EXTRUDE", roomZoneById("EXTRUDE")?.marker ?? [14, 0], 0)}
        bounds={environmentSize}
        enabled={placeMode}
        selected={areaId === "EXTRUDE"}
        onSelect={() => onSelectArea?.("EXTRUDE")}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      >
        <ExtruderTarget
          selected={areaId === "EXTRUDE"}
          onSelect={() => onSelectArea?.("EXTRUDE")}
          placeMode={placeMode}
        />
      </GroundDrag>
      <InstallPrepPad selected={areaId === "INSTALL-PREP"} onSelect={() => onSelectArea?.("INSTALL-PREP")} />
      {ZONE_ASSETS.filter((asset) => asset.installPrepPosition).map((asset) => {
        const prepPosition = asset.installPrepPosition
        if (!prepPosition) return null
        const savedPosition = areaPlacements[asset.assetId]
        const moved = savedPosition !== undefined &&
          (savedPosition.x !== prepPosition[0] || savedPosition.z !== prepPosition[1])
        return (
          <GroundDrag
            key={asset.assetId}
            id={asset.assetId}
            position={[
              savedPosition?.x ?? prepPosition[0],
              0.03,
              savedPosition?.z ?? prepPosition[1],
            ]}
            bounds={environmentSize}
            enabled={placeMode}
            selected={areaId === asset.assetId}
            onSelect={() => onSelectArea?.(asset.assetId)}
            onPlace={(id, x, z) => onPlace?.(id, x, z)}
          >
            <InstallPrepEquipment
              asset={asset}
              moved={moved}
              selected={areaId === asset.assetId}
              onSelect={() => onSelectArea?.(asset.assetId)}
            />
          </GroundDrag>
        )
      })}
      <PowerFeed
        selected={areaId === "XFMR"}
        onSelect={() => onSelectArea?.("XFMR")}
        placeMode={placeMode}
        placement={areaPlacements.XFMR}
        environmentSize={environmentSize}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      />
      <ElectricalArchitecture
        selectedId={areaId}
        areaPlacements={areaPlacements}
        placeMode={placeMode}
        environmentSize={environmentSize}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
        onSelectZone={(zoneId) => onSelectArea?.(zoneId)}
      />
      <BessYard
        selectedId={areaId}
        selectedComponent={selectedElectricalId}
        areaPlacements={areaPlacements}
        placeMode={placeMode}
        environmentSize={environmentSize}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
        onSelect={(zoneId, componentId) => {
          onSelectElectrical?.(zoneId, componentId)
          onSelectArea?.(zoneId)
        }}
      />
      <GroundDrag
        id="WALL-PALLET"
        position={positionFor("WALL-PALLET", SITE_DIMENSIONS.wallPallet.marker, 0)}
        bounds={environmentSize}
        enabled={placeMode}
        selected={areaId === "WALL-PALLET"}
        onSelect={() => onSelectArea?.("WALL-PALLET")}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      >
        <WallPallet
          selected={areaId === "WALL-PALLET"}
          onSelect={() => onSelectArea?.("WALL-PALLET")}
        />
      </GroundDrag>
      <GroundDrag
        id="BOARD"
        position={positionFor("BOARD", roomZoneById("BOARD")?.marker ?? [0, -16.5], 0)}
        bounds={environmentSize}
        enabled={placeMode}
        selected={areaId === "BOARD"}
        onSelect={() => onSelectArea?.("BOARD")}
        onPlace={(id, x, z) => onPlace?.(id, x, z)}
      >
        <WallBoard selected={areaId === "BOARD"} onSelect={() => onSelectArea?.("BOARD")} />
      </GroundDrag>
      {ENVIRONMENT_AREAS.map((area) => {
        return (
          <GroundDrag
            key={area.id}
            id={area.id}
            position={positionFor(area.id, area.marker, 0.02)}
            bounds={environmentSize}
            enabled={placeMode}
            selected={areaId === area.id}
            onSelect={() => onSelectArea?.(area.id)}
            onPlace={(id, x, z) => onPlace?.(id, x, z)}
          >
            <EnvironmentAreaPad
              areaId={area.id}
              name={area.name}
              footprint={areaFootprints[area.id] ?? area.footprint}
              inferredOutline={area.inferredOutline}
              position={[0, 0, 0]}
              selected={areaId === area.id}
              onSelect={() => onSelectArea?.(area.id)}
              placeMode={placeMode}
            />
          </GroundDrag>
        )
      })}
      {ROOM_ZONES.filter((zone) => zone.id !== "LINE" && zone.id !== "EXTRUDE" && zone.id !== "BOARD" && zone.id !== "SHELL" && zone.id !== "WALL-PALLET" && zone.id !== "INSTALL-PREP" && zone.id !== "FEED" && zone.id !== "DISC" && zone.id !== "BESS" && zone.id !== "PCS" && zone.id !== "BAT-RACK" && !zone.id.startsWith("TERRAIN-")).map((zone) => {
        return (
          <GroundDrag
            key={zone.id}
            id={zone.id}
            position={positionFor(zone.id, zone.marker, 0.04)}
            bounds={environmentSize}
            enabled={placeMode}
            selected={areaId === zone.id}
            onSelect={() => onSelectArea?.(zone.id)}
            onPlace={(id, x, z) => onPlace?.(id, x, z)}
          >
            <AreaPad
              id={
                zone.id === "ROVER" ? "Rover"
                : zone.id === "VEHICLE" ? "Vehicle"
                : zone.id === "BBMS" ? "BBMS"
                : zone.id === "BESS" ? "BESS"
                : zone.id
              }
              name={
                zone.id === "ROVER" || zone.id === "VEHICLE" ? "Parking"
                : zone.id === "BBMS" ? "Building BMS yard"
                : zone.id === "BESS" ? "Battery BMS yard"
                : zone.name
              }
              position={[0, 0, 0]}
              selected={areaId === zone.id}
              onSelect={() => onSelectArea?.(zone.id)}
              placeMode={placeMode}
            />
          </GroundDrag>
        )
      })}
      {MAVS_TERRAIN_SCENARIOS.map((scenario) => {
        return (
          <GroundDrag
            key={scenario.id}
            id={scenario.id}
            position={positionFor(scenario.id, scenario.marker, 0.05)}
            bounds={environmentSize}
            enabled={placeMode}
            selected={areaId === scenario.id || terrainId === scenario.id}
            onSelect={() => onSelectArea?.(scenario.id)}
            onPlace={(id, x, z) => onPlace?.(id, x, z)}
          >
            <AreaPad
              id={scenario.id.replace("TERRAIN-", "")}
              name={scenario.name}
              position={[0, 0, 0]}
              selected={areaId === scenario.id || terrainId === scenario.id}
              onSelect={() => onSelectArea?.(scenario.id)}
              placeMode={placeMode}
            />
          </GroundDrag>
        )
      })}
      <AreaFocus zoneId={areaId} areaPlacements={areaPlacements} />

      <OrbitControls
        makeDefault
        enablePan
        minDistance={6}
        maxDistance={480}
        maxPolarAngle={Math.PI / 2.1}
        target={SITE_OVERVIEW_TARGET}
      />
    </Canvas>
  )
}

function Terrain({ surfaceTint, size }: { surfaceTint: string | null; size: Size2D }) {
  const mounds: [number, number, number][] = [[-30, 22, 7], [34, -6, 5], [-26, -24, 6], [6, 36, 4.5], [-40, -30, 6], [45, 18, 5]]
  const ground = surfaceTint ?? TERRAIN_COLOR
  const { widthX, depthZ } = size
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[widthX, depthZ]} />
        <meshStandardMaterial color={ground} roughness={1} metalness={0} />
      </mesh>
      {mounds.filter(([x, z]) => Math.abs(x) <= widthX / 2 && Math.abs(z) <= depthZ / 2).map(([x, z, size]) => (
        <mesh key={`${x}-${z}`} position={[x, -0.15, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[size, 24]} />
          <meshStandardMaterial color={surfaceTint ? ground : "#3a342c"} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function PlantRover({ position }: { position: [number, number, number] }) {
  const wheels: [number, number, number][] = [[-0.48, 0.16, -0.62], [0.48, 0.16, -0.62], [-0.48, 0.16, 0.62], [0.48, 0.16, 0.62]]
  return (
    <group position={position}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.2, 0.42, 1.9]} />
        <meshStandardMaterial color="#d7d9dd" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.68, -0.55]} castShadow>
        <boxGeometry args={[0.7, 0.28, 0.55]} />
        <meshStandardMaterial color="#aeb4bf" metalness={0.4} roughness={0.45} />
      </mesh>
      {wheels.map(([x, y, z]) => (
        <mesh key={`${x}-${z}`} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.18, 12]} />
          <meshStandardMaterial color="#111318" roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

function RoverRoute({ poses }: { poses: { x_m: number; y_m: number }[] }) {
  return (
    <group>
      {poses.slice(0, -1).map((from, index) => {
        const to = poses[index + 1]
        return (
          <Conductor
            key={`${from.x_m}-${from.y_m}`}
            from={[from.x_m, 0.08, from.y_m]}
            to={[to.x_m, 0.08, to.y_m]}
            selected={false}
          />
        )
      })}
    </group>
  )
}

function Conductor({ from, to, selected }: { from: [number, number, number]; to: [number, number, number]; selected: boolean }) {
  const { position, quaternion, length } = useMemo(() => {
    const start = new Vector3(...from)
    const end = new Vector3(...to)
    const direction = new Vector3().subVectors(end, start)
    const mid = new Vector3().addVectors(start, end).multiplyScalar(0.5)
    const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize())
    return { position: mid, quaternion, length: direction.length() }
  }, [from, to])

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[0.045, 0.045, length, 8]} />
      <meshStandardMaterial color={selected ? ACCENT_HEX : "#aeb4bf"} metalness={0.75} roughness={0.3} />
    </mesh>
  )
}

function PowerFeed({
  selected,
  onSelect,
  placeMode,
  placement,
  environmentSize,
  onPlace,
}: {
  selected: boolean
  onSelect: () => void
  placeMode: boolean
  placement: { x: number; z: number } | undefined
  environmentSize: Size2D
  onPlace: (id: string, x: number, z: number) => void
}) {
  // XFMR stub to site bus; process load is BUS → DISC → FEED behind LINE.
  const marker = roomZoneById("XFMR")?.marker ?? [32, 8]
  const sx = placement?.x ?? marker[0]
  const sz = placement?.z ?? marker[1]
  const deltaX = sx - marker[0]
  const deltaZ = sz - marker[1]
  const phases: [number, number, number][] = [[sx, 1.85, sz - 0.65], [sx, 1.85, sz], [sx, 1.85, sz + 0.65]]
  const bus = electricalNodeById("BUS-001")
  const busX = (bus?.marker[0] ?? 36) + deltaX
  const busZ = (bus?.marker[1] ?? 11) + deltaZ
  const ends: [number, number, number][] = [
    [busX - 0.4, 0.9, busZ],
    [busX, 0.9, busZ],
    [busX + 0.4, 0.9, busZ],
  ]
  return (
    <group>
      <GroundDrag
        id="XFMR"
        position={[sx, 0, sz]}
        bounds={environmentSize}
        enabled={placeMode}
        selected={selected}
        onSelect={onSelect}
        onPlace={onPlace}
      >
        <group onClick={(event) => { event.stopPropagation(); onSelect() }}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[2.2, 1.5, 1.5]} />
            <meshStandardMaterial color="#aeb4bf" metalness={0.55} roughness={0.4} />
          </mesh>
          {[-0.65, 0, 0.65].map((zOffset) => (
            <mesh key={zOffset} position={[0, 1.75, zOffset]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 0.32, 10]} />
              <meshStandardMaterial color="#d7d9dd" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </group>
      </GroundDrag>
      {phases.map((from, index) => (
        <Conductor key={from[2]} from={from} to={ends[index]} selected={selected} />
      ))}
    </group>
  )
}

/** Proposed smart-facility one-line pads + connections (Rev B digital plan). */
function ElectricalArchitecture({
  selectedId,
  areaPlacements,
  placeMode,
  environmentSize,
  onPlace,
  onSelectZone,
}: {
  selectedId: string | null
  areaPlacements: Record<string, { x: number; z: number }>
  placeMode: boolean
  environmentSize: Size2D
  onPlace: (id: string, x: number, z: number) => void
  onSelectZone: (zoneId: string) => void
}) {
  const zoneAnchors: Record<string, [number, number]> = {
    XFMR: [32, 8],
    BBMS: [40, 2],
    DISC: [32, 10],
    FEED: [28, 6],
    BESS: [40, 14],
    PCS: [36.5, 12.5],
    "BAT-RACK": [43.5, 12.5],
  }
  const placementDelta = (zoneId: string) => {
    const anchor = zoneAnchors[zoneId]
    const placement = areaPlacements[zoneId]
    return {
      x: placement ? placement.x - anchor[0] : 0,
      z: placement ? placement.z - anchor[1] : 0,
    }
  }
  const placedNodePosition = (node: (typeof ELECTRICAL_NODES)[number], y: number) => {
    const point = nodeWorldPosition(node, y)
    if (!node.zoneId) return point
    const delta = placementDelta(node.zoneId)
    return [point[0] + delta.x, point[1], point[2] + delta.z] as [number, number, number]
  }
  const highlight =
    selectedId === "XFMR" ||
    selectedId === "BBMS" ||
    selectedId === "BESS" ||
    selectedId === "PCS" ||
    selectedId === "BAT-RACK" ||
    selectedId === "DISC" ||
    selectedId === "FEED" ||
    selectedId === "LINE"

  return (
    <group>
      {ELECTRICAL_EDGES.map((edge) => {
        const from = electricalNodeById(edge.from)
        const to = electricalNodeById(edge.to)
        if (!from || !to) return null
        return (
          <Conductor
            key={edge.id}
            from={placedNodePosition(from, edge.type === "supervisory" || edge.type === "sense" ? 0.55 : 0.4)}
            to={placedNodePosition(to, edge.type === "supervisory" || edge.type === "sense" ? 0.55 : 0.4)}
            selected={highlight}
          />
        )
      })}
      {ELECTRICAL_NODES.filter((node) => node.zoneId && node.id !== "XFMR-001" && !BESS_YARD_NODE_IDS.has(node.id)).map((node) => {
        const selected = selectedId === node.zoneId
        const isControl = node.kind.includes("management") || node.kind === "site_controller"
        const isFeed = node.kind === "feeder" || node.kind === "disconnect"
        const color = selected ? ACCENT_HEX : isControl ? "#7a8494" : isFeed ? "#c4a574" : "#aeb4bf"
        const size: [number, number, number] = isFeed
          ? [2.2, 1.1, 1.4]
          : isControl
            ? [1.4, 0.7, 0.9]
            : [1.6, 0.85, 1.1]
        const zoneId = node.zoneId
            if (!zoneId) return null
        const anchor = zoneAnchors[zoneId]
        return (
          <GroundDrag
            key={node.id}
            id={zoneId}
            position={placedNodePosition(node, isFeed ? 0.55 : 0.35)}
            bounds={environmentSize}
            placementOffset={[node.marker[0] - anchor[0], node.marker[1] - anchor[1]]}
            enabled={placeMode}
            selected={selected}
            onSelect={() => onSelectZone(zoneId)}
            onPlace={onPlace}
          >
            {/* Larger hit mesh so FEED/DISC stay clickable outdoors */}
            <mesh
              castShadow
              onClick={(event) => {
                event.stopPropagation()
                if (node.zoneId) onSelectZone(node.zoneId)
              }}
              onPointerOver={(event) => {
                event.stopPropagation()
                document.body.style.cursor = "pointer"
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto"
              }}
            >
              <boxGeometry args={size} />
              <meshStandardMaterial color={color} metalness={0.45} roughness={0.45} />
            </mesh>
            <SceneLabel
              position={[0, size[1] / 2 + 0.55, 0]}
              title={node.id}
              subtitle={`${node.label} · Proposed`}
              selected={selected}
              color={color}
              fontSize={0.22}
            />
          </GroundDrag>
        )
      })}
    </group>
  )
}

function WallBoard({ selected, onSelect }: { selected: boolean; onSelect: () => void }) {
  const color = selected ? ACCENT_HEX : "#aeb4bf"
  // Face into the room from the south (back) wall.
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect() }}>
      <mesh position={[0, 1.8, -0.12]} castShadow>
        <boxGeometry args={[8.4, 3.4, 0.18]} />
        <meshStandardMaterial color="#2a2e36" metalness={0.15} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.8, -0.02]}>
        <planeGeometry args={[7.6, 2.8]} />
        <meshStandardMaterial color={selected ? "#1a1e24" : "#111318"} metalness={0.05} roughness={0.9} />
      </mesh>
      {[ -2.4, -0.8, 0.8, 2.4 ].map((x) => (
        <mesh key={x} position={[x, 1.9, 0.01]}>
          <planeGeometry args={[1.2, 1.6]} />
          <meshStandardMaterial color={color} metalness={0.2} roughness={0.7} />
        </mesh>
      ))}
      <SceneLabel position={[0, 3.7, 0.1]} title="Engineering Tracker Board" selected={selected} color={color} fontSize={0.32} />
    </group>
  )
}

function ProductionLine({
  selected,
  onSelect,
  placeMode = false,
}: {
  selected: boolean
  onSelect: () => void
  placeMode?: boolean
}) {
  const color = selected ? ACCENT_HEX : "#6d7380"
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect() }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[3.2, 0.9, 1.4]} />
        <meshStandardMaterial color="#aeb4bf" metalness={0.45} roughness={0.4} />
      </mesh>
      <SceneLabel
        position={[0, 1.5, 0]}
        title="Toluene Line"
        subtitle={placeMode && selected ? "Click ground to place" : "Exterior pad · Proposed"}
        selected={selected}
        color={color}
        fontSize={0.28}
      />
    </group>
  )
}

function ExtruderTarget({
  selected,
  onSelect,
  placeMode = false,
}: {
  selected: boolean
  onSelect: () => void
  placeMode?: boolean
}) {
  const color = selected ? ACCENT_HEX : "#6d7380"
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect() }}>
      <mesh
        position={[0, 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => { event.stopPropagation(); onSelect() }}
      >
        <planeGeometry args={[7.28, 5.2]} />
        <meshStandardMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <SceneLabel
        position={[0, 0.55, 0]}
        title="EVO 5 IP install target"
        subtitle={placeMode && selected ? "Move the staged modules here" : "7.28 x 5.20 m envelope incl. manual clearances"}
        selected={selected}
        color={color}
        fontSize={0.24}
      />
    </group>
  )
}

function InstallPrepPad({ selected, onSelect }: { selected: boolean; onSelect: () => void }) {
  const color = selected ? ACCENT_HEX : "#84785e"
  return (
    <group position={[-27, 0.02, -5]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => { event.stopPropagation(); onSelect() }}
      >
        <planeGeometry args={[20, 8]} />
        <meshStandardMaterial color={color} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <SceneLabel
        position={[0, 0.55, 0]}
        title="Equipment install prep"
        subtitle="Enable placement mode, then drag an asset to its target zone"
        selected={selected}
        color={color}
        fontSize={0.26}
        maxWidth={8}
      />
    </group>
  )
}

function InstallPrepEquipment({
  asset,
  moved,
  selected,
  onSelect,
}: {
  asset: ZoneAsset
  moved: boolean
  selected: boolean
  onSelect: () => void
}) {
  const status = moved ? "Moved · proposed install position" : "Install prep · enable placement mode to move"
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect() }}>
      {asset.modules ? (
        <VianordModules asset={asset} status={status} selected={selected} />
      ) : asset.maxReachM !== undefined ? (
        <RobotReachMarker asset={asset} status={status} selected={selected} />
      ) : asset.dimensionsM ? (
        <DimensionedMachine asset={asset} status={status} selected={selected} />
      ) : null}
    </group>
  )
}

function DimensionedMachine({
  asset,
  status,
  selected,
}: {
  asset: ZoneAsset
  status: string
  selected: boolean
}) {
  const dimensions = asset.dimensionsM
  if (!dimensions) return null
  const color = selected ? ACCENT_HEX : "#93a5b7"
  return (
    <>
      <mesh position={[0, dimensions.heightM / 2, 0]} castShadow>
        <boxGeometry args={[dimensions.lengthM, dimensions.heightM, dimensions.widthM]} />
        <meshStandardMaterial color={color} metalness={0.28} roughness={0.48} />
      </mesh>
      <SceneLabel
        position={[0, dimensions.heightM + 0.55, 0]}
        title={`${asset.manufacturer} ${asset.model}`}
        subtitle={`${status} · approx. ${dimensions.lengthM.toFixed(3)} x ${dimensions.widthM.toFixed(3)} x ${dimensions.heightM.toFixed(3)} m`}
        selected={selected}
        color={color}
        fontSize={0.2}
        maxWidth={5}
      />
    </>
  )
}

function VianordModules({
  asset,
  status,
  selected,
}: {
  asset: ZoneAsset
  status: string
  selected: boolean
}) {
  const modules = asset.modules ?? []
  const totalLength = modules.reduce((sum, module) => sum + module.lengthM, 0)
  const width = Math.max(...modules.map((module) => module.widthM))
  const height = Math.max(...modules.map((module) => module.heightM))
  const color = selected ? ACCENT_HEX : "#b5b9c1"
  let moduleStart = -totalLength / 2
  return (
    <>
      {asset.clearanceM ? (
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry
            args={[
              totalLength + 2 * asset.clearanceM.sides,
              width + 2 * asset.clearanceM.frontRear,
            ]}
          />
          <meshBasicMaterial color="#d09243" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ) : null}
      {modules.map((module) => {
        const x = moduleStart + module.lengthM / 2
        moduleStart += module.lengthM
        return (
          <mesh key={module.name} position={[x, module.heightM / 2, 0]} castShadow>
            <boxGeometry args={[module.lengthM, module.heightM, module.widthM]} />
            <meshStandardMaterial color={color} metalness={0.35} roughness={0.44} />
          </mesh>
        )
      })}
      <SceneLabel
        position={[0, height + 0.6, 0]}
        title={`${asset.manufacturer} ${asset.model}`}
        subtitle={`${status} · ${modules.map((module) => `${module.lengthM.toFixed(2)} m ${module.name.toLowerCase()}`).join(" + ")}`}
        selected={selected}
        color={color}
        fontSize={0.22}
        maxWidth={8}
      />
    </>
  )
}

function RobotReachMarker({
  asset,
  status,
  selected,
}: {
  asset: ZoneAsset
  status: string
  selected: boolean
}) {
  const reach = asset.maxReachM ?? 0
  const color = selected ? ACCENT_HEX : "#84b0a7"
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[reach - 0.035, reach, 72]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <circleGeometry args={[0.1, 20]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <SceneLabel
        position={[0, 1.1, 0]}
        title={`${asset.manufacturer} ${asset.model}`}
        subtitle={`${status} · ${asset.payloadKg} kg payload · ${reach.toFixed(3)} m reach; base size TBD`}
        selected={selected}
        color={color}
        fontSize={0.2}
        maxWidth={7}
      />
    </>
  )
}

function AreaPad({
  id,
  name,
  position,
  selected,
  onSelect,
  placeMode = false,
}: {
  id: string
  name: string
  position: [number, number, number]
  selected: boolean
  onSelect: () => void
  placeMode?: boolean
}) {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect() }}>
        <planeGeometry args={[4.6, 3.2]} />
        <meshStandardMaterial color={selected ? ACCENT_HEX : "#2a2e36"} metalness={0.2} roughness={0.8} />
      </mesh>
      <SceneLabel
        position={[0, 0.4, 0]}
        title={id}
        subtitle={placeMode && selected ? "Click ground to place" : name}
        selected={selected}
        fontSize={0.26}
      />
    </group>
  )
}

/** Campus-scale schematic pad from Environment Area PRD Rev A. */
function EnvironmentAreaPad({
  areaId,
  name,
  footprint,
  inferredOutline,
  position,
  selected,
  onSelect,
  placeMode = false,
}: {
  areaId: string
  name: string
  footprint: [number, number]
  inferredOutline: boolean
  position: [number, number, number]
  selected: boolean
  onSelect: () => void
  placeMode?: boolean
}) {
  const [width, depth] = footprint
  const color = selected ? ACCENT_HEX : inferredOutline ? "#9a705b" : "#657589"
  const outlineThickness = 0.2
  const subtitle = placeMode && selected
    ? "Click ground to place"
    : inferredOutline
      ? `${name} · inferred outline`
      : name
  return (
    <group position={position}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onSelect()
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          document.body.style.cursor = "pointer"
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto"
        }}
      >
        <planeGeometry args={footprint} />
        <meshStandardMaterial
          color={color}
          metalness={0.15}
          roughness={0.85}
          transparent
          opacity={selected ? 0.4 : 0.3}
        />
      </mesh>
      <mesh position={[0, 0.06, -depth / 2]}>
        <boxGeometry args={[width + outlineThickness, 0.08, outlineThickness]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.06, depth / 2]}>
        <boxGeometry args={[width + outlineThickness, 0.08, outlineThickness]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[-width / 2, 0.06, 0]}>
        <boxGeometry args={[outlineThickness, 0.08, depth]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {inferredOutline ? (
        Array.from({ length: 4 }, (_, index) => (
          <mesh
            key={`inferred-edge-${index}`}
            position={[
              width / 2,
              0.06,
              -depth / 2 + depth * (index + 0.5) / 4,
            ]}
          >
            <boxGeometry args={[outlineThickness, 0.08, depth * 0.6 / 4]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))
      ) : (
        <mesh position={[width / 2, 0.06, 0]}>
          <boxGeometry args={[outlineThickness, 0.08, depth]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
      <SceneLabel
        position={[0, selected ? 1.4 : 2.4, 0]}
        title={areaId}
        subtitle={subtitle}
        selected={selected}
        fontSize={selected ? 0.55 : 3.8}
        maxWidth={18}
      />
    </group>
  )
}

function AreaFocus({
  zoneId,
  areaPlacements = {},
}: {
  zoneId: string | null
  areaPlacements?: Record<string, { x: number; z: number }>
}) {
  const { camera, controls } = useThree()
  const focusKey = useRef<string | null>(null)
  const settled = useRef(true)
  const target = useRef(new Vector3())
  const desired = useRef(new Vector3())

  useFrame(() => {
    const orbit = controls as { target: Vector3 } | null
    if (!orbit) return
    if (focusKey.current !== zoneId) {
      focusKey.current = zoneId
      settled.current = false
    }
    if (settled.current) return
    const env = environmentAreaById(zoneId)
    const zone = roomZoneById(zoneId)
    const asset = ZONE_ASSETS.find((candidate) => candidate.assetId === zoneId)
    if (env) {
      const placed = areaPlacements[env.id]
      const mx = placed?.x ?? env.marker[0]
      const mz = placed?.z ?? env.marker[1]
      if (env.facilityDrillDown) {
        target.current.set(0, 1.5, 0)
        desired.current.set(28, 42, 36)
      } else {
        target.current.set(mx, 0.4, mz)
        desired.current.set(mx + 18, 36, mz + 28)
      }
    } else if (asset) {
      const placed = areaPlacements[asset.assetId]
      const [prepX, prepZ] = asset.installPrepPosition ?? [0, 0]
      const mx = placed?.x ?? prepX
      const mz = placed?.z ?? prepZ
      target.current.set(mx, 0.6, mz)
      desired.current.set(mx + 4, 8, mz + 8)
    } else if (!zone) {
      target.current.set(...SITE_OVERVIEW_TARGET)
      desired.current.set(...SITE_OVERVIEW_CAMERA_POSITION)
    } else {
      const placed = areaPlacements[zone.id]
      const mx = placed?.x ?? zone.marker[0]
      const mz = placed?.z ?? zone.marker[1]
      if (zone.id === "INSTALL-PREP") {
        target.current.set(mx, 0.4, mz)
        desired.current.set(mx + 16, 12, mz + 16)
      } else if (zone.id === "LINE") {
        target.current.set(mx, 0.6, mz)
        desired.current.set(mx + 6, 12, mz + 10)
      } else if (zone.id === "EXTRUDE") {
        target.current.set(mx, 1.2, mz)
        desired.current.set(mx + 8, 12, mz + 14)
      } else if (zone.id === "BOARD") {
        target.current.set(mx, 1.8, mz)
        desired.current.set(mx, 4.5, mz + 9)
      } else if (zone.id === "SHELL") {
        target.current.set(0, 1.5, 0)
        desired.current.set(18, 28, 28)
      } else if (zone.id === "WALL-PALLET") {
        target.current.set(mx, 1.2, mz)
        desired.current.set(mx + 6, 10, mz + 10)
      } else if (zone.id === "FEED" || zone.id === "DISC" || zone.id === "LINE") {
        target.current.set(mx, 0.8, mz)
        desired.current.set(mx + 6, 12, mz + 14)
      } else if (zone.id === "BBMS" || zone.id === "BESS" || zone.id === "PCS" || zone.id === "BAT-RACK" || zone.id === "XFMR") {
        target.current.set(mx, 0.5, mz)
        desired.current.set(mx + 8, 14, mz + 12)
      } else if (zone.id.startsWith("TERRAIN-")) {
        target.current.set(mx, 0.2, mz)
        desired.current.set(mx + 6, 14, mz + 10)
      } else {
        target.current.set(mx, 0.4, mz)
        desired.current.set(mx + 4, 8, mz + 8)
      }
    }
    orbit.target.lerp(target.current, 0.08)
    camera.position.lerp(desired.current, 0.08)
    if (camera.position.distanceTo(desired.current) < 0.25) settled.current = true
  })

  return null
}
