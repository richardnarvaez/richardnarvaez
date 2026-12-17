import * as THREE from 'three'

export type TextileKind = 'tatami' | 'satin' | 'boucle' | 'felt' | 'border'
export const textileColors = { orange: '#f66b21', ivory: '#eee9dd', charcoal: '#292b28', purple: '#a77dd5', red: '#d93648', mint: '#70bba2', yellow: '#c7d342', navy: '#182b58' }
export const noise = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }

/** A coherent weave for the backing only; yarn relief comes from its geometry. */
function backingNormal() {
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    data[i] = 128 + Math.cos(x * Math.PI / 16) * 14
    data[i + 1] = 128 + Math.cos(y * Math.PI / 16) * 14
    data[i + 2] = 254; data[i + 3] = 255
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4, 4); texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.needsUpdate = true
  return texture
}
export function createTextileMaterial(kind: TextileKind, color: string, sheen: number) {
  const normalMap = kind === 'felt' ? backingNormal() : null
  const material = new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: kind === 'felt' ? 1 : kind === 'satin' ? .9 : .96,
    normalMap, normalScale: new THREE.Vector2(.16, .16),
    sheen: (kind === 'felt' ? .05 : .18) * sheen, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff6e5'), .28),
    sheenRoughness: .95,
    anisotropy: .05,
    specularIntensity: .12,
    envMapIntensity: .12,
  })
  return material
}
export function disposeTextileMaterial(material: THREE.MeshPhysicalMaterial) {
  material.normalMap?.dispose(); material.roughnessMap?.dispose(); material.dispose()
}
