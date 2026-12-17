import * as THREE from 'three'

export type ClothSolid = {
  geometry: THREE.BufferGeometry
  rest: Float32Array
}

/** Closed shell: two subdivided faces joined by a semicircular textile edge.
 * Front/back perimeter vertices are shared with the sidewall (no open seams). */
export function createClothSolid(nx: number, ny: number, thickness: number,
  outline: (u: number, v: number) => readonly [number, number]): ClothSolid {
  const faceCount = (nx + 1) * (ny + 1)
  const border: number[] = []
  for (let j = 0; j <= ny; j++) border.push(j * (nx + 1))
  for (let i = 1; i <= nx; i++) border.push(ny * (nx + 1) + i)
  for (let j = ny - 1; j >= 0; j--) border.push(j * (nx + 1) + nx)
  for (let i = nx - 1; i > 0; i--) border.push(i)
  const roundSegments = 8
  const count = faceCount * 2 + border.length * (roundSegments - 1)
  const positions = new Float32Array(count * 3), uv = new Float32Array(count * 2)
  const half = thickness / 2
  const left = outline(0, .5), right = outline(1, .5)
  const top = outline(.5, 1), bottom = outline(.5, 0)
  const insetU = half / Math.hypot(right[0] - left[0], right[1] - left[1])
  const insetV = half / Math.hypot(top[0] - bottom[0], top[1] - bottom[1])
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = 1 - j / ny
      // Inset the face so the rounded sidewall grows into the outline.
      const point = outline(insetU + u * (1 - 2 * insetU), insetV + v * (1 - 2 * insetV))
      const crown = thickness * .04 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
      for (let face = 0; face < 2; face++) {
        const at = face * faceCount + j * (nx + 1) + i
        positions.set([point[0], point[1], (face === 0 ? 1 : -1) * (half + crown)], at * 3)
        uv.set([u, v], at * 2)
      }
    }
  }
  const indices: number[] = []
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
      indices.push(a, c, b, b, c, d)
      indices.push(a + faceCount, b + faceCount, c + faceCount, b + faceCount, d + faceCount, c + faceCount)
    }
  }
  const faceIndexCount = indices.length
  const ringVertex = (ring: number, k: number) => ring === 0 ? border[k]!
    : ring === roundSegments ? border[k]! + faceCount
    : faceCount * 2 + (ring - 1) * border.length + k
  for (let k = 0; k < border.length; k++) {
    const at = border[k]!, prev = border[(k + border.length - 1) % border.length]!, next = border[(k + 1) % border.length]!
    const dx = positions[next * 3]! - positions[prev * 3]!, dy = positions[next * 3 + 1]! - positions[prev * 3 + 1]!
    const length = Math.hypot(dx, dy)
    for (let ring = 1; ring < roundSegments; ring++) {
      const angle = ring / roundSegments * Math.PI, id = ringVertex(ring, k)
      positions.set([positions[at * 3]! + dy / length * half * Math.sin(angle),
        positions[at * 3 + 1]! - dx / length * half * Math.sin(angle), half * Math.cos(angle)], id * 3)
      uv.set([uv[at * 2]!, uv[at * 2 + 1]!], id * 2)
    }
    for (let ring = 0; ring < roundSegments; ring++) {
      const nextK = (k + 1) % border.length
      const a = ringVertex(ring, k), b = ringVertex(ring, nextK)
      const c = ringVertex(ring + 1, k), d = ringVertex(ring + 1, nextK)
      indices.push(a, c, b, b, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.addGroup(0, faceIndexCount, 0)
  geometry.addGroup(faceIndexCount, indices.length - faceIndexCount, 1)
  geometry.computeVertexNormals()
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3.5)
  return { geometry, rest: positions.slice() }
}

export function deformClothSolid(solid: ClothSolid, depth: number, height: (x: number, y: number) => number, sway: (x: number) => number = () => 0) {
  const positions = solid.geometry.attributes.position!
  for (let i = 0; i < positions.count; i++) {
    const x = solid.rest[i * 3]!, y = solid.rest[i * 3 + 1]!
    positions.setXYZ(i, x, y + sway(x), height(x, y) + depth + solid.rest[i * 3 + 2]!)
  }
  positions.needsUpdate = true
  solid.geometry.computeVertexNormals()
}
