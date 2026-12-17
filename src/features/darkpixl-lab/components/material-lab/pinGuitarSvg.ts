import { Shape, Vector2 } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'

export function createGuitarSvgDesign(paths: ReturnType<SVGLoader['parse']>['paths']) {
  const enamel: { shape: Shape; color: string; relief: number }[] = []
  const engraving: Shape[] = []
  const metalDetails: Shape[] = []
  let outline: Shape | undefined
  for (const path of paths) {
    const id = path.userData?.node.id
    const color = path.userData?.style.fill
    for (const contour of path.subPaths) {
      // Map the 120 × 300 artwork into the same units as the other enamel pins.
      const points = contour.getPoints(16).map(p => new Vector2((p.x - 60) / 90, (150 - p.y) / 90))
      const shape = new Shape(points)
      if (id === 'shell') outline = shape
      else if (id === 'body' || id === 'head' || id === 'neck') enamel.push({ shape, color, relief: .018 })
      else if (color === '#30251b') engraving.push(shape)
      else metalDetails.push(shape)
    }
  }
  if (!outline) throw new Error('Missing guitar pin outline')
  return { outline, enamel, engraving, metalDetails }
}
