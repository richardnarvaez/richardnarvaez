import type { TextureId } from './textureLibrary'

/** Same calibrated relief as the keyboard, driven by the pin's existing slider. */
export function fabricFinish(id: TextureId, strength = .025) {
  const amount = Math.max(0, Math.min(.08, strength)) / .025
  if (id === 'brown-leather') return { relief: .003 * amount, parallax: .006 * amount }
  if (id === 'walnut') return { relief: .0015 * amount, parallax: .002 * amount }
  if (id === 'oak-bark') return { relief: .007 * amount, parallax: .018 * amount }
  const soft = id === 'yellow-felt' || id === 'velvet'
  const cork = id === 'cork'
  const coarse = id === 'orange-cotton' || id === 'chunky-wool' || id === 'purple-boucle'
  return {
    relief: (cork ? .006 : soft ? .004 : coarse ? .008 : .006) * amount,
    parallax: (cork ? .008 : soft ? .006 : coarse ? .028 : .014) * amount,
  }
}

/** Surface response, separate from geometry/relief strength. */
export function fabricSurface(id: TextureId) {
  if (id === 'brown-leather') return { roughness: .68, specularIntensity: .38, sheen: .12, sheenRoughness: .8 }
  if (id === 'walnut') return { roughness: .76, specularIntensity: .3, sheen: 0, sheenRoughness: 1 }
  if (id === 'oak-bark') return { roughness: 1, specularIntensity: .12, sheen: 0, sheenRoughness: 1 }
  return { roughness: id === 'cork' ? 1 : .96, specularIntensity: .12, sheen: id === 'cork' ? 0 : .35, sheenRoughness: .92 }
}
