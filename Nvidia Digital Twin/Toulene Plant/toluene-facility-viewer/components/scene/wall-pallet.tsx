"use client"

import { SITE_DIMENSIONS } from "@/lib/site-dimensions"
import { ACCENT_HEX } from "@/lib/scene-colors"
import { SceneLabel } from "./scene-label"

type WallPalletProps = {
  selected?: boolean
  onSelect?: () => void
}

/** Exterior staging pallet for building wall panels. Outside the slab. Proposed. */
export function WallPallet({ selected = false, onSelect }: WallPalletProps) {
  const { panelCount, panelWidth, panelHeight, panelThickness } = SITE_DIMENSIONS.wallPallet
  const color = selected ? ACCENT_HEX : "#9aa0a8"
  const stackGap = panelThickness + 0.04

  return (
    <group onClick={(event) => {
      event.stopPropagation()
      onSelect?.()
    }}>
      {/* Pallet deck */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[panelWidth + 0.6, 0.16, 1.4]} />
        <meshStandardMaterial color="#5c4634" roughness={0.9} metalness={0.05} />
      </mesh>
      {/* Stacked wall panels */}
      {Array.from({ length: panelCount }, (_, index) => (
        <mesh
          key={index}
          position={[0, 0.22 + panelHeight / 2, -0.35 + index * stackGap]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[panelWidth, panelHeight, panelThickness]} />
          <meshStandardMaterial color={color} roughness={0.75} metalness={0.2} />
        </mesh>
      ))}
      <SceneLabel
        position={[0, panelHeight + 0.6, 0]}
        title="WALL-PALLET"
        subtitle={`${panelCount} panels · ${panelWidth}×${panelHeight} · Outside`}
        selected={selected}
        color={color}
        fontSize={0.24}
      />
    </group>
  )
}
