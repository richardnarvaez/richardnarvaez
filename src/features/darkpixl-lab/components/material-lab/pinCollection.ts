export const pinCollection = [
  { id: 'darkpixl', name: 'darkpixl', region: 'emblema-original', description: 'pin-darkpixl-descripcion', story: 'producto-darkpixl', shape: 'forma-hexagono', locked: false, special: false },
  { id: 'dreams', name: 'pin-dreams', region: 'coleccion-de-viajes', description: 'pin-dreams-descripcion', story: 'producto-dreams', shape: 'forma-maleta', locked: false, special: false },
  { id: 'compass', name: 'pin-brujula', region: 'por-descubrir', description: 'pin-brujula-descripcion', story: 'producto-brujula', shape: 'forma-circulo', locked: true, special: false, requirement: 'desbloquear-brujula' },
  { id: 'summit', name: 'pin-cumbre', region: 'por-descubrir', description: 'pin-cumbre-descripcion', story: 'producto-cumbre', shape: 'forma-rombo', locked: true, special: false, requirement: 'desbloquear-cumbre' },
  { id: 'buffalo', name: 'bufalo', region: 'edicion-especial', description: 'pin-bufalo-descripcion', story: 'producto-bufalo', shape: 'edicion-especial', locked: false, special: true },
] as const

export type CollectionPinId = typeof pinCollection[number]['id']

export function getCollectionPin(id: unknown) {
  return pinCollection.find(pin => pin.id === id) ?? pinCollection[0]
}
