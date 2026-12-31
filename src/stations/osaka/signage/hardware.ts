import { type Batch, steel } from '../../../core/art.ts'
import { localPoint } from '../../../core/world.ts'
import {
  cantileverLightboxMesh,
  doubleBannerMesh,
  hangingLightboxMesh,
  monolithTotemMesh,
  wallLightboxMesh,
  type CantileverSpec,
  type DoubleBannerSpec,
  type HangingHardwareSpec,
  type MonolithSpec,
  type WallLightboxSpec,
} from '../../../kit/signage/hardware.ts'
import { SIGN_THEMES, type SignThemeId } from './palette.ts'

export type HangingHardwareOpts = Omit<HangingHardwareSpec, 'theme'> & { readonly theme?: SignThemeId }
export type WallLightboxOpts = Omit<WallLightboxSpec, 'theme'> & { readonly theme?: SignThemeId }
export type CantileverOpts = Omit<CantileverSpec, 'theme'> & { readonly theme?: SignThemeId }
export type DoubleBannerOpts = Omit<DoubleBannerSpec, 'theme'> & { readonly theme?: SignThemeId }
export type MonolithOpts = Omit<MonolithSpec, 'theme'> & { readonly theme?: SignThemeId }

type Suspension = {
  x: number
  z: number
  rot: number
  top: number
  ceiling: number
  offsets: readonly number[]
  floor?: number
}

function mount(b: Batch, spec: Suspension, kitStems: boolean) {
  const { x, z, rot, top, ceiling, offsets, floor = 0 } = spec
  if (ceiling - top < 0.025) return
  function flange(X: number, Z: number) {
    b.block(X, ceiling - 0.012, Z, 0.174, 0.024, 0.144, 0xa0a4a3, steel, rot)
  }
  for (const u of offsets) {
    const [X, Z] = localPoint(x, z, rot, u, 0)
    if (!kitStems) b.pipe(X, top, Z, X, ceiling, Z, 0.044, 0x52575e, steel, false, true)
    flange(X, Z)
  }
  // Leave room for the centre stem on a three-rod sign. Short drops get
  // separate anchors; on narrow signs the V shares the outer plates.
  const span = Math.max(...offsets.map(Math.abs))
  const high = ceiling - 0.019
  const low = Math.max(floor + 3.25, top + 0.029, high - span + 0.09)
  const rise = high - low
  if (rise < 0.16) return
  const shared = span - rise < 0.28
  const anchor = shared ? span : rise + 0.09
  if (low > top + 0.032)
    b.block(x, low - 0.024, z, 2 * span + 0.03, 0.034, 0.048, 0x51575a, steel, rot)
  for (const s of [-1, 1]) {
    // Equal run and rise produce 45 degrees in the board's own plane.
    const [a, c] = localPoint(x, z, rot, s * (anchor - rise), 0)
    const [X, Z] = localPoint(x, z, rot, s * anchor, 0)
    if (!shared) flange(X, Z)
    b.pipe(a, low, c, X, high, Z, 0.027, 0x7f888b, steel, false, !kitStems)
    b.block(a, low - 0.012, c, 0.079, 0.04, 0.069, 0x51575a, steel, rot)
  }
}

export function jrSuspension(b: Batch, spec: Suspension) {
  mount(b, spec, false)
}

export function hangingLightbox(b: Batch, o: HangingHardwareOpts) {
  const id = o.theme ?? 'jrDark'
  const theme = SIGN_THEMES[id]
  if (id !== 'jrDark' && id !== 'jrExit' && id !== 'jrGreen' && id !== 'jrWhite') {
    hangingLightboxMesh(b, { ...o, theme })
    return
  }
  // Specify the JR mounting pitch once for both the kit's stems and their plates.
  const { w, rodOffsetRatio = 0.37, trim = 0.026, rods = w >= 5.2 ? 3 : 2 } = o
  const top = o.y + o.h / 2 + trim
  const ceiling = o.ceilingY ?? top + (o.drop ?? 1.45)
  hangingLightboxMesh(b, { ...o, theme, trim, rods, rodOffsetRatio, ceilingY: ceiling })
  const u = w * rodOffsetRatio
  const offsets = rods === 1 ? [0] : rods === 3 ? [-u, 0, u] : [-u, u]
  mount(b, { ...o, offsets, top, ceiling }, true)
}

export function wallLightbox(b: Batch, o: WallLightboxOpts) {
  wallLightboxMesh(b, { ...o, theme: SIGN_THEMES[o.theme ?? 'jrDark'] })
}

export function cantileverLightbox(b: Batch, o: CantileverOpts) {
  cantileverLightboxMesh(b, { ...o, theme: SIGN_THEMES[o.theme ?? 'jrDark'] })
}

export function doubleBanner(b: Batch, o: DoubleBannerOpts) {
  doubleBannerMesh(b, { ...o, theme: SIGN_THEMES[o.theme ?? 'grandFront'] })
}

export function monolithTotem(b: Batch, o: MonolithOpts) {
  monolithTotemMesh(b, { ...o, theme: SIGN_THEMES[o.theme ?? 'osc'] })
}
