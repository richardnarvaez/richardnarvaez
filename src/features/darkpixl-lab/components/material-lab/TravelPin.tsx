import { PIN_SIGNATURE } from './pinSignature'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createSuitcaseDesign } from './pinSuitcaseSvg'
import { createPolishedPinGeometry } from './pinMetalGeometry.mjs'
import type { LabSettings, PinRegion } from './MaterialScene'
import { Fabric } from '../embroidery-lab/FabricMaterial'
import { fabricFinish } from '../embroidery-lab/fabricFinish'
import { smoothSurfaceNormals } from './surfaceNormals.mjs'
import { mapPinFabric, mapCircularPinBody } from './pinFabricSurface'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { createGuitarSvgDesign } from './pinGuitarSvg'
import { createBuffaloSvgDesign } from './pinBuffaloSvg'
import { createRoundedMetalGeometry } from './pinRoundedMetal'
import { createBoobyDesign } from './pinBooby'
import { roundedHexagon } from './pinGeometry'
import { PinLogo } from './PinLogo'
import { createEnamelGeometry, createEnamelHeightSampler } from './travelPinEnamel'
import { createPinFurTextures } from './pinFurMaterial'
import { preparePinBacking } from './pinBacking'
import { createMedallionDesign } from './pinMedallions'
import { createBasketballPinDesign } from './pinBasketball'

const METALS = {
  gold: '#e5bd72',
  silver: '#d9dde1',
  bronze: '#bd8a5a',
} as const

/** Project each solid face along its dominant normal, including the narrow sidewalls. */
function surfaceUV(geometry: THREE.BufferGeometry) {
  if (geometry.index) {
    const expanded = geometry.toNonIndexed()
    geometry.dispose()
    geometry = expanded
  }
  const positions = geometry.attributes.position!, normals = geometry.attributes.normal!
  const uv = new Float32Array(positions.count * 2)
  for (let i = 0; i < positions.count; i += 3) {
    const nx = Math.abs(normals.getX(i)), ny = Math.abs(normals.getY(i)), nz = Math.abs(normals.getZ(i))
    for (let j = i; j < i + 3; j++) {
      uv[j * 2] = nx > ny && nx > nz ? positions.getZ(j) : positions.getX(j)
      uv[j * 2 + 1] = ny > nx && ny > nz ? positions.getZ(j) : positions.getY(j)
    }
  }
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const indexed = mergeVertices(geometry, 1e-6)
  geometry.dispose()
  return indexed
}

function CorkBody({ attach }: { attach?: string }) {
  return <Suspense fallback={<meshStandardMaterial attach={attach} color="#a87945" roughness={1} />}>
    <Fabric attach={attach} id="cork" color="#ffffff" size={3.2} {...fabricFinish('cork')} />
  </Suspense>
}

type PinDesign = {
  outline: THREE.Shape
  enamel: Array<{ shape: THREE.Shape; color: string; texture?: 'fur'; relief?: number; furDirection?: number; darkBelow?: number; furScale?: number; furStrength?: number }>
  engraving: THREE.Shape[]
  metalShapes?: THREE.Shape[]
  metalDetails?: THREE.Shape[]
}

function containsPoint(x: number, y: number, polygon: THREE.Vector2[]) {
  let inside = false
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index]!, b = polygon[previous]!
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

function reliefGeometry(shape: THREE.Shape, depth: number, bevel: number, thickness = bevel) {
  return createPolishedPinGeometry(shape, depth, bevel, thickness)
}

/** Subtle manufacturing grain. The tint remains the metal's physical base color. */
function metalGrain() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  let seed = 72
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  for (let i = 0; i < size * size; i++) {
    const value = Math.round(160 + random() * 70)
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value
    data[i * 4 + 3] = 255
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2.5, 2.5)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** Recessed lettering shares the metal finish and reacts to the scene lighting. */
function backEngraving(label: string, vertical = false) {
  const drawLettering = (ink: CanvasRenderingContext2D, color: string) => {
    // Mirror the lettering for the rear face, then align it down the guitar body.
    ink.translate(512, 512)
    ink.scale(-1, 1)
    if (vertical) ink.rotate(-Math.PI / 2)
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.fillStyle = color
    ink.font = vertical ? '500 44px Arial, sans-serif' : '500 62px Arial, sans-serif'
    ink.fillText(PIN_SIGNATURE, 0, vertical ? -24 : -32, vertical ? 310 : 480)
    ink.font = vertical ? '400 26px Arial, sans-serif' : '400 30px Arial, sans-serif'
    ink.fillText(label.toUpperCase(), 0, vertical ? 24 : 38)
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const context = canvas.getContext('2d')!
  context.fillStyle = '#b0b0b0'
  context.fillRect(0, 0, 1024, 1024)
  let seed = 1893
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  // Shallow irregular pits reproduce a cast, stippled metal surface.
  // Generated once per design, with no extra geometry or per-frame work.
  for (let i = 0; i < 18000; i++) {
    const value = Math.round(70 + random() * 145)
    context.fillStyle = `rgb(${value},${value},${value})`
    context.beginPath()
    context.ellipse(random() * 1024, random() * 1024, 2 + random() * 4, 1.5 + random() * 3, random() * Math.PI, 0, Math.PI * 2)
    context.fill()
  }
  drawLettering(context, '#202020')
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 4
  const pigment = document.createElement('canvas')
  pigment.width = pigment.height = 1024
  const ink = pigment.getContext('2d')!
  ink.fillStyle = '#ffffff'
  ink.fillRect(0, 0, 1024, 1024)
  drawLettering(ink, '#b8b8b8')
  const color = new THREE.CanvasTexture(pigment)
  color.colorSpace = THREE.SRGBColorSpace
  return { height: texture, color }
}

type PinSettings = Omit<LabSettings, 'pinDesign'> & { pinDesign: LabSettings['pinDesign'] | 'guitar' }

export function TravelPin({ settings, onRegions }: { settings: PinSettings; onRegions?: (regions: PinRegion[]) => void }) {
  const guitar = settings.pinDesign === 'guitar'
  const rounded = guitar || settings.pinDesign === 'buffalo'
  const artwork = useLoader(SVGLoader, guitar ? '/images/profile/guitar-pin.svg' : '/experiments/darkpixl/lab/pin-suitcase.svg?v=professional')
  const buffaloSvg = useLoader(SVGLoader, '/experiments/darkpixl/lab/buffalo-reference.svg')
  const ref = useRef<THREE.Group>(null)
  const face = useRef<THREE.Group>(null)
  const time = useRef(0)
  const design = useMemo<PinDesign>(() => settings.pinDesign === 'darkpixl'
    ? { outline: roundedHexagon(1.32), enamel: [{ shape: roundedHexagon(1.235), color: '#e9e5dc' }], engraving: [] }
    : settings.pinDesign === 'basketball' ? createBasketballPinDesign()
    : guitar ? createGuitarSvgDesign(artwork.paths)
    : settings.pinDesign === 'dreams' ? createSuitcaseDesign(artwork.paths)
    : settings.pinDesign === 'compass' || settings.pinDesign === 'summit' ? createMedallionDesign(settings.pinDesign)
    : settings.pinDesign === 'booby' ? createBoobyDesign() : createBuffaloSvgDesign(buffaloSvg.paths, settings.buffaloPalette), [settings.pinDesign, settings.buffaloPalette, buffaloSvg, artwork, guitar])
  const inscription = useMemo(() => backEngraving(guitar ? 'Les Paul' : settings.pinDesign === 'booby' ? 'Galápagos' : settings.pinDesign === 'buffalo' ? 'Yellowstone NP' : settings.pinDesign === 'dreams' ? 'Dreams / Travel' : 'Material study', guitar), [settings.pinDesign, guitar])
  useEffect(() => {
    if (!onRegions) return
    const path = (points: THREE.Vector2[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${-p.y}`).join(' ') + ' Z'
    onRegions(design.enamel.map((region, index) => ({ index, area: Math.abs(THREE.ShapeUtils.area(region.shape.getPoints(48))), path: [path(region.shape.getPoints(48)), ...region.shape.holes.map(hole => path(hole.getPoints(48)))].join(' ') })))
  }, [design, onRegions])
  const grain = useMemo(metalGrain, [])
  const fur = useMemo(createPinFurTextures, [])
  const materialStudy = settings.fabricInlays !== undefined
  const geometries = useMemo(() => {
    const rim = design.outline.clone()
    // The metal partitions are actual recesses, not painted outlines.
    for (const region of design.enamel) rim.holes.push(new THREE.Path(region.shape.getPoints(48)))
    const surfaces = design.enamel.map(region => ({
      contour: region.shape.getPoints(32),
      height: createEnamelHeightSampler(region.shape, { rise: region.relief }),
    }))
    const detailGeometry = (shape: THREE.Shape) => {
      const geometry = rounded
        ? createRoundedMetalGeometry(shape, .006)
        : reliefGeometry(shape, .002, .0015)
      const positions = geometry.attributes.position!
      // Metal brows, nostrils and muscle contours follow the same curved face
      // as the enamel, instead of hovering above a deeper sculpted cell.
      for (let index = 0; index < positions.count; index++) {
        const x = positions.getX(index), y = positions.getY(index)
        const surface = surfaces.find(candidate => containsPoint(x, y, candidate.contour))
        positions.setZ(index, positions.getZ(index) + .114 + (surface?.height(x, y) ?? .026))
      }
      if (!rounded) smoothSurfaceNormals(geometry)
      return geometry
    }
    const backing = reliefGeometry(design.outline, .09, rounded ? .014 : .025)
    preparePinBacking(backing, guitar ? -.30 : 0)
    const basketball = settings.pinDesign === 'basketball'
    const metalParts = design.metalShapes?.map(shape => createRoundedMetalGeometry(shape))
    const roundedMetal = metalParts ? mergeGeometries(metalParts)! : null
    metalParts?.forEach(geometry => geometry.dispose())
    const rimGeometry = roundedMetal ?? (rounded || basketball ? createRoundedMetalGeometry(rim) : reliefGeometry(rim, .028, .009, .014))
    const enamel = design.enamel.map(region => {
      const geometry = createEnamelGeometry(region.shape, { rise: region.relief })
      const positions = geometry.attributes.position!
      if (region.darkBelow !== undefined) {
        // The front leg shares the shoulder's SVG cell; pigment changes without adding a metal seam.
        const colors = new Float32Array(positions.count * 3)
        const bodyColor = new THREE.Color(region.color), legColor = new THREE.Color('#362319')
        for (let i = 0; i < positions.count; i++) {
          const color = positions.getY(i) < region.darkBelow ? legColor : bodyColor
          color.toArray(colors, i * 3)
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      }
      const uv = new Float32Array(positions.count * 2)
      const angle = region.furDirection ?? 0
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), y = positions.getY(i)
        uv[i * 2] = (x * Math.cos(angle) - y * Math.sin(angle)) * (region.furScale ?? 1)
        uv[i * 2 + 1] = (x * Math.sin(angle) + y * Math.cos(angle)) * (region.furScale ?? 1)
      }
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      return geometry
    })
    return {
      backing,
      corkBacking: basketball ? mapCircularPinBody(backing.clone(), .115, 1.4) : surfaceUV(backing.clone()),
      // The shared domed metal meets the enamel at local z=.038.
      rim: basketball ? mapPinFabric(rimGeometry, rim, .038) : surfaceUV(rimGeometry),
      fabric: materialStudy ? enamel.map((geometry, index) => mapPinFabric(geometry.clone(), design.enamel[index]!.shape)) : [],
      enamel,
      engraving: design.engraving.map(detailGeometry),
      metalDetails: (design.metalDetails ?? []).map(detailGeometry),
    }
  }, [design, settings.pinDesign, materialStudy, rounded, guitar])
  useEffect(() => () => { inscription.height.dispose(); inscription.color.dispose() }, [inscription])
  useEffect(() => () => grain.dispose(), [grain])
  useEffect(() => () => { fur.relief.dispose(); fur.color.dispose() }, [fur])
  useEffect(() => () => {
    geometries.backing.dispose(); geometries.corkBacking.dispose(); geometries.rim.dispose()
    geometries.enamel.forEach(geometry => geometry.dispose())
    geometries.fabric.forEach(geometry => geometry.dispose())
    geometries.engraving.forEach(geometry => geometry.dispose())
    geometries.metalDetails.forEach(geometry => geometry.dispose())
  }, [geometries])

  useFrame((_, delta) => {
    if (settings.motion) time.current += delta
    if (ref.current) {
      ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, settings.freeView ? -.22 - settings.separation * .55 + Math.sin(time.current * .28) * .11 : 0, 7, delta)
      ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, settings.freeView ? .10 + Math.cos(time.current * .24) * .045 : 0, 7, delta)
      ref.current.rotation.z = THREE.MathUtils.damp(ref.current.rotation.z, settings.freeView ? -.06 : 0, 7, delta)
    }
    if (face.current) {
      face.current.position.z = THREE.MathUtils.damp(face.current.position.z, settings.separation * .85, 8, delta)
      face.current.position.x = THREE.MathUtils.damp(face.current.position.x, settings.separation * -.22, 8, delta)
    }
  })

  const locked = settings.pinDesign === 'compass' || settings.pinDesign === 'summit'
  const metal = locked ? '#afb2ad' : METALS[settings.finish] ?? METALS.gold
  const roughness = locked ? .62 : Math.max(.12, settings.roughness)
  const corkBody = settings.pinBodyMaterial === 'cork'
  return <group ref={ref} position={[0, .1, 0]} scale={settings.pinDesign === 'booby' ? 1.10 : 1.20}>
    <mesh geometry={corkBody ? geometries.corkBacking : geometries.backing} castShadow receiveShadow>
      {corkBody ? <><CorkBody attach="material-0" /><CorkBody attach="material-1" /></> : <>
        <meshPhysicalMaterial attach="material-0" color={metal} metalness={1} roughness={Math.min(.65, roughness + .075)} bumpMap={grain} bumpScale={.0014} envMapIntensity={1.15} />
        <meshPhysicalMaterial attach="material-1" color={metal} metalness={1} roughness={Math.min(.75, roughness + .23)} map={inscription.color} bumpMap={inscription.height} bumpScale={.075} envMapIntensity={1.15} />
      </>}
    </mesh>
    <group ref={face}>
      {!locked && <mesh geometry={geometries.rim} position={[0, 0, .097]} castShadow receiveShadow>
        {corkBody ? <CorkBody /> : <meshPhysicalMaterial color={metal} metalness={1} roughness={Math.max(.10, roughness * .75)} bumpMap={grain} bumpScale={.00045} envMapIntensity={1.2} />}
      </mesh>}
      {design.enamel.map((region, index) => {
        const textured = 'texture' in region && region.texture === 'fur'
        const inlay = settings.fabricInlays?.[index]
        return <mesh key={index} geometry={inlay ? geometries.fabric[index] : geometries.enamel[index]} position={[0, 0, .113]} receiveShadow>
          {inlay ? <Suspense fallback={<meshPhysicalMaterial color={inlay.color} roughness={.96} />}><Fabric id={inlay.material} color={inlay.color} size={inlay.size} {...fabricFinish(inlay.material, inlay.relief)} /></Suspense> : <meshPhysicalMaterial key={textured ? `fur-pigment-${region.darkBelow !== undefined}` : region.darkBelow !== undefined ? 'leg-pigment' : 'smooth'} color={region.darkBelow !== undefined ? '#ffffff' : region.color} vertexColors={region.darkBelow !== undefined} map={textured ? fur.color : null} metalness={textured ? .12 : 0} roughness={textured ? .34 : .22} bumpMap={textured ? fur.relief : null} bumpScale={region.furStrength ?? .018} clearcoat={textured ? .32 : 1} clearcoatRoughness={textured ? .22 : .075} ior={1.5} envMapIntensity={textured ? .7 : .8} />}
        </mesh>
      })}
      {geometries.engraving.map((geometry, index) => <mesh key={index} geometry={geometry}>
        <meshStandardMaterial color="#30251b" metalness={.65} roughness={.42} />
      </mesh>)}
      {geometries.metalDetails.map((geometry, index) => <mesh key={index} geometry={geometry}>
        <meshPhysicalMaterial color={metal} metalness={1} roughness={Math.max(.12, roughness * .75)} envMapIntensity={1.2} />
      </mesh>)}
      {settings.pinDesign === 'darkpixl' && <group position={[0, 0, .121]}><PinLogo roughness={roughness} color={metal} /></group>}
    </group>
  </group>
}
