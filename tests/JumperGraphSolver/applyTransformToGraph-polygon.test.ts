import { expect, test } from "bun:test"
import { rotate, scale } from "transformation-matrix"
import { applyTransformToGraph } from "../../lib/JumperGraphSolver/geometry/applyTransformToGraph"
import type {
  JPort,
  JRegion,
  JumperGraph,
} from "../../lib/JumperGraphSolver/jumper-types"

test("applyTransformToGraph transforms region polygons, computes tight bounds, and invalidates stale perimeter caches", () => {
  const diamondPolygon = [
    { x: 0, y: 2 },
    { x: 2, y: 0 },
    { x: 0, y: -2 },
    { x: -2, y: 0 },
  ]

  const r1: JRegion = {
    regionId: "r1",
    ports: [],
    d: {
      bounds: { minX: -2, maxX: 2, minY: -2, maxY: 2 },
      center: { x: 0, y: 0 },
      polygon: diamondPolygon,
      polygonPerimeterCache: {
        edgeLengths: [
          Math.SQRT2 * 2,
          Math.SQRT2 * 2,
          Math.SQRT2 * 2,
          Math.SQRT2 * 2,
        ],
        cumulative: [
          0,
          Math.SQRT2 * 2,
          Math.SQRT2 * 4,
          Math.SQRT2 * 6,
          Math.SQRT2 * 8,
        ],
        perimeter: Math.SQRT2 * 8,
      },
      isPad: false,
    },
  }

  const r2: JRegion = {
    regionId: "r2",
    ports: [],
    d: {
      bounds: { minX: 2, maxX: 4, minY: -1, maxY: 1 },
      center: { x: 3, y: 0 },
      isPad: true,
    },
  }

  const port: JPort = {
    portId: "p1",
    region1: r1,
    region2: r2,
    region1T: 0.25,
    region2T: 0.75,
    d: { x: 2, y: 0 },
  }
  r1.ports.push(port)
  r2.ports.push(port)

  const graph: JumperGraph = { regions: [r1, r2], ports: [port] }

  // Rotate 45 degrees counter-clockwise: the diamond becomes an axis-aligned square [-sqrt(2), sqrt(2)]^2
  const rotated = applyTransformToGraph(graph, rotate(Math.PI / 4))
  const rotatedR1 = rotated.regions[0]!

  expect(rotatedR1.d.polygon).toBeDefined()
  expect(rotatedR1.d.polygon![0]!.x).toBeCloseTo(-Math.SQRT2, 6)
  expect(rotatedR1.d.polygon![0]!.y).toBeCloseTo(Math.SQRT2, 6)
  expect(rotatedR1.d.bounds.maxX).toBeCloseTo(Math.SQRT2, 6)
  expect(rotatedR1.d.bounds.minX).toBeCloseTo(-Math.SQRT2, 6)
  expect(rotatedR1.d.polygonPerimeterCache).toBeUndefined()
  expect(rotated.ports[0]!.region1T).toBeUndefined()
  expect(rotated.ports[0]!.region2T).toBeUndefined()

  const scaled = applyTransformToGraph(graph, scale(2, 3))
  expect(scaled.regions[0]!.d.polygon![1]).toEqual({ x: 4, y: 0 })
  expect(scaled.regions[0]!.d.polygon![0]).toEqual({ x: 0, y: 6 })
})
