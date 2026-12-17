import { FABRIC_SEAM_INSET, fabricInsetContour, fabricTextureUV, type FabricPoint } from './fabricGeometry'

const pointBetween = (a: FabricPoint, b: FabricPoint, t: number): FabricPoint =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

function texturePoint(point: FabricPoint, index: number, width: number, height: number) {
  const uv = fabricTextureUV(point, index)
  return [uv[0] * width, (1 - uv[1]) * height] as const
}

/** Sample in cloth space before mapping to UV, so corners don't warp the inset. */
export function traceFabricContour(ctx: CanvasRenderingContext2D, index: number, inset: number, width = 2048, height = 400) {
  const contour = fabricInsetContour(index, inset)
  ctx.beginPath()
  for (let i = 0; i < contour.length; i++) {
    const a = contour[i]!, b = contour[(i + 1) % contour.length]!
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .008)
    for (let j = 0; j < steps; j++) {
      const point = texturePoint(pointBetween(a, b, j / steps), index, width, height)
      if (i === 0 && j === 0) ctx.moveTo(...point); else ctx.lineTo(...point)
    }
  }
  ctx.closePath()
}

/** Dash lengths are measured along the cloth, including curved ends and notches. */
export function drawFabricStitches(ctx: CanvasRenderingContext2D, index: number) {
  const contour = fabricInsetContour(index, FABRIC_SEAM_INSET)
  const lengths = contour.map((a, i) => {
    const b = contour[(i + 1) % contour.length]!
    return Math.hypot(b[0] - a[0], b[1] - a[1])
  })
  const perimeter = lengths.reduce((sum, length) => sum + length, 0)
  const period = perimeter / Math.round(perimeter / .05)
  let drawing = true, remaining = period * .6, open = false
  ctx.setLineDash([])
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (let i = 0; i < contour.length; i++) {
    const a = contour[i]!, b = contour[(i + 1) % contour.length]!, length = lengths[i]!
    let distance = 0
    while (distance < length - 1e-9) {
      const run = Math.min(remaining, length - distance)
      if (drawing) {
        if (!open) {
          ctx.beginPath()
          ctx.moveTo(...texturePoint(pointBetween(a, b, distance / length), index, ctx.canvas.width, ctx.canvas.height))
          open = true
        }
        const steps = Math.max(1, Math.ceil(run / .006))
        for (let j = 1; j <= steps; j++) {
          ctx.lineTo(...texturePoint(pointBetween(a, b, (distance + run * j / steps) / length), index, ctx.canvas.width, ctx.canvas.height))
        }
      }
      distance += run; remaining -= run
      if (remaining < 1e-9) {
        if (drawing) { ctx.stroke(); open = false }
        drawing = !drawing
        remaining = period * (drawing ? .6 : .4)
      }
    }
  }
  if (open) ctx.stroke()
}
