"use client"

import { ACCENT_HEX } from "@/lib/scene-colors"
import { SceneLabel } from "./scene-label"
import { GroundDrag } from "./ground-drag"
import type { PlacementMap, Size2D } from "@/lib/placement"

export type BessComponentId = "BESS-001" | "PCS-001" | "BAT-RACK-001" | "BMS-001"

type BessYardProps = {
  selectedId: string | null
  selectedComponent?: string | null
  areaPlacements: PlacementMap
  placeMode: boolean
  environmentSize: Size2D
  onPlace: (id: string, x: number, z: number) => void
  onSelect: (zoneId: string, componentId: BessComponentId) => void
}

/** Exterior BESS yard behind XFMR — each component is separately clickable. Proposed. */
export function BessYard({
  selectedId,
  selectedComponent = null,
  areaPlacements,
  placeMode,
  environmentSize,
  onPlace,
  onSelect,
}: BessYardProps) {
  const yardActive = selectedId === "BESS" || selectedId === "PCS" || selectedId === "BAT-RACK"
  const units: {
    id: BessComponentId
    zoneId: string
    label: string
    position: [number, number, number]
    size: [number, number, number]
  }[] = [
    { id: "BESS-001", zoneId: "BESS", label: "BESS skid", position: [40, 0.7, 14], size: [3.2, 1.4, 2.2] },
    { id: "PCS-001", zoneId: "PCS", label: "PCS", position: [36.5, 0.65, 12.5], size: [2.0, 1.3, 1.6] },
    { id: "BAT-RACK-001", zoneId: "BAT-RACK", label: "Battery rack", position: [43.5, 0.85, 12.5], size: [1.8, 1.7, 1.4] },
    { id: "BMS-001", zoneId: "BESS", label: "Battery BMS", position: [43.5, 0.55, 15.5], size: [1.4, 1.0, 1.0] },
  ]
  const zoneAnchors: Record<string, [number, number]> = {
    BESS: [40, 14],
    PCS: [36.5, 12.5],
    "BAT-RACK": [43.5, 12.5],
  }

  return (
    <group>
      {Object.entries(zoneAnchors).map(([zoneId, anchor]) => {
        const placement = areaPlacements[zoneId]
        const position: [number, number, number] = [
          placement?.x ?? anchor[0],
          0,
          placement?.z ?? anchor[1],
        ]
        const zoneUnits = units.filter((unit) => unit.zoneId === zoneId)
        const firstUnit = zoneUnits[0]
        const selected = selectedId === zoneId
        return (
          <GroundDrag
            key={zoneId}
            id={zoneId}
            position={position}
            bounds={environmentSize}
            enabled={placeMode}
            selected={selected}
            onSelect={() => firstUnit && onSelect(zoneId, firstUnit.id)}
            onPlace={onPlace}
          >
            {zoneId === "BESS" && (
              <>
                <mesh
                  rotation={[-Math.PI / 2, 0, 0]}
                  position={[0, 0.03, 0]}
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelect("BESS", "BESS-001")
                  }}
                >
                  <planeGeometry args={[12, 8]} />
                  <meshStandardMaterial
                    color={yardActive ? ACCENT_HEX : "#2a2e36"}
                    metalness={0.15}
                    roughness={0.85}
                    transparent
                    opacity={0.55}
                  />
                </mesh>
                <SceneLabel
                  position={[0, 0.35, -3.8]}
                  title="BESS YARD"
                  subtitle="Behind XFMR · Proposed"
                  selected={yardActive}
                  fontSize={0.26}
                />
              </>
            )}
            {zoneUnits.map((unit) => {
              const isSelected = selectedComponent === unit.id || selectedId === unit.zoneId
              const color = isSelected ? ACCENT_HEX : unit.id === "BMS-001" ? "#7a8494" : "#aeb4bf"
              return (
                <group
                  key={unit.id}
                  position={[unit.position[0] - anchor[0], unit.position[1], unit.position[2] - anchor[1]]}
                >
                  <mesh
                    castShadow
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect(unit.zoneId, unit.id)
                    }}
                    onPointerOver={(event) => {
                      event.stopPropagation()
                      document.body.style.cursor = "pointer"
                    }}
                    onPointerOut={() => {
                      document.body.style.cursor = "auto"
                    }}
                  >
                    <boxGeometry args={unit.size} />
                    <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
                  </mesh>
                  <SceneLabel
                    position={[0, unit.size[1] / 2 + 0.55, 0]}
                    title={unit.id}
                    subtitle={`${unit.label} · Proposed`}
                    selected={isSelected}
                    color={color}
                    fontSize={0.2}
                  />
                </group>
              )
            })}
          </GroundDrag>
        )
      })}
    </group>
  )
}
