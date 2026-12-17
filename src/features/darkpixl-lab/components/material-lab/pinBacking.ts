import type { BufferGeometry } from 'three'

/** Apply the rear engraving without changing the front or bevel materials. */
export function preparePinBacking(geometry: BufferGeometry, engravingOffsetY = 0) {
  geometry.computeBoundingBox()
  const bounds = geometry.boundingBox!
  // The engraving canvas is square: one shared XY scale preserves its lettering.
  const span = Math.max(bounds.max.x - bounds.min.x, bounds.max.y - bounds.min.y)
  const centerX = (bounds.min.x + bounds.max.x) / 2
  const centerY = (bounds.min.y + bounds.max.y) / 2
  const positions = geometry.attributes.position!
  const normals = geometry.attributes.normal!
  const uv = geometry.attributes.uv!
  const plain: number[] = []
  const engraved: number[] = []
  geometry.clearGroups()
  for (let i = 0; i < positions.count; i += 3) {
    const rear = normals.getZ(i) < -.99 && normals.getZ(i + 1) < -.99 && normals.getZ(i + 2) < -.99
    const triangles = rear ? engraved : plain
    triangles.push(i, i + 1, i + 2)
    if (rear) for (let j = i; j < i + 3; j++) {
      uv.setXY(j, .5 + (positions.getX(j) - centerX) / span, .5 + (positions.getY(j) - centerY) / span - engravingOffsetY)
    }
  }
  // Extrusion interleaves front and rear triangles. Index by material to render
  // the complete shell in two draw calls while retaining all vertex attributes.
  geometry.setIndex([...plain, ...engraved])
  geometry.addGroup(0, plain.length, 0)
  geometry.addGroup(plain.length, engraved.length, 1)
}
