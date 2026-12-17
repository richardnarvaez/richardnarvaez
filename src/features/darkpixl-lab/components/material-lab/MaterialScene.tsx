import { useTranslations } from 'use-intl'
import { Component, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PinLighting } from './PinLighting'
import * as THREE from 'three'
import { FabricRibbons, FabricLighting } from './FabricRibbons'
import { TravelPin } from './TravelPin'
import { SceneReady } from './SceneReady'
import { SceneControls } from './SceneControls'
import type { CollectionPinId } from './pinCollection'
import type { TextureId } from '../embroidery-lab/textureLibrary'

export type PinRegion = { index: number; path: string; area: number }
export type FabricInlay = { material: TextureId; color: string; size: number; relief: number }

export type LabSettings = {
  fabricInlays?: Record<number, FabricInlay>
  pinBodyMaterial?: 'metal' | 'cork'
  specimen: 'pin' | 'flags'
  finish: 'gold' | 'silver' | 'bronze'
  pinDesign: CollectionPinId | 'booby' | 'basketball'
  buffaloPalette: 'ivory' | 'natural'
  separation: number
  roughness: number
  fabricRoughness: number
  fabricContrast: number
  stitches: boolean
  light: number
  wind: number
  motion: boolean
  freeView: boolean
  zoomStep: number
  resetKey: number
}

function SceneError() {
  const t = useTranslations('Materials')
 return <div role="status" style={{ padding: 40 }}>{t('la-vista-3d-necesita-webgl-prueba-con-la-aceleracion-grafica-activada-y-recarga-la-pagina')}</div> }

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <SceneError /> : this.props.children }
}

function ContextMonitor({ onLost }: { onLost: () => void }) {
  const gl = useThree(state => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [gl, onLost])
  return null
}

export function MaterialScene({ settings, onRegions, onReady }: { settings: LabSettings; onReady?: () => void; onRegions?: (regions: PinRegion[]) => void }) {
  const t = useTranslations('Materials')
  const artwork = useMemo(() => ({
    curious: t('fabric-curious'),
    practice: t('fabric-practice'),
    open: t('fabric-open'),
    since: t('fabric-since'),
    explorer: t('fabric-explorer'),
    notes: t('fabric-notes'),
    real: t('fabric-real'),
    off: t('fabric-off'),
    grid: t('fabric-grid'),
    outdoor: t('fabric-outdoor'),
  }), [t])


  const [visible, setVisible] = useState(true)
  const [lost, setLost] = useState(false)
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  if (lost) return <div role="status" style={{ padding: 40 }}>{t('se-perdio-la-conexion-con-la-gpu-recarga-la-pagina-para-volver-al-laboratorio')}</div>
  return <SceneBoundary><Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} frameloop={visible ? 'always' : 'never'} camera={{ position: [0, .3, 7.8], fov: 38 }} gl={{ antialias: true, alpha: true }} fallback={<div>{t('tu-navegador-no-tiene-webgl-disponible')}</div>}>
    {onReady && <SceneReady onReady={onReady} />}
    <ContextMonitor onLost={() => setLost(true)} />
    {settings.specimen === 'pin' ? <PinLighting light={settings.light} /> : <FabricLighting light={settings.light} contrast={settings.fabricContrast} />}
    {settings.specimen === 'pin' ? <TravelPin settings={settings} onRegions={onRegions} /> : <FabricRibbons settings={settings} artwork={artwork} />}
    <SceneControls key={settings.resetKey + settings.specimen} locked={settings.specimen === 'pin' && !settings.freeView} zoomStep={settings.zoomStep} />
  </Canvas></SceneBoundary>
}
