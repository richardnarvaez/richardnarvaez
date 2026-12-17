/** Shared commands keep the SVG miniature and the metal solid identical.
 * @typedef {['M' | 'L', number, number] | ['Q', number, number, number, number] | ['C', number, number, number, number, number, number] | ['Z']} ContourCommand
 */

/** @type {ContourCommand[]} */
export const mountainContour = [
  ['M', -1.32, -.95], ['Q', -1.4, -.95, -1.34, -.85],
  ['L', -.30, 1.12], ['Q', -.22, 1.28, -.13, 1.12],
  ['L', .33, .38], ['L', .61, .85], ['Q', .69, 1, .78, .85],
  ['L', 1.35, -.82], ['Q', 1.4, -.95, 1.28, -.95], ['Z'],
]

/** An inset contour retains metal around the concave valley between peaks.
 * @type {ContourCommand[]}
 */
export const mountainInset = [
  ['M', -1.20, -.84], ['Q', -1.25, -.84, -1.20, -.76],
  ['L', -.25, 1.015], ['Q', -.22, 1.07, -.185, 1.015],
  ['L', .265, .295], ['Q', .33, .195, .39, .295],
  ['L', .66, .74], ['Q', .69, .80, .725, .74],
  ['L', 1.20, -.76], ['Q', 1.23, -.84, 1.16, -.84], ['Z'],
]

/** @type {ContourCommand[]} */
export const mountainSnow = [
  ['M', -.54, .41], ['L', -.37, .28], ['L', -.19, .45], ['L', .04, .29],
  ['L', .058, .312], ['L', -.188, .49], ['L', -.37, .315], ['L', -.555, .435], ['Z'],
]

/** @type {ContourCommand[]} */
export const mountainTrail = [
  ['M', -.34, -.80], ['C', -.48, -.60, .21, -.53, .13, -.32],
  ['C', .08, -.20, -.18, -.17, -.04, .03], ['L', -.01, .014],
  ['C', -.14, -.17, .12, -.18, .16, -.31],
  ['C', .25, -.55, -.43, -.63, -.31, -.80], ['Z'],
]

/** @param {ContourCommand[]} commands */
export function contourSvgPath(commands) {
  return commands.map(([command, ...coordinates]) => `${command}${coordinates.join(',')}`).join(' ')
}
