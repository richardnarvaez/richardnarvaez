import { Component, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { border, circle, hexagon, loopGeometry, loops, roundedSquare, satin, seam, tatami, yarnGeometry, type Thread } from './embroideryGeometry'
import { basketballPattern } from './basketballPattern'
import { createTextileMaterial, disposeTextileMaterial, textileColors as colors, noise, type TextileKind } from './embroideryMaterials'

export type Specimen = 'collection' | 'ball' | 'boucle' | 'tatami' | 'satin' | 'felt'
export type EmbroiderySettings = { relief: number; light: number; detail: boolean; background: string; specimen: Specimen; sheen: number; lightAngle: number }

function useTextile(kind: TextileKind, color: string, sheen: number) {
  const material = useMemo(() => createTextileMaterial(kind, color, sheen), [kind, color, sheen])
  useEffect(() => () => disposeTextileMaterial(material), [material])
  return material
}
function CottonFibers({ data, color }: { data: Thread[]; color: string }) {
  const geometry = useMemo(() => {
    const vertices: number[] = []
    data.forEach((t, i) => {
      if (i % 4) return
      const c = Math.cos(t.angle), s = Math.sin(t.angle), side = (i % 8 ? 1 : -1) * t.width * .8
      const point = (u: number, v: number, z: number) => [t.x + u * c - v * s, t.y + u * s + v * c, t.z + z]
      // Loose longitudinal filaments, rather than random speckles on the surface.
      const a = point(-t.length * .4, side, .009), b = point(0, side + .003, .013)
      const d = point(t.length * (.36 + noise(i) * .09), side + .006, .012)
      vertices.push(...a, ...b, ...b, ...d)
    })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); return g
  }, [data])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <lineSegments geometry={geometry}><lineBasicMaterial color={new THREE.Color(color).lerp(new THREE.Color('#efe9dc'), .22)} transparent opacity={.18} depthWrite={false}/></lineSegments>
}
function Threads({ data, color, kind = 'tatami', sheen, loop = false }: { data: Thread[]; color: string; kind?: TextileKind; sheen: number; loop?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree(state => state.invalidate)
  const geometry = useMemo(() => loop ? loopGeometry() : yarnGeometry(), [loop])
  const material = useTextile(kind, color, sheen)
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D(), base = new THREE.Color(color)
    data.forEach((thread, i) => {
      dummy.position.set(thread.x, thread.y, thread.z)
      dummy.rotation.set(0, 0, thread.angle)
      if (loop) dummy.scale.setScalar(thread.length)
      else dummy.scale.set(thread.length, thread.width / .03, thread.width / .03 * .55)
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, base.clone().multiplyScalar(thread.shade))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere(); invalidate()
  }, [data, color, loop, invalidate])
  // Color comes from each instance; multiplying by a second colored material would darken it twice.
  useEffect(() => { material.color.set('white'); invalidate() }, [material, invalidate])
  return <><instancedMesh ref={ref} args={[geometry, material, data.length]} receiveShadow />{!loop && <CottonFibers data={data} color={color}/>}</>
}
function Layer({ shape, z = 0, depth = .065, color, kind = 'felt', sheen }: { shape: THREE.Shape; z?: number; depth?: number; color: string; kind?: TextileKind; sheen: number }) {
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 80 }), [shape, depth])
  const material = useTextile(kind, color, sheen)
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} position={[0, 0, z]} castShadow receiveShadow />
}
function Basketball({ settings }: { settings: EmbroiderySettings }) {
  const shapes = useMemo(basketballPattern, [])
  const data = useMemo(() => ({
    panels: shapes.panels.map((panel,i) => tatami(panel.shape,panel.angle,.126,i*31)),
    rim: border(circle(1.345),.137,.135),
    seams: shapes.seams.flatMap(path=>seam(path,.15,.077)),
  }),[shapes])
  return <group>
    <Layer shape={shapes.backing} depth={.035} color={colors.charcoal} sheen={0}/>
    {shapes.panels.map((panel,i)=><group key={i}><Layer shape={panel.shape} z={.045} depth={.055} color={panel.ivory?colors.ivory:colors.orange} kind="felt" sheen={0}/>{settings.detail&&<Threads data={data.panels[i]!} color={panel.ivory?colors.ivory:colors.orange} sheen={settings.sheen}/>}</group>)}
    {settings.detail&&<Threads data={data.rim} color={colors.charcoal} kind="border" sheen={settings.sheen}/>}
    <Threads data={data.seams} color={colors.charcoal} kind="border" sheen={settings.sheen}/>
  </group>
}

function Swatch({ kind, settings }: { kind: Exclude<Specimen, 'ball' | 'collection'>; settings: EmbroiderySettings }) {
  const shapes = useMemo(() => {
    const backing = kind === 'satin' ? circle(.94) : kind === 'felt' ? hexagon(1) : roundedSquare(.86, .2)
    const fill = kind === 'satin' ? circle(.77) : kind === 'felt' ? hexagon(.91) : roundedSquare(.75, .17)
    if (kind === 'felt') {
      const points = hexagon(.82).getSpacedPoints(60)
      points.forEach(p => { const hole = new THREE.Path(); hole.absarc(p.x, p.y, .019, 0, Math.PI * 2, true); fill.holes.push(hole) })
    }
    const edge = kind === 'satin' ? circle(.865) : kind === 'felt' ? hexagon(.955) : roundedSquare(.81, .19)
    return { backing, fill, edge, inset: hexagon(.63), center: hexagon(.49) }
  }, [kind])
  const data = useMemo(() => ({
    fill: kind === 'boucle' ? loops(shapes.fill, .15) : kind === 'satin' ? satin(shapes.fill, .145) : tatami(shapes.fill, -.65, .145, 74),
    edge: border(shapes.edge, .132, kind === 'satin' ? .15 : .105),
    inset: border(hexagon(.565), .235, .125),
    center: tatami(shapes.center, -.7, .254),
  }), [shapes, kind])
  const color = kind === 'boucle' ? colors.purple : kind === 'tatami' ? colors.red : kind === 'satin' ? colors.ivory : colors.yellow
  const edgeColor = kind === 'satin' ? colors.mint : kind === 'felt' ? colors.yellow : colors.charcoal
  return <group rotation={[0, 0, kind === 'tatami' ? Math.PI / 4 : kind === 'satin' ? -.18 : .03]}>
    <Layer shape={shapes.backing} color={edgeColor} sheen={settings.sheen} />
    <Layer shape={shapes.fill} z={.065} color={color} kind={kind} sheen={settings.sheen} />
    {settings.detail && <><Threads data={data.edge} color={edgeColor} kind="border" sheen={settings.sheen} />{kind !== 'felt' && <Threads data={data.fill} color={color} kind={kind} sheen={settings.sheen} loop={kind === 'boucle'} />}</>}
    {kind === 'felt' && <><Layer shape={shapes.inset} z={.135} depth={.045} color={colors.navy} sheen={settings.sheen} /><Layer shape={shapes.center} z={.19} depth={.035} color={colors.ivory} sheen={settings.sheen} />{settings.detail && <><Threads data={data.inset} color={colors.navy} kind="border" sheen={settings.sheen} /><Threads data={data.center} color={colors.ivory} sheen={settings.sheen} /></>}</>}
  </group>
}
function Camera({ specimen }: { specimen: Specimen }) {
  const { camera, size, invalidate } = useThree()
  useEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) { camera.zoom = Math.min(size.width / (specimen === 'collection' ? 8.1 : 3.5), size.height / (specimen === 'collection' ? 5.3 : 3.5)); camera.updateProjectionMatrix(); invalidate() }
  }, [camera, size, specimen, invalidate])
  return null
}
class Boundary extends Component<{ children: ReactNode; fallback: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <div role="status" style={{ padding: 40 }}>{this.props.fallback}</div> : this.props.children }
}
export default function EmbroideryScene({ settings, fallback }: { settings: EmbroiderySettings; fallback: string }) {
  const a = settings.lightAngle * Math.PI / 180
  return <Boundary fallback={fallback}><Canvas orthographic shadows dpr={[1, 2]} camera={{ position: [0, 0, 14], zoom: 100, near: .1, far: 50 }} gl={{ antialias: true }} frameloop="demand" fallback={<div role="status">{fallback}</div>}>
    <Camera specimen={settings.specimen} />
    <color attach="background" args={[settings.background]} />
    <ambientLight intensity={.65} />
    <directionalLight position={[Math.sin(a) * 5, Math.cos(a) * 5, 5]} intensity={2.1 * settings.light} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-normalBias={.012} shadow-bias={-.0001} shadow-radius={4} />
    <directionalLight position={[3, -2, 6]} intensity={.35} />
    <Environment resolution={128}><Lightformer position={[-3, 5, 6]} scale={[5, 5, 1]} intensity={1.5} /><Lightformer position={[4, -1, 3]} scale={[3, 5, 1]} intensity={.6} /></Environment>
    <group scale={[1, 1, settings.relief]}>
      {settings.specimen === 'collection' ? <>
        <group position={[-2.05, .02, .015]}><Basketball settings={settings} /></group>
        <group position={[.7, 1.05, 0]} scale={.78}><Swatch kind="boucle" settings={settings} /></group>
        <group position={[2.57, 1.05, 0]} scale={.67}><Swatch kind="tatami" settings={settings} /></group>
        <group position={[.7, -1.03, 0]} scale={.78}><Swatch kind="satin" settings={settings} /></group>
        <group position={[2.57, -1.03, 0]} scale={.8}><Swatch kind="felt" settings={settings} /></group>
      </> : settings.specimen === 'ball' ? <Basketball settings={settings} /> : <group scale={1.5}><Swatch kind={settings.specimen} settings={settings} /></group>}
    </group>
    <mesh position={[0, 0, -.052]}><planeGeometry args={[200, 200]} /><meshBasicMaterial color={settings.background} toneMapped={false} /></mesh>
    <mesh position={[0, 0, -.05]} receiveShadow><planeGeometry args={[200, 200]} /><shadowMaterial transparent opacity={.12} /></mesh>
    <ContactShadows key={`${settings.specimen}-${settings.relief}`} position={[0, 0, -.045]} rotation={[Math.PI / 2, 0, 0]} scale={10} opacity={.32} blur={1.8} far={.6} resolution={512} frames={1} />
    <OrbitControls enablePan={false} minZoom={45} maxZoom={480} minAzimuthAngle={-.6} maxAzimuthAngle={.6} minPolarAngle={1.05} maxPolarAngle={2.05} />
  </Canvas></Boundary>
}
