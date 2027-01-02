import { barchicaArt } from './barchica.ts'
import { marubiruBus } from './marubiruBus.ts'
import { diamorNorthPavement } from '../underground/diamorNorthStreet.ts'
import { diamorPavement } from '../underground/diamorPavement.ts'
import { worksite } from './marubiru.ts'
import { westSide, streetFlagships, jamb, type Frontage } from './westLayout.ts'
import { terminalRun, entWallID } from './herbisLayout.ts'
import { herbisWalk } from './herbisWalk.ts'
import { herbisTerminal } from './herbisTerminal.ts'
import { westArt } from './westArt.ts'
import { inogateArt } from './inogate.ts'
import * as T from 'three'
import { Batch, canvas, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { signMaterial } from '../../signage/index.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { buildings } from '../../world.ts'
import { wallRuns } from '../interiors/office.ts'
import { jpTower, kitte } from './kitte.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'

function showcase(i: number) {
  const rng = random(1996 + i)
  const map = canvas(768, 896, (c) => {
    const bg = ['#927554', '#515055', '#95634c', '#353f43'][i]
    const grad = c.createLinearGradient(0, 0, 0, 896)
    grad.addColorStop(0, '#282728')
    grad.addColorStop(0.24, bg)
    grad.addColorStop(0.76, bg)
    grad.addColorStop(1, '#d3b993')
    c.fillStyle = grad
    c.fillRect(0, 0, 768, 896)
    for (let j = 0; j < 15; j++) {
      c.fillStyle = 'rgba(20,17,16,' + 0.19 * rng() + ')'
      c.fillRect(j * 53, 56, 51, 687)
    }
    for (const d of [-1, 1]) {
      const x = 384 + d * 189
      const light = c.createRadialGradient(x, 174, 0, x, 190, 325)
      light.addColorStop(0, '#ffefbcbd')
      light.addColorStop(0.88, '#ffd79e00')
      c.fillStyle = light
      c.fillRect(x - 283, 0, 569, 704)
      c.fillStyle = '#fff7e3'
      c.fillRect(x - 28, 85, 56, 12)
      c.fillStyle = '#4d3b27'
      c.fillRect(x - 172, 393, 342, 6)
      c.fillRect(x - 172, 609, 342, 6)
      for (let k = 0; k < 6; k++) {
        const u = x + ((k % 3) - 1) * 96,
          v = 386 + 216 * (k >= 3 ? 1 : 0)
        const h = 51 + rng() * 64
        c.strokeStyle = '#583b2b'
        c.lineWidth = 7
        c.beginPath()
        c.arc(u, v - h, 21, Math.PI, 2 * Math.PI)
        c.stroke()
        c.fillStyle = ['#342a2f', '#ebc9a1', '#6c2d27', '#614d3f', '#1f2c33'][Math.floor(rng() * 5)]
        c.fillRect(u - 36, v - h, 72, h)
        c.fillStyle = '#dbc07a'
        c.fillRect(u - 6, v - h + 15, 12, 11)
      }
    }
    c.fillStyle = '#b89568'
    c.fillRect(48, 722, 672, 55)
    c.fillStyle = '#ffdf9f'
    c.fillRect(48, 718, 672, 4)
  })
  return new T.MeshBasicMaterial({ map, side: T.FrontSide })
}
function fasciaPlate(title: string, sub: string, bg: string, ink: string, worldW: number, worldH: number) {
  return signMaterial(
    `west-fascia|${title}|${sub}|${bg}|${ink}|${(worldW / worldH).toFixed(2)}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = ink
      c.globalAlpha = 0.25
      c.fillRect(0, h - Math.max(3, h * 0.035), w, Math.max(3, h * 0.035))
      c.globalAlpha = 1
      const avail = w * 0.9
      if (sub) {
        label(c, title, w * 0.5, h * 0.38, h * 0.36, ink, 760, 'center', avail)
        label(c, sub, w * 0.5, h * 0.74, h * 0.2, ink, 540, 'center', avail)
      } else {
        label(c, title, w * 0.5, h * 0.52, h * 0.44, ink, 760, 'center', avail)
      }
    },
    {
      pxPerMeter: 180,
      maxW: 1280,
      maxH: 384,
      lit: true,
      name: `West fascia ${title}`,
      theme: 'herbis',
      texts: sub ? [title, sub] : [title],
      role: 'fascia',
    },
  )
}
function streetDoors(g: T.Group, record: Frontage, panes: T.Material[]) {
  const [id, shop, sign, bg, ink, hue] = record
  const site = buildings.find((a) => a.id.startsWith('bldg_' + id))!
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const flagship = id === '7db6a1f4',
    old = shop.startsWith('大阪駅前'),
    byRun = streetFlagships[id]
  const h = old ? 4.29 : 5.47
  wallRuns(site.ring, (x, z, yaw, len, i) => {
    if (len < 1.5 || terminalRun(id, i) || (flagship && i === 8)) return
    const flag = byRun?.[i]
    const at = (t: number, v: number) => localPoint(x, z, yaw, t, v)
    const strip = (
      t: number,
      y: number,
      v: number,
      w: number,
      H: number,
      d: number,
      tint: number,
      m: T.Material = pbr.darkCharcoalFrame,
    ) => {
      const [a, c] = at(t, v)
      b.block(a, y, c, w, H, d, tint, m, yaw)
    }
    strip(0, 0.15, 0.05, len, 0.36, 0.24, flag ? flag.trim : 0x565154, steel)
    strip(0, h + 0.32, 0.08, len, 0.97, 0.37, flag ? flag.trim : hue, steel)
    strip(0, h - 0.11, 0.48, len, 0.17, 1.15, flag ? flag.accent : 0xe1d8c5, steel)
    strip(0, h - 0.21, 0.94, len, 0.061, 0.14, 0xfff0d1, glow)
    const count = Math.max(1, Math.ceil(len / 4.8)),
      width = len / count
    for (let j = 0; j < count; j++) {
      const t = width * (j + 0.5 - count / 2)
      strip(t, h / 2, 0.02, width - 0.09, h - 0.24, 0.15, 0xffffff, pbr.darkCharcoalFrame)
      const [a, c] = at(t, 0.113)
      b.wall(a, h * 0.52, c, width - 0.21, h - 0.4, yaw, panes[(j + Math.round(Math.abs(z))) % panes.length])
      strip(t, h / 2, 0.154, width - 0.29, h - 0.21, 0.048, ARCH_GLASS_COLOR, archGlass())
      strip(t - width / 2, h * 0.5, 0.143, 0.23, h, 0.27, old ? 0xb9b8ae : (flag?.trim ?? 0x514639), steel)
      for (const u of [-0.25, 0, 0.25])
        strip(t + u * width, h * 0.5, 0.17, 0.049, h - 0.23, 0.063, 0x4d4b45, steel)
      strip(t, h * 0.57, 0.18, width, 0.075, 0.083, flag ? flag.accent : 0xd4bf93, steel)
      if (j % 3 === 0 && !old) {
        if (!flag || Math.abs(t - width / 2) > 3.8)
          strip(t - width / 2, 2.86, 0.29, 0.12, 1.7, 0.111, 0xffd59a, glow)
        strip(t, h * 1.31, 0.16, width - 0.08, h * 0.43, 0.15, flag ? flag.trim : hue, steel)
        for (let k = 0; k < 9; k++)
          strip(t + width * (k / 9 - 0.45), h * 1.31, 0.291, 0.046, h * 0.426, 0.083, flag ? flag.accent : 0xc3b195, steel)
      }
    }
    if (len < 11) return
    const w = Math.min(len - 1, old ? 7.6 : 10.3)
    const signY = old ? h + 0.34 : 4.36
    const signH = old ? 1.14 : 1.28
    const signV = old ? 0.94 : 0.24
    strip(0, signY, signV, w + 0.3, signH + 0.09, 0.31, flag ? flag.trim : 0x312c2d, steel)
    const [a, c] = at(0, signV + 0.167)
    const m = flag
      ? fasciaPlate(flag.title, flag.sub, flag.bg, flag.ink, w, signH)
      : fasciaPlate(shop, sign, bg, ink, w, signH)
    b.wall(a, signY, c, w, signH, yaw, m)
    for (const side of [-1, 1]) {
      strip(jamb.offset * side, 1.57, jamb.at, jamb.width, jamb.height, jamb.depth, flag ? flag.trim : hue, steel)
      strip(0.12 * side, 1.28, 0.284, 0.07, 0.83, 0.07, flag ? flag.accent : 0xbd9665, steel)
    }
    strip(0, 3.21, 1.1, 6.21, 0.2, 2.29, flag ? flag.canopy : 0x4d5158, steel)
    strip(0, 3.1, 2.1, 5.85, 0.055, 0.29, warm, glow)
    if (flag) {
      // Architectural bronze/champagne portal trim, backlit canopy soffit & flanking light sconces
      strip(0, 3.332, 2.255, 6.24, 0.042, 0.052, flag.accent, steel)
      strip(0, 3.092, 1.16, 4.35, 0.024, 1.24, 0xfff1d6, glow)
      strip(0, 3.035, 0.27, 3.74, 0.11, 0.16, flag.accent, steel)
      for (const s of [-1, 1]) {
        strip(0, signY + s * (signH / 2 + 0.068), signV + 0.178, w + 0.14, 0.042, 0.032, flag.accent, steel)
        strip(s * 3.2, 2.54, 0.23, 0.24, 1.04, 0.12, flag.trim, steel)
        strip(s * 3.2, 2.54, 0.304, 0.11, 0.88, 0.024, 0xffebc2, glow)
      }
    }
  })
  b.finish()
}
// Clipping the surveyed podium removes even the short unglazed returns.
// Keep them below the PLATEAU skin and close the original northern face
// when the detailed recessed frontage is beyond its draw range.
function entPlinth(scene: T.Scene) {
  const tower = buildings.find((b) => b.id.startsWith(entWallID))!
  const base = new T.Group(),
    north = new T.Group()
  base.name = 'ENT plinth'
  base.add(north)
  scene.add(base)
  const backing = new Batch(base),
    fallback = new Batch(north)
  wallRuns(tower.ring, (x, z, yaw, length, i) => {
    const [u, v] = localPoint(x, z, yaw, 0, -0.049)
    const bus = terminalRun('7db6a1f4', i)
    const b = bus ? fallback : backing
    b.block(
      u,
      tower.y * 0.5,
      v,
      length + 0.067,
      tower.y + 0.015,
      0.105,
      bus ? 0x873242 : 0x665d57,
      archPlasterMat(),
      yaw,
    )
  })
  backing.finish()
  fallback.finish()
  base.traverse((o) => (o.castShadow = false))
  return (p: Pos, detailed: boolean) => {
    base.visible = p.y >= -1.5
    north.visible = !detailed
  }
}

export function westDistrict(scene: T.Scene) {
  const groups: { g: T.Group; x: number; z: number; r: number; low: number; high: number }[] = []
  function region(name: string, x: number, z: number, r: number, low = -1, high = 40) {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    groups.push({ g, x, z, r, low, high })
    return g
  }
  jpTower(region('JP Tower Osaka', -248, 88, 1050))
  const tickKitte = kitte(region('KITTE Atrium', -233, 79, 161, -1, 38))
  const terminal = herbisTerminal(scene)
  const walk = herbisWalk(scene)
  const plinth = entPlinth(scene)
  const inogate = inogateArt(scene)
  const art = westArt(scene)
  const dining = barchicaArt(scene)
  // The fence and north pavement remain in view from the open D-31 well.
  worksite(region('Marubiru worksite', -70, 290, 208, -4.82))
  const north = diamorNorthPavement(region('Diamor north pavement', -7, 216, 163, -4.8))
  const pavement = diamorPavement(region('Marubiru east pavement', -40, 286, 194, -4.82))
  const u3Details = marubiruBus(region('Marubiru U3', -94, 280, 191))
  const windows = [0, 1, 2, 3].map(showcase)
  for (const [index, site] of westSide.entries()) {
    const b = buildings.find((b) => b.id.startsWith('bldg_' + site[0]))!
    const name =
      index === 0 ? 'HERBIS ENT' : index === 1 ? 'HERBIS OSAKA' : index === 5 ? 'Hilton Plaza' : site[1]
    const g = region(name, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 236)
    streetDoors(g, site, windows)
  }
  return (time: number, p: Pos) => {
    art(time, p)
    u3Details.visible = Math.hypot(p.x + 94, p.z - 280) < 89
    plinth(p, terminal(p))
    walk(p)
    dining(p)
    inogate(p)
    tickKitte(time)
    for (const { g, x, z, r, low, high } of groups) {
      g.visible = p.y >= low && p.y <= high && (x - p.x) ** 2 + (z - p.z) ** 2 < r * r
    }
    north.visible = Math.hypot(p.x + 7, p.z - 216) < 78
    pavement(time, p.x, p.z)
  }
}
