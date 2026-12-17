import * as THREE from 'three'
import { mountainContour, mountainInset, mountainSnow, mountainTrail } from './pinContours.js'

function trace(commands: typeof mountainContour, scale = 1) {
  const shape = new THREE.Shape()
  for (const command of commands) {
    if (command[0] === 'M') shape.moveTo(command[1] * scale, command[2] * scale)
    if (command[0] === 'L') shape.lineTo(command[1] * scale, command[2] * scale)
    if (command[0] === 'Q') shape.quadraticCurveTo(command[1] * scale, command[2] * scale, command[3] * scale, command[4] * scale)
    if (command[0] === 'C') shape.bezierCurveTo(command[1] * scale, command[2] * scale, command[3] * scale, command[4] * scale, command[5] * scale, command[6] * scale)
    if (command[0] === 'Z') shape.closePath()
  }
  return shape
}

export function createMedallionDesign(id: 'dreams' | 'compass' | 'summit') {
  const outline = new THREE.Shape()
  if (id === 'compass') outline.absarc(0, 0, 1.24, 0, Math.PI * 2, false)
  if (id === 'summit') {
    outline.moveTo(.07, 1.27)
    outline.quadraticCurveTo(0, 1.36, -.07, 1.27)
    outline.lineTo(-1.05, .07)
    outline.quadraticCurveTo(-1.11, 0, -1.05, -.07)
    outline.lineTo(-.07, -1.27)
    outline.quadraticCurveTo(0, -1.36, .07, -1.27)
    outline.lineTo(1.05, -.07)
    outline.quadraticCurveTo(1.11, 0, 1.05, .07)
    outline.closePath()
  }
  return id === 'dreams'
    ? { outline: trace(mountainContour), enamel: [{ shape: trace(mountainInset), color: '#e9e5dc' }], engraving: [], metalDetails: [trace(mountainSnow), trace(mountainTrail)] }
    : { outline, enamel: [], engraving: [], metalDetails: [] }
}
