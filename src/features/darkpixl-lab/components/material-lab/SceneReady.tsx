import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'

/** Reveal only after loaders settle and the scene has rendered complete frames. */
export function SceneReady({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    if (useProgress.getState().active) { frames.current = 0; return }
    if (++frames.current >= 3) { done.current = true; onReady() }
  })
  return null
}
