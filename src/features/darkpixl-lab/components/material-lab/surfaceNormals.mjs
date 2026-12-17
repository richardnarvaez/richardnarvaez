import * as THREE from 'three'

/** Angle-weighted normals across UV splits, without welding texture coordinates.
 * @param {THREE.BufferGeometry} g
 * @returns {THREE.BufferGeometry}
 */
export function smoothSurfaceNormals(g) {
  const p = g.attributes.position
  const sums = new Map()
  const keys = Array.from({ length: p.count }, (_, i) =>
    [p.getX(i), p.getY(i), p.getZ(i)].map(value => Math.round(value * 1e5)).join(':'))
  const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const a = new THREE.Vector3(), b = new THREE.Vector3(), face = new THREE.Vector3()
  const count = g.index?.count ?? p.count
  for (let i = 0; i < count; i += 3) {
    const indices = [0, 1, 2].map(j => g.index ? g.index.getX(i + j) : i + j)
    indices.forEach((index, j) => points[j].fromBufferAttribute(p, index))
    face.crossVectors(a.subVectors(points[1], points[0]), b.subVectors(points[2], points[0])).normalize()
    if (face.lengthSq() < .5) continue
    for (let j = 0; j < 3; j++) {
      a.subVectors(points[(j + 1) % 3], points[j]).normalize()
      b.subVectors(points[(j + 2) % 3], points[j]).normalize()
      const angle = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1))
      const key = keys[indices[j]]
      const sum = sums.get(key) ?? new THREE.Vector3()
      sum.addScaledVector(face, angle); sums.set(key, sum)
    }
  }
  for (const sum of sums.values()) sum.normalize()
  const normals = new Float32Array(p.count * 3)
  keys.forEach((key, i) => { sums.get(key)?.toArray(normals, i * 3) })
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  return g
}
