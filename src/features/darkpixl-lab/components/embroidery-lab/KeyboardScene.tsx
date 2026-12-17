import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { capGeometry, dish, shellGeometry, undersideGeometry, commandX, returnX } from './keyboardGeometry'
import { Fabric } from './FabricMaterial'
import { fabricFinish } from './fabricFinish'
import { preparePinBacking } from '../material-lab/pinBacking'
import { SceneReady } from '../material-lab/SceneReady'
import type { TextureId } from './textureLibrary'

export type BodyFinish = 'silver' | 'gold' | 'bronze' | 'cork'
const metals = { silver: '#c5ccd1', gold: '#d4b06b', bronze: '#a57450' }
function Legend({ symbol, width }: { symbol: string; width: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(width - .18, 1.32, 48, 24), p = g.attributes.position!
    for (let i = 0; i < p.count; i++) p.setZ(i, dish(p.getX(i), p.getY(i), width) + .003)
    g.computeVertexNormals(); return g
  }, [width])
  useEffect(() => () => geometry.dispose(), [geometry])
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = Math.round((width - .18) * 400); canvas.height = 528
    const ctx = canvas.getContext('2d')!; ctx.clearRect(0, 0, canvas.width, canvas.height)
    // A soft contact shadow separates the ivory legends from textured surfaces.
    ctx.shadowColor = 'rgba(34, 28, 20, 0.28)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 2
    ctx.fillStyle = '#f6f0df'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'
    // Match Apple's ANSI text-only Return reference; Command retains its symbol.
    if (symbol === '⌘') { ctx.font = '128px Arial, sans-serif'; ctx.fillText(symbol, canvas.width - 34, 30) }
    ctx.font = `${symbol === '⌘' ? 96 : 112}px Helvetica Neue, Arial, sans-serif`; ctx.textBaseline = 'bottom'
    if (symbol === '⌘') { ctx.textAlign = 'left'; ctx.fillText('command', 30, canvas.height - 36) }
    else ctx.fillText('return', canvas.width - 30, canvas.height - 36)
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [symbol, width])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh geometry={geometry}><meshStandardMaterial roughness={.85} map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} /></mesh>
}
function Key({ x, width, symbol, down, material, color, size, reliefStrength, onDown, onUp }: { x: number; width: number; symbol: string; down: boolean; material: TextureId; color: string; size?: number; reliefStrength?: number; onDown: () => void; onUp: () => void }) {
  const ref = useRef<THREE.Group>(null), geometry = useMemo(() => capGeometry(width), [width])
  const soft = material === 'yellow-felt' || material === 'velvet'
  const fineGrain = material === 'cork' || material === 'brown-leather' || material === 'walnut' || material === 'oak-bark'
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame((_, dt) => { if (ref.current) ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, down ? .12 : .30, 24, dt) })
  return <group ref={ref} position={[x, 0, .30]}>
    <mesh geometry={geometry} castShadow receiveShadow onPointerDown={e => { e.stopPropagation(); (e.target as Element).setPointerCapture(e.pointerId); onDown() }} onPointerUp={e => { e.stopPropagation(); (e.target as Element).releasePointerCapture(e.pointerId); onUp() }} onPointerCancel={onUp}>
      <Suspense fallback={<meshStandardMaterial color="#b58b58" roughness={1} />}><Fabric id={material} color={color} size={size ?? (fineGrain || soft ? 2.3 : 4)} {...fabricFinish(material, reliefStrength)} /></Suspense>
    </mesh>
    <Legend symbol={symbol} width={width} />
  </group>
}
function rearEngraving() {
  const make = (height: boolean) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = height ? '#b0b0b0' : '#444a47'; ctx.fillRect(0, 0, 1024, 1024)
    ctx.translate(1024, 0); ctx.scale(-1, 1)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = height ? '#383838' : '#929a93'
    ctx.font = '500 40px Arial, sans-serif'; ctx.fillText('DARKPIXL', 512, 490)
    ctx.font = '400 16px Arial, sans-serif'; ctx.fillText('COMMAND + RETURN  /  MATERIAL STUDY', 512, 535)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = height ? THREE.NoColorSpace : THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }
  return { color: make(false), height: make(true) }
}
function Keyboard({ finish, material, color, size, reliefStrength, pressed, setPressed }: { finish: BodyFinish; material: TextureId; color: string; size?: number; reliefStrength?: number; pressed: [boolean, boolean]; setPressed: (index: number, down: boolean) => void }) {
  const engraving = useMemo(rearEngraving, [])
  useEffect(() => () => { engraving.color.dispose(); engraving.height.dispose() }, [engraving])
  const shell = useMemo(shellGeometry, [])
  const underside = useMemo(() => {
    const geometry = undersideGeometry()
    preparePinBacking(geometry)
    return geometry
  }, [])
  useEffect(() => () => { shell.dispose(); underside.dispose() }, [shell, underside])
  return <group rotation={[-.58, -.12, -.09]}>
    <mesh geometry={underside} position={[0, 0, -.18]} castShadow receiveShadow><meshStandardMaterial attach="material-0" color="#30322f" roughness={.85} /><meshStandardMaterial attach="material-1" map={engraving.color} bumpMap={engraving.height} bumpScale={.018} metalness={.25} roughness={.75} /></mesh>
    <mesh geometry={shell} castShadow receiveShadow>{finish === 'cork' ? <Suspense fallback={<meshStandardMaterial color="#b68b57" />}><Fabric id="cork" color="#ffffff" size={2.8} relief={.018} /></Suspense> : <meshStandardMaterial color={metals[finish]} metalness={1} roughness={.3} />}</mesh>
    <Key x={commandX} width={1.45} symbol="⌘" down={pressed[0]} material={material} color={color} size={size} reliefStrength={reliefStrength} onDown={() => setPressed(0, true)} onUp={() => setPressed(0, false)} />
    <Key x={returnX} width={2.7} symbol="↵" down={pressed[1]} material={material} color={color} size={size} reliefStrength={reliefStrength} onDown={() => setPressed(1, true)} onUp={() => setPressed(1, false)} />
  </group>
}
function ViewControls({ rear }: { rear: boolean }) {
  const camera = useThree(state => state.camera)
  useEffect(() => { camera.position.set(0, 0, rear ? -10 : 10); camera.lookAt(0, 0, 0) }, [camera, rear])
  return <OrbitControls makeDefault enablePan={false} enableZoom minDistance={4.5} maxDistance={18} enableDamping dampingFactor={.09} />
}
export default function KeyboardScene(props: { onReady?: () => void; rear: boolean; finish: BodyFinish; material: TextureId; color: string; size?: number; reliefStrength?: number; pressed: [boolean, boolean]; setPressed: (index: number, down: boolean) => void }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => { const update = () => setVisible(!document.hidden); document.addEventListener('visibilitychange', update); return () => document.removeEventListener('visibilitychange', update) }, [])
  return <Canvas shadows dpr={[1, 2]} frameloop={visible ? 'always' : 'never'} camera={{ position: [0, 0, 10], fov: 37 }} gl={{ antialias: true }}>
    <ambientLight intensity={.55} /><directionalLight position={[-3, 5, 7]} intensity={3} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0001} shadow-normalBias={.008} shadow-camera-near={1} shadow-camera-far={18} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
    <directionalLight position={[3, 2, -6]} intensity={2} />
    <directionalLight position={[-4, -2, -3]} intensity={.65} />
    <Environment resolution={128}><Lightformer position={[0, 3, -5]} rotation={[0, Math.PI, 0]} scale={[5, 4, 1]} intensity={2} /><Lightformer position={[-3, 4, 5]} scale={[5, 5, 1]} intensity={3} /><Lightformer position={[4, 1, 3]} scale={[2, 5, 1]} intensity={2} /></Environment>
    <Suspense fallback={null}><Keyboard {...props} /></Suspense>
    <ViewControls rear={props.rear} />
    {props.onReady && <SceneReady onReady={props.onReady} />}
  </Canvas>
}
