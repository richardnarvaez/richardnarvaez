export interface StickerFoldNormal { x: number; y: number }

export interface StickerFoldProjection {
  normal: StickerFoldNormal
  min: number
  max: number
}

// Peel the connected nose of the airplane, rather than crossing its separate wings.
export const AIRPLANE_PEEL_NORMAL = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }

export function measureStickerFoldProjection(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  direction: StickerFoldNormal = AIRPLANE_PEEL_NORMAL,
): StickerFoldProjection | null {
  const length = Math.hypot(direction.x, direction.y)
  if (!length || width <= 0 || height <= 0) return null
  const normal = { x: direction.x / length, y: direction.y / length }
  let min = Infinity
  let max = -Infinity
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) < 32) continue
      // Include each opaque pixel's entire cell so a resting fold never clips its tip.
      const start = normal.x * x / width + normal.y * y / height
      const endX = normal.x / width
      const endY = normal.y / height
      min = Math.min(min, start + Math.min(0, endX) + Math.min(0, endY))
      max = Math.max(max, start + Math.max(0, endX) + Math.max(0, endY))
    }
  }
  return Number.isFinite(min) ? { normal, min, max } : null
}

export function createStickerFoldGeometry(
  projection: StickerFoldProjection,
  depthFraction: number,
  sizePx: number,
) {
  const { normal, min, max } = projection
  const depth = (max - min) * Math.max(0, Math.min(1, depthFraction))
  const crease = max - depth
  const tangent = { x: -normal.y, y: normal.x }
  const format = (value: number) => Number(value.toFixed(6))
  const point = (outward: number, sideways: number) => {
    const x = (normal.x * outward + tangent.x * sideways) * 100
    const y = (normal.y * outward + tangent.y * sideways) * 100
    return `${format(x)}% ${format(y)}%`
  }
  // Four vertices in every state let CSS interpolate the same attached crease.
  // The quads extend beyond the image, preserving alpha edges and their shadows.
  const halfPlane = (from: number, to: number) =>
    `polygon(${point(from, -2)}, ${point(to, -2)}, ${point(to, 2)}, ${point(from, 2)})`
  const nx = normal.x
  const ny = normal.y
  // Reflect across n·p = crease: p' = p - 2n(n·p - crease).
  const transform = `matrix(${[
    1 - 2 * nx * nx,
    -2 * nx * ny,
    -2 * nx * ny,
    1 - 2 * ny * ny,
    2 * crease * nx * sizePx,
    2 * crease * ny * sizePx,
  ].map(format).join(', ')})`
  const gradientAngle = format((Math.atan2(nx, -ny) * 180 / Math.PI + 360) % 360)
  const gradientStart = Math.min(0, nx) + Math.min(0, ny)
  const gradientSpan = Math.abs(nx) + Math.abs(ny)
  const stop = (offset: number) => `${format((crease + offset - gradientStart) / gradientSpan * 100)}%`
  const gradientStops = `linear-gradient(${gradientAngle}deg, #b9b2a3 ${stop(0)}, #e9e5db ${stop(depth * .12)}, #fffef9 ${stop(depth * .48)}, #f4f0e6 ${stop(depth)})`

  return {
    frontClipPath: halfPlane(-2, crease),
    foldClipPath: halfPlane(crease, 2),
    transform,
    crease,
    normal,
    gradientAngle,
    gradientStops,
  }
}
