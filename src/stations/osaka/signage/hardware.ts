import * as T from 'three'
import { Batch, glow, steel } from '../../../core/art.ts'
import { SIGN_THEMES, type SignThemeId } from './palette.ts'

const capGeo = new T.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)

export type HangingHardwareOpts = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly front: T.Material
  readonly back: T.Material
  readonly theme?: SignThemeId
  readonly depth?: number
  readonly ceilingY?: number
  readonly drop?: number
  readonly rods?: number
  readonly trim?: number
  readonly diffuser?: boolean
  readonly rodOffsetRatio?: number
}

// Slim real-world extruded-aluminum double-sided overhead lightbox with
// 4-sided trim bezel, bottom diffuser rail and ceiling-anchored suspension rods.
export function hangingLightbox(b: Batch, o: HangingHardwareOpts) {
  const theme = SIGN_THEMES[o.theme ?? 'jrDark']
  const depth = o.depth ?? 0.108
  const trim = o.trim ?? 0.026
  const u = Math.sin(o.rot)
  const v = Math.cos(o.rot)
  const boxW = o.w + trim * 2
  const boxH = o.h + trim * 2

  b.block(o.x, o.y, o.z, boxW, boxH, depth, theme.cabinet, steel, o.rot)
  // Slim perimeter trim lip on top and bottom + end caps
  for (const s of [-1, 1]) {
    b.block(o.x, o.y + s * (o.h / 2 + trim / 2), o.z, boxW + 0.008, trim, depth + 0.012, theme.frame, steel, o.rot)
    b.block(
      o.x + s * v * (o.w / 2 + trim / 2),
      o.y,
      o.z - s * u * (o.w / 2 + trim / 2),
      trim,
      o.h,
      depth + 0.012,
      theme.frame,
      steel,
      o.rot,
    )
  }
  if (o.diffuser !== false) {
    b.block(o.x, o.y - boxH / 2 - 0.003, o.z, o.w * 0.94, 0.008, depth * 0.44, 0xd8d7cf, steel, o.rot)
  }

  const faceOffset = depth / 2 + 0.005
  b.wall(o.x + u * faceOffset, o.y, o.z + v * faceOffset, o.w, o.h, o.rot, o.front)
  b.wall(o.x - u * faceOffset, o.y, o.z - v * faceOffset, o.w, o.h, o.rot + Math.PI, o.back)

  const topY = o.y + boxH / 2
  const rodTop = o.ceilingY !== undefined ? Math.max(topY + 0.08, o.ceilingY) : topY + (o.drop ?? 1.45)
  const rodCount = o.rods ?? (o.w >= 5.2 ? 3 : 2)
  const ratio = o.rodOffsetRatio ?? 0.37
  const offsets =
    rodCount === 3
      ? [-o.w * ratio, 0, o.w * ratio]
      : rodCount === 1
        ? [0]
        : [-o.w * ratio, o.w * ratio]

  for (const off of offsets) {
    const rx = o.x + v * off
    const rz = o.z - u * off
    b.pipe(rx, topY + 0.01, rz, rx, rodTop, rz, 0.032, theme.rod, steel)
    // Lower mounting clevis collar
    b.block(rx, topY + 0.022, rz, 0.072, 0.044, depth * 0.72, theme.frame, steel, o.rot)
    // Ceiling flange rosette
    if (rodTop - topY > 0.14) {
      b.block(rx, rodTop - 0.004, rz, 0.135, 0.07, 0.135, theme.frame, steel, 0, 0, 0, capGeo)
    }
  }
}

export type WallLightboxOpts = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly front: T.Material
  readonly theme?: SignThemeId
  readonly depth?: number
  readonly trim?: number
  readonly topGlow?: boolean
}

export function wallLightbox(b: Batch, o: WallLightboxOpts) {
  const theme = SIGN_THEMES[o.theme ?? 'jrDark']
  const depth = o.depth ?? 0.082
  const trim = o.trim ?? 0.024
  const u = Math.sin(o.rot)
  const v = Math.cos(o.rot)
  const boxW = o.w + trim * 2
  const boxH = o.h + trim * 2

  b.block(o.x, o.y, o.z, boxW, boxH, depth, theme.cabinet, steel, o.rot)
  for (const s of [-1, 1]) {
    b.block(o.x, o.y + s * (o.h / 2 + trim / 2), o.z, boxW + 0.006, trim, depth + 0.01, theme.frame, steel, o.rot)
    b.block(
      o.x + s * v * (o.w / 2 + trim / 2),
      o.y,
      o.z - s * u * (o.w / 2 + trim / 2),
      trim,
      o.h,
      depth + 0.01,
      theme.frame,
      steel,
      o.rot,
    )
  }
  const faceOffset = depth / 2 + 0.005
  b.wall(o.x + u * faceOffset, o.y, o.z + v * faceOffset, o.w, o.h, o.rot, o.front)
  if (o.topGlow) {
    b.block(o.x + u * (depth / 2 + 0.015), o.y + boxH / 2 + 0.016, o.z + v * (depth / 2 + 0.015), o.w * 0.92, 0.022, 0.04, 0xfaf6ea, glow, o.rot)
  }
}

export type CantileverOpts = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly front: T.Material
  readonly back: T.Material
  readonly mountSide: -1 | 1
  readonly armLength?: number
  readonly theme?: SignThemeId
  readonly depth?: number
}

// Double-sided projecting blade sign anchored horizontally to a column or wall.
export function cantileverLightbox(b: Batch, o: CantileverOpts) {
  const theme = SIGN_THEMES[o.theme ?? 'jrDark']
  const depth = o.depth ?? 0.088
  const trim = 0.022
  const u = Math.sin(o.rot)
  const v = Math.cos(o.rot)
  const boxW = o.w + trim * 2
  const boxH = o.h + trim * 2
  const arm = o.armLength ?? 0.22

  b.block(o.x, o.y, o.z, boxW, boxH, depth, theme.cabinet, steel, o.rot)
  const faceOffset = depth / 2 + 0.005
  b.wall(o.x + u * faceOffset, o.y, o.z + v * faceOffset, o.w, o.h, o.rot, o.front)
  b.wall(o.x - u * faceOffset, o.y, o.z - v * faceOffset, o.w, o.h, o.rot + Math.PI, o.back)

  const edge = o.mountSide * (boxW / 2)
  const wallEnd = o.mountSide * (boxW / 2 + arm)
  for (const dy of [-o.h * 0.34, o.h * 0.34]) {
    b.pipe(
      o.x + v * edge,
      o.y + dy,
      o.z - u * edge,
      o.x + v * wallEnd,
      o.y + dy,
      o.z - u * wallEnd,
      0.032,
      theme.rod,
      steel,
    )
  }
  b.block(o.x + v * wallEnd, o.y, o.z - u * wallEnd, 0.028, boxH * 0.92, depth * 1.15, theme.frame, steel, o.rot)
}

export type DoubleBannerOpts = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly front: T.Material
  readonly back: T.Material
  readonly ceilingY: number
  readonly theme?: SignThemeId
}

// Double-sided hanging architectural banner with independent front & back
// textures so reverse text is never mirrored.
export function doubleBanner(b: Batch, o: DoubleBannerOpts) {
  const theme = SIGN_THEMES[o.theme ?? 'grandFront']
  const u = Math.sin(o.rot)
  const v = Math.cos(o.rot)
  const coreDepth = 0.022
  b.block(o.x, o.y, o.z, o.w + 0.02, o.h + 0.02, coreDepth, theme.cabinet, steel, o.rot)
  for (const s of [-1, 1]) {
    b.block(o.x, o.y + s * (o.h / 2 + 0.032), o.z, o.w + 0.08, 0.056, 0.058, theme.frame, steel, o.rot)
  }
  const faceOff = coreDepth / 2 + 0.005
  b.wall(o.x + u * faceOff, o.y, o.z + v * faceOff, o.w, o.h, o.rot, o.front)
  b.wall(o.x - u * faceOff, o.y, o.z - v * faceOff, o.w, o.h, o.rot + Math.PI, o.back)

  const topY = o.y + o.h / 2 + 0.056
  const rodTop = Math.max(topY + 0.1, o.ceilingY)
  for (const s of [-1, 1]) {
    const rx = o.x + s * v * (o.w * 0.42)
    const rz = o.z - s * u * (o.w * 0.42)
    b.pipe(rx, topY, rz, rx, rodTop, rz, 0.018, theme.rod, steel)
  }
}

export type MonolithOpts = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot: number
  readonly front: T.Material
  readonly back: T.Material
  readonly theme?: SignThemeId
  readonly depth?: number
  readonly plinthH?: number
  readonly faceRatio?: number
}

// Freestanding double-sided architectural outdoor/plaza wayfinding monolith.
export function monolithTotem(b: Batch, o: MonolithOpts) {
  const theme = SIGN_THEMES[o.theme ?? 'osc']
  const depth = o.depth ?? 0.22
  const plinth = o.plinthH ?? 0.16
  const u = Math.sin(o.rot)
  const v = Math.cos(o.rot)
  const bodyH = o.h - plinth

  b.block(o.x, o.y + plinth / 2, o.z, o.w + 0.1, plinth, depth + 0.08, theme.frame, steel, o.rot)
  b.block(o.x, o.y + plinth + bodyH / 2, o.z, o.w, bodyH, depth, theme.cabinet, steel, o.rot)
  b.block(o.x, o.y + o.h + 0.02, o.z, o.w + 0.02, 0.04, depth + 0.02, theme.frame, steel, o.rot)

  const faceW = o.w * 0.9
  const faceH = bodyH * (o.faceRatio ?? 0.84)
  const faceY = o.y + plinth + bodyH - faceH / 2 - bodyH * 0.05
  const faceOff = depth / 2 + 0.006
  b.wall(o.x + u * faceOff, faceY, o.z + v * faceOff, faceW, faceH, o.rot, o.front)
  b.wall(o.x - u * faceOff, faceY, o.z - v * faceOff, faceW, faceH, o.rot + Math.PI, o.back)
}
