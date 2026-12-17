import { useEffect, useId, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { textureUrl, type TextureId } from './textureLibrary'
import styles from './TextilePresentations.module.css'

export type Presentation = 'sticker' | 'text'
type Motion = { x: number; y: number; press: number; lift: number }
const rest: Motion = { x: 0, y: 0, press: 0, lift: 0 }
function useTouchMotion() {
  const [motion, setMotion] = useState(rest)
  const current = useRef({ ...rest }), target = useRef({ ...rest })
  const frame = useRef(0), reduced = useRef(false), velocity = useRef({ ...rest }), previousTime = useRef(0)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { reduced.current = query.matches }
    update(); query.addEventListener('change', update)
    return () => { query.removeEventListener('change', update); cancelAnimationFrame(frame.current) }
  }, [])
  function move(next: Motion) {
    target.current = next
    if (reduced.current) { current.current = next; setMotion(next); return }
    if (frame.current) return
    previousTime.current = 0
    const tick = (time: number) => {
      const dt = previousTime.current ? Math.min((time - previousTime.current) / 1000, .032) : 1 / 60
      previousTime.current = time
      let distance = 0
      const result = { ...current.current }
      for (const key of ['x', 'y', 'press', 'lift'] as const) {
        velocity.current[key] += ((target.current[key] - result[key]) * 200 - velocity.current[key] * 26) * dt
        result[key] += velocity.current[key] * dt
        distance += Math.abs(target.current[key] - result[key]) + Math.abs(velocity.current[key]) * .02
      }
      current.current = result; setMotion(result)
      if (distance > .002) frame.current = requestAnimationFrame(tick)
      else { current.current = { ...target.current }; velocity.current = { ...rest }; setMotion(current.current); frame.current = 0 }
    }
    frame.current = requestAnimationFrame(tick)
  }
  return { motion, move }
}
function colorMatrix(color: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
  return `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`
}
export default function TextilePresentations({ presentation, material, tint, neutral, background, instruction, text, size }: { presentation: Presentation; material: TextureId; tint: string; neutral: boolean; background: string; instruction: string; text: string; size: number }) {
  const uid = useId().replace(/:/g, '')
  const { motion: m, move } = useTouchMotion()
  const held = useRef(false)
  const [active, setActive] = useState(false)
  const [peeled, setPeeled] = useState(false)
  const drag = useRef<{ x: number; y: number; lift: number; distance: number; corner: boolean } | null>(null)
  const skipClick = useRef(false)
  const settled: Motion = peeled ? { x: 0, y: 0, press: 0, lift: .82 } : rest
  function togglePeel() {
    if (skipClick.current) { skipClick.current = false; return }
    if (presentation !== 'sticker') return
    const next = !peeled; setPeeled(next)
    move(next ? { ...rest, lift: .82 } : rest)
  }
  function location(e: PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.querySelector('svg')!.getBoundingClientRect()
    const scale = Math.min(rect.width / 400, rect.height / 340)
    return { x: (e.clientX - rect.left - (rect.width - 400 * scale) / 2) / scale, y: (e.clientY - rect.top - (rect.height - 340 * scale) / 2) / scale }
  }
  function pointer(e: PointerEvent<HTMLButtonElement>) {
    const p = location(e), start = drag.current
    if (start && held.current) {
      start.distance = Math.max(start.distance, Math.hypot(p.x - start.x, p.y - start.y))
      if (presentation === 'sticker' && start.corner) {
        // Pulling toward the center lifts the corner; pulling outward closes it.
        const lift = Math.max(0, Math.min(1, start.lift + ((start.x - p.x) + (start.y - p.y)) / 160))
        move({ ...rest, press: 1, lift })
      } else if (presentation === 'text') move({ ...rest, press: 1 })
      return
    }
    const nearCorner = p.x > 270 && p.x < 330 && p.y > 240 && p.y < 305
    move(presentation === 'sticker' ? { ...rest, lift: peeled ? .82 : nearCorner ? .065 : 0 } : rest)
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    const p = location(e)
    skipClick.current = false
    held.current = true; setActive(true)
    drag.current = { ...p, lift: peeled ? .82 : 0, distance: 0, corner: p.x > 230 && p.y > 200 }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (presentation === 'text') move({ ...rest, press: 1 })
  }
  function release(e: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const start = drag.current, p = location(e)
    const moved = !!start && start.distance > 5
    if (moved) skipClick.current = true
    held.current = false; setActive(false); drag.current = null
    if (presentation === 'sticker' && moved && start?.corner && !cancelled) {
      const lift = Math.max(0, Math.min(1, start.lift + ((start.x - p.x) + (start.y - p.y)) / 160))
      const open = lift > .38; setPeeled(open)
      move(open ? { ...rest, lift: .82 } : rest)
    } else move(settled)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); skipClick.current = false; if (e.repeat) return; setActive(true); if (presentation === 'text') move({ ...rest, press: 1 }) }
    if (e.key === 'Escape') { held.current = false; drag.current = null; setActive(false); setPeeled(false); move(rest) }
  }
  const textureScale = Math.max(320, size / 2.8 * 480)
  const fill = `url(#${uid}-fabric)`
  const cut = 1 + Math.max(0, Math.min(1, m.lift)) * 110
  const sticker = `M120 55 H280 Q315 55 315 90 V${285 - cut} L${315 - cut} 285 H120 Q85 285 85 250 V90 Q85 55 120 55 Z`
  const ax = 315 - cut, ay = 285, bx = 315, by = 285 - cut
  const fold = `M${ax} ${ay} Q${ax - cut * .08} ${by + cut * .13} ${ax} ${by} Q${ax + cut * .13} ${by - cut * .08} ${bx} ${by} Q${315 - cut * .46} ${285 - cut * .46} ${ax} ${ay} Z`
  return <div className={styles.surface} style={{ background }}>
    <button className={styles.touch} aria-label={instruction} aria-pressed={active || peeled} onClick={togglePeel} onPointerMove={pointer} onPointerDown={down} onPointerUp={e => release(e)} onPointerCancel={e => release(e, true)} onLostPointerCapture={() => { if (held.current) { held.current = false; drag.current = null; setActive(false); move(settled) } }} onPointerLeave={() => { if (!held.current) move(settled) }} onKeyDown={key} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { setActive(false); if (presentation === 'sticker') togglePeel(); else move(rest) } }} onBlur={() => { held.current = false; drag.current = null; setActive(false); move(settled) }}>
      <svg viewBox="0 0 400 340" className={styles.art} aria-hidden="true">
        <defs>
          <filter id={`${uid}-tint`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={colorMatrix(neutral ? '#ffffff' : tint)} /></filter>
          <pattern id={`${uid}-fabric`} patternUnits="userSpaceOnUse" width={textureScale} height={textureScale} x="0" y="0"><image href={textureUrl(material)} width={textureScale} height={textureScale} preserveAspectRatio="xMidYMid slice" filter={material === 'iridescent' ? undefined : `url(#${uid}-tint)`} /></pattern>
          <pattern id={`${uid}-ivory`} patternUnits="userSpaceOnUse" width="280" height="280"><image href={textureUrl('ivory-satin')} width="280" height="280" /></pattern>
          <linearGradient id={`${uid}-light`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".34" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#202620" stopOpacity=".23" /></linearGradient>
          <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f8f0df" /><stop offset=".6" stopColor="#dfd2b7" /><stop offset="1" stopColor="#fffaf0" /></linearGradient>
          <filter id={`${uid}-shadow`} x="-35%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="5" stdDeviation="3" floodColor="#30372b" floodOpacity=".22" /></filter>
          <filter id={`${uid}-fold-shadow`} x="-45%" y="-45%" width="190%" height="190%"><feDropShadow dx={-m.lift * 3} dy={m.lift * 5} stdDeviation={1 + m.lift * 3} floodColor="#252b22" floodOpacity=".32" /></filter>
          <mask id={`${uid}-text`}><text x="200" y="205" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize={text.length > 5 ? 58 : 77} textLength="286" lengthAdjust="spacingAndGlyphs" fill="white" stroke="white" strokeWidth="2">{text || 'TOUCH'}</text></mask>
        </defs>
        <g>
          {presentation === 'sticker' && <g filter={`url(#${uid}-shadow)`}>
            <path d={sticker} fill={fill} stroke="#343830" strokeWidth="10" strokeLinejoin="round" />
            <path d={sticker} fill={`url(#${uid}-light)`} />
            <path d={sticker} fill="none" stroke="#f2e8d1" strokeWidth="1.4" strokeDasharray="2 3.3" />
            <path d="M200 112 L214 148 L252 150 L222 174 L232 211 L200 190 L168 211 L178 174 L148 150 L186 148 Z" fill={`url(#${uid}-ivory)`} stroke="#36372f" strokeWidth="4" strokeLinejoin="round" />
            {cut > 3 && <g filter={`url(#${uid}-fold-shadow)`}><path d={fold} fill={`url(#${uid}-ivory)`} /><path d={fold} fill={`url(#${uid}-back)`} opacity=".6" stroke="#c8baa0" strokeWidth=".7" /><path d={`M${ax} ${ay} Q${315 - cut * .46} ${285 - cut * .46} ${bx} ${by}`} fill="none" stroke="#7e725d" strokeOpacity=".4" strokeWidth="1" /></g>}
          </g>}
          {presentation === 'text' && <g filter={`url(#${uid}-shadow)`} transform={`translate(200 170) scale(${1 - m.press * .018} ${1 - m.press * .06}) translate(-200 -170)`}>
            <text x="200" y="205" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize={text.length > 5 ? 58 : 77} textLength="286" lengthAdjust="spacingAndGlyphs" fill="#33372e" stroke="#33372e" strokeWidth="11" strokeLinejoin="round">{text || 'TOUCH'}</text>
            <rect x="50" y="110" width="300" height="112" fill={fill} mask={`url(#${uid}-text)`} />
            <text x="200" y="205" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize={text.length > 5 ? 58 : 77} textLength="286" lengthAdjust="spacingAndGlyphs" fill="none" stroke="#eee4ce" strokeWidth=".8" strokeDasharray="1.2 2.5">{text || 'TOUCH'}</text>
          </g>}
        </g>
      </svg>
    </button>
    <span className={styles.hint}>{instruction}</span>
  </div>
}
