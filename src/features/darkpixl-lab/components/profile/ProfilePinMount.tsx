import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'

const Viewer = lazy(() => import('./ProfilePinViewer'))

type PinSelection = Parameters<typeof Viewer>[0] & { attempt: number }

class LoadingBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function ProfilePinMount() {
  const [selection, setSelection] = useState<PinSelection | null>(null)

  useEffect(() => {
    const host = document.querySelector('#profile-pin-dialog .viewer__model')
    if (!host) return

    const update = (event: Event) => {
      setSelection((event as CustomEvent<PinSelection | null>).detail)
    }
    host.addEventListener('profile-pin:select', update)
    host.dispatchEvent(new Event('profile-pin:ready'))
    return () => host.removeEventListener('profile-pin:select', update)
  }, [])

  return selection && <LoadingBoundary key={selection.attempt} onUnavailable={selection.onUnavailable}>
    <Suspense fallback={null}><Viewer {...selection} /></Suspense>
  </LoadingBoundary>
}
