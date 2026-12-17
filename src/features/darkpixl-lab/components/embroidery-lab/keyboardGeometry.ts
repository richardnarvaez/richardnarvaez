import * as THREE from 'three'
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js'

import { smoothSurfaceNormals as smoothKeyboardNormals } from '../material-lab/surfaceNormals.mjs'
export { smoothKeyboardNormals }

// Derive the shell and key centers from one shared perimeter margin.
const frame = .21, divider = .145, holeHeight = 1.78
const commandHole = 1.76, returnHole = 3
const shellWidth = commandHole + divider + returnHole + frame * 2
const shellHeight = holeHeight + frame * 2
export const commandX = -(returnHole + divider) / 2
export const returnX = (commandHole + divider) / 2
function roundRect(w: number, h: number, r: number, x = 0) {
  const s = new THREE.Shape(), l = x - w / 2, b = -h / 2
  s.moveTo(l + r, b); s.lineTo(l + w - r, b)
  s.absarc(l + w - r, b + r, r, -Math.PI / 2, 0, false)
  s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(l, b + r); s.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
export function capGeometry(w: number) {
  const base = new THREE.ExtrudeGeometry(roundRect(w, 1.5, .19), { depth: .28, bevelEnabled: true, bevelSize: .085, bevelThickness: .10, bevelSegments: 12, curveSegments: 16, steps: 1 })
  const g = new TessellateModifier(.13, 7).modify(base)
  base.dispose()
  const p = g.attributes.position!, uv = g.attributes.uv!
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Unfold a single sheet from the face over the bevel and down the sides.
    // ExtrudeGeometry's default UVs switch projection at each wall and leave seams.
    const nx = Math.sign(x) * Math.max(0, Math.abs(x) - (w / 2 - .19))
    const ny = Math.sign(y) * Math.max(0, Math.abs(y) - (.75 - .19))
    const length = Math.hypot(nx, ny) || 1
    const drop = z > .379 ? 0 : .38 - z
    uv.setXY(i, x + nx / length * drop, y + ny / length * drop)
    if (p.getZ(i) > .379) p.setZ(i, dish(p.getX(i), p.getY(i), w))
  }
  return smoothKeyboardNormals(g)
}
export function dish(x: number, y: number, w: number) { return .38 - .045 * Math.max(0, 1 - (x / (w / 2)) ** 2) * Math.max(0, 1 - (y / .75) ** 2) }

export function shellGeometry() {
  const shape = roundRect(shellWidth, shellHeight, .23 + frame)
  for (const [x, w] of [[commandX, commandHole], [returnX, returnHole]]) shape.holes.push(roundRect(w!, holeHeight, .23, x))
  const g = new THREE.ExtrudeGeometry(shape, { depth: .24, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 12, curveSegments: 24 })
  return smoothKeyboardNormals(g)
}

export function undersideGeometry() {
  // An inset of the same outline keeps all four corner centers aligned.
  const inset = .03
  const geometry = new THREE.ExtrudeGeometry(roundRect(shellWidth - inset * 2, shellHeight - inset * 2, .23 + frame - inset), {
    depth: .135, bevelEnabled: true, bevelSize: .015, bevelThickness: .015,
    bevelSegments: 8, curveSegments: 24,
  })
  return smoothKeyboardNormals(geometry)
}
