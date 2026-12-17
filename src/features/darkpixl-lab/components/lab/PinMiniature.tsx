import { useId } from 'react'
import { suitcaseMiniatureContour } from './suitcaseMiniatureContour'
import { buffaloMiniatureContour } from './buffaloMiniatureContour'
import type { CollectionPinId } from '../material-lab/pinCollection'

const hexagon = 'M.08,-1.28 Q0,-1.32 -.08,-1.28 L-1.07,-.71 Q-1.14,-.67 -1.14,-.58 L-1.14,.58 Q-1.14,.67 -1.07,.71 L-.08,1.28 Q0,1.32 .08,1.28 L1.07,.71 Q1.14,.67 1.14,.58 L1.14,-.58 Q1.14,-.67 1.07,-.71 Z'
const diamond = 'M.07,-1.27 Q0,-1.36 -.07,-1.27 L-1.05,-.07 Q-1.11,0 -1.05,.07 L-.07,1.27 Q0,1.36 .07,1.27 L1.05,.07 Q1.11,0 1.05,-.07 Z'
const palettes = {
  gold: ['#f7e8b8', '#ac8437', '#efd391'],
  silver: ['#f0f2f1', '#818b91', '#d3d9db'],
  bronze: ['#ecc29a', '#98653f', '#d3a16f'],
  locked: ['#e2e4df', '#a9afa5', '#d0d4cd'],
}

export default function PinMiniature({ design, finish = 'gold' }: { design: CollectionPinId; finish?: 'gold' | 'silver' | 'bronze' }) {
  const id = useId().replace(/:/g, '')
  const locked = design === 'compass' || design === 'summit'
  const palette = palettes[locked ? 'locked' : finish]
  const outline = design === 'summit' ? diamond : hexagon

  return <svg viewBox="-1.65 -1.5 3.3 3" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor={palette[0]} /><stop offset=".5" stopColor={palette[1]} /><stop offset="1" stopColor={palette[2]} />
      </linearGradient>
      {(design === 'buffalo' || design === 'dreams') && <>
        <linearGradient id={`${id}-enamel`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fffdf6" /><stop offset=".55" stopColor="#e9e0cc" /><stop offset="1" stopColor="#c9bea4" /></linearGradient>
        <mask id={`${id}-buffalo`} maskUnits="userSpaceOnUse" x="0" y="0" width="1448" height="1086" style={{ maskType: 'alpha' }}><image href="/experiments/darkpixl/lab/buffalo-reference.svg" width="1448" height="1086" /></mask>
      </>}
      {design === 'darkpixl' && <mask id={`${id}-mark`} maskUnits="userSpaceOnUse" x="-.85" y="-.85" width="1.7" height="1.7" style={{ maskType: 'alpha' }}><image href="/experiments/darkpixl/brand/studies/torus-01.svg" x="-.85" y="-.85" width="1.7" height="1.7" /></mask>}
    </defs>
    {design === 'buffalo' ? <svg x="-1.65" y="-1.3" width="3.3" height="2.6" viewBox="0 0 1448 1086">
      <path d={buffaloMiniatureContour} fill={palette[1]} transform="translate(0 8)" />
      <path d={buffaloMiniatureContour} fill={`url(#${id}-enamel)`} />
      <rect width="1448" height="1086" fill={`url(#${id}-metal)`} mask={`url(#${id}-buffalo)`} />
    </svg> : design === 'dreams' ? <svg x="-1.65" y="-1.3" width="3.3" height="2.6" viewBox="0 0 768 512">
      <path d={suitcaseMiniatureContour} fill={palette[1]} transform="translate(0 5)" />
      <path d={suitcaseMiniatureContour} fill={`url(#${id}-enamel)`} />
      <image href={`/experiments/darkpixl/lab/pin-suitcase-${finish}.svg`} width="768" height="512" />
    </svg> : <>
      {design === 'compass' ? <circle r="1.24" fill={`url(#${id}-metal)`} stroke="#a4aaa0" strokeWidth=".025" /> : <path d={outline} fill={`url(#${id}-metal)`} />}
      {!locked && <path d={outline} transform="scale(.923)" fill="#f0ece3" stroke="#8f753e" strokeWidth=".015" />}
      {design === 'darkpixl' && <rect x="-.85" y="-.85" width="1.7" height="1.7" fill={`url(#${id}-metal)`} mask={`url(#${id}-mark)`} />}
    </>}
  </svg>
}
