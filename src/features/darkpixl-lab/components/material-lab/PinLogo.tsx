import { useMemo } from 'react'
import * as THREE from 'three'

// The retained Darkpixl symbol is the T(3,4) torus knot documented in
// pages/brand.tsx. Keep its continuous curve and over/under crossings.
class DarkpixlKnot extends THREE.Curve<THREE.Vector3> {
  constructor() { super() }

  getPoint(progress: number, target = new THREE.Vector3()) {
    const angle = progress * Math.PI * 2
    const radius = .245 * (2 + Math.cos(4 * angle))
    return target.set(
      radius * Math.cos(3 * angle),
      radius * Math.sin(3 * angle),
      .12 * Math.sin(4 * angle),
    )
  }
}

export function PinLogo({ roughness, color = '#e0e5ee' }: { roughness: number; color?: string }) {
  const curve = useMemo(() => new DarkpixlKnot(), [])

  return <mesh position={[0, 0, .075]} scale={[1, 1, .25]} castShadow receiveShadow>
    <tubeGeometry args={[curve, 512, .067, 20, true]} />
    <meshPhysicalMaterial
      color={color}
      metalness={1}
      roughness={Math.max(.035, roughness * .7)}
      clearcoat={.35}
      clearcoatRoughness={.08}
    />
  </mesh>
}
