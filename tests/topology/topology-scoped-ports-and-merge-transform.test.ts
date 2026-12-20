import { expect, test } from "bun:test"
import { Topology } from "lib/topology"

test("PortBuilder resolves scoped string region IDs inside Topology.scope", () => {
  const topo = new Topology()

  topo.scope("cell", (t) => {
    t.region("left").rect({ minX: 0, maxX: 1, minY: 0, maxY: 1 })
    t.region("right").rect({ minX: 1, maxX: 2, minY: 0, maxY: 1 })
    t.port("p1").between("left", "right").done()
  })

  const graph = topo.toJumperGraph()
  expect(graph.ports).toHaveLength(1)
  expect(graph.ports[0].portId).toBe("cell:p1")
  expect(graph.ports[0].region1.regionId).toBe("cell:left")
  expect(graph.ports[0].region2.regionId).toBe("cell:right")
  expect(graph.ports[0].d).toEqual({ x: 1, y: 0.5 })
})

test("PortBuilder accepts RegionRefs inside Topology.scope without double-prefixing", () => {
  const topo = new Topology()

  topo.scope("cell", (t) => {
    const left = t.region("left").rect({ minX: 0, maxX: 1, minY: 0, maxY: 1 })
    const right = t.region("right").rect({ minX: 1, maxX: 2, minY: 0, maxY: 1 })
    t.port("p1").between(left.ref(), right.ref()).done()
    t.validate()
  })

  const graph = topo.toJumperGraph()
  expect(graph.ports).toHaveLength(1)
  expect(graph.ports[0].region1.regionId).toBe("cell:left")
  expect(graph.ports[0].region2.regionId).toBe("cell:right")
})

test("Topology.merge transforms all four box corners and polygon vertices", () => {
  const source = new Topology()
  source.region("box").rect({ minX: 0, maxX: 2, minY: 0, maxY: 2 })
  source.region("poly").polygon([
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 1, y: 2 },
  ])
  const sourceGraph = source.toJumperGraph()

  const cos45 = Math.SQRT1_2
  const sin45 = Math.SQRT1_2
  const rotate45 = ({ x, y }: { x: number; y: number }) => ({
    x: x * cos45 - y * sin45,
    y: x * sin45 + y * cos45,
  })

  const merged = new Topology()
  merged.merge(sourceGraph, { prefix: "rot", transform: rotate45 })
  const mergedGraph = merged.toJumperGraph()

  const rotBox = mergedGraph.regions.find((r) => r.regionId === "rot:box")!
  expect(rotBox.d.bounds.minX).toBeCloseTo(-Math.SQRT2, 6)
  expect(rotBox.d.bounds.maxX).toBeCloseTo(Math.SQRT2, 6)
  expect(rotBox.d.bounds.minY).toBeCloseTo(0, 6)
  expect(rotBox.d.bounds.maxY).toBeCloseTo(2 * Math.SQRT2, 6)

  const rotPoly = mergedGraph.regions.find((r) => r.regionId === "rot:poly")!
  expect(rotPoly.d.polygon).toBeDefined()
  expect(rotPoly.d.polygon![1].x).toBeCloseTo(Math.SQRT2, 6)
  expect(rotPoly.d.polygon![1].y).toBeCloseTo(Math.SQRT2, 6)
})
