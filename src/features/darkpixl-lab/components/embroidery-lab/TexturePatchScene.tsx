import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { Fabric } from './FabricMaterial'
import { basketballPattern } from './basketballPattern'
import { circle, hexagon, roundedSquare } from './embroideryGeometry'
import { type TextureId } from './textureLibrary'

export type PatchShape = 'ball' | 'circle' | 'square' | 'hexagon'
export type PatchSettings = { material: TextureId; tint: string; size: number; shape: PatchShape; neutral: boolean; background: string; relief: number; lightAngle: number; combined: boolean }

function Layer({ shape, id, color, settings, z = 0, depth = .045, scale = 1 }: { shape: THREE.Shape; id: TextureId; color: string; settings: PatchSettings; z?: number; depth?: number; scale?: number }) {
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .009, bevelThickness: .009, bevelSegments: 3, curveSegments: 32 }), [shape, depth])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} position={[0, 0, z]} castShadow receiveShadow><Fabric id={id} color={color} size={settings.size * scale} relief={settings.relief} /></mesh>
}
function SewnEdge({ shape, color, z, width = .07 }: { shape: THREE.Shape; color: string; z: number; width?: number }) {
  // Only outline stitches have geometry; fabric microrelief stays in the texture.
  const geometry = useMemo(() => new THREE.CapsuleGeometry(.008, width, 3, 5), [width])
  const points = useMemo(() => shape.getSpacedPoints(140).slice(0, -1), [shape])
  useEffect(() => () => geometry.dispose(), [geometry])
  const ref = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    if (!ref.current) return
    const dummy = new THREE.Object3D()
    points.forEach((p, i) => {
      const next = points[(i + 1) % points.length]!
      dummy.position.set(p.x, p.y, z)
      dummy.rotation.set(0, 0, Math.atan2(next.y - p.y, next.x - p.x))
      dummy.updateMatrix(); ref.current!.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere(); invalidate()
  }, [points, z, invalidate])
  return <instancedMesh ref={ref} args={[geometry, undefined, points.length]}><meshPhysicalMaterial color={color} roughness={.99} specularIntensity={.08} /></instancedMesh>
}
function Patch({ settings }: { settings: PatchSettings }) {
  const shapes = useMemo(() => {
    const outline = (r: number) => settings.shape === 'circle' ? circle(r) : settings.shape === 'hexagon' ? hexagon(r) : roundedSquare(r, .18)
    return { outer: outline(1.36), fill: outline(1.23), edge: outline(1.30), inset: outline(.82), center: outline(.67) }
  }, [settings.shape])
  const basketball = useMemo(basketballPattern, [])
  const channels = useMemo(() => basketball.seams.map(curve => {
    const points = curve.getSpacedPoints(48)
    const left: THREE.Vector2[] = [], right: THREE.Vector2[] = []
    points.forEach((p, i) => {
      const tangent = points[Math.min(i + 1, points.length - 1)]!.clone().sub(points[Math.max(0, i - 1)]!).normalize()
      const normal = new THREE.Vector2(-tangent.y, tangent.x).multiplyScalar(.036)
      left.push(p.clone().add(normal)); right.push(p.clone().sub(normal))
    })
    return new THREE.Shape([...left, ...right.reverse()])
  }), [basketball])
  const color = settings.neutral ? '#ffffff' : settings.tint
  if (settings.shape === 'ball' && !settings.combined) return <Layer shape={basketball.backing} id={settings.material} color={color} settings={settings} />
  if (settings.shape === 'ball') return <group>
    <Layer shape={basketball.backing} id="charcoal-border" color="#292b27" settings={settings} depth={.055} scale={.3} />
    {basketball.panels.map((p, i) => <Layer key={i} shape={p.shape} id={p.ivory ? 'ivory-satin' : settings.material} color={p.ivory ? '#eee9dd' : color} settings={settings} z={.065} />)}
    {channels.map((shape, i) => <Layer key={`channel-${i}`} shape={shape} id="charcoal-border" color="#292b27" settings={settings} z={.11} depth={.024} scale={.3} />)}
    <SewnEdge shape={circle(1.35)} color="#30322d" z={.115} width={.065} />
  </group>
  const borderColor = settings.shape === 'circle' ? '#78bfaa' : '#30312d'
  return <group>
    {settings.combined && <Layer shape={shapes.outer} id={settings.shape === 'circle' ? 'mint-stitch' : 'charcoal-border'} color={borderColor} settings={settings} scale={.3} depth={.065} />}
    <Layer shape={settings.combined ? shapes.fill : shapes.outer} id={settings.material} color={color} settings={settings} z={settings.combined ? .075 : 0} />
    {settings.combined && <SewnEdge shape={shapes.edge} color={borderColor} z={.11} width={.09} />}
    {settings.combined && settings.shape === 'hexagon' && <>
      <Layer shape={shapes.inset} id="navy-stitch" color="#233459" settings={settings} z={.125} depth={.035} />
      <Layer shape={shapes.center} id="ivory-satin" color="#eee8dd" settings={settings} z={.17} depth={.035} />
      <SewnEdge shape={shapes.inset} color="#263961" z={.195} width={.07} />
    </>}
  </group>
}
function FitCamera() {
  const { camera, size, invalidate } = useThree()
  useEffect(() => { if (camera instanceof THREE.OrthographicCamera) { camera.zoom = Math.min(size.width, size.height) / 3.65; camera.updateProjectionMatrix(); invalidate() } }, [camera, size, invalidate])
  return null
}
class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
export default function TexturePatchScene({ settings, fallback }: { settings: PatchSettings; fallback: ReactNode }) {
  const a = settings.lightAngle * Math.PI / 180
  return <Boundary fallback={fallback}><Canvas orthographic shadows frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, -1.7, 9], zoom: 100, near: .1, far: 30 }} gl={{ antialias: true }} fallback={fallback}>
    <FitCamera /><color attach="background" args={[settings.background]} />
    <ambientLight intensity={1.15} />
    <directionalLight position={[Math.cos(a) * 4, Math.sin(a) * 4, 4]} intensity={2.3} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} shadow-normalBias={.012} shadow-bias={-.0001} shadow-radius={3} />
    <directionalLight position={[-3, 2, 5]} intensity={.35} />
    <Suspense fallback={null}><Patch settings={settings} /></Suspense>
    <mesh position={[0, 0, -.045]} receiveShadow><planeGeometry args={[30, 30]} /><meshBasicMaterial color={settings.background} toneMapped={false} /></mesh>
    <mesh position={[0, 0, -.043]} receiveShadow><planeGeometry args={[30, 30]} /><shadowMaterial transparent opacity={.16} /></mesh>
    <OrbitControls enablePan={false} enableZoom={false} minAzimuthAngle={-.5} maxAzimuthAngle={.5} minPolarAngle={1.1} maxPolarAngle={2.05} />
  </Canvas></Boundary>
}
