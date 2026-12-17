import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useLocale, useTranslations } from 'use-intl'
import DraggableSticker from '../pages/dreams/DraggableSticker'
import '../pages/dreams/sticker.css'
import styles from './DreamsPreview.module.css'

export default function DreamsPreview() {
  const t = useTranslations('Lab')
  const locale = useLocale()
  const dreams = useTranslations('Dreams')
  const surface = useRef<HTMLDivElement>(null)
  const [bounds, setBounds] = useState({ width: 0, height: 0 })
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor))

  useEffect(() => {
    const element = surface.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBounds({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const size = Math.max(0, Math.min(240, (bounds.width - 48) / 1.25))
  const maxX = Math.max(0, (bounds.width - size * 1.25) / 2)
  const maxY = Math.max(0, (bounds.height - size * 1.25) / 2)
  const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))
  const position = { x: clamp(offset.x, maxX), y: clamp(offset.y, maxY) }

  return (
    <>
    <article className={styles.preview}>
      <div className={styles.heading}>{t('dreams-sticker-title')}</div>
      <DndContext id="lab-dreams-sticker" sensors={sensors}
        modifiers={[({ transform }) => ({ ...transform, x: clamp(position.x + transform.x, maxX) - position.x, y: clamp(position.y + transform.y, maxY) - position.y })]}
        onDragEnd={({ delta }) => setOffset({ x: clamp(position.x + delta.x, maxX), y: clamp(position.y + delta.y, maxY) })}
        accessibility={{
          screenReaderInstructions: { draggable: dreams('drag-instructions') },
          announcements: {
            onDragStart: () => dreams('drag-start', { id: dreams('travel-airplane') }),
            onDragOver: () => dreams('drag-over', { id: dreams('travel-airplane') }),
            onDragEnd: () => dreams('drag-end', { id: dreams('travel-airplane') }),
            onDragCancel: () => dreams('drag-cancel', { id: dreams('travel-airplane') }),
          },
        }}>
        <div ref={surface} className={styles.surface}>
          {bounds.width > 0 && <DraggableSticker id="airplane" initialPosition={{ x: bounds.width / 2 + position.x, y: bounds.height / 2 + position.y }} size={size / 120} rotation={-12} image="/experiments/darkpixl/stickers/travel-v1/airplane.png" label={dreams('travel-airplane')} peel="nose" />}
        </div>
      </DndContext>
      <div className={styles.caption}>
        <span className={styles.label}>{t('dreams-sticker-instructions')}</span>
      </div>
    </article>
    <a href="https://darkpixl.com/dreams" className={`${styles.preview} ${styles.pagePreview}`} aria-label={t('open-full-view')}>
      <img loading="lazy" src={`/experiments/darkpixl/lab/dreams-header-${locale === 'es' ? 'es' : 'en'}.jpg`} alt={t('dreams-preview-alt')} width={1280} height={762} sizes="(max-width: 680px) 92vw, 640px" className={styles.image} />
      <span className={styles.caption}>
        <span className={styles.label}>{t('project-preview')}</span>
        <span className={styles.open}>{t('open-full-view')} <ArrowUpRight size={16} aria-hidden="true" /></span>
      </span>
    </a>
    </>
  )
}
