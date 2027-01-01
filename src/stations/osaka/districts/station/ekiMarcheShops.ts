import type { Group, Material } from 'three'
import { glass, glow, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { Shop, downlight, plaque, windowGlass, wood } from '../interiors/interiorArt.ts'
import { automaticDoor } from '../../station/publicDoor.ts'
import { frontage, type ShopFit } from './ekiMarcheFit.ts'
import type { EkiTenant } from './ekiMarcheUnits.ts'
import { booth, goods } from './ekiMarcheGoods.ts'
import { lowFront, shopFurniture } from './ekiMarcheDining.ts'
import { interiorFinish } from './ekiMarcheFinishes.ts'

const bronze = 0x7e644c,
  steelTrim = 0xaaa8a0,
  graphite = 0x342f2a
type Fascia = (t: EkiTenant, w: number, h: number, style: 'kitchen' | 'deli' | 'standard') => Material

function windowPanel(b: Shop, f: ShopFit, pane: ShopFit['panels'][number]) {
  const t = f.tenant
  const w = pane.w - 0.002,
    h = pane.h,
    p = b.at(pane)
  const timber = t.use === 'dining' || t.use === 'bar'
  const trim = timber ? bronze : graphite
  if (pane.finish === 'solid') {
    p.block(0, h / 2, 0, w, h - 0.026, 0.131, timber ? 0xd8c2a4 : 0xeae2d5, timber ? wood : undefined)
    p.block(0, 0.112, 0, w, 0.164, 0.139, trim, steel)
    if (w > 2.05) {
      p.block(0, h - 0.137, 0, w, 0.219, 0.138, trim, steel)
      const n = Math.ceil(w / 1.358)
      for (let j = 1; j < n; j++) p.block((j / n - 0.5) * w, h / 2, 0, 0.023, h - 0.074, 0.137, 0xa48c77)
      if (timber) {
        p.block(0, 0.619, -0.062, w, 0.82, 0.03, 0x815f44, wood)
        p.block(0, 1.047, -0.08, w, 0.043, 0.025, 0xb99468, wood)
      } else {
        for (const ry of [1.24, 2.38]) {
          if (ry < h - 0.35) p.block(0, ry, 0, w, 0.022, 0.138, 0x9c9284, steel)
        }
      }
    }
    return
  }
  if (pane.finish === 'low') {
    lowFront(p, t, w, f.site.height)
    return
  }
  // Fixed glass stays distinct from retracting leaves at all four corners.
  const n = Math.ceil(w / 1.433)
  p.block(0, h / 2, 0.012, w - 0.007, h - 0.063, 0.029, 0xc3dadc, windowGlass)
  for (let j = 0; j <= n; j++) {
    const u = (j / n - 0.5) * (w - 0.048)
    p.block(u, h / 2, 0, 0.037, h - 0.051, 0.083, trim, steel)
    p.block(u, h / 2, 0.049, 0.016, h - 0.085, 0.014, steelTrim, steel)
  }
  p.block(0, 0.101, 0, w, 0.163, 0.088, trim, steel)
  p.block(0, h - 0.124, 0, w, 0.2, 0.1, trim, steel)
  if (t.theme === 'sushi') {
    // Cedar lattice and a sweeping timber motif outside the glazed bar.
    const n = Math.max(3, Math.floor(w / 0.091))
    for (let i = 0; i < n; i++) {
      const u = w * ((i + 0.5) / n - 0.5)
      p.block(u, 1.361, 0.053, 0.027, 2.611, 0.035, 0xcda36b, wood)
      p.block(u, 1.328 + 0.162 * Math.sin(u * 5), 0.073, w / n + 0.001, 0.073, 0.031, 0xf5d292, wood)
    }
  } else if (t.theme === 'chicken' || t.theme === 'grill') {
    for (let j = 0; j < 7; j++) p.block(0, 1.332 + j * 0.052, 0.038, w, 0.028, 0.013, 0xb88a59, wood)
  } else {
    p.block(0, 1.062, 0, w, 0.041, 0.063, 0xc8b590, steel)
    p.block(0, 1.117, 0, w, 0.013, 0.061, 0xe1d9c7)
  }
  if (t.theme === 'print' && w > 1.6)
    p.stamp(plaque('ACCEA', 'PRINT & WORK', '#252520', '#ffffff', 247, 71), 0, 1.69, 0.047, w - 0.314, 0.367)
}

function fascia(b: Shop, t: EkiTenant, s: ShopFit['site'], sign: Fascia) {
  const p = b.at(s),
    w = s.width,
    h = s.height,
    low = h < 3
  const signW = Math.min(w - 0.176, 5.41),
    signH = low ? 0.396 : 0.62,
    y = low ? 2.486 : 3.113
  const style = t.use === 'dining' || t.use === 'bar' ? 'kitchen' : t.use === 'counter' ? 'deli' : 'standard'
  const top = low ? 2.269 : 2.714
  const backing = t.theme === 'sushi' ? 0xe5c994 : graphite
  p.block(0, (top + h) / 2 - 0.009, -0.048, w - 0.008, h - top - 0.018, 0.194, backing, steel)
  p.block(0, top - 0.012, -0.071, w - 0.044, 0.027, 0.1, 0xffedc6, glow)
  p.wall(0, y, 0.061, signW, signH, 0, sign(t, signW, signH, style))
  if (!low) {
    const n = Math.floor((w - 0.046) / 0.141)
    for (let j = 0; j < n; j++) p.block((j - (n - 1) / 2) * 0.14, h - 0.138, 0.052, 0.056, 0.201, 0.037, bronze, wood)
  }
  if (t.use !== 'counter' && t.use !== 'machine' && w > 2.13)
    p.stamp(plaque(t.en, t.sub, t.bg, t.fg, 311, 71), 0, y, -0.158, Math.min(w - 0.176, 2.84), signH * 0.813, Math.PI)
}

function architecture(b: Shop, fit: ShopFit, sign: Fascia) {
  const { tenant: t, site: s } = fit
  const p = b.at(s),
    w = s.width,
    d = s.depth,
    h = s.height
  const walk = fit.doors.length > 0
  if (walk) {
    const dining = t.use === 'dining' || t.use === 'bar'
    p.block(0, 0.034, -d / 2, w - 0.064, 0.018, d - 0.062, dining ? 0xbc9d7b : 0xe2d9c6, dining ? wood : undefined)
    p.block(0, h - 0.043, -d / 2, w - 0.026, 0.069, d - 0.031, dining ? 0xcdad85 : 0xe9e0ce)
    const nx = Math.max(1, Math.floor(w / 2.431)),
      nz = Math.max(1, Math.floor(d / 2.175))
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) downlight(p, w * ((i + 0.5) / nx - 0.5), h - 0.116, (-(j + 0.5) * d) / nz, 0.191)
    for (const pane of fit.panels) windowPanel(b, fit, pane)
    for (const door of fit.doors) {
      const frame = frontage(t, h, door.face)
      fascia(b, t, frame, sign)
      const jamb = b.at(door)
      for (const k of [-1, 1]) {
        jamb.block(k * (door.width / 2 + 0.026), door.height / 2, 0, 0.033, door.height, 0.064, bronze, steel)
        if (!door.automatic && door.width > 1.86)
          jamb.block(
            k * (door.width / 2 + 0.044),
            door.height / 2,
            0.061,
            0.021,
            door.height - 0.133,
            0.023,
            0xffefcf,
            glow,
          )
      }
      if (h > 3) jamb.block(0, 2.648, 0, door.width, 0.175, 0.04, 0xc6dcdf, glass)
    }
  } else {
    booth(b, fit)
    if (t.use !== 'unlisted') fascia(b, t, s, sign)
  }
}

export function shopFloors(group: Group, fits: ShopFit[], sign: Fascia) {
  // Local atlases keep small labels and goods from becoming a draw call per item.
  const zones = Array.from({ length: 4 }, (_, i) => ({ shop: new Shop(group), z: -45 + i * 26 }))
  const updates: ((p: Pos) => void)[] = []
  const moving: ((time: number) => void)[] = []
  for (const fit of fits) {
    const z = (fit.tenant.z0 + fit.tenant.z1) / 2
    const b = zones[z < -32 ? 0 : z < -4 ? 1 : z < 24 ? 2 : 3].shop
    architecture(b, fit, sign)
    if (!fit.doors.length) continue
    const animate = shopFurniture(group, b, fit)
    interiorFinish(b, fit)
    if (animate) moving.push(animate)
    goods(b.at(fit.site), fit)
    for (const d of fit.doors)
      if (d.automatic) {
        // The bakery's left-hand door and the end of Donki's southern
        // frontage have a single return. Park both leaves on that return.
        const pocket =
          fit.tenant.theme === 'bakery' ? 1 : fit.tenant.theme === 'donki' && d.face === 'S' ? -1 : undefined
        updates.push(automaticDoor(group, { ...d, trim: bronze, stripe: 0x8a603b, pocket, telescopic: true }))
      }
  }
  const details = zones.map(({ shop, z }) => ({ layer: shop.compile(), z }))
  return (p: Pos, time: number) => {
    for (const { layer, z } of details) layer.visible = Math.abs(p.y) < 8 && Math.hypot(p.x + 65, p.z - z) < 47
    for (const door of updates) door(p)
    for (const move of moving) move(time)
  }
}
