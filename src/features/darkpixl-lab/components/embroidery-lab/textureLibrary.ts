export const textureLibrary = [
  { id: 'orange-cotton', color: '#fa7027', group: 'reference' },
  { id: 'ivory-satin', color: '#eee8dd', group: 'reference' },
  { id: 'silver-weave', color: '#aaa99d', group: 'reference' },
  { id: 'purple-boucle', color: '#af85dc', group: 'reference' },
  { id: 'red-tatami', color: '#e43543', group: 'reference' },
  { id: 'charcoal-border', color: '#33352f', group: 'reference' },
  { id: 'mint-stitch', color: '#78bfaa', group: 'reference' },
  { id: 'navy-stitch', color: '#243b70', group: 'reference' },
  { id: 'yellow-felt', color: '#d2d944', group: 'reference' },
  { id: 'velvet', color: '#26785f', group: 'exploration' },
  { id: 'denim', color: '#4874a2', group: 'exploration' },
  { id: 'iridescent', color: '#ded9f1', group: 'exploration' },
  { id: 'chunky-wool', color: '#e9dcc4', group: 'exploration' },
  { id: 'brown-leather', color: '#ffffff', group: 'exploration' },
  { id: 'walnut', color: '#ffffff', group: 'exploration' },
  { id: 'oak-bark', color: '#ffffff', group: 'exploration' },
  { id: 'cork', color: '#ffffff', group: 'exploration' },
] as const
export type TextureId = typeof textureLibrary[number]['id']
export function textureUrl(id: TextureId, thumbnail = false) { return `/experiments/darkpixl/images/lab/embroidery/textures/${id}${thumbnail ? '-thumb' : ''}.webp` }
export function heightTextureUrl(id: TextureId) { return ['cork', 'brown-leather', 'walnut', 'oak-bark'].includes(id) ? `/experiments/darkpixl/images/lab/embroidery/textures/${id}-height.webp` : null }

export function roughnessTextureUrl(id: TextureId) { return ['brown-leather', 'walnut', 'oak-bark'].includes(id) ? `/experiments/darkpixl/images/lab/embroidery/textures/${id}-roughness.webp` : null }
