import * as THREE from 'three'

/** A single die-cut silhouette, with five generously sized enamel cells. */
export function createBoobyDesign(): {
  outline: THREE.Shape
  enamel: Array<{ shape: THREE.Shape; color: string }>
  engraving: THREE.Shape[]
} {
  const outline = new THREE.Shape()
  outline.moveTo(.13, 1.43)
  outline.bezierCurveTo(.34, 1.47, .52, 1.36, .56, 1.20)
  outline.lineTo(1.11, .99)
  outline.quadraticCurveTo(1.18, .95, 1.10, .93)
  outline.lineTo(.53, .97)
  outline.bezierCurveTo(.43, .83, .40, .67, .44, .48)
  outline.bezierCurveTo(.49, .25, .62, -.06, .59, -.34)
  outline.bezierCurveTo(.57, -.53, .48, -.70, .36, -.79)
  outline.lineTo(.37, -1.03)
  outline.quadraticCurveTo(.51, -1.08, .68, -1.19)
  outline.quadraticCurveTo(.75, -1.25, .66, -1.29)
  outline.quadraticCurveTo(.54, -1.32, .43, -1.29)
  outline.quadraticCurveTo(.33, -1.39, .26, -1.33)
  outline.lineTo(.11, -1.22)
  outline.quadraticCurveTo(.07, -1.17, .12, -1.11)
  outline.lineTo(.15, -.84)
  outline.quadraticCurveTo(.01, -.88, -.13, -.84)
  outline.lineTo(-.13, -1.05)
  outline.quadraticCurveTo(-.05, -1.10, -.08, -1.19)
  outline.lineTo(-.18, -1.32)
  outline.quadraticCurveTo(-.23, -1.38, -.30, -1.32)
  outline.lineTo(-.40, -1.27)
  outline.quadraticCurveTo(-.54, -1.31, -.67, -1.27)
  outline.quadraticCurveTo(-.75, -1.23, -.67, -1.18)
  outline.lineTo(-.37, -1.05)
  outline.lineTo(-.32, -.78)
  outline.quadraticCurveTo(-.47, -.75, -.55, -.65)
  outline.lineTo(-.86, -.83)
  outline.quadraticCurveTo(-.96, -.87, -.91, -.75)
  outline.lineTo(-.76, -.40)
  outline.bezierCurveTo(-.76, -.01, -.66, .33, -.39, .59)
  outline.bezierCurveTo(-.27, .73, -.30, .97, -.23, 1.16)
  outline.bezierCurveTo(-.18, 1.32, -.03, 1.41, .13, 1.43)
  outline.closePath()

  const breast = new THREE.Shape()
  breast.moveTo(.13, 1.365)
  breast.bezierCurveTo(.29, 1.395, .45, 1.315, .48, 1.17)
  breast.quadraticCurveTo(.50, 1.09, .45, 1.015)
  breast.bezierCurveTo(.36, .83, .33, .66, .375, .465)
  breast.bezierCurveTo(.425, .22, .55, -.06, .52, -.33)
  breast.bezierCurveTo(.49, -.59, .31, -.77, .09, -.79)
  breast.quadraticCurveTo(-.20, -.82, -.41, -.66)
  // This sweeping edge is the metal partition between breast and folded wing.
  breast.bezierCurveTo(-.15, -.55, .02, -.37, .05, -.12)
  breast.bezierCurveTo(.09, .18, -.02, .40, -.30, .58)
  breast.bezierCurveTo(-.20, .77, -.23, .99, -.16, 1.15)
  breast.bezierCurveTo(-.11, 1.28, .00, 1.35, .13, 1.365)
  breast.closePath()

  const wing = new THREE.Shape()
  wing.moveTo(-.355, .525)
  wing.bezierCurveTo(-.12, .40, .01, .17, -.015, -.095)
  wing.bezierCurveTo(-.045, -.39, -.23, -.52, -.53, -.59)
  wing.lineTo(-.80, -.75)
  wing.quadraticCurveTo(-.72, -.55, -.695, -.395)
  wing.bezierCurveTo(-.70, -.02, -.60, .28, -.355, .525)
  wing.closePath()

  const beak = new THREE.Shape()
  beak.moveTo(.56, 1.125)
  beak.lineTo(.965, .975)
  beak.lineTo(.565, 1.018)
  beak.quadraticCurveTo(.585, 1.07, .56, 1.125)
  beak.closePath()

  const leftFoot = new THREE.Shape()
  leftFoot.moveTo(-.255, -.83)
  leftFoot.lineTo(-.195, -.85)
  leftFoot.lineTo(-.195, -1.073)
  leftFoot.quadraticCurveTo(-.20, -1.105, -.151, -1.136)
  leftFoot.quadraticCurveTo(-.127, -1.16, -.156, -1.201)
  leftFoot.lineTo(-.219, -1.282)
  leftFoot.quadraticCurveTo(-.231, -1.296, -.261, -1.27)
  leftFoot.lineTo(-.39, -1.21)
  leftFoot.quadraticCurveTo(-.49, -1.247, -.58, -1.229)
  leftFoot.quadraticCurveTo(-.60, -1.224, -.576, -1.213)
  leftFoot.lineTo(-.319, -1.104)
  leftFoot.quadraticCurveTo(-.294, -1.092, -.292, -1.052)
  leftFoot.lineTo(-.255, -.83)
  leftFoot.closePath()

  const rightFoot = new THREE.Shape()
  rightFoot.moveTo(.22, -.862)
  rightFoot.lineTo(.291, -.824)
  rightFoot.lineTo(.306, -1.063)
  rightFoot.quadraticCurveTo(.31, -1.09, .345, -1.098)
  rightFoot.quadraticCurveTo(.455, -1.126, .59, -1.212)
  rightFoot.quadraticCurveTo(.622, -1.234, .589, -1.238)
  rightFoot.quadraticCurveTo(.50, -1.25, .426, -1.226)
  rightFoot.quadraticCurveTo(.409, -1.22, .39, -1.24)
  rightFoot.lineTo(.315, -1.284)
  rightFoot.quadraticCurveTo(.30, -1.29, .278, -1.273)
  rightFoot.lineTo(.184, -1.202)
  rightFoot.quadraticCurveTo(.165, -1.185, .184, -1.155)
  rightFoot.quadraticCurveTo(.21, -1.116, .209, -1.068)
  rightFoot.lineTo(.22, -.862)
  rightFoot.closePath()

  const eye = new THREE.Shape()
  eye.absellipse(.335, 1.18, .024, .026, 0, Math.PI * 2, false, 0)

  return {
    outline,
    enamel: [
      { shape: breast, color: '#ece8dd' },
      { shape: wing, color: '#51483d' },
      { shape: beak, color: '#9da5a0' },
      { shape: leftFoot, color: '#52a6b4' },
      { shape: rightFoot, color: '#52a6b4' },
    ],
    engraving: [eye],
  }
}
