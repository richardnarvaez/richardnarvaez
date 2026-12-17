import * as THREE from 'three'

/** Circular corner fillets preserve the hexagonal silhouette without sharp tips. */
function roundedHexPath(path: THREE.Path, radius: number, corner: number, clockwise = false) {
  const vertices = Array.from({ length: 6 }, (_, i) => {
    const angle = Math.PI / 6 + i * Math.PI / 3
    return new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius)
  })
  if (clockwise) vertices.reverse()
  const tangent = corner / Math.sqrt(3)
  const sign = clockwise ? -1 : 1
  for (let i = 0; i < vertices.length; i++) {
    const vertex = vertices[i]!
    const previous = vertices[(i + 5) % 6]!, next = vertices[(i + 1) % 6]!
    const entry = vertex.clone().add(previous.clone().sub(vertex).normalize().multiplyScalar(tangent))
    const exit = vertex.clone().add(next.clone().sub(vertex).normalize().multiplyScalar(tangent))
    const center = vertex.clone().multiplyScalar(1 - corner / (Math.cos(Math.PI / 6) * radius))
    if (i === 0) path.moveTo(entry.x, entry.y); else path.lineTo(entry.x, entry.y)
    const start = Math.atan2(entry.y - center.y, entry.x - center.x)
    path.absarc(center.x, center.y, corner, start, start + sign * Math.PI / 3, clockwise)
    // Keep the next straight segment anchored to the exact tangent.
    path.currentPoint.copy(exit)
  }
  path.closePath()
}

export function roundedHexagon(radius: number, hole = 0, corner = .10) {
  const shape = new THREE.Shape()
  roundedHexPath(shape, radius, corner)
  if (hole) {
    const path = new THREE.Path()
    roundedHexPath(path, hole, corner * hole / radius, true)
    shape.holes.push(path)
  }
  return shape
}

export const PIN_GLASS_RADIUS = 1.25
export const PIN_GLASS_RIM = .065
export const PIN_GLASS_RISE = .17

/** Closed optical solid: flat underside, gently domed face and rolled perimeter. */
export function createPinGlassGeometry() {
  const outline = roundedHexagon(PIN_GLASS_RADIUS, 0, .12).getSpacedPoints(192).slice(0, -1)
  const count = outline.length
  const positions: number[] = [0, 0, PIN_GLASS_RIM + PIN_GLASS_RISE]
  const indices: number[] = []
  const profiles: Array<readonly [number, number]> = []
  const shoulder = .026
  // Radial subdivisions give the broad face genuine curvature and smooth normals.
  for (let i = 1; i <= 32; i++) {
    const scale = (1 - shoulder) * i / 32
    profiles.push([scale, PIN_GLASS_RIM + PIN_GLASS_RISE * (1 - scale * scale)])
  }
  // Roll from the face into the side wall, then back into the flat underside.
  const shoulderTop = profiles[profiles.length - 1]![1]
  for (let i = 1; i <= 8; i++) {
    const angle = i / 8 * Math.PI / 2
    profiles.push([1 - shoulder + shoulder * Math.sin(angle), shoulderTop - .031 * (1 - Math.cos(angle))])
  }
  profiles.push([1, .028])
  for (let i = 1; i <= 8; i++) {
    const angle = i / 8 * Math.PI / 2
    profiles.push([1 - shoulder * (1 - Math.cos(angle)), .028 * (1 - Math.sin(angle))])
  }
  for (const [scale, z] of profiles) {
    for (const point of outline) positions.push(point.x * scale, point.y * scale, z)
  }
  const bottom = positions.length / 3
  positions.push(0, 0, 0)
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count
    indices.push(0, 1 + i, 1 + next)
    for (let ring = 0; ring < profiles.length - 1; ring++) {
      const a = 1 + ring * count + i, b = 1 + ring * count + next
      const c = a + count, d = b + count
      indices.push(a, c, b, b, c, d)
    }
    const last = 1 + (profiles.length - 1) * count
    indices.push(bottom, last + next, last + i)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
