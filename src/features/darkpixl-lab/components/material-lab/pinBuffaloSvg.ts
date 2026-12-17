import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'

// Remove sub-pixel trace noise before triangulation, retaining the vector silhouette.
function simplify(points: THREE.Vector2[], tolerance = .9): THREE.Vector2[] {
  if (points.length < 3) return points
  const first = points[0]!, last = points[points.length - 1]!
  const segment = last.clone().sub(first)
  let maximum = tolerance * tolerance, split = 0
  for (let i = 1; i < points.length - 1; i++) {
    const t = segment.lengthSq() ? THREE.MathUtils.clamp(points[i]!.clone().sub(first).dot(segment) / segment.lengthSq(), 0, 1) : 0
    const distance = points[i]!.distanceToSquared(first.clone().addScaledVector(segment, t))
    if (distance > maximum) { maximum = distance; split = i }
  }
  return split ? [...simplify(points.slice(0, split + 1), tolerance).slice(0, -1), ...simplify(points.slice(split), tolerance)] : [first, last]
}

/** Use the supplied vector contours directly, including its interior metal linework. */
export function createBuffaloSvgDesign(paths: ReturnType<SVGLoader['parse']>['paths'], palette: 'ivory' | 'natural' = 'ivory') {
  const shapes = paths.flatMap(path => {
    const simplified = new THREE.ShapePath()
    Object.assign(simplified, { userData: path.userData })
    simplified.subPaths = path.subPaths.map(contour => new THREE.Path(simplify(contour.getPoints(3))))
    return SVGLoader.createShapes(simplified)
  })
  const bounds = new THREE.Box2().setFromPoints(shapes.flatMap(shape => shape.getPoints(8)))
  const center = bounds.getCenter(new THREE.Vector2())
  const scale = 3.1 / bounds.getSize(new THREE.Vector2()).x
  const transform = (path: THREE.Path) => {
    for (const curve of path.curves) {
      for (const value of Object.values(curve)) {
        if (value instanceof THREE.Vector2) value.set((value.x - center.x) * scale, (center.y - value.y) * scale)
      }
    }
    path.currentPoint.set((path.currentPoint.x - center.x) * scale, (center.y - path.currentPoint.y) * scale)
  }
  for (const shape of shapes) {
    transform(shape)
    shape.holes.forEach(transform)
  }
  // The largest outer contour is the solid backing; interior gaps become enamel cells.
  shapes.sort((a, b) => Math.abs(THREE.ShapeUtils.area(b.getPoints(8))) - Math.abs(THREE.ShapeUtils.area(a.getPoints(8))))
  const body = shapes[0]!
  const outline = body.clone()
  outline.holes = []
  const enamel = body.holes.map(hole => {
    const shape = new THREE.Shape()
    shape.curves = hole.curves.map(curve => curve.clone())
    shape.currentPoint.copy(hole.currentPoint)
    // Separate black islands (eye and fine strokes) sit above their enamel cell.
    const cellBounds = new THREE.Box2().setFromPoints(shape.getPoints(8))
    const x = cellBounds.getCenter(new THREE.Vector2()).x / scale + center.x
    const top = center.y - cellBounds.max.y / scale
    const bottom = center.y - cellBounds.min.y / scale
    // Classify the supplied SVG's closed cells by their original artwork coordinates.
    const naturalColor = bottom < 425 && top > 220 && (x > 250 || x < 170) ? '#d7ccb1'
      : top > 600 && bottom > 800 ? '#362319'
      : x > 1000 ? '#4d2c20'
      : x > 580 ? '#a95824'
      : x > 400 ? '#302017'
      : top > 550 ? '#482719'
      : bottom < 430 ? '#302017'
      : '#7e3b1e'
    const textured = palette === 'natural' && naturalColor !== '#d7ccb1' && naturalColor !== '#362319'
    const shoulder = naturalColor === '#a95824'
    return { texture: textured ? 'fur' as const : undefined, furScale: shoulder ? .55 : .9, furStrength: shoulder ? .045 : .025, furDirection: shoulder ? -.3 : x > 1000 ? .42 : .1, shape, color: palette === 'natural' ? naturalColor : '#e9e0cc', relief: .018, darkBelow: palette === 'natural' && naturalColor === '#a95824' ? (center.y - 820) * scale : undefined }
  })
  return { outline, enamel, engraving: [], metalDetails: shapes.slice(1) }
}
