import * as T from 'three'
import { Batch } from '../../../core/art.ts'
import { label } from '../../../core/canvas.ts'
import { signMaterial } from './canvas.ts'
import {
  drawArrow,
  drawExitCodeBox,
  drawFloorCircle,
  drawOperatorBadge,
  drawPictogram,
  reverseArrow,
  type ArrowDir,
  type PictogramKind,
} from './glyphs.ts'
import {
  cantileverLightbox,
  doubleBanner,
  hangingLightbox,
  monolithTotem,
  wallLightbox,
} from './hardware.ts'
import { SIGN_THEMES, type OperatorBadgeId, type SignThemeId } from './palette.ts'

export type SignFaceSpec = {
  readonly jp: string
  readonly en?: string
  readonly sub?: string
  readonly arrow?: ArrowDir
  readonly arrowSide?: 'left' | 'right'
  readonly exitCode?: string
  readonly floor?: string
  readonly badges?: readonly OperatorBadgeId[]
  readonly icons?: readonly PictogramKind[]
  readonly theme?: SignThemeId
  readonly align?: 'left' | 'center'
}

// Draws any operator-branded wayfinding face at exact world aspect ratio,
// completely replacing legacy art.ts board() and navy/orange hanging().
export function umedaFaceMaterial(
  face: SignFaceSpec,
  worldW: number,
  worldH: number,
  defaultTheme: SignThemeId,
  name = '',
  lit = true,
): T.MeshBasicMaterial {
  const themeId = face.theme ?? defaultTheme
  const t = SIGN_THEMES[themeId]
  const key = [
    'umeda-face',
    themeId,
    face.jp,
    face.en ?? '',
    face.sub ?? '',
    face.arrow ?? '',
    face.arrowSide ?? '',
    face.exitCode ?? '',
    face.floor ?? '',
    (face.badges ?? []).join(','),
    (face.icons ?? []).join(','),
    face.align ?? 'left',
  ].join('|')

  const texts = [face.jp]
  if (face.en) texts.push(face.en)
  if (face.sub) texts.push(face.sub)
  if (face.exitCode) texts.push(face.exitCode)
  if (face.floor) texts.push(face.floor)

  return signMaterial(
    key,
    worldW,
    worldH,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, t.bg)
      grad.addColorStop(1, t.bgLo)
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)

      if (t.topStripe) {
        c.fillStyle = t.topStripe
        c.fillRect(0, 0, w, Math.max(4, h * 0.065))
      }

      const pad = Math.max(12, Math.min(w * 0.06, h * 0.22))
      const topOff = t.topStripe ? h * 0.03 : 0
      const cy = h * 0.5 + topOff
      let left = pad
      let right = w - pad

      // Compact vertical / square face layout (e.g. tall totems or narrow plates)
      const vertical = h > w * 0.9
      if (vertical) {
        let curY = pad + topOff
        if (face.exitCode) {
          const bh = Math.min(h * 0.22, w * 0.45)
          drawExitCodeBox(c, w / 2, curY + bh / 2, w - pad * 2, bh, face.exitCode, t.accent, t.accentInk)
          curY += bh + pad * 0.7
        }
        if (face.floor) {
          const diam = Math.min(w * 0.34, h * 0.16)
          drawFloorCircle(c, w / 2, curY + diam / 2, diam, face.floor, t.accent, t.accentInk)
          curY += diam + pad * 0.6
        }
        if (face.badges && face.badges.length > 0) {
          const bsz = Math.min(w * 0.26, h * 0.14)
          const rowW = face.badges.length * bsz + (face.badges.length - 1) * pad * 0.4
          let bx = (w - rowW) / 2 + bsz / 2
          for (const id of face.badges) {
            drawOperatorBadge(c, bx, curY + bsz / 2, bsz, id)
            bx += bsz + pad * 0.4
          }
          curY += bsz + pad * 0.6
        }
        if (face.icons && face.icons.length > 0) {
          const isz = Math.min(w * 0.28, h * 0.16)
          drawPictogram(c, w / 2, curY + isz / 2, isz, face.icons[0], t.fg, t.bg)
          curY += isz + pad * 0.6
        }
        const arrowSpace = face.arrow ? Math.min(w * 0.38, h * 0.2) + pad : 0
        const midY = curY + (h - pad - arrowSpace - curY) * 0.5
        const availW = Math.max(40, w - pad * 2)
        const baseSz = Math.min(w * 0.18, (h - curY - arrowSpace) * 0.22)
        if (face.en) {
          label(c, face.jp, w / 2, midY - baseSz * 0.55, baseSz, t.fg, 780, 'center', availW)
          label(c, face.en, w / 2, midY + baseSz * 0.55, baseSz * 0.62, t.sub, 560, 'center', availW)
        } else {
          label(c, face.jp, w / 2, midY, baseSz * 1.1, t.fg, 780, 'center', availW)
        }
        if (face.arrow) {
          const asz = Math.min(w * 0.34, h * 0.18)
          drawArrow(c, w / 2, h - pad - asz / 2, asz, face.arrow, t.fg)
        }
        return
      }

      // Standard horizontal architectural sign layout
      if (face.arrow) {
        const asz = Math.min(h * 0.54, w * 0.16)
        const side =
          face.arrowSide ??
          (face.arrow === 'right' || face.arrow === 'upRight' || face.arrow === 'downRight' || face.arrow === 'turnRight'
            ? 'right'
            : 'left')
        const arrowInk = themeId === 'jrExit' || themeId === 'umedaExit' ? t.fg : t.fg
        if (side === 'left') {
          drawArrow(c, left + asz * 0.5, cy, asz, face.arrow, arrowInk)
          left += asz + pad * 0.72
        } else {
          drawArrow(c, right - asz * 0.5, cy, asz, face.arrow, arrowInk)
          right -= asz + pad * 0.72
        }
      }

      if (face.exitCode) {
        const codeW = Math.min(w * 0.28, Math.max(h * 0.78, h * (0.42 + face.exitCode.length * 0.2)))
        const codeH = h * 0.72
        drawExitCodeBox(c, left + codeW / 2, cy, codeW, codeH, face.exitCode, t.accent, t.accentInk)
        left += codeW + pad * 0.72
      }

      if (face.floor) {
        const diam = h * 0.54
        drawFloorCircle(c, left + diam / 2, cy, diam, face.floor, t.accent, t.accentInk)
        left += diam + pad * 0.68
      }

      if (face.badges && face.badges.length > 0) {
        const bsz = h * 0.48
        for (const id of face.badges) {
          drawOperatorBadge(c, left + bsz / 2, cy, bsz, id)
          left += bsz + pad * 0.38
        }
        left += pad * 0.22
      }

      if (face.icons && face.icons.length > 0) {
        const isz = h * 0.48
        for (let i = face.icons.length - 1; i >= 0; i--) {
          drawPictogram(c, right - isz / 2, cy, isz, face.icons[i], t.fg, t.bg)
          right -= isz + pad * 0.45
        }
      }

      const avail = Math.max(48, right - left)
      const centered = face.align === 'center' || (!face.arrow && !face.exitCode && !face.badges?.length && !face.floor)
      const tx = centered ? (left + right) / 2 : left
      const textAlign: CanvasTextAlign = centered ? 'center' : 'left'

      if (face.en && face.sub) {
        label(c, face.jp, tx, cy - h * 0.22, h * 0.3, t.fg, 780, textAlign, avail)
        label(c, face.en, tx, cy + h * 0.08, h * 0.19, t.sub, 560, textAlign, avail)
        label(c, face.sub, tx, cy + h * 0.31, h * 0.15, t.sub, 500, textAlign, avail)
      } else if (face.en) {
        label(c, face.jp, tx, cy - h * 0.15, h * 0.37, t.fg, 780, textAlign, avail)
        label(c, face.en, tx, cy + h * 0.24, h * 0.21, t.sub, 560, textAlign, avail)
      } else {
        label(c, face.jp, tx, cy + h * 0.02, h * 0.45, t.fg, 800, textAlign, avail)
      }
    },
    {
      pxPerMeter: 260,
      maxW: 1280,
      maxH: 768,
      lit,
      name: name || `${themeId} ${face.jp}`,
      theme: themeId,
      arrows: face.arrow ? [face.arrow] : [],
      texts,
      role: 'umeda-wayfinding',
    },
  )
}

export type UmedaHangingSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h?: number
  readonly rot?: number
  readonly theme: SignThemeId
  readonly front: SignFaceSpec
  // Mandatory whenever front.arrow is 'up' (or any non-mirrorable direction);
  // optional only when front.arrow is lateral ('left'/'right'/'down') or omitted.
  readonly back?: SignFaceSpec
  readonly ceilingY?: number
  readonly drop?: number
  readonly depth?: number
  readonly rods?: number
  readonly name?: string
}

// Primary overhead double-sided wayfinding lightbox replacing art.ts hanging().
export function umedaHangingSign(b: Batch, spec: UmedaHangingSpec) {
  const h = spec.h ?? Math.max(0.46, Math.min(1.05, spec.w * 0.185))
  const rot = spec.rot ?? 0
  let backFace = spec.back
  if (!backFace) {
    if (spec.front.arrow === 'up') {
      throw Error(`umedaHangingSign("${spec.front.jp}") has front arrow="up" without explicit back face`)
    }
    backFace = {
      ...spec.front,
      arrow: reverseArrow(spec.front.arrow),
      arrowSide:
        spec.front.arrowSide === 'left'
          ? 'right'
          : spec.front.arrowSide === 'right'
            ? 'left'
            : undefined,
    }
  }

  const frontMat = umedaFaceMaterial(spec.front, spec.w, h, spec.theme, spec.name ? `${spec.name} front` : '')
  const backMat = umedaFaceMaterial(backFace, spec.w, h, spec.theme, spec.name ? `${spec.name} back` : '')

  hangingLightbox(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h,
    rot,
    front: frontMat,
    back: backMat,
    theme: spec.theme,
    ceilingY: spec.ceilingY,
    drop: spec.drop,
    depth: spec.depth,
    rods: spec.rods,
  })
}

export type UmedaWallSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot?: number
  readonly theme: SignThemeId
  readonly face: SignFaceSpec
  readonly depth?: number
  readonly topGlow?: boolean
  readonly lit?: boolean
  readonly name?: string
}

export function umedaWallSign(b: Batch, spec: UmedaWallSpec) {
  const front = umedaFaceMaterial(spec.face, spec.w, spec.h, spec.theme, spec.name ?? '', spec.lit ?? true)
  wallLightbox(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    rot: spec.rot ?? 0,
    front,
    theme: spec.theme,
    depth: spec.depth,
    topGlow: spec.topGlow,
  })
}

export type UmedaPortalSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot?: number
  readonly exitCode: string
  readonly jp: string
  readonly en?: string
  readonly badges?: readonly OperatorBadgeId[]
  readonly arrow?: ArrowDir
  readonly theme?: SignThemeId
  readonly name?: string
}

// Osaka-Umeda Standard yellow exit portal fascia (street / underground exits).
export function umedaExitPortal(b: Batch, spec: UmedaPortalSpec) {
  const theme = spec.theme ?? 'umedaExit'
  const mat = umedaFaceMaterial(
    {
      exitCode: spec.exitCode,
      jp: spec.jp,
      en: spec.en,
      badges: spec.badges,
      arrow: spec.arrow,
      align: 'left',
    },
    spec.w,
    spec.h,
    theme,
    spec.name ?? `Exit ${spec.exitCode}`,
  )
  wallLightbox(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    rot: spec.rot ?? 0,
    front: mat,
    theme,
    depth: 0.08,
  })
}

export type UmedaBannerSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot?: number
  readonly ceilingY: number
  readonly theme: SignThemeId
  readonly front: SignFaceSpec
  readonly back?: SignFaceSpec
  readonly name?: string
}

export function umedaDoubleBanner(b: Batch, spec: UmedaBannerSpec) {
  const front = umedaFaceMaterial(spec.front, spec.w, spec.h, spec.theme, spec.name ? `${spec.name} front` : '')
  const back = umedaFaceMaterial(spec.back ?? spec.front, spec.w, spec.h, spec.theme, spec.name ? `${spec.name} back` : '')
  doubleBanner(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    rot: spec.rot ?? 0,
    front,
    back,
    ceilingY: spec.ceilingY,
    theme: spec.theme,
  })
}

export type UmedaMonolithSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot?: number
  readonly theme: SignThemeId
  readonly front: SignFaceSpec
  readonly back?: SignFaceSpec
  readonly depth?: number
  readonly name?: string
}

export function umedaMonolith(b: Batch, spec: UmedaMonolithSpec) {
  const faceW = spec.w * 0.9
  const faceH = (spec.h - 0.16) * 0.84
  const front = umedaFaceMaterial(spec.front, faceW, faceH, spec.theme, spec.name ? `${spec.name} front` : '')
  const back = umedaFaceMaterial(spec.back ?? spec.front, faceW, faceH, spec.theme, spec.name ? `${spec.name} back` : '')
  monolithTotem(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    rot: spec.rot ?? 0,
    front,
    back,
    theme: spec.theme,
    depth: spec.depth,
  })
}

export type UmedaCantileverSpec = {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rot?: number
  readonly mountSide: -1 | 1
  readonly armLength?: number
  readonly theme: SignThemeId
  readonly front: SignFaceSpec
  readonly back?: SignFaceSpec
  readonly name?: string
}

export function umedaCantileverSign(b: Batch, spec: UmedaCantileverSpec) {
  let backFace = spec.back
  if (!backFace) {
    if (spec.front.arrow === 'up') {
      throw Error(`umedaCantileverSign("${spec.front.jp}") has front arrow="up" without explicit back face`)
    }
    backFace = { ...spec.front, arrow: reverseArrow(spec.front.arrow) }
  }
  const front = umedaFaceMaterial(spec.front, spec.w, spec.h, spec.theme, spec.name ? `${spec.name} front` : '')
  const back = umedaFaceMaterial(backFace, spec.w, spec.h, spec.theme, spec.name ? `${spec.name} back` : '')
  cantileverLightbox(b, {
    x: spec.x,
    y: spec.y,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    rot: spec.rot ?? 0,
    front,
    back,
    mountSide: spec.mountSide,
    armLength: spec.armLength,
    theme: spec.theme,
  })
}
