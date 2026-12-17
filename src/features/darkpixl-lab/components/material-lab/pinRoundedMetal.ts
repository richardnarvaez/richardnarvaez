import * as THREE from 'three'
import { smoothSurfaceNormals } from './surfaceNormals.mjs'
import { metalDomeField } from './pinMetalDome.mjs'
import { subdivideDome } from './pinDomeMesh.mjs'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Keep analytic circular SVG contours round when converted into mesh edges. */
export function pinCurveSegments(shape: THREE.Shape, fallback: number) {
  const paths = [shape, ...shape.holes]
  return paths.some(path => path.curves.some(curve => curve instanceof THREE.EllipseCurve)) ? 128 : fallback
}

/** Tubular linework with 40% less projection above the enamel contact plane. */
export function createRoundedMetalGeometry(shape: THREE.Shape, depth = .054) {
  const samples = pinCurveSegments(shape, 32)
  const contact = depth >= .03 ? .038 : 0
  const peak = contact + (depth + .018 - contact) * .6
  const collar = Math.max(.002, contact)
  // This tiny buried collar needs only three bevel steps; the visible crown
  // carries the detailed curvature instead of stacking hidden extrusion rings.
  const base = new THREE.ExtrudeGeometry(shape, {
    depth: collar - .001, steps: 1, curveSegments: samples,
    bevelEnabled: true, bevelSegments: 3, bevelSize: .0015, bevelThickness: .001,
  })
  const p = base.attributes.position!
  const positions: number[] = [], normals: number[] = []
  for (let i = 0; i < p.count; i += 3) {
    if ([0, 1, 2].every(j => Math.abs(p.getZ(i + j) - collar) < 1e-6)) continue
    for (let j = 0; j < 3; j++) {
      positions.push(p.getX(i+j), p.getY(i+j), p.getZ(i+j))
      normals.push(0, 0, 1)
    }
  }
  const sides = new THREE.BufferGeometry()
  sides.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  sides.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  const flat = new THREE.ShapeGeometry(shape, samples)
  const crown = subdivideDome(flat)
  crown.deleteAttribute('uv')
  const field = metalDomeField(shape, samples), vertices = crown.attributes.position!
  for (let i = 0; i < vertices.count; i++) {
    vertices.setZ(i, collar + (peak - collar) * Math.min(1, field(vertices.getX(i), vertices.getY(i))))
  }
  const result = mergeGeometries([sides, crown])!
  smoothSurfaceNormals(result)
  // Evaluate the smooth surface gradient directly. Long, narrow SVG triangles
  // otherwise bias vertex normals and make polished highlights look crumpled.
  const rp = result.attributes.position!, rn = result.attributes.normal!
  const epsilon = .004, rise = peak - collar
  for (let i = 0; i < rp.count; i++) {
    if (rp.getZ(i) < collar - 1e-6) continue
    const x = rp.getX(i), y = rp.getY(i)
    const dx = rise * (field(x + epsilon, y) - field(x - epsilon, y)) / (2 * epsilon)
    const dy = rise * (field(x, y + epsilon) - field(x, y - epsilon)) / (2 * epsilon)
    const length = Math.hypot(dx, dy, 1)
    rn.setXYZ(i, -dx / length, -dy / length, 1 / length)
  }
  result.computeBoundingSphere()
  base.dispose(); sides.dispose(); flat.dispose(); crown.dispose()
  const indexed = mergeVertices(result, 1e-6)
  result.dispose()
  return indexed
}
