import { useRef } from 'react'
import { useTranslations } from 'use-intl'
import { MoveUpRight } from 'lucide-react'
import WorkbenchLens from '../home/WorkbenchLens'
import styles from './LensStudy.module.css'

export default function LensStudy() {
  const t = useTranslations('Lab')
  const sourceRef = useRef<HTMLDivElement>(null)
  return <>
    <div className={styles.workbench}>
      <div ref={sourceRef} className={styles.surface}>
        <div className={styles.grid} aria-hidden="true" />
        <div className={styles.topline}><span>DARKPIXL / OPTICS</span><span>1.65×</span></div>
        <div className={styles.copy}><h2 data-lens-start>{t('look')}<br />{t('closer')}</h2><p>{t('lens-surface-copy')}</p></div>
        <div className={styles.drawing} aria-hidden="true"><img src="/experiments/darkpixl/brand/studies/torus-20.svg" width="280" height="280" alt="" /><span>T(3,4) / FORM STUDY</span></div>
        <span className={styles.microtype}>{t('lens-small-detail')}</span>
        <div className={styles.bottomline}><span>REF. 004 / GLASS & LIGHT</span><span>0 — 1 — 2 — 3</span></div>
      </div>
      <WorkbenchLens sourceRef={sourceRef} />
    </div>
    <p className={styles.hint}><MoveUpRight size={15} aria-hidden="true" />{t('lens-instructions')}</p>
  </>
}
