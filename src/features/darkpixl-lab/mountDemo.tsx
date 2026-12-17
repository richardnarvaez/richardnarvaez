import { createRoot } from 'react-dom/client'

const demos = {
  pins: () => import('./demos/Pins'),
  flags: () => import('./demos/Flags'),
  dreams: () => import('./demos/Dreams'),
  lens: () => import('./demos/Lens'),
  paper: () => import('./demos/Paper'),
  embroidery: () => import('./demos/Materials'),
  'blue-table': () => import('./demos/Blueprint'),
}

export async function mountDemo(name: string, container: HTMLElement, signal: AbortSignal) {
  if (!Object.hasOwn(demos, name)) throw new Error('Unknown Lab demo')

  const { default: Demo } = await demos[name as keyof typeof demos]()
  if (signal.aborted) return

  const root = createRoot(container)
  signal.addEventListener('abort', () => root.unmount(), { once: true })
  root.render(<Demo embedded />)
}
