import { useId } from 'react'
import type { FabricInlay } from '../material-lab/MaterialScene'
import { textureUrl } from './textureLibrary'

type Point = [number, number]
type Curve = [Point, Point, Point, Point]
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
function split(curve: Curve, t: number): [Curve, Curve] {
  const a = mix(curve[0], curve[1], t), b = mix(curve[1], curve[2], t), c = mix(curve[2], curve[3], t)
  const d = mix(a, b, t), e = mix(b, c, t), p = mix(d, e, t)
  return [[curve[0], a, d, p], [p, e, c, curve[3]]]
}
function atHeight(curve: Curve, y: number) {
  let low = 0, high = 1
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2
    if (split(curve, middle)[0][3][1] < y) low = middle
    else high = middle
  }
  return split(curve, (low + high) / 2)
}
const reverse = (curve: Curve) => `C${curve[2]} ${curve[1]} ${curve[0]}`
const upper = atHeight([[178, 21.35], [155, 65], [128, 133], [126, 200]], 155)
const lower = atHeight([[126, 200], [125, 263], [140, 325], [156, 374.54]], 253)
// Split the exact SVG centerline, keeping every fill junction under its stroke.
const primary = [
  `M178 21.35A180 180 0 0 1 327.28 72.72C244 98 183 156 131 155L${upper[0][3]}${reverse(upper[0])}Z`,
  `M72.72 72.72A180 180 0 0 0 20 200H126${reverse(upper[1])}L131 155C101 150 80 117 72.72 72.72Z`,
  `M58.16 309.19A180 180 0 0 0 156 374.54${reverse(lower[1])}L130 253C98 258 76 280 58.16 309.19Z`,
  `M380 200A180 180 0 0 1 347.45 303.24C272 336 184 250 130 253L${lower[0][3]}${reverse(lower[0])}Z`,
]

export default function BasketballSvg({ fabrics, onSelect, label }: { fabrics: [FabricInlay, FabricInlay]; onSelect: (group: number) => void; label: string }) {
  const uid = useId().replace(/:/g, '')
  return <svg viewBox="0 0 480 440" width="100%" height="100%" role="group" aria-label={label}>
    <defs>
      <clipPath id={`${uid}-ball`}><circle cx="200" cy="200" r="180" /></clipPath>
      <filter id={`${uid}-ink`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 1 0" /></filter>
      {fabrics.map((fabric, i) => {
        const channels = [1, 3, 5].map(offset => parseInt(fabric.color.slice(offset, offset + 2), 16) / 255)
        const size = 360 * fabric.size / 2.8
        return <g key={i}>
          <filter id={`${uid}-tint-${i}`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={`${channels[0]} 0 0 0 0 0 ${channels[1]} 0 0 0 0 0 ${channels[2]} 0 0 0 0 0 1 0`} /></filter>
          <pattern id={`${uid}-fabric-${i}`} patternUnits="userSpaceOnUse" width={size * 2} height={size * 2}>
            {[undefined, `translate(${size * 2} 0) scale(-1 1)`, `translate(0 ${size * 2}) scale(1 -1)`, `translate(${size * 2} ${size * 2}) scale(-1 -1)`].map((transform, j) => <image key={j} href={textureUrl(fabric.material)} width={size} height={size} transform={transform} filter={fabric.material === 'iridescent' ? undefined : `url(#${uid}-tint-${i})`} />)}
          </pattern>
        </g>
      })}
    </defs>
    <g transform="translate(40 20)">
      <g clipPath={`url(#${uid}-ball)`}>
        <circle cx="200" cy="200" r="180" fill={`url(#${uid}-fabric-1)`} onClick={() => onSelect(1)} style={{ cursor: 'pointer' }} />
        {primary.map((d, i) => <path key={i} d={d} fill={`url(#${uid}-fabric-0)`} onClick={() => onSelect(0)} style={{ cursor: 'pointer' }} />)}
      </g>
      <image href="/experiments/darkpixl/images/lab/embroidery/basketball-outline.svg" width="400" height="400" filter={`url(#${uid}-ink)`} pointerEvents="none" />
    </g>
  </svg>
}
