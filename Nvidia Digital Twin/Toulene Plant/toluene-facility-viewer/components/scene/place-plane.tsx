"use client"

import type { ThreeEvent } from "@react-three/fiber"
import { snapMeter, type Size2D } from "@/lib/placement"

type PlacePlaneProps = {
  /** Place mode on — Navigate keeps OrbitControls; this plane only handles clicks. */
  enabled: boolean
  /** Selected equipment tag or area/zone id (identity stays; only x/z moves). */
  activeId: string | null
  environmentSize: Size2D
  onPlace: (id: string, x: number, z: number) => void
}

/**
 * Click-to-place target on the ground. Does not capture drag, so mouse orbit/pan
 * still owns environment motion. Items stay bound to their zone/tag identity.
 */
export function PlacePlane({ enabled, activeId, environmentSize, onPlace }: PlacePlaneProps) {
  if (!enabled || !activeId) return null
  const placementId = activeId

  function onClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    onPlace(placementId, snapMeter(event.point.x), snapMeter(event.point.z))
  }

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.002, 0]}
      onClick={onClick}
      onPointerOver={() => {
        document.body.style.cursor = "crosshair"
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto"
      }}
    >
      <planeGeometry args={[environmentSize.widthX, environmentSize.depthZ]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
