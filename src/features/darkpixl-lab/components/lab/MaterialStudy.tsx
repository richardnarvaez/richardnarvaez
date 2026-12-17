import { useTranslations } from 'use-intl'
import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, ChevronDown, LockKeyhole, MoveUpRight, Pause, Play, RotateCcw, SlidersHorizontal, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '../ui/button'
import type { LabSettings } from '../material-lab/MaterialScene'
import { getCollectionPin, type CollectionPinId } from '../material-lab/pinCollection'
import PinCollection from './PinCollection'
import styles from './MaterialStudy.module.css'

const MaterialScene = lazy(() => import('../material-lab/MaterialScene').then(({ MaterialScene }) => ({ default: MaterialScene })))
function MaterialsLoading() {
  const t = useTranslations('Materials')
  return <div className={styles.loading}>{t('preparando-el-estudio')}</div>
}
const initial: LabSettings = { specimen: 'pin', finish: 'gold', buffaloPalette: 'ivory', pinDesign: 'darkpixl', separation: 0, roughness: .24, fabricRoughness: .94, fabricContrast: 1, stitches: true, light: 1, wind: 1, motion: true, freeView: false, zoomStep: 0, resetKey: 0 }
const finishes = [['gold', 'oro'], ['silver', 'plata'], ['bronze', 'bronce']] as const

function Slider({ label, value, min = 0, max = 1, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return <label className={styles.slider}><span>{label}<output>{Math.round(value * 100)}%</output></span><input type="range" aria-label={label} min={min} max={max} step={.01} value={value} onChange={e => onChange(Number(e.target.value))} /></label>
}

function readPinDesign() {
  return getCollectionPin(new URLSearchParams(window.location.search).get('design')).id
}

export default function MaterialStudy({ specimen, embedded = false }: { specimen: 'pin' | 'flags'; embedded?: boolean }) {
  const t = useTranslations('Materials')
  const [design, setDesign] = useState(readPinDesign)
  const [settings, setSettings] = useState<LabSettings>(() => ({ ...initial, specimen, pinDesign: design }))
  const [hoverExplode, setHoverExplode] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [background, setBackground] = useState('white')
  const [adjustmentsOpen, setAdjustmentsOpen] = useState(false)
  const update = <K extends keyof LabSettings>(key: K, value: LabSettings[K]) => setSettings(s => ({ ...s, [key]: value }))
  useEffect(() => {
    const onPopState = () => setDesign(readPinDesign())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])
  const selectDesign = (id: CollectionPinId, href: string) => {
    if (id === design) return
    if (!embedded) window.history.pushState(null, '', href)
    setDesign(id)
  }
  useEffect(() => {
    setHovered(false)
    setSettings(s => ({ ...s, pinDesign: design, separation: 0, zoomStep: 0, resetKey: s.resetKey + 1 }))
  }, [design])
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => { if (media.matches) setSettings(s => ({ ...s, motion: false })) }
    apply(); media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [])
  const pin = specimen === 'pin'
  const freeView = !pin || settings.freeView
  const selectedDesign = getCollectionPin(settings.pinDesign)
  const locked = pin && selectedDesign.locked
  const reset = () => {
    setSettings({ ...initial, specimen, pinDesign: settings.pinDesign, motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, resetKey: settings.resetKey + 1 })
    setHoverExplode(false)
    setHovered(false)
    setBackground('white')
  }
  return <div className={styles.study}>
      <article className={styles.lab}>
        <div className={`${styles.stage} ${pin ? styles.pinStage : ''} ${background === 'warm' ? styles.warm : ''}`}>
          <div className={styles.objectCaption}><span className={styles.eyebrow}>{t('vista-interactiva')}</span><span className={styles.liveDot} aria-hidden="true" /></div>
          <div className={styles.canvas} onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true) }} onPointerLeave={() => setHovered(false)} role="img" aria-label={pin ? t(selectedDesign.description) : t('cinco-cintas-de-tejido-mate-en-3d-con-extremos-redondos-en-punta-y-de-doble-punta-arrastra-para')}>
            <Suspense fallback={<MaterialsLoading />}><MaterialScene settings={{ ...settings, separation: pin && !locked && hoverExplode && hovered ? 1 : settings.separation }} /></Suspense>
          </div>
          {!pin && <div className={styles.stageBottom}>
            <span className={styles.gesture}><MoveUpRight size={15} />{freeView ? t('arrastra-y-zoom') : t('arrastra-para-voltear')}</span>
            <div className={styles.stageTools}>
              {freeView && <>
                <Button variant="ghost" size="icon" aria-label={t('alejar')} title={t('alejar')} onClick={() => setSettings(s => ({ ...s, zoomStep: s.zoomStep - 1 }))}><ZoomOut /></Button>
                <Button variant="ghost" size="icon" aria-label={t('acercar')} title={t('acercar')} onClick={() => setSettings(s => ({ ...s, zoomStep: s.zoomStep + 1 }))}><ZoomIn /></Button>
              </>}
              <Button variant="ghost" size="icon" aria-label={settings.motion ? t('pausar-movimiento') : t('activar-movimiento')} title={settings.motion ? t('pausar-movimiento') : t('activar-movimiento')} onClick={() => update('motion', !settings.motion)}>{settings.motion ? <Pause /> : <Play />}</Button>
              <Button variant="ghost" size="icon" aria-label={t('restablecer-estudio')} title={t('restablecer-estudio')} onClick={reset}><RotateCcw /></Button>
            </div>
          </div>}
        </div>
        <div className={styles.productCopy}>
          <span className={styles.eyebrow}>{locked && <LockKeyhole size={11} aria-hidden="true" />}{pin ? t(selectedDesign.region) : t('tejido')}</span>
          <h2>{pin ? t(selectedDesign.name) : t('banderas-de-tela')}</h2>
          <p>{pin ? t(selectedDesign.locked ? selectedDesign.requirement : selectedDesign.story) : t('producto-banderas')}</p>
        </div>
        {pin && <PinCollection selected={selectedDesign.id} finish={settings.finish} onSelect={selectDesign} />}
        <div className={styles.controlBar}>
          {pin ? !locked && <fieldset className={styles.finishes}><legend>{t('acabado')}</legend><div>{finishes.map(([id, label]) => <Button key={id} variant="ghost" aria-pressed={settings.finish === id} onClick={() => update('finish', id)}><i aria-hidden="true" className={styles[id]} />{t(label)}</Button>)}</div></fieldset> : <label className={styles.toggle}><span>{t('costuras')}</span><input type="checkbox" role="switch" checked={settings.stitches} onChange={e => update('stitches', e.target.checked)} /></label>}
          {pin && settings.pinDesign === 'buffalo' && <fieldset className={styles.finishes}><legend>{t('buffalo-palette')}</legend><div>{(['ivory', 'natural'] as const).map(palette => <Button key={palette} variant="ghost" aria-pressed={settings.buffaloPalette === palette} onClick={() => update('buffaloPalette', palette)}>{t(`buffalo-palette-${palette}`)}</Button>)}</div></fieldset>}
          {pin && <label className={`${styles.toggle} ${styles.viewToggle}`}><span>{t('vista-libre')}</span><input type="checkbox" role="switch" checked={settings.freeView} onChange={e => update('freeView', e.target.checked)} /></label>}
          {!locked && <div className={styles.primarySlider}>{pin ? <Slider label={t('separar-capas')} value={settings.separation} onChange={v => update('separation', v)} /> : <Slider label={t('fuerza-del-viento')} value={settings.wind} max={2} onChange={v => update('wind', v)} />}</div>}
          {!locked && <Button variant="ghost" className={styles.adjustmentsButton} aria-expanded={adjustmentsOpen} aria-controls="material-settings" onClick={() => setAdjustmentsOpen(open => !open)}><SlidersHorizontal />{t('ajustes-del-material')}<ChevronDown className={adjustmentsOpen ? styles.chevronOpen : ''} /></Button>}
        </div>
        <div id="material-settings" className={styles.adjustments} hidden={!adjustmentsOpen || locked}>
          {pin && <div className={styles.studyTools}>
            {freeView && <>
              <Button variant="ghost" size="icon" aria-label={t('alejar')} title={t('alejar')} onClick={() => setSettings(s => ({ ...s, zoomStep: s.zoomStep - 1 }))}><ZoomOut /></Button>
              <Button variant="ghost" size="icon" aria-label={t('acercar')} title={t('acercar')} onClick={() => setSettings(s => ({ ...s, zoomStep: s.zoomStep + 1 }))}><ZoomIn /></Button>
            </>}
            <Button variant="ghost" size="icon" aria-label={settings.motion ? t('pausar-movimiento') : t('activar-movimiento')} title={settings.motion ? t('pausar-movimiento') : t('activar-movimiento')} onClick={() => update('motion', !settings.motion)}>{settings.motion ? <Pause /> : <Play />}</Button>
            <Button variant="ghost" size="icon" aria-label={t('restablecer-estudio')} title={t('restablecer-estudio')} onClick={reset}><RotateCcw /></Button>
          </div>}
          {pin ? <Slider label={t('rugosidad')} value={settings.roughness} min={.05} max={.8} onChange={v => update('roughness', v)} /> : <Slider label={t('rugosidad-del-tejido')} value={settings.fabricRoughness} min={.82} max={1} onChange={v => update('fabricRoughness', v)} />}
          <Slider label={t('intensidad-de-luz')} value={settings.light} min={.3} max={1.7} onChange={v => update('light', v)} />
          {!pin && <Slider label={t('contraste-de-luz')} value={settings.fabricContrast} onChange={v => update('fabricContrast', v)} />}
          {pin && <label className={styles.toggle}><span>{t('abrir-al-pasar-el-cursor')}</span><input type="checkbox" role="switch" checked={hoverExplode} onChange={e => setHoverExplode(e.target.checked)} /></label>}
          <fieldset className={styles.backgrounds}><legend>{t('fondo')}</legend><div><Button variant="ghost" aria-label={t('fondo-blanco')} aria-pressed={background === 'white'} onClick={() => setBackground('white')}><i className={styles.whiteSwatch} />{t('blanco')}</Button><Button variant="ghost" aria-label={t('fondo-calido')} aria-pressed={background === 'warm'} onClick={() => setBackground('warm')}><i className={styles.paperSwatch} />{t('papel')}</Button></div></fieldset>
        </div>
      </article>
      <details id="notas" className={styles.notes}>
        <summary>{t('detras-del-material')}<ChevronDown size={17} /></summary>
        <div className={styles.notesGrid}>
          <article><h3>{t('el-blanco-necesita-contraste')}</h3><p>{t('un-estudio-de-luces-crea-bandas-de-reflejo-los-biseles-capturan-esos-brillos-y-dan-espesor-al-m')}</p><a href="https://drei.docs.pmnd.rs/staging/lightformer" target="_blank" rel="noreferrer">{t('iluminacion-de-estudio')}<ArrowUpRight size={14} /></a></article>
          {pin && <article><h3>{t('cada-capa-tiene-su-caracter')}</h3><p>{t('metal-y-esmalte-de-viaje')}</p><a href="https://threejs.org/docs/pages/MeshPhysicalMaterial.html" target="_blank" rel="noreferrer">{t('materiales-fisicos')}<ArrowUpRight size={14} /></a></article>}
          {!pin && <article><h3>{t('la-tela-nunca-es-un-plano')}</h3><p>{t('una-malla-ondulada-una-trama-fina-y-reflejos-suaves-aqui-usamos-ondas-dirigidas-una-simulacion-')}</p><a href="https://threejs.org/docs/pages/PlaneGeometry.html" target="_blank" rel="noreferrer">{t('geometria-de-las-banderas')}<ArrowUpRight size={14} /></a></article>}
        </div>
      </details>
    </div>
}
