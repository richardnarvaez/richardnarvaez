import { Component, Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Box3, MathUtils, Vector3, type Group } from 'three'
import { PinLighting } from '../material-lab/PinLighting'
import { TravelPin } from '../material-lab/TravelPin'
import { SceneControls } from '../material-lab/SceneControls'

const PIN_CAMERA_DISTANCE = 7.8
const PIN_CAMERA_FOV = 42
const PIN_FRAME_WIDTH = 0.68
const PIN_FRAME_HEIGHT = 0.64

function FramedPin({ children }: { children: ReactNode }) {
  const size = useThree(state => state.size)
  const frame = useRef<Group>(null)
  const pin = useRef<Group>(null)

  useLayoutEffect(() => {
    if (!frame.current || !pin.current || !size.width || !size.height) return
    frame.current.position.set(0, 0, 0)
    frame.current.scale.setScalar(1)
    frame.current.updateWorldMatrix(true, true)
    const bounds = new Box3().setFromObject(pin.current, true)
    const center = bounds.getCenter(new Vector3())
    const extent = bounds.getSize(new Vector3())
    if (extent.x <= 0 || extent.y <= 0) return

    const visibleHeight = 2 * PIN_CAMERA_DISTANCE * Math.tan(MathUtils.degToRad(PIN_CAMERA_FOV / 2))
    const visibleWidth = visibleHeight * size.width / size.height
    const scale = Math.min(visibleWidth * PIN_FRAME_WIDTH / extent.x, visibleHeight * PIN_FRAME_HEIGHT / extent.y)
    frame.current.scale.setScalar(scale)
    frame.current.position.copy(center.multiplyScalar(-scale)).add(new Vector3(0, 0.1, 0))
  }, [size.width, size.height])

  return <group ref={frame}><group ref={pin}>{children}</group></group>
}

function FirstFrames({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  useFrame(({ invalidate }) => {
    if (frames.current < 2) {
      frames.current++
      invalidate()
    } else if (frames.current === 2) {
      frames.current++
      onReady()
    }
  })
  return null
}

class ViewerBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export default function ProfilePinViewer({ design, onReady, onUnavailable }: {
  design: 'dreams' | 'guitar' | 'buffalo'
  onReady: () => void
  onUnavailable: () => void
}) {
  const settings = {
    specimen: 'pin', pinDesign: design, finish: 'gold',
    buffaloPalette: 'ivory', separation: 0, roughness: .28, fabricRoughness: .94,
    fabricContrast: 1, stitches: true, light: 1, wind: 1, motion: false,
    freeView: false, zoomStep: 0, resetKey: 0,
  } as const
  const fallback = <Unavailable report={onUnavailable} />
  return <ViewerBoundary fallback={fallback}>
    <Canvas camera={{ fov: PIN_CAMERA_FOV, position: [0, 0.1, PIN_CAMERA_DISTANCE] }} dpr={[1, 1.5]} frameloop="demand" gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        <PinLighting light={1} />
        <FramedPin><TravelPin settings={settings} /></FramedPin>
        <FirstFrames onReady={onReady} />
      </Suspense>
      <SceneControls locked={false} zoomStep={0} />
    </Canvas>
  </ViewerBoundary>
}


function Unavailable({ report }: { report: () => void }) {
  useEffect(() => report(), [report])
  return null
}
