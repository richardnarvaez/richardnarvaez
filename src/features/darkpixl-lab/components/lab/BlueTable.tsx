import { memo, useRef, useState, type CSSProperties } from 'react'
import WorkbenchLens from '../home/WorkbenchLens'
import styles from './BlueTable.module.css'
import { foliageMask } from './foliageMask'

const colors = { Blue: '#1452b0', Teal: '#329f82', Orange: '#e9651b' }
const unit = 22
const margin = 44

function markings(count: number, span: number) {
  let fine = '', bold = '', ticks = ''
  for (let i = 0; i <= count * 4; i++) {
    const x = i * unit / 4
    const length = i % 20 === 0 ? 17 : i % 4 === 0 ? 12 : i % 2 === 0 ? 8 : 5
    ticks += `M${x} -40v${length}M${x} ${span + 40}v-${length}`
    if (i % 20 === 0) bold += `M${x} -5V${span + 5}`
    else if (i % 4 === 0) fine += `M${x} 0V${span}`
  }
  return <g fill="none" stroke="currentColor">
    <path d={fine} strokeWidth=".65" opacity=".52" />
    <path d={bold} strokeWidth="1.15" />
    <path d={ticks} strokeWidth=".9" />
  </g>
}

function scaleLabels(count: number, span: number, vertical = false) {
  return Array.from({length: count / 5 + 1}, (_, index) => {
    const value = index * 5
    const offset = (vertical ? count - value : value) * unit
    return [-14, span + 14].map(side =>
      <text key={value + '/' + side} x={vertical ? side : offset} y={vertical ? offset : side}>{value}</text>
    )
  })
}

const Grid = memo(function Grid({ columns, rows, className }: { columns: number; rows: number; className: string }) {
  const w = columns * unit
  const h = rows * unit
  const radius = Math.min(w, h) * .74
  return <svg className={className} viewBox={`-44 -44 ${w + 2 * margin} ${h + 2 * margin}`} aria-hidden="true">
    <rect x="-40" y="-40" width={w + 80} height={h + 80} fill="none" stroke="currentColor" />
    {markings(columns, h)}
    <g transform="matrix(0 1 1 0 0 0)">{markings(rows, w)}</g>
    <g fill="currentColor" textAnchor="middle" dominantBaseline="central" fontSize="12">
      {scaleLabels(columns, h)}
      {scaleLabels(rows, w, true)}
      <path d={`M0 ${h - radius}a${radius} ${radius} 0 0 1 ${radius} ${radius}`} fill="none" stroke="currentColor" opacity=".58" />
      {[15, 30, 45, 60, 75].map(angle => {
        const radians = angle * Math.PI / 180
        const reach = Math.min(w / Math.cos(radians), h / Math.sin(radians))
        return <g key={angle} transform={`translate(0 ${h}) rotate(-${angle})`}>
          <path d={`M0 0H${reach}`} stroke="currentColor" strokeDasharray="5 4" opacity=".7" />
          <text x={radius - 22} y="-9" fontSize="11">{angle}°</text>
        </g>
      })}
    </g>
  </svg>
})

const shadowOpacity = { Low: 0.35, High: 0.56 } as const

export default function BlueTable() {
  const source = useRef<HTMLDivElement>(null)
  const [color, setColor] = useState<keyof typeof colors>('Blue')
  const [shadow, setShadow] = useState(true)
  const [intensity, setIntensity] = useState<keyof typeof shadowOpacity>('High')
  const [lens, setLens] = useState(true)
  const [branches] = useState(foliageMask)

  // The lens copies the grid. Inherited values keep both optical layers in sync.
  const paint = {
    '--mat-color': colors[color],
    '--shade': shadow ? shadowOpacity[intensity] : 0,
  } as CSSProperties

  return <div className={styles.panel} style={paint}>
    <div className={styles.controls}>
      <div className={styles.swatches} role="group" aria-label="Mat color">
        {(Object.keys(colors) as (keyof typeof colors)[]).map(name =>
          <button key={name} type="button" title={name} aria-label={name} aria-pressed={name === color}
            onClick={() => setColor(name)} style={{ backgroundColor: colors[name] }} />
        )}
      </div>
      <div className={styles.shadowControls}>
        <label><input type="checkbox" role="switch" checked={shadow} onChange={e => setShadow(e.target.checked)} />Leaf shadows</label>
        <div className={styles.intensity} role="group" aria-label="Shadow intensity">
          {(Object.keys(shadowOpacity) as (keyof typeof shadowOpacity)[]).map(level => (
            <button key={level} type="button" aria-pressed={intensity === level}
              disabled={!shadow} onClick={() => setIntensity(level)}>{level}</button>
          ))}
        </div>
      </div>
      <label><input type="checkbox" role="switch" checked={lens} onChange={e => setLens(e.target.checked)} />Magnifier</label>
    </div>
    <div className={styles.frame} data-breeze={shadow}>
      <div className={styles.mat} ref={source}>
        <Grid className={styles.landscape} columns={40} rows={25} />
        <Grid className={styles.portrait} columns={20} rows={35} />
        <div className={styles.canopy} aria-hidden="true">
          {branches.map((branch, index) => (
            <span key={index} style={{ backgroundImage: `url("${branch}")` }} />
          ))}
        </div>
      </div>
      {lens && <WorkbenchLens sourceRef={source} engraving="richard.vinueza · 1.65×" />}
    </div>
  </div>
}
