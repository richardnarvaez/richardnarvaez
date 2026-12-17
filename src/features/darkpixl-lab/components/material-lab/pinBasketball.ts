import * as THREE from 'three'
import contours from './basketballSvgContours.json' with { type: 'json' }

/** Closed fabric cells extracted from the original SVG's constant-width strokes. */
export function createBasketballPinDesign() {
  const scale = 1.4 / contours.outerRadius
  const outline = new THREE.Shape()
  outline.absarc(0, 0, 1.4, 0, Math.PI * 2, false)
  return {
    outline,
    enamel: contours.cells.map((points, index) => ({
      shape: new THREE.Shape(points.map(([x, y]) => new THREE.Vector2((x! - contours.center[0]!) * scale, (contours.center[1]! - y!) * scale))),
      color: [0, 3, 4, 6].includes(index) ? '#eee9dd' : '#f57532',
      relief: .012,
    })),
    engraving: [],
  }
}
