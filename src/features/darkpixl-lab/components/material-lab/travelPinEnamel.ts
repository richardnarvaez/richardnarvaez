import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const EDGE_LENGTH = .065
const FACE_Z = .022
const RISE = .015
const SHOULDER_WIDTH = .15

export type EnamelGeometryOptions = {
  /** Maximum extra height above the original cap, in scene units. */
  rise?: number
  /** How far the meniscus extends inward from the enamel perimeter. */
  shoulderWidth?: number
}

/** Split shared edges together, so cap refinement cannot leave open seams. */
function subdivide(positions: number[], source: number[]) {
  let indices = source
  for (let pass = 0; pass < 18; pass++) {
    const splits = new Map<string, number>()
    const key = (a: number, b: number) => a < b ? `${a}:${b}` : `${b}:${a}`
    const midpoint = (a: number, b: number) => {
      const edge = key(a, b)
      const existing = splits.get(edge)
      if (existing !== undefined) return existing
      const dx = positions[a * 3]! - positions[b * 3]!
      const dy = positions[a * 3 + 1]! - positions[b * 3 + 1]!
      const dz = positions[a * 3 + 2]! - positions[b * 3 + 2]!
      if (dx * dx + dy * dy + dz * dz <= EDGE_LENGTH ** 2) return -1
      const index = positions.length / 3
      for (let axis = 0; axis < 3; axis++) positions.push((positions[a * 3 + axis]! + positions[b * 3 + axis]!) * .5)
      splits.set(edge, index)
      return index
    }
    const refined: number[] = []
    for (let i = 0; i < indices.length; i += 3) {
      const vertices = [indices[i]!, indices[i + 1]!, indices[i + 2]!]
      const mid = [midpoint(vertices[0]!, vertices[1]!), midpoint(vertices[1]!, vertices[2]!), midpoint(vertices[2]!, vertices[0]!)]
      const count = mid.filter(value => value >= 0).length
      if (count === 0) refined.push(...vertices)
      else if (count === 3) {
        refined.push(vertices[0]!, mid[0]!, mid[2]!, mid[0]!, vertices[1]!, mid[1]!, mid[2]!, mid[1]!, vertices[2]!, mid[0]!, mid[1]!, mid[2]!)
      } else {
        // Rotate the triangle so that AB is split; with two splits, BC is too.
        const start = count === 1 ? mid.findIndex(value => value >= 0)
          : mid.findIndex((value, edge) => value >= 0 && mid[(edge + 1) % 3]! >= 0)
        const a = vertices[start]!, b = vertices[(start + 1) % 3]!, c = vertices[(start + 2) % 3]!
        const ab = mid[start]!, bc = mid[(start + 1) % 3]!
        if (count === 1) refined.push(a, ab, c, ab, b, c)
        else refined.push(b, bc, ab, a, ab, bc, a, bc, c)
      }
    }
    indices = refined
    if (splits.size === 0) break
  }
  return indices
}

/** Shared scalar field; callers can also request its exact surface normal. */
function createEnamelSurface(shape: THREE.Shape, options: EnamelGeometryOptions) {
  const rise = options.rise ?? RISE
  const shoulderWidth = options.shoulderWidth ?? SHOULDER_WIDTH
  if (!Number.isFinite(rise) || rise < 0 || !Number.isFinite(shoulderWidth) || shoulderWidth <= 0) {
    throw new RangeError('Enamel rise must be finite and nonnegative; shoulderWidth must be finite and positive.')
  }
  const contour = shape.getPoints(32)
  if (contour[0]!.equals(contour[contour.length - 1]!)) contour.pop()
  const segments = contour.map((a, index) => {
    const b = contour[(index + 1) % contour.length]!
    const dx = b.x - a.x, dy = b.y - a.y
    const lengthSquared = dx * dx + dy * dy
    return { x: a.x, y: a.y, dx, dy, lengthSquared, weight: Math.sqrt(lengthSquared) }
  }).filter(segment => segment.lengthSquared > 1e-16)
  const perimeter = segments.reduce((sum, segment) => sum + segment.weight, 0)
  for (const segment of segments) segment.weight /= perimeter

  const shoulderSquared = 2 * shoulderWidth ** 2
  return (x: number, y: number, normal?: THREE.Vector3) => {
    let field = 0, derivativeX = 0, derivativeY = 0, nearest = Infinity
    for (const segment of segments) {
      const along = THREE.MathUtils.clamp(((x - segment.x) * segment.dx + (y - segment.y) * segment.dy) / segment.lengthSquared, 0, 1)
      const dx = x - segment.x - segment.dx * along, dy = y - segment.y - segment.dy * along
      const distanceSquared = Math.max(dx * dx + dy * dy, 1e-16)
      nearest = Math.min(nearest, distanceSquared)
      const inverseDistanceSquared = 1 / distanceSquared
      const weight = segment.weight * inverseDistanceSquared * inverseDistanceSquared * inverseDistanceSquared
      field += weight
      if (normal) {
        derivativeX += weight * dx * inverseDistanceSquared
        derivativeY += weight * dy * inverseDistanceSquared
      }
    }
    if (nearest < 1e-12) {
      normal?.set(0, 0, 1)
      return FACE_Z
    }
    // A smooth inverse-distance field avoids a ridge along the medial axis.
    // Squaring the distance makes the surface tangent to the rolled perimeter.
    const distanceSquared = field ** (-1 / 3)
    const falloff = Math.exp(-distanceSquared / shoulderSquared)
    if (normal) {
      const slope = rise / shoulderSquared * falloff * 2 * field ** (-4 / 3)
      normal.set(-slope * derivativeX, -slope * derivativeY, 1).normalize()
    }
    return FACE_Z + rise * (1 - falloff)
  }
}

/** Local top Z at an interior XY point; callers handle shape inclusion. */
export function createEnamelHeightSampler(shape: THREE.Shape, options: EnamelGeometryOptions = {}): (x: number, y: number) => number {
  const sample = createEnamelSurface(shape, options)
  return (x, y) => sample(x, y)
}

/** Rounded enamel, with a restrained meniscus above the original .022 cap. */
export function createEnamelGeometry(shape: THREE.Shape, options: EnamelGeometryOptions = {}): THREE.BufferGeometry {
  const sampleSurface = createEnamelSurface(shape, options)
  const extrusion = new THREE.ExtrudeGeometry(shape, {
    depth: .008, steps: 1, curveSegments: 32,
    bevelEnabled: true, bevelSegments: 8, bevelSize: .011, bevelThickness: .014,
  })
  // Weld positions only: a shared mesh makes the cap and rolled edge watertight.
  extrusion.deleteAttribute('normal')
  extrusion.deleteAttribute('uv')
  const welded = mergeVertices(extrusion, 1e-7)
  const positions = Array.from(welded.attributes.position!.array)
  const indices = subdivide(positions, Array.from(welded.index!.array))
  extrusion.dispose()
  welded.dispose()

  const capNormals = new Map<number, THREE.Vector3>()
  for (let i = 0; i < positions.length / 3; i++) {
    if (Math.abs(positions[i * 3 + 2]! - FACE_Z) > 1e-6) continue
    const normal = new THREE.Vector3()
    positions[i * 3 + 2] = sampleSurface(positions[i * 3]!, positions[i * 3 + 1]!, normal)
    capNormals.set(i, normal)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  // The face normal comes from the surface itself, never the cap triangulation.
  const normals = geometry.attributes.normal!
  for (const [index, normal] of capNormals) normals.setXYZ(index, normal.x, normal.y, normal.z)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
