import * as THREE from 'three'
import { smoothSurfaceNormals } from './surfaceNormals.mjs'

/** Shared extrusion for pin shells and their polished, planar faces.
 * @param {THREE.Shape} shape
 * @param {number} depth
 * @param {number} bevel
 * @param {number} [thickness]
 * @param {number} [curveSegments]
 */
export function createPolishedPinGeometry(shape, depth, bevel, thickness = bevel, curveSegments = 128) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments,
    bevelEnabled: true, bevelSegments: 12, bevelSize: bevel, bevelThickness: thickness,
  })
  const capNormals = geometry.attributes.normal.clone()
  // Fine bevel layers must not share the coarse 0.01 position buckets used
  // by toCreasedNormals: they produce stepped highlights on small objects.
  smoothSurfaceNormals(geometry)
  // Preserve flat lids instead of interpolating tilted perimeter normals
  // across the cap triangulation, which would look like dents.
  const normals = geometry.attributes.normal
  for (const group of geometry.groups) if (group.materialIndex === 0) {
    for (let i = group.start; i < group.start + group.count; i++) {
      normals.setXYZ(i, capNormals.getX(i), capNormals.getY(i), capNormals.getZ(i))
    }
  }
  return geometry
}
