import { useId } from 'react'
import styles from './PaperBlueprint.module.css'

// Fixed, uneven intervals give the tear a natural edge without hydration randomness.
const tornEdge = (() => {
  const intervals = [4, 7, 3, 9, 5, 2, 6, 11, 4, 3, 8]
  const points: string[] = []
  for (let y = 22, i = 0; y < 670; y += intervals[i++ % intervals.length]!) {
    let x = 548 - (y - 22) * .225 + Math.sin(i * 2.31) * 3.4 + Math.sin(i * .71) * 5.5
    if (y > 274 && y < 305) x -= Math.max(0, 18 - Math.abs(y - 289) * .8)
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return `M${points.join('L')}L399 670`
})()

const rollOutline = 'M13 26C13 9 103 9 103 26L103 668C103 687 13 687 13 668Z'

export default function PaperBlueprint({ className, label, edition = 'darkpixl / 404', animated = false }: {
  className?: string
  label: string
  edition?: string
  animated?: boolean
}) {
  const id = useId()
  return <svg className={`${animated ? styles.animated : ''} ${className ?? ''}`} aria-hidden="true" viewBox="0 0 600 700" fill="none">
  <defs>
    <path id={`${id}-paper`} d={`M32 22${tornEdge.replace(/^M/, 'L')}H32Z`} />
    <path id={`${id}-tear`} d={tornEdge} />
    <path id={`${id}-roll-body`} d={rollOutline} />
    <clipPath id={`${id}-paper-clip`}><use href={`#${id}-paper`} /></clipPath>
    <clipPath id={`${id}-roll-clip`}><use href={`#${id}-roll-body`} /></clipPath>
    <clipPath id={`${id}-core-clip`}><ellipse cx="58" cy="26" rx="38" ry="9" /></clipPath>
    <pattern id={`${id}-grid`} width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" stroke="white" strokeOpacity=".1" /></pattern>
    <linearGradient id={`${id}-crease`} x1="32" y1="22" x2="520" y2="670" gradientUnits="userSpaceOnUse">
      <stop stopColor="white" stopOpacity="0" /><stop offset=".47" stopColor="white" stopOpacity="0" />
      <stop offset=".49" stopColor="white" stopOpacity=".1" /><stop offset=".5" stopColor="#091f63" stopOpacity=".14" />
      <stop offset=".53" stopColor="white" stopOpacity="0" /><stop offset="1" stopColor="white" stopOpacity="0" />
    </linearGradient>
    <linearGradient id={`${id}-roll`} x1="13" y1="0" x2="103" y2="0" gradientUnits="userSpaceOnUse">
      <stop stopColor="#0b286f" /><stop offset=".17" stopColor="#1746c5" />
      <stop offset=".42" stopColor="#537cde" /><stop offset=".53" stopColor="#6d8ee0" />
      <stop offset=".68" stopColor="#3764cc" /><stop offset=".88" stopColor="#123aa5" /><stop offset="1" stopColor="#0d2b7b" />
    </linearGradient>
    <linearGradient id={`${id}-roll-shadow`} x1="78" y1="0" x2="144" y2="0" gradientUnits="userSpaceOnUse">
      <stop stopColor="#071c56" stopOpacity=".48" /><stop offset="1" stopColor="#071c56" stopOpacity="0" />
    </linearGradient>
    <radialGradient id={`${id}-roll-core`} cx=".48" cy=".42" r=".6">
      <stop stopColor="#222e47" /><stop offset=".65" stopColor="#52627b" /><stop offset="1" stopColor="#aab5c8" />
    </radialGradient>
    <filter id={`${id}-soft-shadow`} x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id={`${id}-white`}><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0" /></filter>
  </defs>
  <g clipPath={`url(#${id}-paper-clip)`}>
    <use href={`#${id}-paper`} fill="#1746c5" />
    <path d="M0 0H600V700H0Z" fill={`url(#${id}-grid)`} />
    <g fill="#d2ddfa" fontSize="11" letterSpacing="1">
      <text x="116" y="64">{edition}</text>
      <text x="490" y="64">○ / ∅</text>
    </g>
    <g stroke="white" strokeWidth=".8" opacity=".28">
      <path d="M60 328H552M300 90V574M88 116L512 540M88 540L512 116M88 116H512V540H88ZM88 87V103M512 87V103M88 95H512M60 116H76M60 540H76M68 116V540" />
      <circle cx="300" cy="328" r="207" /><circle cx="300" cy="328" r="122" />
      <path d="M288 328H312M300 316V340M60 603H530" />
    </g>
    <image href="/experiments/darkpixl/brand/studies/torus-20.svg" x="48" y="76" width="504" height="504" filter={`url(#${id}-white)`} opacity=".92" />
    <path d="M0 0H600V700H0Z" fill={`url(#${id}-crease)`} />
    <path d="M35 354L487 314M292 23L309 670" stroke="white" strokeOpacity=".07" />
    <path className={styles.rollShadow} d="M82 28C108 156 95 499 110 663L146 667C125 430 146 161 118 22Z" fill={`url(#${id}-roll-shadow)`} filter={`url(#${id}-soft-shadow)`} />
    <text x="116" y="634" fill="#d2ddfa" fontSize="9" letterSpacing=".7">{label}</text>
  </g>
  {/* The exposed paper fibres vary in width along the irregular tear. */}
  <use href={`#${id}-tear`} stroke="#edf0e8" strokeWidth="1.6" strokeLinejoin="round" />
  <use href={`#${id}-tear`} stroke="#fff" strokeWidth="3" strokeDasharray="1 9 2 17 .5 13" strokeOpacity=".6" />
  <path d="M490 282L483 304 469 299Z" fill="#cad4e8" />
  <path d="M490 282L469 299" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" />
  {/* A shaded cylinder overlaps the drawing, with the paper thickness visible at each end. */}
  <g className={styles.roll}>
  <use href={`#${id}-roll-body`} fill={`url(#${id}-roll)`} />
  <path d="M15 29C19 200 16 464 15 665" stroke="#b8cff9" strokeWidth="1" strokeOpacity=".65" />
  <path d="M100 28C97 195 102 493 100 665" stroke="#071f63" strokeWidth="1.5" strokeOpacity=".5" />
  <g stroke="#d8e5ff" strokeOpacity=".16" strokeWidth=".8">
    {[70, 118, 166, 214, 262, 310, 358, 406, 454, 502, 550, 598, 646].map(y => <path key={y} d={`M16 ${y}Q58 ${y + 13} 100 ${y}`} />)}
    <g clipPath={`url(#${id}-roll-clip)`}>
      <path className={styles.rollInk} d="M33 30V669M56 31V674M77 30V671" />
    </g>
  </g>
  <ellipse cx="58" cy="26" rx="45" ry="13" fill="#d6ddec" />
  <ellipse cx="58" cy="26" rx="38" ry="9" fill={`url(#${id}-roll-core)`} />
  <g clipPath={`url(#${id}-core-clip)`}>
    <path className={styles.spiral} d="M25 25C38 16 86 17 92 26C94 33 44 35 34 28C32 23 68 21 78 26" stroke="#edf0e8" strokeWidth="1.5" strokeLinecap="round" />
  </g>
  <path d="M14 668C16 686 100 686 102 668" stroke="#d9e0ee" strokeWidth="2" />
  </g>

</svg>
}
