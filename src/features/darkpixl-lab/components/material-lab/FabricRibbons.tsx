import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createClothSolid, deformClothSolid } from './fabricSolid'
import { drawFabricArtwork, type FabricArtworkCopy } from './fabricArtwork'
import { drawFabricStitches } from './fabricSeams'
import { softenClothShadows, clothShadowCacheKey } from './fabricShadows'
import type { LabSettings } from './MaterialScene'
import { FABRICS, FABRIC_SEGMENTS, FABRIC_THICKNESS, fabricOutline, fabricHeight, fabricSway, fabricDepth, fabricRoughness } from './fabricGeometry'


function fabricMaps(index: number, anisotropy: number, stitches: boolean, artwork: FabricArtworkCopy) {
  const { base } = FABRICS[index]!
  const width = 2048, height = 400
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = base; ctx.fillRect(0, 0, width, height)
  // Printed pigment shares the same fiber relief as the dyed cloth.
  drawFabricArtwork(ctx, index, artwork)

  const bump = document.createElement('canvas'); bump.width = width; bump.height = height
  const bumpCtx = bump.getContext('2d')!
  const pixels = ctx.getImageData(0, 0, width, height)
  const relief = bumpCtx.createImageData(width, height)
  // Two-over/two-under twill. Fine variation follows the actual yarn direction,
  // instead of painting white stripes over the surface (which looks like plastic).
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const threadX = Math.floor(x / 11), threadY = Math.floor(y / 11)
      const warpOver = (threadX + threadY) % 4 < 2
      const cross = Math.sin(Math.PI * ((warpOver ? x : y) % 11) / 11)
      const yarn = Math.pow(cross, .65)
      const grain = ((Math.imul(x + 19, 374761393) ^ Math.imul(y + 7, 668265263)) >>> 0) % 101 / 100 - .5
      // Blend the microrelief to a smooth selvage at the silhouette. This
      // prevents subpixel yarn highlights from looking like a toothed outline.
      const edge = Math.min(1, Math.min(x, width - 1 - x, y, height - 1 - y) / 12)
      const reliefWeight = edge * edge * (3 - 2 * edge)
      const variation = 1 + (-.18 + yarn * .27 + grain * .055) * reliefWeight
      const at = (y * width + x) * 4
      for (let c = 0; c < 3; c++) {
        pixels.data[at + c] = pixels.data[at + c]! * variation
        relief.data[at + c] = 140 + (80 + yarn * 125 + grain * 10 - 140) * reliefWeight
      }
      relief.data[at + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0); bumpCtx.putImageData(relief, 0, 0)
  // Dyed thread needs tonal contrast against every pigment, not just black.
  const thread = ['#79a6ff', '#ad810e', '#8a908c', '#a91a13', '#128920'][index]!
  for (const target of stitches ? [ctx, bumpCtx] : []) {
    target.strokeStyle = target === ctx ? thread : '#d0d0d0'
    target.lineWidth = 6
    drawFabricStitches(target, index)
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace
  const bumpMap = new THREE.CanvasTexture(bump)
  for (const texture of [map, bumpMap]) texture.anisotropy = anisotropy
  return { map, bumpMap }
}

function Ribbon({ index, settings, artwork }: { index: number; settings: LabSettings; artwork: FabricArtworkCopy }) {
  const gl = useThree(state => state.gl)
  const solid = useMemo(() => {
    const cloth = createClothSolid(...FABRIC_SEGMENTS, FABRIC_THICKNESS, (u, v) => fabricOutline(u, v, index))
    deformClothSolid(cloth, fabricDepth(index), (x, y) => fabricHeight(x, y, 0, 1), x => fabricSway(x, 0, 1))
    return cloth
  }, [index])
  const textures = useMemo(() => fabricMaps(index, Math.min(8, gl.capabilities.getMaxAnisotropy()), settings.stitches, artwork), [index, gl, settings.stitches, artwork])
  const time = useRef(0)
  const wind = useRef(settings.wind)
  const lastTime = useRef(-1), lastWind = useRef(-1)
  useEffect(() => () => solid.geometry.dispose(), [solid])
  useEffect(() => () => {
    textures.map.dispose(); textures.bumpMap.dispose()
  }, [textures])
  useFrame((_, delta) => {
    // Clamp the first delta after returning to the tab; avoid a visible jump.
    const step = Math.min(delta, .05)
    if (settings.motion) time.current += step
    wind.current = THREE.MathUtils.damp(wind.current, settings.wind, 4, step)
    if (Math.abs(wind.current - settings.wind) < .0001) wind.current = settings.wind
    if (time.current === lastTime.current && wind.current === lastWind.current) return
    deformClothSolid(solid, fabricDepth(index), (x, y) => fabricHeight(x, y, time.current, wind.current), x => fabricSway(x, time.current, wind.current))
    lastTime.current = time.current; lastWind.current = wind.current
  })
  // Preserve the pigment hues: the global filmic curve desaturates these
  // bright dyes. Linear lighting, soft shadows and sRGB output still apply.
  return <mesh geometry={solid.geometry} castShadow receiveShadow>
    <meshPhysicalMaterial attach="material-0" toneMapped={false} {...textures} bumpScale={.011} side={THREE.FrontSide}
      onBeforeCompile={softenClothShadows} customProgramCacheKey={clothShadowCacheKey}
      roughness={fabricRoughness(settings.fabricRoughness)} metalness={0} clearcoat={0}
      specularIntensity={.025} envMapIntensity={.18} sheen={.12}
      sheenColor={index === 2 ? '#b7bcb3' : FABRICS[index]!.base} sheenRoughness={1} />
    <meshPhysicalMaterial attach="material-1" toneMapped={false} map={textures.map} roughness={1}
      onBeforeCompile={softenClothShadows} customProgramCacheKey={clothShadowCacheKey}
      metalness={0} specularIntensity={.03} sheen={0} />
  </mesh>
}

export function FabricRibbons({ settings, artwork }: { settings: LabSettings; artwork: FabricArtworkCopy }) {
  return <group position={[0, .28, 0]} rotation={[-.24, -.22, .12]}>
    {FABRICS.map((_, index) => <Ribbon key={index} index={index} settings={settings} artwork={artwork} />)}
  </group>
}

export function FabricLighting({ light, contrast = 1 }: { light: number; contrast: number }) {
  // Trade broad fill for grazing light while retaining neutral pigment hues.
  return <>
    <hemisphereLight args={['#ffffff', '#dce0e5', (1.2 - .84 * contrast) * light]} />
    <directionalLight position={[-3 - 1.5 * contrast, 4 - .5 * contrast, 3 - 1.4 * contrast]} intensity={(1.9 + 1.8 * contrast) * light} castShadow
      shadow-mapSize={[2048, 2048]} shadow-radius={14 + 8 * contrast} shadow-intensity={.65 + .2 * contrast} shadow-camera-left={-3.5} shadow-camera-right={3.5}
      shadow-camera-top={3.5} shadow-camera-bottom={-3.5} shadow-camera-near={1} shadow-camera-far={14} shadow-normalBias={.008} shadow-bias={-.0001} />
    <directionalLight position={[3, 1, 4]} intensity={(.5 - .22 * contrast) * light} />
  </>
}
