export type RibbonEnd = 'round' | 'point' | 'swallowtail'
export const FABRIC_SEGMENTS = [96, 40] as const
export const FABRIC_THICKNESS = .024
export const FABRIC_LAYER_GAP = .08
// Half the previous border margin; about 5 CSS px in the default study view.
export const FABRIC_SEAM_INSET = .052
export const FABRICS = [
  { width: 4.15, height: .66, y: 1.15, slope: -.035, end: 'swallowtail', base: '#1768ff', ink: '#ffffff', label: 'darkpixl', sub: 'INDEPENDENT BY DESIGN' },
  { width: 3.75, height: .68, y: .57, slope: .02, end: 'round', base: '#ffdf18', ink: '#24272b', label: 'STAY CURIOUS', sub: 'A PRACTICE, NOT A DESTINATION' },
  { width: 4.30, height: .70, y: .05, slope: -.045, end: 'point', base: '#181b1c', ink: '#ffffff', label: 'EXPLORER', sub: 'ALWAYS A LITTLE FURTHER' },
  { width: 3.95, height: .70, y: -.51, slope: .07, end: 'swallowtail', base: '#ff341d', ink: '#ffffff', label: 'MAKE IT REAL.', sub: 'IDEAS INTO SOMETHING YOU CAN FEEL' },
  { width: 3.45, height: .66, y: -1.12, slope: -.03, end: 'round', base: '#28f20d', ink: '#ffffff', label: 'OFF THE GRID', sub: 'LESS NOISE. MORE NATURE.' },
] as const

export function fabricOutline(u: number, v: number, index: number) {
  const fabric = FABRICS[index]!
  const across = (v - .5) * 2
  const cut = fabric.end === 'round' ? fabric.height / 2 * (1 - Math.sqrt(Math.max(0, 1 - across * across)))
    : fabric.end === 'point' ? .48 * Math.abs(across)
    : .42 * (1 - Math.abs(across))
  const x = 2.05 - fabric.width + u * fabric.width + cut * Math.pow(1 - u, 8)
  // A small fixed diagonal hangs naturally; all right ends share the same anchor.
  const y = fabric.y + (v - .5) * fabric.height + (x - 2.05) * fabric.slope
  return [x, y] as const
}

export type FabricPoint = readonly [number, number]

/** Counterclockwise outline in cloth units, including the actual cut at the end. */
export function fabricContour(index: number): FabricPoint[] {
  const round = FABRICS[index]!.end === 'round'
  const segments = round ? 96 : 2
  const points: FabricPoint[] = []
  for (let i = 0; i <= segments; i++) {
    const v = round ? (1 + Math.cos(i / segments * Math.PI)) / 2 : 1 - i / segments
    points.push(fabricOutline(0, v, index))
  }
  points.push(fabricOutline(1, 0, index), fabricOutline(1, 1, index))
  return points
}

/** Offset in physical cloth space. Convex corners use intersecting parallels;
 * a concave notch uses a circular join to keep the distance from its tip uniform. */
export function fabricInsetContour(index: number, inset: number): FabricPoint[] {
  const contour = fabricContour(index)
  const result: FabricPoint[] = []
  for (let i = 0; i < contour.length; i++) {
    const prev = contour[(i + contour.length - 1) % contour.length]!
    const point = contour[i]!, next = contour[(i + 1) % contour.length]!
    const aLength = Math.hypot(point[0] - prev[0], point[1] - prev[1])
    const bLength = Math.hypot(next[0] - point[0], next[1] - point[1])
    const ax = (point[0] - prev[0]) / aLength, ay = (point[1] - prev[1]) / aLength
    const bx = (next[0] - point[0]) / bLength, by = (next[1] - point[1]) / bLength
    const n1 = [-ay, ax], n2 = [-by, bx]
    if (ax * by - ay * bx < -1e-8) {
      const start = Math.atan2(n1[1]!, n1[0]!)
      let sweep = Math.atan2(n2[1]!, n2[0]!) - start
      if (sweep > 0) sweep -= Math.PI * 2
      const steps = Math.ceil(Math.abs(sweep) / .08)
      for (let j = 0; j <= steps; j++) {
        const angle = start + sweep * j / steps
        result.push([point[0] + Math.cos(angle) * inset, point[1] + Math.sin(angle) * inset])
      }
    } else {
      const factor = inset / (1 + ax * bx + ay * by)
      result.push([point[0] + (n1[0]! + n2[0]!) * factor, point[1] + (n1[1]! + n2[1]!) * factor])
    }
  }
  return result
}

/** Inverse of the face's inset UV mapping, used after constructing a true offset. */
export function fabricTextureUV(point: FabricPoint, index: number): FabricPoint {
  const fabric = FABRICS[index]!
  const v = .5 + (point[1] - fabric.y - (point[0] - 2.05) * fabric.slope) / fabric.height
  let lower = 0, upper = 1
  for (let i = 0; i < 28; i++) {
    const middle = (lower + upper) / 2
    if (fabricOutline(middle, v, index)[0] < point[0]) lower = middle; else upper = middle
  }
  const left = fabricOutline(0, .5, index), right = fabricOutline(1, .5, index)
  const insetU = FABRIC_THICKNESS / 2 / Math.hypot(right[0] - left[0], right[1] - left[1])
  const insetV = FABRIC_THICKNESS / 2 / fabric.height
  return [((lower + upper) / 2 - insetU) / (1 - insetU * 2), (v - insetV) / (1 - insetV * 2)]
}

/** A shared, slowly varying drape field lets pieces overlap in XY while staying
 * separated in depth. It is evaluated again at the rounded edges, not just the
 * face, so the actual solid volumes retain the same layer clearance. */
export function fabricHeight(x: number, y: number, time: number, wind: number) {
  const strength = Math.max(0, Math.min(2, wind))
  const free = Math.pow(Math.max(0, Math.min(1, (2.05 - x) / 4.3)), 1.6)
  const rest = .24 * Math.sin(x * 1.55 + y * .45) + .055 * Math.sin(x * 3.1 + y * .6)
    + .055 * Math.sin(y * 3.7 + x * .8)
  const breeze = strength * free * (.08 * Math.sin(x * 1.5 + y * .4 - time * .7)
    + .016 * Math.sin(x * 2.6 + y * .55 - time * .83))
  return rest + breeze
}

/** Shared vertical drift is invertible (Y = y + sway(X)), retaining layer
 * separation while making the breeze visible from the front, not only in Z. */
export function fabricSway(x: number, time: number, wind: number) {
  const free = Math.pow(Math.max(0, Math.min(1, (2.05 - x) / 4.3)), 1.4)
  return .075 * Math.max(0, Math.min(2, wind)) * free * Math.sin(x * 1.6 - time * .85)
}

export function fabricDepth(index: number) {
  return (index - (FABRICS.length - 1) / 2) * FABRIC_LAYER_GAP
}
export const fabricRoughness = (value: number) => Math.max(.82, Math.min(1, value))
