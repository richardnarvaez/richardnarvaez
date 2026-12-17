import MaterialStudy from '../components/lab/MaterialStudy'
import { Study } from '../Study'

export default function Pins({ embedded = false }: { embedded?: boolean }) {
  return <Study><MaterialStudy specimen="pin" embedded={embedded} /></Study>
}
