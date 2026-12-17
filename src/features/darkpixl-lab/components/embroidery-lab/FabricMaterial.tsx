import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { textureUrl, heightTextureUrl, roughnessTextureUrl, type TextureId } from './textureLibrary'
import { fabricSurface } from './fabricFinish'
import { applyFabricRelief } from './fabricRelief'

function useFabric(id: TextureId, size: number, detailed: boolean) {
  const heightUrl = heightTextureUrl(id)
  const roughnessUrl = roughnessTextureUrl(id)
  const [source, heightSource, roughnessSource] = useLoader(THREE.TextureLoader, [textureUrl(id), heightUrl ?? textureUrl(id), roughnessUrl ?? textureUrl(id)])
  const maps = useMemo(() => {
    const color = source!.clone()
    let height: THREE.Texture
    if (heightUrl) {
      height = heightSource!.clone()
    } else {
      // A compact non-color height texture is derived locally; no extra download.
      const canvas = document.createElement('canvas')
      const resolution = detailed ? 1024 : 512
      canvas.width = canvas.height = resolution
      const context = canvas.getContext('2d')!
      if (detailed) context.filter = 'blur(0.65px)'
      context.drawImage(source!.image, 0, 0, resolution, resolution)
      const pixels = context.getImageData(0, 0, resolution, resolution).data
      const heights = new Uint8Array(resolution * resolution), histogram = new Uint32Array(256)
      for (let i = 0; i < heights.length; i++) {
        heights[i] = Math.round(pixels[i * 4]! * .2126 + pixels[i * 4 + 1]! * .7152 + pixels[i * 4 + 2]! * .0722)
        histogram[heights[i]!]!++
      }
      if (detailed) {
        // Neutral color bases have lifted shadows for tinting. Recover their
        // usable relief range without letting a few extreme pixels dominate.
        let low = 0, high = 255, count = 0
        const tail = heights.length * .02
        while (low < 254 && count + histogram[low]! < tail) count += histogram[low++]!
        count = 0
        while (high > low + 1 && count + histogram[high]! < tail) count += histogram[high--]!
        const range = Math.max(32, high - low)
        for (let i = 0; i < heights.length; i++) heights[i] = THREE.MathUtils.clamp((heights[i]! - low) / range * 255, 0, 255)
      }
      height = new THREE.DataTexture(heights, resolution, resolution, THREE.RedFormat)
      height.flipY = true
    }
    height.generateMipmaps = true
    height.minFilter = THREE.LinearMipmapLinearFilter
    height.magFilter = THREE.LinearFilter
    const roughness = roughnessUrl ? roughnessSource!.clone() : null
    for (const texture of [color, height, ...(roughness ? [roughness] : [])]) {
      texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping
      texture.repeat.set(1 / size, 1 / size)
      texture.offset.set(.5, .5)
      texture.anisotropy = detailed ? 8 : 4
      texture.needsUpdate = true
    }
    color.colorSpace = THREE.SRGBColorSpace
    height.colorSpace = THREE.NoColorSpace
    if (roughness) roughness.colorSpace = THREE.NoColorSpace
    return { color, height, roughness }
  }, [source, heightSource, heightUrl, roughnessSource, roughnessUrl, size, detailed])
  useEffect(() => () => { maps.color.dispose(); maps.height.dispose(); maps.roughness?.dispose() }, [maps])
  return maps
}
export function Fabric({ id, color, size, relief, attach, parallax = 0 }: { id: TextureId; color: string; size: number; relief: number; attach?: string; parallax?: number }) {
  const maps = useFabric(id, size, parallax > 0)
  return <meshPhysicalMaterial key={`relief-v3:${id}:${parallax}`} attach={attach} color={id === 'iridescent' ? '#ffffff' : color} map={maps.color} bumpMap={maps.height} bumpScale={relief} roughnessMap={maps.roughness} metalness={0} {...fabricSurface(id)} sheenColor={color} onBeforeCompile={shader => { if (parallax > 0) applyFabricRelief(shader, parallax) }} customProgramCacheKey={() => parallax > 0 ? 'textile-parallax-v3' : 'textile-bump-v1'} />
}
