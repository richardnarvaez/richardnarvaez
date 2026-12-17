import * as THREE from 'three'
/** One sheet across an irregular inlay, unwrapped over its rolled perimeter. */
export function mapPinFabric(geometry: THREE.BufferGeometry, shape: THREE.Shape, faceZ = .022) {
  const contours = [shape.getPoints(48), ...shape.holes.map(hole => hole.getPoints(48))]
  const segments = contours.flatMap(points => {
    if (points[0]!.equals(points[points.length - 1]!)) points.pop()
    const orientation = Math.sign(THREE.ShapeUtils.area(points)) || 1
    return points.map((a, i) => {
      const b = points[(i + 1) % points.length]!, dx = b.x - a.x, dy = b.y - a.y
      const length = Math.hypot(dx, dy)
      return { a, dx, dy, length, nx: orientation * dy / length, ny: -orientation * dx / length }
    }).filter(segment => segment.length > 1e-8)
  })
  const p = geometry.attributes.position!, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), drop = Math.max(0, faceZ - p.getZ(i))
    let nx = 0, ny = 0, nearest = Infinity
    if (drop > 1e-6) for (const segment of segments) {
      const t = THREE.MathUtils.clamp(((x - segment.a.x) * segment.dx + (y - segment.a.y) * segment.dy) / segment.length ** 2, 0, 1)
      const dx = x - segment.a.x - t * segment.dx, dy = y - segment.a.y - t * segment.dy
      const distance = dx * dx + dy * dy
      if (distance < nearest) {
        nearest = distance
        const length = Math.sqrt(distance)
        // Rolled walls lie outside the source contour. At exact boundary
        // vertices the contour normal supplies the limiting direction.
        nx = length > 1e-6 ? dx / length : segment.nx
        ny = length > 1e-6 ? dy / length : segment.ny
      }
    }
    uv[i * 2] = x + nx * drop
    uv[i * 2 + 1] = y + ny * drop
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geometry
}

/** Circular backing: unfold radially, including a continuous rear surface. */
export function mapCircularPinBody(geometry: THREE.BufferGeometry, faceZ: number, radius: number) {
  const p = geometry.attributes.position!, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const scale = 1 + Math.max(0, faceZ - p.getZ(i)) / radius
    uv[i * 2] = p.getX(i) * scale
    uv[i * 2 + 1] = p.getY(i) * scale
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geometry
}
