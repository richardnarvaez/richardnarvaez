import * as THREE from 'three'

/** A stamped, curling coat: shared pigment and height keep every groove aligned. */
export function createPinFurTextures() {
  const size = 768
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#777777'
  ctx.fillRect(0, 0, size, size)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  let seed = 1948
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }

  // Rows overlap like small locks of wool. Each lock bends independently, with
  // a broader direction field so the relief reads as fur rather than scratches.
  for (let row = -1; row < 48; row++) {
    for (let column = -1; column < 48; column++) {
      const x = column * 17 + random() * 13
      const y = row * 17 + random() * 13
      const length = 14 + random() * 16
      const lean = 4 * Math.sin(x / 70) + 5 * Math.sin(y / 95) + (random() - .5) * 9
      const bend = 4 + random() * 6
      const stroke = (offset: number, width: number, color: string) => {
        ctx.beginPath()
        ctx.moveTo(x + offset, y)
        ctx.bezierCurveTo(x + bend + offset, y + length * .23, x + lean - bend + offset, y + length * .65, x + lean + offset, y + length)
        ctx.lineWidth = width
        ctx.strokeStyle = color
        ctx.stroke()
      }
      stroke(0, 6, '#565656')
      stroke(1.6, 4.8, '#acacac')
      stroke(2.2, 2.5, '#cccccc')
      stroke(-.6, 1.4, '#626262')
    }
  }

  const reliefPixels = ctx.getImageData(0, 0, size, size)
  const pigmentCanvas = document.createElement('canvas')
  pigmentCanvas.width = pigmentCanvas.height = size
  const pigmentContext = pigmentCanvas.getContext('2d')!
  const pigmentPixels = pigmentContext.createImageData(size, size)
  for (let i = 0; i < reliefPixels.data.length; i += 4) {
    const height = reliefPixels.data[i]!
    // The recesses hold slightly darker enamel; illumination still comes from
    // the physical material and moves independently as the pin is rotated.
    const pigment = Math.round(171 + height * .36 + random() * 5)
    pigmentPixels.data[i] = pigmentPixels.data[i + 1] = pigmentPixels.data[i + 2] = pigment
    pigmentPixels.data[i + 3] = 255
  }
  pigmentContext.putImageData(pigmentPixels, 0, 0)

  const relief = new THREE.CanvasTexture(canvas)
  const color = new THREE.CanvasTexture(pigmentCanvas)
  color.colorSpace = THREE.SRGBColorSpace
  for (const texture of [relief, color]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(.52, .52)
    texture.anisotropy = 8
  }
  return { relief, color }
}
