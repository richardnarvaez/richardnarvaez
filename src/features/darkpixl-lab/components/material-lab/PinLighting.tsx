import { Environment, Lightformer } from '@react-three/drei'

export function PinLighting({ light }: { light: number }) {
  return <>
    <ambientLight intensity={.25} />
    <directionalLight position={[-3, 6, 5]} intensity={1.6 * light} />
    <directionalLight position={[2, 3, -5]} intensity={1.3 * light} />
    <Environment resolution={256}>
      <color attach="background" args={['#35383c']} />
      <Lightformer position={[-3, 2.5, 4]} scale={[4, 5, 1]} intensity={3.5 * light} />
      <Lightformer position={[-.5, .5, 6]} scale={[4, 5, 1]} intensity={.3 * light} />
      <Lightformer position={[3, 0, 3]} scale={[.65, 5, 1]} intensity={4 * light} />
      <Lightformer position={[0, -3, 3]} scale={[4, 1, 1]} intensity={1.4 * light} />
      <Lightformer position={[-3, 2, -4]} rotation={[0, Math.PI, 0]} scale={[4, 5, 1]} intensity={3 * light} />
      <Lightformer position={[3, 0, -3]} rotation={[0, Math.PI, 0]} scale={[1, 5, 1]} intensity={2 * light} />
      <Lightformer position={[0, 5, -2]} scale={[5, 2, 1]} intensity={3 * light} />
    </Environment>
  </>
}
