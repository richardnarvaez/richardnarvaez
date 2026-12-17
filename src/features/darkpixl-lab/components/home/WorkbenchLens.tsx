import { useTranslations, useLocale } from 'use-intl'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import styles from './WorkbenchLens.module.css'

const ZOOM = 1.65
const RIM = 9

// A radial displacement field bends the outer glass. The central aperture
// renders a separate, sharp view of the same content.
function refractionMap() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return ''
  const pixels = context.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + .5 - size / 2) / (size / 2)
      const dy = (y + .5 - size / 2) / (size / 2)
      const radius = Math.hypot(dx, dy)
      const edge = Math.max(0, Math.min(1, (radius - .58) / .42))
      // Pull samples inward through the curved glass, then return to neutral
      // at the rim. The wider, stronger bulge avoids sampling empty edge pixels.
      const bend = -Math.sin(edge * Math.PI) * .48
      const offset = (y * size + x) * 4
      pixels.data[offset] = Math.round(255 * (.5 + (radius ? dx / radius : 0) * bend))
      pixels.data[offset + 1] = Math.round(255 * (.5 + (radius ? dy / radius : 0) * bend))
      pixels.data[offset + 2] = 128
      pixels.data[offset + 3] = 255
    }
  }
  context.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}

export default function WorkbenchLens({ sourceRef, engraving = 'DARKPIXL · 1.65×' }: { sourceRef: RefObject<HTMLDivElement | null>; engraving?: string }) {
  const t = useTranslations('Home')
  const locale = useLocale()

  const lensRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const sharpSceneRef = useRef<HTMLDivElement>(null)
  const position = useRef({ x: 0, y: 0, moved: false })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const frame = useRef(0)
  const [map, setMap] = useState('')
  const filterId = `glass-${useId().replace(/:/g, '')}`
  const engravingId = `${filterId}-engraving`

  const paint = () => {
    const lens = lensRef.current
    const scene = sceneRef.current
    const sharpScene = sharpSceneRef.current
    const source = sourceRef.current
    if (!lens || !scene || !sharpScene || !source) return
    const radius = lens.offsetWidth / 2
    const margin = radius + 12
    // Leave 60% of the object visible at either side (40% may overhang).
    const sideMargin = radius * .2
    position.current.x = Math.max(sideMargin, Math.min(source.offsetWidth - sideMargin, position.current.x))
    position.current.y = Math.max(margin, Math.min(source.offsetHeight - margin, position.current.y))
    const { x, y } = position.current
    lens.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0)`
    scene.style.transform = `translate(${radius - RIM - x * ZOOM}px, ${radius - RIM - y * ZOOM}px) scale(${ZOOM})`
    // The aperture occupies 38% of the lens diameter, matching its CSS inset.
    const apertureRadius = radius * .38
    sharpScene.style.transform = `translate3d(${apertureRadius - x * ZOOM}px, ${apertureRadius - y * ZOOM}px, 0) scale(${ZOOM})`
    lens.style.setProperty('--shine-x', `${30 + x / source.offsetWidth * 16}%`)
    lens.style.setProperty('--shine-y', `${15 + y / source.offsetHeight * 10}%`)
  }

  const schedulePaint = () => {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      paint()
    })
  }

  useEffect(() => {
    const source = sourceRef.current
    const scene = sceneRef.current
    const sharpScene = sharpSceneRef.current
    const lens = lensRef.current
    if (!source || !scene || !sharpScene || !lens) return
    setMap(refractionMap())
    let disposed = false
    const sync = () => {
      if (disposed) return
      // A non-interactive visual copy keeps typography, SVGs and the original
      // logo pixel-for-pixel aligned without maintaining a second layout.
      const copy = source.cloneNode(true) as HTMLElement
      copy.removeAttribute('id')
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
      copy.querySelectorAll('[aria-labelledby]').forEach(node => node.removeAttribute('aria-labelledby'))
      copy.querySelectorAll('img').forEach(node => { node.loading = 'eager' })
      copy.setAttribute('inert', '')
      copy.setAttribute('aria-hidden', 'true')
      sharpScene.replaceChildren(copy.cloneNode(true))
      sharpScene.style.width = `${source.offsetWidth}px`
      scene.replaceChildren(copy)
      scene.style.width = `${source.offsetWidth}px`
      if (!position.current.moved) {
        const start = source.querySelector<HTMLElement>('[data-lens-start]')
        const bounds = source.getBoundingClientRect()
        const target = start?.getBoundingClientRect()
        // Begin over the lower-right area of the title, following its layout
        // until the visitor moves the lens themselves.
        position.current = {
          x: target ? target.left - bounds.left + target.width * .78 : bounds.width * .66,
          y: target ? target.top - bounds.top + target.height * .5 : bounds.height * .4,
          moved: false,
        }
      }
      paint()
      lens.dataset.ready = 'true'
    }
    const observer = new ResizeObserver(sync)
    observer.observe(source)
    observer.observe(lens)
    sync()
    document.fonts.ready.then(sync)
    return () => {
      disposed = true
      observer.disconnect()
      cancelAnimationFrame(frame.current)
      frame.current = 0
      scene.replaceChildren()
      sharpScene.replaceChildren()
    }
    // Rebuild the magnified copy after language changes as well as resizing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceRef, locale])

  const release = () => {
    drag.current = null
    if (lensRef.current) delete lensRef.current.dataset.dragging
  }

  return <div ref={lensRef} className={styles.lens} role="button" tabIndex={0}
    aria-label={t('magnifying-glass-1-65-times-drag-to-explore-or-use-the-arrow-keys-to-move')}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return
      const bounds = sourceRef.current?.getBoundingClientRect()
      if (!bounds) return
      event.preventDefault()
      position.current.moved = true
      event.currentTarget.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.dataset.dragging = 'true'
      drag.current = { id: event.pointerId, x: event.clientX - bounds.left - position.current.x, y: event.clientY - bounds.top - position.current.y }
    }}
    onPointerMove={event => {
      const active = drag.current
      const bounds = sourceRef.current?.getBoundingClientRect()
      if (!active || active.id !== event.pointerId || !bounds) return
      position.current.x = event.clientX - bounds.left - active.x
      position.current.y = event.clientY - bounds.top - active.y
      schedulePaint()
    }}
    onPointerUp={event => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
      release()
    }}
    onPointerCancel={release} onLostPointerCapture={release}
    onKeyDown={event => {
      const step = event.shiftKey ? 40 : 12
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
      event.preventDefault()
      position.current.moved = true
      position.current.x += event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
      position.current.y += event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
      paint()
    }}>
    <svg className={styles.filterDefs} aria-hidden="true">
      <defs><filter id={filterId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {map && <><feImage href={map} width="100%" height="100%" preserveAspectRatio="none" result="refraction" />
          <feDisplacementMap in="SourceGraphic" in2="refraction" scale="44" xChannelSelector="R" yChannelSelector="G" /></>}
      </filter></defs>
    </svg>
    <div className={styles.glass} aria-hidden="true">
      <div className={styles.optics}>
        <div className={styles.refraction} style={map ? { filter: `url(#${filterId})` } : undefined}>
          <div className={styles.scene} ref={sceneRef} />
        </div>
      </div>
    </div>
    <div className={styles.aperture} aria-hidden="true">
      <div className={styles.scene} ref={sharpSceneRef} />
    </div>
    <div className={styles.glare} aria-hidden="true" />
    <div className={styles.housing} aria-hidden="true" />
    <svg className={styles.engraving} viewBox="0 0 222 222" aria-hidden="true">
      <defs><path id={engravingId} d="M51 111 A60 60 0 0 0 171 111" /></defs>
      <text><textPath href={`#${engravingId}`} startOffset="50%" textAnchor="middle">{engraving}</textPath></text>
    </svg>
  </div>
}
