"use client"

import { SITE_DIMENSIONS } from "@/lib/site-dimensions"
import type { Size2D } from "@/lib/placement"
import { ACCENT_HEX } from "@/lib/scene-colors"
import { SceneLabel } from "./scene-label"

type FacilityShellProps = {
  size?: Size2D
  selected?: boolean
  onSelect?: () => void
}

/** Starter outer shell. Front = north (+Z) toward vehicle parking; door on north face. Proposed. */
export function FacilityShell({ size = SITE_DIMENSIONS.facilitySlab, selected = false, onSelect }: FacilityShellProps) {
  const { widthX, depthZ } = size
  const halfX = widthX / 2
  const halfZ = depthZ / 2
  const { wallHeight: h, wallThickness: t, doorGapWidth: gap } = SITE_DIMENSIONS.shell
  const color = selected ? ACCENT_HEX : "#8a909a"
  const y = h / 2
  const doorSegW = (widthX - gap) / 2

  return (
    <group
      onClick={(event) => {
        event.stopPropagation()
        onSelect?.()
      }}
    >
      {/* South (−Z) solid — rear of building */}
      <mesh position={[0, y, -halfZ]} castShadow receiveShadow>
        <boxGeometry args={[widthX, h, t]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.85} />
      </mesh>
      {/* North (+Z) front — door gap toward vehicle parking */}
      <mesh position={[-(gap / 2 + doorSegW / 2), y, halfZ]} castShadow receiveShadow>
        <boxGeometry args={[doorSegW, h, t]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.85} />
      </mesh>
      <mesh position={[gap / 2 + doorSegW / 2, y, halfZ]} castShadow receiveShadow>
        <boxGeometry args={[doorSegW, h, t]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.85} />
      </mesh>
      {/* West (−X) */}
      <mesh position={[-halfX, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, h, depthZ]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.85} />
      </mesh>
      {/* East (+X) — toluene line sits outside this face */}
      <mesh position={[halfX, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, h, depthZ]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.85} />
      </mesh>

      <SceneLabel
        position={[0, h + 0.4, halfZ + 0.8]}
        title="SHELL · FRONT"
        subtitle={`${widthX}×${depthZ} · Door north · Proposed`}
        selected={selected}
        color={color}
        fontSize={0.26}
      />
    </group>
  )
}
