import * as THREE from 'three'
import { circle } from './embroideryGeometry'

/** Panel contours and the sewn channels share the same curves. */
export function basketballPattern({ verticalX = -.5, panelInset = .98 } = {}) {
  const r = 1.29, vx = verticalX, topA = Math.acos(vx / r), bottomA = Math.PI * 2 - topA
  const at = (a: number) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)
  const ul = at(2.55), ur = at(.9), ll = at(3.75), lr = at(5.57)
  const topJoin = new THREE.Vector2(vx, .43), lowJoin = new THREE.Vector2(vx, -.35)
  const upperLeft = new THREE.CubicBezierCurve(ul, new THREE.Vector2(-.88, .51), new THREE.Vector2(-.67, .38), topJoin)
  const upperRight = new THREE.CubicBezierCurve(topJoin, new THREE.Vector2(-.02, .4), new THREE.Vector2(.39, .99), ur)
  const lowerLeft = new THREE.CubicBezierCurve(ll, new THREE.Vector2(-.88, -.49), new THREE.Vector2(-.68, -.29), lowJoin)
  const lowerRight = new THREE.CubicBezierCurve(lowJoin, new THREE.Vector2(-.12, -.34), new THREE.Vector2(.42, -.99), lr)
  const panels: { shape: THREE.Shape; ivory: boolean; angle: number }[] = []
  function curve(s: THREE.Shape, c: THREE.CubicBezierCurve, reverse = false) {
    const c1 = reverse ? c.v2 : c.v1, c2 = reverse ? c.v1 : c.v2, end = reverse ? c.v0 : c.v3
    s.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, end.x, end.y)
  }
  function panel(arcStart: number, arcEnd: number, ivory: boolean, angle: number, close: (s: THREE.Shape) => void) {
    const s = new THREE.Shape(), start = at(arcStart)
    s.moveTo(start.x, start.y); s.absarc(0, 0, r, arcStart, arcEnd, false)
    close(s); s.closePath()
    const points = s.getPoints(80)
    const center = points.reduce((c, p) => c.add(p), new THREE.Vector2()).multiplyScalar(1 / points.length)
    // Individual cloth panels leave a narrow gap under the embroidery channels.
    const shape = new THREE.Shape(points.map(p => p.clone().sub(center).multiplyScalar(panelInset).add(center)))
    panels.push({ shape, ivory, angle })
  }
  panel(topA, 2.55, true, -.8, s => curve(s, upperLeft))
  panel(2.55, Math.PI, false, -.85, s => { s.lineTo(vx, 0); s.lineTo(vx, .43); curve(s, upperLeft, true) })
  panel(.9, topA, false, -.68, s => { s.lineTo(vx, .43); curve(s, upperRight) })
  panel(0, .9, true, -.68, s => { curve(s, upperRight, true); s.lineTo(vx, 0) })
  panel(Math.PI, 3.75, true, -.62, s => { curve(s, lowerLeft); s.lineTo(vx, 0) })
  panel(3.75, bottomA, false, -.76, s => { s.lineTo(vx, -.35); curve(s, lowerLeft, true) })
  panel(bottomA, 5.57, true, -.78, s => curve(s, lowerRight, true))
  panel(5.57, Math.PI * 2, false, -.68, s => { s.lineTo(vx, 0); s.lineTo(vx, -.35); curve(s, lowerRight) })
  return {
    backing: circle(1.4), panels,
    seams: [new THREE.LineCurve(new THREE.Vector2(-r, 0), new THREE.Vector2(r, 0)), new THREE.LineCurve(new THREE.Vector2(vx, at(bottomA).y), new THREE.Vector2(vx, at(topA).y)), upperLeft, upperRight, lowerLeft, lowerRight],
  }
}
