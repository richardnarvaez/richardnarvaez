import { useTranslations } from 'use-intl'
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type SyntheticEvent } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { createStickerFoldGeometry, measureStickerFoldProjection, type StickerFoldProjection } from './stickerFoldGeometry'

interface DraggableStickerProps {
  id: string
  initialPosition: { x: number; y: number }
  size?: number
  rotation?: number
  image: string
  label?: string
  peel?: 'nose'
  isVisible?: boolean
}

// Sample alpha once at load; the invisible handle follows the silhouette and holes.
function imageGeometry(image: HTMLImageElement) {
  const resolution = 96
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = resolution
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return { path: '', projection: null }
  const scale = resolution / Math.max(image.naturalWidth, image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  context.drawImage(image, (resolution - width) / 2, (resolution - height) / 2, width, height)
  const { data } = context.getImageData(0, 0, resolution, resolution)
  let path = ''
  const unit = 1 / resolution
  for (let y = 0; y < resolution; y++) {
    let x = 0
    while (x < resolution) {
      if ((data[(y * resolution + x) * 4 + 3] ?? 0) < 32) {
        x++
        continue
      }
      const start = x
      while (x < resolution && (data[(y * resolution + x) * 4 + 3] ?? 0) >= 32) x++
      path += `M${start * unit},${y * unit}h${(x - start) * unit}v${unit}h${-(x - start) * unit}Z`
    }
  }
  return { path, projection: measureStickerFoldProjection(data, resolution, resolution) }
}

export default function DraggableSticker({
  id,
  initialPosition,
  size = 1,
  rotation = 0,
  image,
  label,
  peel,
  isVisible = true,
}: DraggableStickerProps) {
  const t = useTranslations('Dreams')
  const clipId = useId().replace(/:/g, '')
  const imageRef = useRef<HTMLImageElement>(null)
  const pendingFoldRef = useRef<{ slope: number; angle: number; depth: number } | null>(null)
  const foldFrameRef = useRef<number | null>(null)
  const [fold, setFold] = useState({ slope: 0, angle: 0, depth: 28 })
  const [isHovered, setIsHovered] = useState(false)
  const [isPressed, setIsPressed] = useState(false)
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false)
  const [hitArea, setHitArea] = useState<{ image: string; path: string; projection: StickerFoldProjection | null } | null>(null)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({ id, disabled: !isVisible })
  const scaledSize = 120 * size
  const path = hitArea?.image === image ? hitArea.path : ''
  const noseFold = peel === 'nose' && hitArea?.image === image && hitArea.projection
    ? createStickerFoldGeometry(hitArea.projection, isDragging || isPressed ? .18 : isHovered || isKeyboardFocused ? .12 : 0, scaledSize)
    : null

  useEffect(() => {
    const loadedImage = imageRef.current
    // Cached images may finish loading before React attaches onLoad.
    if (loadedImage?.complete && loadedImage.naturalWidth > 0) {
      setHitArea({ image, ...imageGeometry(loadedImage) })
    }
  }, [image])

  useEffect(() => {
    if (!isPressed) return
    const release = () => setIsPressed(false)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [isPressed])

  useEffect(() => () => {
    if (foldFrameRef.current !== null) cancelAnimationFrame(foldFrameRef.current)
  }, [])

  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    setHitArea({ image, ...imageGeometry(event.currentTarget) })
  }

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (isDragging || event.pointerType === 'touch') return
    // Undo the visual rotation to keep the crease aligned with the cursor.
    const wrapper = event.currentTarget.closest('[data-sticker-id]')
    if (!wrapper) return
    const rect = wrapper.getBoundingClientRect()
    const dx = event.clientX - rect.left - rect.width / 2
    const dy = event.clientY - rect.top - rect.height / 2
    const angle = rotation * Math.PI / 180
    const x = Math.max(0, Math.min(1, .5 + (dx * Math.cos(angle) + dy * Math.sin(angle)) / scaledSize))
    const y = Math.max(0, Math.min(1, .5 + (-dx * Math.sin(angle) + dy * Math.cos(angle)) / scaledSize))
    const slope = (x - .5) * 28
    pendingFoldRef.current = {
      slope,
      angle: Math.atan(slope / 100) * 180 / Math.PI,
      depth: 24 + (1 - y) * 10,
    }
    if (foldFrameRef.current === null) {
      foldFrameRef.current = requestAnimationFrame(() => {
        if (pendingFoldRef.current) setFold(pendingFoldRef.current)
        foldFrameRef.current = null
      })
    }
  }

  const style: CSSProperties = {
    position: 'absolute',
    left: initialPosition.x - scaledSize / 2,
    top: initialPosition.y - scaledSize / 2,
    width: scaledSize,
    height: scaledSize,
    transform: CSS.Translate.toString(transform),
    zIndex: isDragging ? 50 : 1,
    pointerEvents: 'none',
  }

  return (
    <div ref={setNodeRef} style={style} data-sticker-id={id}>
      <div
        className={`sticker-container${isVisible ? ' visible' : ''}${isPressed ? ' is-pressed' : ''}${isDragging ? ' is-dragging' : ''}`}
        style={{
          '--sticker-rotation': `${rotation}deg`,
          '--sticker-mask': `url("${image}")`,
          '--sticker-hover-slope': `${fold.slope}%`,
          '--sticker-hover-angle': `${fold.angle}deg`,
          '--sticker-hover-peel': `${fold.depth}%`,
        } as CSSProperties}
      >
        <svg width="0" height="0" aria-hidden="true" className="sticker-hit-defs">
          <defs><clipPath id={clipId} clipPathUnits="objectBoundingBox"><path d={path} /></clipPath></defs>
        </svg>
        <div className="sticker-face" style={noseFold ? { clipPath: noseFold.frontClipPath } : undefined}>
          <img ref={imageRef} src={image} alt="" aria-hidden="true" className="sticker-image" draggable={false} onLoad={handleImageLoad} />
        </div>
        <div className="sticker-fold-shadow" aria-hidden="true">
          <div className="sticker-fold" style={noseFold ? { clipPath: noseFold.foldClipPath, transform: noseFold.transform } : undefined}>
            <div className="sticker-back" style={noseFold ? { background: noseFold.gradientStops } : undefined}>
              <img src={image} alt="" className="sticker-back-print" draggable={false} />
            </div>
          </div>
        </div>
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="sticker-hitarea"
          style={{ clipPath: `url(#${clipId})`, pointerEvents: path && isVisible ? 'auto' : 'none' }}
          {...listeners}
          {...attributes}
          onPointerDownCapture={() => setIsPressed(true)}
          onPointerUpCapture={() => setIsPressed(false)}
          onPointerCancelCapture={() => setIsPressed(false)}
          onPointerMove={handlePointerMove}
          onPointerEnter={(event) => setIsHovered(event.pointerType !== 'touch')}
          onPointerLeave={() => setIsHovered(false)}
          onFocus={(event) => setIsKeyboardFocused(event.currentTarget.matches(':focus-visible'))}
          onBlur={() => setIsKeyboardFocused(false)}
          aria-label={label ? `${t('draggable-sticker')}: ${label}` : t('draggable-sticker')}
          aria-roledescription={t('draggable-sticker')}
          tabIndex={isVisible ? 0 : -1}
        />
      </div>
    </div>
  )
}
