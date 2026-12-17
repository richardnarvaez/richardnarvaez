import * as THREE from 'three'
import { noise } from './embroideryMaterials'

export type Thread = { x: number; y: number; z: number; length: number; angle: number; width: number; shade: number }
export function roundedSquare(radius = 1, corner = .19) {
  const s = new THREE.Shape(), r = radius, c = corner
  s.moveTo(-r + c, -r); s.lineTo(r - c, -r); s.quadraticCurveTo(r, -r, r, -r + c)
  s.lineTo(r, r - c); s.quadraticCurveTo(r, r, r - c, r); s.lineTo(-r + c, r)
  s.quadraticCurveTo(-r, r, -r, r - c); s.lineTo(-r, -r + c); s.quadraticCurveTo(-r, -r, -r + c, -r)
  return s
}
export function circle(radius: number) { const s = new THREE.Shape(); s.absarc(0, 0, radius, 0, Math.PI * 2, false); return s }
export function hexagon(radius: number) {
  const s = new THREE.Shape()
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const x = Math.cos(a) * radius, y = Math.sin(a) * radius; if (i) s.lineTo(x, y); else s.moveTo(x, y) }
  s.closePath(); return s
}
function inPolygon(x: number, y: number, points: THREE.Vector2[]) {
  let hit = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]!, b = points[j]!
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
export function contains(shape: THREE.Shape) {
  const { shape: outline, holes } = shape.extractPoints(80)
  return (x: number, y: number) => inPolygon(x, y, outline) && !holes.some(hole => inPolygon(x, y, hole))
}
export function tatami(shape: THREE.Shape, angle: number, z: number, seed = 0, exclude?: (x: number, y: number) => boolean) {
  const inShape = contains(shape)
  const valid = (x: number, y: number) => inShape(x, y) && !exclude?.(x, y)
  const result: Thread[] = [], c = Math.cos(angle), s = Math.sin(angle)
  for (let row = -100; row < 100; row++) for (let col = -30; col < 30; col++) {
    const u = col * .185 + ((row % 3) / 3) * .185, v = row * .023 + Math.sin(col * .7 + row * .3) * .0015
    const n = noise(row * 157 + col * 31 + seed), length = .177 + n * .005
    const x = u * c - v * s, y = u * s + v * c
    if (!valid(x, y)) continue
    let start = -length / 2, end = length / 2
    while (start < 0 && !valid(x + c * start, y + s * start)) start += .003
    while (end > 0 && !valid(x + c * end, y + s * end)) end -= .003
    if (end - start < .012) continue
    const offset = (start + end) / 2
    result.push({ x: x + c * offset, y: y + s * offset, z: z + n * .001, length: end - start, angle: angle + (n - .5) * .035, width: .0095 + n * .0014, shade: .93 + n * .1 })
  }
  return result
}
export function satin(shape: THREE.Shape, z: number) {
  const valid = contains(shape), result: Thread[] = []
  for (let y = -.9; y <= .9; y += .021) {
    let start: number | undefined
    for (let x = -1; x <= 1; x += .012) {
      if (valid(x, y)) { if (start === undefined) start = x }
      else if (start !== undefined) { const length = x - start; result.push({ x: start + length / 2, y, z: z + noise(y * 578) * .003, length, angle: 0, width: .0097, shade: .96 + noise(y * 234) * .06 }); start = undefined }
    }
  }
  return result
}
export function border(path: THREE.CurvePath<THREE.Vector2>, z: number, width = .135) {
  const result: Thread[] = [], count = Math.ceil(path.getLength() / .021)
  const points = path.getSpacedPoints(count)
  for (let i = 0; i < count; i++) {
    const p = points[i]!, prev = points[(i + count - 1) % count]!, next = points[(i + 1) % count]!
    result.push({ x: p.x, y: p.y, z: z + noise(i) * .003, length: width, angle: Math.atan2(next.y - prev.y, next.x - prev.x) + Math.PI / 2, width: .009, shade: .96 + noise(i * 41) * .06 })
  }
  return result
}
export function seam(path: THREE.Curve<THREE.Vector2>, z: number, width = .095) {
  const count = Math.ceil(path.getLength() / .021), result: Thread[] = []
  for (let i = 0; i <= count; i++) {
    const p = path.getPoint(i / count), tangent = path.getTangent(i / count)
    result.push({ x: p.x, y: p.y, z, length: width, angle: Math.atan2(tangent.y, tangent.x) + Math.PI / 2, width: .009, shade: .96 + noise(i) * .06 })
  }
  return result
}
/** Smooth yarn envelope: twisted subpixel plies were creating aliasing instead of visible fibers. */
export function yarnGeometry() {
  class Yarn extends THREE.Curve<THREE.Vector3> {
    constructor() { super() }
    getPoint(t: number) { return new THREE.Vector3(t - .5, Math.sin(t * Math.PI * 6) * .002, Math.sin(Math.PI * t) * .035) }
  }
  const geometry = new THREE.TubeGeometry(new Yarn(), 20, .03, 10, false)
  const positions = geometry.getAttribute('position')
  for (let ring = 0; ring <= 20; ring++) {
    const t = ring / 20, center = new Yarn().getPoint(t), taper = .35 + .65 * Math.sin(Math.PI * t) ** .18
    for (let j = 0; j <= 10; j++) {
      const i = ring * 11 + j
      positions.setXYZ(i, positions.getX(i), center.y + (positions.getY(i) - center.y) * taper, center.z + (positions.getZ(i) - center.z) * taper)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}
export function loopGeometry() {
  class Loop extends THREE.Curve<THREE.Vector3> {
    constructor() { super() }
    getPoint(t: number) { const a = t * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * .025, Math.sin(a) * .016, .007 + Math.sin(Math.PI * t) ** 2 * .028) }
  }
  return new THREE.TubeGeometry(new Loop(), 24, .009, 8, true)
}
export function loops(shape: THREE.Shape, z: number) {
  const valid = contains(shape), result: Thread[] = []
  for (let row = -35; row <= 35; row++) for (let col = -35; col <= 35; col++) {
    const n = noise(row * 121 + col * 73), x = col * .054 + (n - .5) * .021, y = row * .05 + (noise(col * 89 + row) - .5) * .02
    if (!valid(x, y) || !valid(x + .028, y) || !valid(x - .028, y)) continue
    result.push({ x, y, z: z + n * .009, length: .8 + n * .4, angle: n * Math.PI * 2, width: 1, shade: .95 + n * .08 })
  }
  return result
}
