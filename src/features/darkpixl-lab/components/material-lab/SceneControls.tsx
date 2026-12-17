import { useEffect, useRef, type ComponentRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { pinSnapTarget, stepPinSpring } from './pinViewMotion'

const NORMAL_VIEW_DISTANCE = 7.8

export function SceneControls({ locked, zoomStep }: { locked: boolean; zoomStep: number }) {
  const camera = useThree(state => state.camera)
  const gl = useThree(state => state.gl)
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const spring = useRef({ position: 0, velocity: 0, target: 0, active: false })
  const reducedMotion = useRef(false)
  const previousZoom = useRef(zoomStep)
  const offset = useRef(new THREE.Vector3())

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { reducedMotion.current = media.matches }
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    camera.position.set(0, .1, NORMAL_VIEW_DISTANCE)
    controls.current?.target.set(0, .1, 0)
    controls.current?.update()
  }, [camera])

  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    orbit.update()
    const angle = orbit.getAzimuthalAngle()
    spring.current = { position: angle, velocity: 0, target: pinSnapTarget(angle), active: locked }
  }, [locked])

  useEffect(() => {
    const steps = zoomStep - previousZoom.current
    previousZoom.current = zoomStep
    const orbit = controls.current
    if (!orbit || locked || !steps) return
    offset.current.copy(camera.position).sub(orbit.target)
    const distance = THREE.MathUtils.clamp(offset.current.length() * .82 ** steps, 3.5, 13)
    camera.position.copy(orbit.target).add(offset.current.setLength(distance))
    orbit.update()
  }, [camera, locked, zoomStep])

  useEffect(() => {
    if (!locked) return
    const canvas = gl.domElement
    let gesture: { id: number; x: number; y: number; dragged: boolean } | null = null
    const start = (event: PointerEvent) => {
      gesture = event.isPrimary && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false }
        : null
    }
    const move = (event: PointerEvent) => {
      if (gesture && event.pointerId === gesture.id && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6) gesture.dragged = true
    }
    const cancel = () => { gesture = null }
    const flip = (event: MouseEvent) => {
      const tap = gesture
      gesture = null
      if (!tap || tap.dragged || Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 6 || !controls.current) return
      const angle = controls.current.getAzimuthalAngle()
      spring.current = { position: angle, velocity: 0, target: pinSnapTarget(angle) + Math.PI, active: true }
    }
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointercancel', cancel)
    canvas.addEventListener('click', flip)
    return () => {
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('click', flip)
    }
  }, [gl, locked])

  useFrame((_, delta) => {
    const orbit = controls.current, state = spring.current
    if (!orbit || !locked || !state.active) return
    const next = stepPinSpring(state.position, state.velocity, state.target, Math.min(delta, .05))
    state.position = next.position
    state.velocity = next.velocity
    if (reducedMotion.current || (Math.abs(state.position - state.target) < .0001 && Math.abs(state.velocity) < .001)) {
      state.position = state.target
      state.velocity = 0
      state.active = false
    }
    const radius = camera.position.distanceTo(orbit.target)
    camera.position.set(orbit.target.x + Math.sin(state.position) * radius, orbit.target.y, orbit.target.z + Math.cos(state.position) * radius)
    orbit.update()
  })

  return <OrbitControls ref={controls} makeDefault enablePan={false} enableZoom={!locked}
    enableDamping={!locked} dampingFactor={.09}
    minDistance={locked ? NORMAL_VIEW_DISTANCE : 3.5} maxDistance={locked ? NORMAL_VIEW_DISTANCE : 13}
    minPolarAngle={locked ? Math.PI / 2 : .01} maxPolarAngle={locked ? Math.PI / 2 : Math.PI - .01}
    onStart={() => { spring.current.active = false }}
    onEnd={() => {
      if (!locked || !controls.current) return
      const angle = controls.current.getAzimuthalAngle()
      spring.current = { position: angle, velocity: 0, target: pinSnapTarget(angle), active: true }
    }} />
}
