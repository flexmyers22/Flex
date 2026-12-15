"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { useThree, type ThreeEvent } from "@react-three/fiber"
import { Plane, Vector2, Vector3 } from "three"
import { snapMeter, type Size2D } from "@/lib/placement"
import { SITE_DIMENSIONS } from "@/lib/site-dimensions"

const GROUND = new Plane(new Vector3(0, 1, 0), 0)

type GroundDragProps = {
  id: string
  position: [number, number, number]
  bounds?: Size2D
  placementOffset?: [number, number]
  enabled: boolean
  selected: boolean
  onSelect: () => void
  onPlace: (id: string, x: number, z: number) => void
  children: ReactNode
}

export function GroundDrag({
  id,
  position,
  bounds = SITE_DIMENSIONS.terrain,
  placementOffset = [0, 0],
  enabled,
  selected,
  onSelect,
  onPlace,
  children,
}: GroundDragProps) {
  const { raycaster, camera, gl, controls } = useThree()
  const dragging = useRef(false)
  const hovering = useRef(false)
  const previousOrbitEnabled = useRef<boolean | null>(null)
  const ndc = useRef(new Vector2())
  const hit = useRef(new Vector3())
  const lastPlacement = useRef<{ x: number; z: number } | null>(null)
  const activePointerId = useRef<number | null>(null)
  const activeCleanup = useRef<(() => void) | null>(null)

  useEffect(() => () => activeCleanup.current?.(), [])

  function setOrbitEnabled(enabled: boolean) {
    const orbit = controls as { enabled?: boolean } | null
    if (!orbit || typeof orbit.enabled !== "boolean") return

    if (!enabled) {
      previousOrbitEnabled.current = orbit.enabled
      orbit.enabled = false
      return
    }

    orbit.enabled = previousOrbitEnabled.current ?? true
    previousOrbitEnabled.current = null
  }

  function placementAt(clientX: number, clientY: number) {
    const rect = gl.domElement.getBoundingClientRect()
    ndc.current.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    )
    raycaster.setFromCamera(ndc.current, camera)
    if (!raycaster.ray.intersectPlane(GROUND, hit.current)) return null

    const halfWidth = bounds.widthX / 2
    const halfDepth = bounds.depthZ / 2
    return {
      x: Math.max(-halfWidth, Math.min(halfWidth, snapMeter(hit.current.x - placementOffset[0]))),
      z: Math.max(-halfDepth, Math.min(halfDepth, snapMeter(hit.current.z - placementOffset[1]))),
    }
  }

  function onPointerDown(event: ThreeEvent<PointerEvent>) {
    if (!enabled) return
    event.stopPropagation()
    onSelect()
    dragging.current = true
    activePointerId.current = event.pointerId
    lastPlacement.current = null
    setOrbitEnabled(false)
    if (!gl.domElement.hasPointerCapture(event.pointerId)) {
      gl.domElement.setPointerCapture(event.pointerId)
    }
    document.body.style.cursor = "grabbing"

    const pointerId = event.pointerId
    const handleMove = (pointerEvent: PointerEvent) => {
      if (!dragging.current || pointerEvent.pointerId !== pointerId) return
      pointerEvent.preventDefault()
      const next = placementAt(pointerEvent.clientX, pointerEvent.clientY)
      if (!next || (lastPlacement.current?.x === next.x && lastPlacement.current?.z === next.z)) return
      lastPlacement.current = next
      onPlace(id, next.x, next.z)
    }
    const handleUp = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return
      activeCleanup.current?.()
    }
    activeCleanup.current = () => {
      window.removeEventListener("pointermove", handleMove)
      window.removeEventListener("pointerup", handleUp)
      window.removeEventListener("pointercancel", handleUp)
      activeCleanup.current = null
      finishDrag(pointerId)
    }
    window.addEventListener("pointermove", handleMove)
    window.addEventListener("pointerup", handleUp)
    window.addEventListener("pointercancel", handleUp)
  }

  function finishDrag(pointerId: number) {
    if (!dragging.current || activePointerId.current !== pointerId) return
    dragging.current = false
    activePointerId.current = null
    setOrbitEnabled(true)
    if (gl.domElement.hasPointerCapture(pointerId)) {
      gl.domElement.releasePointerCapture(pointerId)
    }
    document.body.style.cursor = enabled && (selected || hovering.current) ? "grab" : "auto"
  }

  return (
    <group
      position={position}
      onPointerDown={onPointerDown}
      onPointerOver={(event) => {
        event.stopPropagation()
        hovering.current = true
        if (enabled && !dragging.current) document.body.style.cursor = "grab"
      }}
      onPointerOut={() => {
        hovering.current = false
        if (!dragging.current) document.body.style.cursor = "auto"
      }}
    >
      {children}
    </group>
  )
}
