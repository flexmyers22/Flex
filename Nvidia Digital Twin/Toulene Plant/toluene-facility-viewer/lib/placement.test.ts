import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { parseSavedAreaLayout, scaleAreaLayout, serializeAreaLayout } from "./placement.ts"

describe("saved environment layout", () => {
  it("round-trips placements, controller links, and editable dimensions", () => {
    const saved = parseSavedAreaLayout(serializeAreaLayout({
      placements: { "AREA-06": { x: 12, z: -4 } },
      controllerIds: { "AREA-06": "CTRL-SITE-01" },
      environmentSize: { widthX: 500, depthZ: 500 },
      facilitySlabSize: { widthX: 100, depthZ: 100 },
      areaFootprints: { "AREA-06": [100, 100] },
    }))

    assert.deepEqual(saved, {
      version: 2,
      placements: { "AREA-06": { x: 12, z: -4 } },
      controllerIds: { "AREA-06": "CTRL-SITE-01" },
      environmentSize: { widthX: 500, depthZ: 500 },
      facilitySlabSize: { widthX: 100, depthZ: 100 },
      areaFootprints: { "AREA-06": [100, 100] },
    })
  })

  it("loads the previous saved layout format", () => {
    assert.deepEqual(
      parseSavedAreaLayout('{"version":1,"placements":{},"controllerIds":{}}'),
      { version: 1, placements: {}, controllerIds: {} },
    )
  })

  it("rejects unsupported, malformed, and non-positive layout dimensions", () => {
    assert.throws(() => parseSavedAreaLayout('{"version":3}'), /unsupported format version/)
    assert.throws(() => parseSavedAreaLayout('{"version":1,"placements":{"AREA-01":{"x":null,"z":0}},"controllerIds":{}}'), /invalid placement/)
    assert.throws(() => parseSavedAreaLayout('{"version":1,"placements":{},"controllerIds":{"AREA-01":2}}'), /invalid controller link/)
    assert.throws(() => parseSavedAreaLayout('{"version":2,"placements":{},"controllerIds":{},"environmentSize":{"widthX":0,"depthZ":100},"facilitySlabSize":{"widthX":100,"depthZ":100},"areaFootprints":{}}'), /invalid environment size/)
    assert.throws(() => parseSavedAreaLayout('{"version":2,"placements":{},"controllerIds":{},"environmentSize":{"widthX":500,"depthZ":500},"facilitySlabSize":{"widthX":100,"depthZ":100},"areaFootprints":{"AREA-01":[-2,10]}}'), /invalid area footprint/)
  })

  it("scales campus positions and footprints proportionally while preserving other zones", () => {
    const scaled = scaleAreaLayout(
      [
        { id: "AREA-01", marker: [-70, 70], footprint: [28, 22] },
        { id: "AREA-06", marker: [0, 0], footprint: [100, 100] },
      ],
      { "AREA-01": { x: -60, z: 50 }, "Z-ROOM-001": { x: 3, z: 4 } },
      { "AREA-01": [20, 10], "AREA-06": [100, 100] },
      { widthX: 500, depthZ: 500 },
      { widthX: 250, depthZ: 100 },
    )

    assert.deepEqual(scaled, {
      placements: {
        "AREA-01": { x: -30, z: 10 },
        "AREA-06": { x: 0, z: 0 },
        "Z-ROOM-001": { x: 3, z: 4 },
      },
      areaFootprints: { "AREA-01": [10, 2], "AREA-06": [50, 20] },
    })
  })

  it("rejects invalid environment sizes before scaling", () => {
    assert.throws(() => scaleAreaLayout(
      [],
      {},
      {},
      { widthX: 0, depthZ: 500 },
      { widthX: 100, depthZ: 100 },
    ), /positive finite values/)
  })
})
