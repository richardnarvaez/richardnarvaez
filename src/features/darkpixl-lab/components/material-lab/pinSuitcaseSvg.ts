import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'

function inside(point: THREE.Vector2, polygon: THREE.Vector2[]) {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!, b = polygon[j]!
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

/** Flatten Beziers by geometric error, rather than a fixed count per curve.
 * 0.12 SVG pixels is below a screen pixel even when the 768px art is shown at 4K.
 * Straight spans stay cheap; rounded corners receive the samples they need.
 */
function sampleContour(path: THREE.Path) {
  const points: THREE.Vector2[] = []
  for (const curve of path.curves) {
    const start = curve.getPoint(0), end = curve.getPoint(1)
    if (!points.length) points.push(start)
    const subdivide = (t0: number, a: THREE.Vector2, t1: number, b: THREE.Vector2, depth: number) => {
      const chord = b.clone().sub(a), length = chord.lengthSq()
      let error = 0
      for (const fraction of [.25, .5, .75]) {
        const point = curve.getPoint(t0 + (t1 - t0) * fraction)
        const t = length ? THREE.MathUtils.clamp(point.clone().sub(a).dot(chord) / length, 0, 1) : 0
        error = Math.max(error, point.distanceTo(a.clone().addScaledVector(chord, t)))
      }
      if (error <= .12 || depth === 12) { points.push(b); return }
      const middle = (t0 + t1) / 2, point = curve.getPoint(middle)
      subdivide(t0, a, middle, point, depth + 1)
      subdivide(middle, point, t1, b, depth + 1)
    }
    subdivide(0, start, 1, end, 0)
  }
  return points.filter((point, index) => !index || point.distanceToSquared(points[index - 1]!) > 1e-12)
}

/** Closed traced regions, including the nested sticker outlines and enamel holes. */
export function createSuitcaseDesign(paths: ReturnType<SVGLoader['parse']>['paths']) {
  // Build independent sampled contours: never transform the loader's cache.
  // Both metal and enamel use this same tessellation, avoiding mismatched seams.
  const shapes = paths.flatMap(path => SVGLoader.createShapes(path).map(source => {
    const shape = new THREE.Shape(sampleContour(source))
    shape.holes = source.holes.map(hole => new THREE.Path(sampleContour(hole)))
    return shape
  }))
  const bounds = new THREE.Box2().setFromPoints(shapes.flatMap(shape => shape.getPoints(1)))
  const center = bounds.getCenter(new THREE.Vector2()), scale = 3 / Math.max(bounds.getSize(new THREE.Vector2()).x, bounds.getSize(new THREE.Vector2()).y)
  for (const shape of shapes) {
    for (const path of [shape, ...shape.holes]) {
      for (const curve of path.curves) {
        for (const value of Object.values(curve)) if (value instanceof THREE.Vector2) value.set((value.x - center.x) * scale, (center.y - value.y) * scale)
      }
    }
  }
  shapes.sort((a, b) => Math.abs(THREE.ShapeUtils.area(b.getPoints(1))) - Math.abs(THREE.ShapeUtils.area(a.getPoints(1))))
  const outline = shapes[0]!.clone(); outline.holes = []
  const enamel = shapes.flatMap(owner => owner.holes.map(hole => {
    const shape = new THREE.Shape(); shape.curves = hole.curves.map(curve => curve.clone())
    const contour = shape.getPoints(1)
    for (const island of shapes) {
      if (island === owner) continue
      const points = island.getPoints(1)
      if (points.every(point => inside(point, contour))) shape.holes.push(new THREE.Path(points))
    }
    return { shape, color: '#e9e0cc', relief: .012 }
  }))
  return { outline, enamel, engraving: [], metalDetails: [], metalShapes: shapes }
}
