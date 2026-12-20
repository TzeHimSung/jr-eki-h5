import {
  aspectCanvasSize,
  drawLedGrid,
  signCacheSize,
  signMaterial as kitSignMaterial,
  type SignMaterialOpts as KitSignMaterialOpts,
  type SignMeta as KitSignMeta,
} from '../../../kit/signage/canvas.ts'
import type { Ink } from '../../../kit/signage/types.ts'
import type { SignThemeId } from './palette.ts'

export type SignMeta = KitSignMeta<SignThemeId>
export type SignMaterialOpts = KitSignMaterialOpts<SignThemeId>

export function signMaterial(
  key: string,
  worldW: number,
  worldH: number,
  draw: (ctx: Ink, w: number, h: number) => void,
  opts: SignMaterialOpts = {},
) {
  return kitSignMaterial<SignThemeId>(key, worldW, worldH, draw, opts)
}

export { aspectCanvasSize, signCacheSize, drawLedGrid }
