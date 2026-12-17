import { FABRICS, FABRIC_SEAM_INSET } from './fabricGeometry'
import { traceFabricContour } from './fabricSeams'

export type FabricArtworkCopy = { curious: string; practice: string; open: string; since: string; explorer: string; notes: string; real: string; off: string; grid: string; outdoor: string }

/** Original screen-print layouts, drawn before the weave so ink stays in the cloth. */
export function drawFabricArtwork(ctx: CanvasRenderingContext2D, index: number, copy: FabricArtworkCopy) {
  const fabric = FABRICS[index]!
  ctx.save()
  ctx.scale(ctx.canvas.width / 2048, ctx.canvas.height / 400)
  // A reserved band separates all printed graphics from the stitched perimeter.
  traceFabricContour(ctx, index, FABRIC_SEAM_INSET + .045)
  ctx.clip()
  ctx.fillStyle = fabric.ink
  ctx.strokeStyle = fabric.ink
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'

  switch (index) {
    case 0: {
      // Racing identity: an oversized wordmark and a checkerboard woven label.
      ctx.fillRect(255, 149, 180, 27)
      ctx.fillRect(255, 218, 180, 27)
      ctx.font = '700 196px Arial'
      ctx.fillText(fabric.label, 565, 198)
      const cell = 49
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          if ((row + col) % 2 === 0) ctx.fillRect(1640 + col * cell, 102 + row * cell, cell, cell)
        }
      }
      break
    }
    case 1: {
      // Utility label: compact type, a specimen number and a registration strip.
      ctx.font = '700 82px monospace'
      ctx.fillText('02', 255, 155)
      ctx.lineWidth = 5
      ctx.beginPath(); ctx.moveTo(415, 86); ctx.lineTo(415, 314); ctx.stroke()
      ctx.font = '900 94px Arial'
      ctx.fillText(copy.curious, 500, 133, 690)
      ctx.font = '28px monospace'
      ctx.fillText(copy.practice, 500, 245, 740)
      ctx.font = '28px monospace'
      ctx.fillText(copy.open, 1280, 120, 535)
      ctx.fillText(copy.since, 1280, 166, 535)
      for (let i = 0; i < 18; i++) {
        ctx.fillRect(1280 + i * 28, 223, i % 3 === 0 ? 13 : 5, i % 4 === 0 ? 87 : 68)
      }
      break
    }
    case 2: {
      // Symbol-led insignia: four broad petals, with a quiet editorial signature.
      ctx.save(); ctx.translate(760, 200); ctx.scale(.72, .72)
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2)
        ctx.beginPath(); ctx.ellipse(72, 63, 109, 59, -.55, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
      ctx.font = '66px Georgia'
      ctx.fillText(copy.explorer, 1090, 172, 570)
      ctx.font = '25px monospace'
      ctx.fillText(copy.notes, 1095, 245, 570)
      ctx.lineWidth = 3
      ctx.strokeRect(1740, 133, 135, 135)
      ctx.font = '54px monospace'; ctx.fillText('03', 1775, 200)
      break
    }
    case 3: {
      // A loud sports pennant: italic lettering and a contrasting diagonal end.
      ctx.save(); ctx.translate(265, 200)
      ctx.beginPath(); ctx.moveTo(0, -81); ctx.lineTo(67, 0); ctx.lineTo(0, 81)
      ctx.lineWidth = 24; ctx.lineJoin = 'miter'; ctx.stroke(); ctx.restore()
      ctx.font = 'italic 900 158px Arial'
      ctx.fillText(copy.real, 435, 163, 1310)
      ctx.beginPath(); ctx.moveTo(1846, 88); ctx.lineTo(1960, 88)
      ctx.lineTo(1858, 312); ctx.lineTo(1744, 312); ctx.closePath(); ctx.fill()
      break
    }
    case 4: {
      // Outdoor label: an asymmetric topographic motif and dark, stacked type.
      const ink = '#153422'
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 10
      for (let ring = 0; ring < 5; ring++) {
        ctx.beginPath()
        for (let i = 0; i <= 120; i++) {
          const angle = i / 120 * Math.PI * 2
          const ripple = 1 + .10 * Math.sin(angle * 3 + .7) + .05 * Math.cos(angle * 5)
          const x = 665 + Math.cos(angle) * (292 - ring * 49) * ripple
          const y = 200 + Math.sin(angle) * (94 - ring * 16) * ripple
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.closePath(); ctx.stroke()
      }
      ctx.font = '38px monospace'; ctx.fillText(copy.off, 1115, 117, 450)
      ctx.font = '900 150px Arial'; ctx.fillText(copy.grid, 1104, 230, 450)
      ctx.font = '27px monospace'; ctx.fillText(copy.outdoor, 1610, 171, 290)
      ctx.fillText('41° / 02°', 1610, 222)
      break
    }
  }
  ctx.restore()
}
