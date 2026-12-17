import { useTranslations } from 'use-intl'
import PaperBlueprint from '../ui/PaperBlueprint'
import styles from './PaperStudy.module.css'

export default function PaperStudy() {
  const t = useTranslations('Lab')
  return <figure className={styles.study}>
    <div className={styles.surface}>
      <PaperBlueprint className={styles.sheet} label={t('paper-label')} edition="darkpixl / paper" animated />
    </div>
  </figure>
}
