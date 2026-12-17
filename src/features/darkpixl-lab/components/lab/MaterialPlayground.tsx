import * as SelectPrimitive from '@radix-ui/react-select'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useTranslations } from 'use-intl'
import { Check, ChevronDown, ChevronUp, RotateCcw, Rotate3D } from 'lucide-react'
import type { BodyFinish } from '../embroidery-lab/KeyboardScene'
import type { FabricInlay, LabSettings, PinRegion } from '../material-lab/MaterialScene'
import { textureLibrary, textureUrl, type TextureId } from '../embroidery-lab/textureLibrary'
import styles from './MaterialPlayground.module.css'

const Keyboard = lazy(() => import('../embroidery-lab/KeyboardScene'))
const Pin = lazy(() => import('../material-lab/MaterialScene').then(({ MaterialScene }) => ({ default: MaterialScene })))
type ObjectId = 'keyboard' | 'basketball' | 'darkpixl'
const objects: ObjectId[] = ['keyboard', 'basketball', 'darkpixl']
const initialSettings: LabSettings = { specimen: 'pin', pinDesign: 'basketball', finish: 'silver', buffaloPalette: 'ivory', separation: 0, roughness: .24, fabricRoughness: .94, fabricContrast: 1, stitches: true, light: 1, wind: 1, motion: false, freeView: true, zoomStep: 0, resetKey: 0 }
const groupFor = (index: number) => [0, 3, 4, 6].includes(index) ? 1 : 0
function makeInlay(material: TextureId, size = 2.8): FabricInlay {
  return { material, color: textureLibrary.find(item => item.id === material)!.color, size, relief: .025 }
}
function keyboardSize(material: TextureId) {
  return ['cork', 'brown-leather', 'walnut', 'oak-bark', 'velvet', 'yellow-felt'].includes(material) ? 2.3 : 4
}

type SelectOption = { value: string; label: string; texture?: TextureId; color?: string; finish?: BodyFinish }
function Swatch({ option }: { option: SelectOption }) {
  if (!option.texture && !option.color && !option.finish) return null
  return <span aria-hidden="true" className={styles.swatch} data-finish={option.finish} style={{ backgroundColor: option.color }}>
    {option.texture && <img src={textureUrl(option.texture, true)} alt="" width="26" height="26" />}
  </span>
}
function Select({ label, value, options, onChange }: { label: string; value: string; options: SelectOption[]; onChange: (value: string) => void }) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null)
  const selected = options.find(option => option.value === value)
  return <div ref={setPortal} className={styles.selectControl}>
    <SelectPrimitive.Root value={value} onValueChange={onChange}>
      <SelectPrimitive.Trigger className={styles.selectTrigger} aria-label={label}>
        {selected && <Swatch option={selected} />}<SelectPrimitive.Value /><SelectPrimitive.Icon className={styles.selectChevron}><ChevronDown size={16} /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal container={portal}>
        <SelectPrimitive.Content className={styles.selectMenu} position="popper" sideOffset={6} collisionPadding={12}>
          <SelectPrimitive.ScrollUpButton className={styles.scrollButton}><ChevronUp size={14} /></SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className={styles.selectViewport}>
            {options.map(option => <SelectPrimitive.Item key={option.value} value={option.value} textValue={option.label} className={styles.selectOption}>
              <Swatch option={option} /><SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator className={styles.selectedMark}><Check size={15} /></SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>)}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className={styles.scrollButton}><ChevronDown size={14} /></SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  </div>
}

export default function MaterialPlayground() {
  const t = useTranslations('Embroidery')
  const [object, setObject] = useState<ObjectId>('keyboard')
  const [ready, setReady] = useState(false)
  const reveal = useCallback(() => setReady(true), [])
  const [finish, setFinish] = useState<BodyFinish>('silver')
  const [keyMaterial, setKeyMaterial] = useState(() => makeInlay('cork', 2.3))
  const [ballMaterials, setBallMaterials] = useState<[FabricInlay, FabricInlay]>(() => [makeInlay('orange-cotton'), makeInlay('ivory-satin')])
  const [logoMaterials, setLogoMaterials] = useState<Record<number, FabricInlay>>({})
  const [ballGroup, setBallGroup] = useState(0)
  const [logoRegion, setLogoRegion] = useState(0)
  const [regions, setRegions] = useState<PinRegion[]>([])
  const [view, setView] = useState(0)
  const [rear, setRear] = useState(false)
  const [pressed, setPressed] = useState<[boolean, boolean]>([false, false])
  const onRegions = useCallback((value: PinRegion[]) => setRegions(value), [])
  const keyboard = object === 'keyboard', basketball = object === 'basketball'
  const current = keyboard ? keyMaterial : basketball ? ballMaterials[ballGroup]! : logoMaterials[logoRegion]
  const zone = keyboard ? t('studio-keys') : basketball ? t(ballGroup === 0 ? 'inlay-fabric-a' : 'inlay-fabric-b') : t('inlay-panel', { number: logoRegion + 1 })
  const materialName = current ? t(`texture-${current.material}`) : t('inlay-enamel')
  const appliedInlays = basketball ? Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, ballMaterials[groupFor(i)]])) : logoMaterials
  const settings: LabSettings = { ...initialSettings, pinDesign: basketball ? 'basketball' : 'darkpixl', finish: finish === 'cork' ? 'silver' : finish, pinBodyMaterial: finish === 'cork' ? 'cork' : 'metal', fabricInlays: appliedInlays, resetKey: view }

  const release = useCallback(() => setPressed([false, false]), [])
  useEffect(() => {
    window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release); window.addEventListener('blur', release)
    return () => { window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); window.removeEventListener('blur', release) }
  }, [release])
  function setKey(index: number, down: boolean) { setPressed(value => index === 0 ? [down, value[1]] : [value[0], down]) }
  function chooseObject(next: ObjectId) { if (next === object) return; setReady(false); setObject(next); setRegions([]); setRear(false); release(); setView(v => v + 1) }
  function apply(value: FabricInlay) {
    if (keyboard) setKeyMaterial(value)
    else if (basketball) setBallMaterials(previous => ballGroup === 0 ? [value, previous[1]] : [previous[0], value])
    else setLogoMaterials(previous => ({ ...previous, [logoRegion]: value }))
  }
  function chooseMaterial(id: string) {
    if (id === 'enamel') { setLogoMaterials(previous => { const next = { ...previous }; delete next[logoRegion]; return next }); return }
    const material = id as TextureId
    apply({ ...makeInlay(material, keyboard ? keyboardSize(material) : current?.size), relief: current?.relief ?? .025 })
  }
  function edit(changes: Partial<FabricInlay>) { if (current) apply({ ...current, ...changes }) }

  return <section className={styles.studio} aria-label={t('studio-title')}>
    <div className={styles.toolbar}>
      <div className={styles.objects} role="group" aria-label={t('studio-object')}>{objects.map(id => <button key={id} aria-pressed={object === id} onClick={() => chooseObject(id)}>{t(`studio-object-${id}`)}</button>)}</div>
      <span className={styles.live}><i />{t('studio-live')}</span>
    </div>
    <div className={styles.stage} aria-busy={!ready}>
      {!ready && <div className={styles.loading} role="status" aria-label={t('studio-loading')}>
        <svg viewBox="0 0 96 104" width="72" height="78" fill="none" aria-hidden="true">
          <path d="M48 13 80 31 48 49 16 31Z" fill="currentColor" fillOpacity=".05" />
          <path d="M48 49 80 31V69L48 87Z" fill="currentColor" fillOpacity=".09" />
          <path d="M16 31 48 49V87L16 69ZM26 47V63L38 70V54Z" fill="currentColor" fillOpacity=".16" fillRule="evenodd" />
          <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
            <path d="M48 13 80 31V69L48 87 16 69V31Z" />
            <path d="M16 31 48 49 80 31M48 49V87" />
            <path d="M26 47 38 54V70L26 63ZM26 60 30 58V50M30 58 38 63" />
          </g>
        </svg>
      </div>}
      <div className={styles.canvas} data-ready={ready} role="img" aria-label={t(keyboard ? 'studio-keyboard-scene' : 'inlay-scene')}>
        <Suspense fallback={null}>{keyboard ? <Keyboard key={view} onReady={reveal} rear={rear} finish={finish} material={keyMaterial.material} color={keyMaterial.color} size={keyMaterial.size} reliefStrength={keyMaterial.relief} pressed={pressed} setPressed={setKey} /> : <Pin key={object} onReady={reveal} settings={settings} onRegions={onRegions} />}</Suspense>
      </div>
      <div className={styles.stageLabel}><span>{t(`studio-object-${object}`)}</span><small>{materialName}</small></div>
      <div className={styles.viewActions}>
        {keyboard && <button title={t(rear ? 'keyboard-front' : 'keyboard-back')} aria-label={t(rear ? 'keyboard-front' : 'keyboard-back')} onClick={() => setRear(value => !value)}><Rotate3D size={17} /></button>}
        <button title={t('studio-reset-view')} aria-label={t('studio-reset-view')} onClick={() => { setRear(false); release(); setView(v => v + 1) }}><RotateCcw size={16} /></button>
      </div>
      <p className={styles.gesture}>{t(keyboard ? 'studio-keyboard-gesture' : 'studio-pin-gesture')}</p>
    </div>
    <div className={styles.inspector}>
      <div className={styles.primary}>
        {!keyboard && <div className={styles.field}><span>{t('studio-zone')}</span><Select label={t('studio-zone')} value={String(basketball ? ballGroup : logoRegion)} onChange={value => basketball ? setBallGroup(Number(value)) : setLogoRegion(Number(value))} options={basketball ? [0, 1].map(i => ({ value: String(i), label: t(i === 0 ? 'inlay-fabric-a' : 'inlay-fabric-b') })) : (regions.length ? regions : [{ index: 0 }]).map(region => ({ value: String(region.index), label: t('inlay-panel', { number: region.index + 1 }) }))} /></div>}
        <div className={`${styles.field} ${styles.material}`}><span>{t('studio-material')}</span><Select label={t('studio-material')} value={current?.material ?? 'enamel'} onChange={chooseMaterial} options={[
          ...(object === 'darkpixl' ? [{ value: 'enamel', label: t('inlay-enamel'), color: '#eee8dd' }] : []),
          ...textureLibrary.map(item => ({ value: item.id, label: t(`texture-${item.id}`), texture: item.id, color: current?.material === item.id ? current.color : item.color })),
        ]} /></div>
        <div className={styles.field}><span>{t('studio-finish')}</span><Select label={t('studio-finish')} value={finish} onChange={value => setFinish(value as BodyFinish)} options={(['silver', 'gold', 'bronze', 'cork'] as const).map(id => ({ value: id, label: t(`inlay-finish-${id}`), finish: id, ...(id === 'cork' ? { texture: 'cork' as const } : {}) }))} /></div>
      </div>
      <details className={styles.details}>
        <summary>{t('studio-details')}<ChevronDown size={16} /></summary>
        <div className={styles.detailBody}>
          {!keyboard && <div className={styles.regionMap}><svg viewBox="-1.7 -1.7 3.4 3.4" role="group" aria-label={t('inlay-select-panel')}>{regions.map(region => <path key={region.index} role="button" tabIndex={0} aria-label={t('inlay-map-panel', { number: region.index + 1 })} aria-pressed={basketball ? groupFor(region.index) === ballGroup : region.index === logoRegion} onClick={() => basketball ? setBallGroup(groupFor(region.index)) : setLogoRegion(region.index)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basketball ? setBallGroup(groupFor(region.index)) : setLogoRegion(region.index) } }} d={region.path} fillRule="evenodd" />)}</svg><span>{zone}</span></div>}
          <fieldset className={styles.adjustments} disabled={!current}>
            <label className={styles.color}>{t('color')}<input type="color" aria-label={t('custom-color')} disabled={current?.material === 'iridescent'} value={current?.color ?? '#eee8dd'} onChange={e => edit({ color: e.target.value })} /></label>
            <label>{t('stitch-scale')}<span><input type="range" min=".7" max="4" step=".1" value={current?.size ?? 2.8} onChange={e => edit({ size: Number(e.target.value) })} /><output>{Math.round((current?.size ?? 2.8) / 2.8 * 100)}%</output></span></label>
            <label>{t('microrelief')}<span><input type="range" min="0" max=".08" step=".005" value={current?.relief ?? .025} onChange={e => edit({ relief: Number(e.target.value) })} /><output>{Math.round((current?.relief ?? .025) * 1000)}</output></span></label>
          </fieldset>
          {keyboard && <div className={styles.keyActions}><span>{t('studio-press')}</span>{['⌘ Command', 'Return'].map((label, index) => <button key={label} aria-pressed={pressed[index]} onPointerDown={() => setKey(index, true)} onPointerUp={release} onPointerCancel={release} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setKey(index, true) } }} onKeyUp={release} onBlur={release}>{label}</button>)}</div>}
        </div>
      </details>
    </div>
  </section>
}
