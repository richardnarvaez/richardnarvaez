import { LockKeyhole } from 'lucide-react'
import { useTranslations } from 'use-intl'
import { pinCollection, type CollectionPinId } from '../material-lab/pinCollection'
import PinMiniature from './PinMiniature'
import styles from './PinCollection.module.css'

export default function PinCollection({ selected, finish, onSelect }: { selected: CollectionPinId; onSelect: (id: CollectionPinId, href: string) => void; finish: 'gold' | 'silver' | 'bronze' }) {
  const t = useTranslations('Materials')
  const href = (id: CollectionPinId) => id === 'darkpixl' ? '/lab/pins' : `/lab/pins?design=${encodeURIComponent(id)}`

  return <section className={styles.collection} aria-labelledby="pin-collection-title">
    <div className={styles.header}><h3 id="pin-collection-title">{t('tu-coleccion')}</h3><span>{t('coleccion-disponibles', { available: pinCollection.filter(pin => !pin.locked).length, total: pinCollection.length })}</span></div>
    <ul className={styles.grid}>
      {pinCollection.map(pin => <li key={pin.id}>
        <a href={href(pin.id)} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          onSelect(pin.id, href(pin.id))
        }} className={`${styles.pin} ${pin.locked ? styles.locked : ''}`} aria-current={selected === pin.id ? 'true' : undefined} aria-label={`${t(pin.name)} · ${t(pin.locked ? 'bloqueado' : pin.shape)}`}>
          <span className={styles.miniature}><PinMiniature design={pin.id} finish={finish} /></span>
          <span className={styles.name}>{t(pin.name)}{pin.locked && <LockKeyhole size={11} aria-hidden="true" />}</span>
          <span className={styles.status}>{t(pin.locked ? 'bloqueado' : pin.shape)}</span>
        </a>
      </li>)}
    </ul>
  </section>
}
