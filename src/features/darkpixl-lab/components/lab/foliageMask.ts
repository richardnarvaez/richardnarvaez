// Paint each branch separately so it can sway around its own origin.
export function foliageMask() {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 900
  const ctx = canvas.getContext('2d')!
  let seed = 752
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  function leaf(x: number, y: number, direction: number) {
    const length = 64 + random() * 116
    const width = length * (.19 + random() * .21)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(direction)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(length * .3, -width, length * .7, -width * .72, length, 0)
    ctx.bezierCurveTo(length * .6, width * .32, length * .43, width, 0, 0)
    ctx.fill()
    ctx.restore()
  }

  function branch(x: number, y: number, direction: number, length: number, depth: number) {
    const steps = 5
    for (let i = 0; i < steps; i++) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      direction += (random() - .5) * .28
      x += Math.cos(direction) * length / steps
      y += Math.sin(direction) * length / steps
      ctx.lineTo(x, y)
      ctx.lineWidth = (depth * depth * 6 + 4) * (1 - i * .14)
      ctx.stroke()
      const side = i % 2 ? 1 : -1
      if (depth && i % 2 === 0) {
        branch(x, y, direction + (i === 2 ? .85 : -.66) + random() * .35, length * .5, depth - 1)
      }
      if (depth < 2) leaf(x, y, direction + side * (.48 + random() * 1.1))
    }
    leaf(x, y, direction)
  }

  ctx.fillStyle = ctx.strokeStyle = '#001e32'
  ctx.lineCap = 'round'
  const branches = [
    [1260, -20, 2.44, 645, 2],
    [-40, 930, -.98, 564, 2],
    [-60, -40, .48, 344, 1],
    [1280, 860, -2.97, 373, 1],
  ]
  return branches.map(([x, y, direction, length, depth]) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    branch(x, y, direction, length, depth)
    return canvas.toDataURL()
  })
}
