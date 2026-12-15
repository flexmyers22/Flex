"use client"

import { Billboard, Text } from "@react-three/drei"
import { ACCENT_HEX } from "@/lib/scene-colors"

interface SceneLabelProps {
  position: [number, number, number]
  title: string
  subtitle?: string
  selected?: boolean
  color?: string
  fontSize?: number
  maxWidth?: number
}

/** Screen-facing label without Drei Html (avoids React 19 root unmount races). */
export function SceneLabel({
  position,
  title,
  subtitle,
  selected = false,
  color = "#e6e8ec",
  fontSize = 0.28,
  maxWidth = 4,
}: SceneLabelProps) {
  const titleColor = selected ? ACCENT_HEX : color
  return (
    <Billboard position={position} follow>
      <Text
        fontSize={fontSize}
        color={titleColor}
        anchorX="center"
        anchorY="bottom"
        outlineWidth={0.02}
        outlineColor="#111318"
        maxWidth={maxWidth}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          position={[0, -fontSize * 1.15, 0]}
          fontSize={fontSize * 0.72}
          color={selected ? ACCENT_HEX : "#aeb4bf"}
          anchorX="center"
          anchorY="top"
          outlineWidth={0.015}
          outlineColor="#111318"
          maxWidth={maxWidth}
        >
          {subtitle}
        </Text>
      ) : null}
    </Billboard>
  )
}
