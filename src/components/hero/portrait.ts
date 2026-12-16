// Coordinates refer to the original 2000 × 1445 photograph and its matching alpha mask.
export function initPortrait(hero: HTMLElement) {
  const canvas = hero.querySelector("canvas")!
  const context = canvas.getContext("2d")
  if (!context) return
  const ctx = context
  const photo = hero.querySelector("img")!
  const mask = new Image()
  mask.src = "/images/home/bg-header-lineas-mask.webp"
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const glyphs = "·:+*2=ER#"
  const cells: { x: number, y: number, ink: number, seed: number }[] = []
  let bounds = { left: 0, top: 0, width: 0, height: 0 }
  let reveal = 0
  let face = { x: 0, y: 0 }
  let pointer: typeof face | undefined
  let light = face
  let radius = 100
  let visible = false
  let timer = 0
  let touchTimer = 0

  function sample() {
    const width = hero.clientWidth
    const height = hero.clientHeight
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio, ratio)
    const scale = Math.max(width / 2000, height / 1445)
    const position = parseFloat(getComputedStyle(photo).objectPosition) / 100
    const left = (width - 2000 * scale) * position
    const top = (height - 1445 * scale) / 2
    bounds = { left, top, width: 2000 * scale, height: 1445 * scale }
    face = { x: left + 1380 * scale, y: top + 762 * scale }
    light = face
    radius = Math.min(190, Math.max(110, width * 0.15))

    // Downsample once per layout change, one alpha sample per character.
    const grid = document.createElement("canvas")
    const step = width < 650 ? 7 : 9
    grid.width = Math.ceil(width / step)
    grid.height = Math.ceil(height / step)
    const sampleCtx = grid.getContext("2d")!
    sampleCtx.imageSmoothingQuality = "high"
    sampleCtx.drawImage(mask, left / step, top / step, 2000 * scale / step, 1445 * scale / step)
    const pixels = sampleCtx.getImageData(0, 0, grid.width, grid.height).data
    cells.length = 0
    for (let i = 0; i < pixels.length / 4; i++) {
      const ink = pixels[i * 4 + 3] / 255
      const seed = Math.random()
      if (ink < 0.025 && seed > 0.12) continue
      const x = (i % grid.width + 0.5) * step
      const y = (Math.floor(i / grid.width) + 0.5) * step
      cells.push({ x, y, ink, seed })
    }
    ctx.font = 'bold ' + (step + 2) + 'px ui-monospace, monospace'
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    refresh()
  }

  function draw() {
    const time = reduced.matches ? 0 : performance.now() / 1000
    const target = pointer ?? face
    const follow = pointer ? 0.32 : 0.16
    light = { x: light.x + (target.x - light.x) * follow, y: light.y + (target.y - light.y) * follow }
    const x = light.x + (pointer ? 0 : Math.sin(time * 0.84) * 24)
    const y = light.y + (pointer ? 0 : Math.cos(time * 1.1) * 15)
    reveal += ((pointer ? 1 : 0) - reveal) * 0.14
    const size = radius * (0.7 + reveal * 0.78 + Math.sin(time * 1.6) * 0.06)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    // Resolve the glyphs into the original full-resolution drawing at the light's core.
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(mask, bounds.left, bounds.top, bounds.width, bounds.height)
    ctx.globalCompositeOperation = "source-in"
    const ink = ctx.createRadialGradient(x, y, 0, x, y, size)
    ink.addColorStop(0, "#fff4d8")
    ink.addColorStop(0.34, "#ffad75")
    ink.addColorStop(0.58, "#ff814a99")
    ink.addColorStop(0.8, "#87caff00")
    ctx.globalAlpha = 0.14 + reveal * 0.86
    ctx.fillStyle = ink
    ctx.fillRect(x - size, y - size, size * 2, size * 2)
    ctx.restore()

    const glow = ctx.createRadialGradient(x, y, 0, x, y, size)
    glow.addColorStop(0, "#ff9c5066")
    glow.addColorStop(0.42, "#ff784027")
    glow.addColorStop(0.72, "#72acff33")
    glow.addColorStop(1, "#78aeff00")
    ctx.fillStyle = glow
    ctx.fillRect(x - size, y - size, size * 2, size * 2)
    for (const cell of cells) {
      const distance = Math.hypot(x - cell.x, y - cell.y) / size
      if (distance >= 1) continue
      const pulse = Math.sin(time * 3 + cell.seed * 30)
      const density = Math.min(1, cell.ink * 3)
      ctx.globalAlpha = (1 - distance ** 2) ** 2 * (0.23 + density * 0.77) * (0.87 + pulse * 0.13)
      // Keep the animated characters concentrated at the edge as the line emerges.
      ctx.globalAlpha *= 1 - reveal * Math.max(0, 0.84 - distance * 1.5)
      ctx.fillStyle = distance > 0.43 ? "#91cdff" : cell.seed < 0.4 ? "#ffab72" : "#fff5da"
      const glyph = Math.floor(cell.seed * 63 + time * (1 + cell.seed * 2)) % glyphs.length
      ctx.fillText(density < 0.1 ? "·" : glyphs[glyph], cell.x, cell.y)
    }
    ctx.globalAlpha = 1
    if (!reduced.matches) timer = window.setTimeout(draw, pointer ? 33 : 80)
  }

  function refresh() {
    clearTimeout(timer)
    if (visible && !document.hidden) draw()
  }

  function track(event: PointerEvent) {
    if (reduced.matches || (event.pointerType === "touch" && event.type === "pointermove")) return
    if ((event.target as Element).closest("button")) return
    const box = hero.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top
    // The head hints at the interaction, but the whole drawing is discoverable.
    if (!pointer && x < bounds.left + bounds.width * 0.3) return
    const entering = !pointer
    pointer = { x, y }
    if (entering) refresh()
    if (event.pointerType === "touch") {
      clearTimeout(touchTimer)
      touchTimer = window.setTimeout(() => { pointer = undefined }, 1400)
    }
  }

  mask.onload = () => {
    new ResizeObserver(sample).observe(hero)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) pointer = undefined
      refresh()
    }).observe(hero)
    hero.addEventListener("pointermove", track)
    hero.addEventListener("pointerdown", track)
    hero.addEventListener("pointerleave", event => {
      if (event.pointerType !== "touch") pointer = undefined
    })
    reduced.addEventListener("change", () => {
      pointer = undefined
      light = face
      reveal = 0
      refresh()
    })
    document.addEventListener("visibilitychange", refresh)
  }
}
