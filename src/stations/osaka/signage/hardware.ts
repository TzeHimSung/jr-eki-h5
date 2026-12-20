import type { Batch } from '../../../core/art.ts'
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

export function hangingLightbox(b: Batch, o: HangingHardwareOpts) {
  hangingLightboxMesh(b, { ...o, theme: SIGN_THEMES[o.theme ?? 'jrDark'] })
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
