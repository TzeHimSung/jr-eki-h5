import { posters } from '../../signage/posters.ts'
import * as T from 'three'
import { Batch, glow, onResetArt, solid, steel, warm } from '../../../../core/art.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addPlenumBulkhead, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass, drawArchitecturalGlassWall } from '../../station/portalKit.ts'
import { stationLeases } from '../../station/stationLeases.ts'
import { areas, ramps, onRamp, obstacles, boundary, enclosure, walkY, type Pos } from '../../world.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { printAtlas, Prints, storeSigns, type Lease } from './retail-print.ts'
import { showroom } from './retail.ts'

export function storefronts(scene: T.Scene) {
  const atlas = printAtlas(scene)
  const seenLease = new Set<string>()
  const allLeases: Lease[] = []
  for (const area of Object.values(stationLeases)) {
    const lists: Lease[][] = [area.stores]
    if ('sideStores' in area && area.sideStores) {
      for (const side of Object.values(area.sideStores)) if (side) lists.push(side)
    }
    for (const list of lists) {
      for (const lease of list) {
        if (seenLease.has(lease[0])) continue
        seenLease.add(lease[0])
        allLeases.push(lease)
      }
    }
  }
  const signs = storeSigns(allLeases)
  const pane = archGlass().clone()
  pane.side = T.FrontSide
  pane.opacity = 0.14
  pane.color.set(ARCH_GLASS_COLOR)
  onResetArt(() => pane.dispose())
  const { honedMarble: stone } = jrPbr()
  const plaster = archPlasterMat()
  const retailPbr = oscRetailPbr()
  const floors = new Map<number, T.Group>()
  const layer = (y: number) => {
    let group = floors.get(y)
    if (!group) {
      group = new T.Group()
      group.name = `Storefronts y=${y}`
      scene.add(group)
      floors.set(y, group)
    }
    return group
  }
  // End bays use the full short face. Long runs stop at their partition walls.
  const depth = 2.66
  for (const [index, a] of obstacles.entries()) {
    const parent = layer(a.y)
    const w = a.x1 - a.x0,
      d = a.z1 - a.z0
    const x = (a.x0 + a.x1) / 2,
      z = (a.z0 + a.z1) / 2
    const height = a.y === 0 ? 4.02 : 4.94
    const leaseSpec = stationLeases[a.directory] as {
      face: number
      faces?: readonly number[]
      sideStores?: Partial<Record<number, Lease[]>>
      backFinish?: 'warmStone'
      stores: Lease[]
    }
    const { face, stores, faces, sideStores, backFinish } = leaseSpec
    const activeFaces = faces ?? [face]
    const bays = Math.max(1, stores.length)
    const perShop = Math.max(1, Math.round((Math.max(w, d) - 2 * depth) / (8.92 * bays)))
    const count = bays * perShop
    const length = (Math.max(w, d) - 2 * depth) / count

    // Keep both sides of each ~40 m section together. Small stock can disappear
    // earlier than the fascia, cabinets and backlighting without exposing holes.
    for (let start = 0; start < count; start += 5) {
      const shell = new Batch(parent),
        stock = new Batch(parent),
        prints = new Prints(signs)
      const end = Math.min(start + 5, count)
      const center = (length * (start + end - count)) / 2
      const run = (end - start) * length
      shell.block(
        x + (w > d ? center : 0),
        a.y + height / 2,
        z + (w > d ? 0 : center),
        w > d ? run : w - 2 * depth,
        height,
        w > d ? d - 2 * depth : run,
        0x53473f,
        plaster,
      )
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2
        const dx = Math.round(Math.sin(angle)),
          dz = Math.round(Math.cos(angle))
        const long = (i % 2 === 0) === w > d
        if (!long && ((dx + dz > 0 && end !== count) || (dx + dz < 0 && start !== 0))) continue
        const isActiveFace = activeFaces.includes(i)
        const faceStores = sideStores?.[i] ?? stores
        const n = long
          ? count
          : isActiveFace && faceStores.length
            ? faceStores.length
            : Math.max(1, Math.floor(Math.min(w, d) / 6))
        const width = long ? length : Math.min(w, d) / n
        for (let j = long ? start : 0; j < (long ? end : n); j++) {
          const offset = width * (j + 0.5 - n / 2)
          const X = x + (dx * w) / 2 + Math.abs(dz) * offset
          const Z = z + (dz * d) / 2 + Math.abs(dx) * offset
          const publicSide = walkY(X + dx * 0.84, a.y, Z + dz * 0.84) !== undefined
          if (!publicSide || !isActiveFace || !faceStores.length) {
            const kiosk = !stores.length
            const stoneBack = !kiosk && backFinish === 'warmStone'
            const panel = (
              u: number,
              h: number,
              inset: number,
              W: number,
              H: number,
              D: number,
              color: number,
              m: T.Material = solid,
            ) =>
              shell.block(X + u * dz - dx * inset, a.y + h, Z - u * dx - dz * inset, W, H, D, color, m, angle)
            if (a.directory === 'northWestCosmetics' && i === 2) {
              // LUCUA 1100 2F North exterior facade facing Umekita Plaza & Grand Front:
              // flush glazed backlit boutique showcase bays framed by limestone pilasters,
              // dark-bronze mullions, granite plinth base & warm LED cornice wash.
              // All blocks stay strictly inside [a.x0, a.x1] x [a.z0, a.z1] with non-coplanar insets.
              const innerW = width - 0.76
              // Recessed dark-bronze showcase enclosure & backlit limestone display backdrop
              panel(0, height / 2, 1.85, width - 0.02, height - 0.04, 1.56, 0x3a322d, plaster)
              panel(0, 2.38, 1.02, Math.max(0.4, innerW - 0.16), 3.38, 0.06, 0xefe4d0, stone)
              for (const lh of [0.78, 3.98]) {
                panel(0, lh, 0.88, Math.max(0.3, innerW - 0.32), 0.05, 0.08, 0xffebc2, glow)
              }
              if (innerW > 2.4) {
                for (const s of [-1, 1]) {
                  panel(s * innerW * 0.24, 2.32, 0.92, innerW * 0.36, 2.48, 0.04, 0xfff2da, glow)
                  panel(s * innerW * 0.24, 0.94, 0.62, innerW * 0.32, 0.56, 0.42, 0xd8cfc2, stone)
                }
                for (const u of [-innerW * 0.46, 0, innerW * 0.46]) {
                  panel(u, 2.38, 0.82, 0.07, 3.24, 0.12, 0x3d3632, steel)
                }
              }
              // Flush boutique glazing & dark-bronze architectural mullions
              shell.wall(
                X - dx * 0.22,
                a.y + 2.38,
                Z - dz * 0.22,
                Math.max(0.4, innerW + 0.04),
                3.36,
                angle,
                pane,
              )
              if (innerW > 2.4) {
                for (const s of [-1, 1]) {
                  panel(s * innerW * 0.17, 2.38, 0.18, 0.075, 3.38, 0.14, 0x353230, steel)
                }
              }
              panel(0, 3.42, 0.17, Math.max(0.4, innerW + 0.02), 0.07, 0.12, 0x353230, steel)
              // Flanking limestone pilasters (inset 0.02..0.50), granite dado (0.05..0.51),
              // upper limestone cornice spandrel (0.03..0.47) & tucked warm LED lintel strip
              for (const s of [-1, 1]) {
                panel(s * (width / 2 - 0.19), height / 2, 0.26, 0.36, height - 0.02, 0.48, 0xe2dbd0, stone)
                panel(s * (width / 2 - 0.39), 2.38, 0.24, 0.04, 3.4, 0.18, 0x3d3632, steel)
              }
              panel(0, 0.34, 0.28, innerW, 0.66, 0.46, 0x8c857b, stone)
              panel(0, height - 0.44, 0.25, innerW, 0.84, 0.44, 0xe2dbd0, stone)
              panel(0, 4.06, 0.16, Math.max(0.3, innerW - 0.08), 0.04, 0.08, 0xffebc2, glow)
              continue
            }
            panel(
              0,
              height / 2,
              (depth + 0.057) / 2,
              width,
              height - 0.014,
              depth - 0.057,
              kiosk ? 0xd2d0c8 : stoneBack ? 0xe4ddd0 : 0x847971,
              stoneBack ? stone : plaster,
            )
            if (publicSide) {
              for (const h of [0.11, 0.26, height - 0.35])
                panel(0, h, 0.027, width, 0.082, 0.05, stoneBack ? 0x5c5349 : 0x5e656b, steel)
              for (let k = -0.44; k <= 0.451; k += 0.145)
                panel(
                  width * k,
                  height / 2,
                  0.013,
                  0.018,
                  height - 0.016,
                  0.024,
                  0xffffff,
                  stoneBack ? retailPbr.brushedBronze : retailPbr.darkCharcoalFrame,
                )
              panel(0, height - 0.27, 0.008, width - 0.04, 0.041, 0.015, 0xffe8ca, stoneBack ? glow : plaster)
              if (kiosk) {
                const widthSign = Math.min(4.84, width - 0.64)
                const heightSign = widthSign * 0.21
                const map =
                  j % 3 === 0
                    ? umedaFaceMaterial(
                        { jp: '阪神 大阪梅田駅', en: 'Hanshin Osaka-Umeda', badges: ['HS'] },
                        widthSign,
                        heightSign,
                        'hanshin',
                        'Concourse kiosk Hanshin',
                      )
                    : j % 3 === 1
                      ? umedaFaceMaterial(
                          { jp: '西梅田駅・四つ橋線', en: 'Nishi-Umeda / Yotsubashi Line', badges: ['Y11'] },
                          widthSign,
                          heightSign,
                          'metro',
                          'Concourse kiosk Yotsubashi',
                        )
                      : umedaFaceMaterial(
                          { jp: '梅田駅・御堂筋線', en: 'Umeda / Midosuji Line', badges: ['M16'] },
                          widthSign,
                          heightSign,
                          'metro',
                          'Concourse kiosk Midosuji',
                        )
                shell.wall(X, a.y + 2.6, Z, widthSign, heightSign, angle, map)
                for (const side of [-1, 1])
                  panel(side * width * 0.38, 1.95, 0.062, 0.216, 2.79, 0.11, 0x636e77, steel)
              } else if (stoneBack) {
                // Architectural warm travertine pilasters & frosted clerestory light band
                panel(0, height - 0.85, 0.014, width - 0.36, 0.56, 0.024, 0xf7e7c8, glow)
                panel(0, height - 1.16, 0.022, width - 0.24, 0.045, 0.036, 0x6c6052, steel)
              } else if (width > 5) {
                panel(0, 1.37, 0.038, 1.65, 2.69, 0.068, 0x544f49, steel)
                panel(0, 1.72, 0.012, 1.135, 0.424, 0.021, 0xb9d2d1, steel)
                panel(0.669, 0.99, 0.023, 0.059, 0.562, 0.041, 0xb5b3a4, steel)
              }
            }
            continue
          }
          const seed = 1 + index * 31 + i * 11 + j
          const storeIndex = long
            ? Math.min(faceStores.length - 1, Math.floor((j * faceStores.length) / count))
            : j
          const [name, key, brandBg] = faceStores[storeIndex]
          const repeat = long ? Math.max(1, Math.floor(count / faceStores.length)) : 1
          prints.select(name)
          showroom(
            shell,
            stock,
            prints,
            pane,
            key,
            seed,
            X,
            a.y,
            Z,
            angle,
            width,
            height,
            long ? j % repeat === Math.floor(repeat / 2) : true,
            brandBg,
          )
        }
      }
      prints.flush(shell, atlas)
      shell.finish(86)
      stock.finish(36)
    }
  }
  return (p: Pos) => {
    for (const [y, group] of floors) {
      // Strictly cull only behind full multi-floor concrete slabs so open atriums
      // and escalator wells never lose visible storefronts.
      group.visible =
        y < 0 ? p.y <= 1.5 : y === 0 ? p.y >= -4.5 && p.y <= 11.5 : p.y >= -1.5
    }
  }
}

export function borders(scene: T.Scene) {
  const plaster = archPlasterMat()
  const retailPbr = oscRetailPbr()
  const railGlass = archGlass()
  for (const a of areas) {
    if (a.style === 'paid' || (a.y === 0 && a.style === 'hall') || (a.y === -6 && a.style === 'underground'))
      continue
    const shell = enclosure(a)
    if (!shell) continue
    const { indoor, height: H, atrium } = shell
    const b = new Batch(scene)
    const y = a.y
    const isShinUmeda = y === 0 && a.style === 'mall' && a.x0 >= 215 && a.x1 <= 280
    boundary(a, (x, z, X, Z, angle) => {
      const cx = (x + X) / 2,
        cz = (z + Z) / 2,
        length = Math.hypot(x - X, z - Z)
      const dx = Math.sin(angle),
        dz = Math.cos(angle)
      const lobby = y === 6 && a.z1 <= -110
      if (indoor && (!lobby || length > 10)) {
        const opaque = y === -6 || (y === 0 && Math.abs(z) < 35)
        if (!opaque) {
          drawArchitecturalGlassWall(b, { x: cx, y, z: cz, yaw: angle, length, height: H })
          return
        }
        b.block(cx, y + H / 2, cz, length, H, 0.08, 0xd8d1c5, plaster, angle)
        for (const j of [0.13, H - 0.18, H * 0.72])
          b.block(cx, y + j, cz, length, 0.14, 0.24, 0x6e6f78, steel, angle)
        const n = Math.ceil(length / 3.3)
        for (let k = 0; k < n; k++) {
          const m = (k + 0.5) / n,
            px = x + (X - x) * m,
            pz = z + (Z - z) * m
          b.block(px, y + H / 2, pz, 0.18, H, 0.2, 0x455067, steel, angle)
          if (k % 3 === 1) {
            b.wall(
              px - dx * 0.116,
              y + H * 0.49,
              pz - dz * 0.116,
              Math.min(length, 1.98),
              2.64,
              angle + Math.PI,
              posters[(k + Math.floor(Math.abs(x))) % 5],
            )
          }
        }
      } else {
        b.block(cx, y + 0.52, cz, length, 1.05, 0.075, ARCH_GLASS_COLOR, railGlass, angle)
        for (const j of [0.16, 1.08])
          b.block(cx, y + j, cz, length, 0.08, 0.11, j < 1 ? 0x7c8899 : warm, j < 1 ? steel : glow, angle)
        for (let k = 0; k < length; k += 2.25)
          b.block(
            x + ((X - x) * k) / length,
            y + 0.54,
            z + ((Z - z) * k) / length,
            0.066,
            1.08,
            0.066,
            0x536576,
            steel,
          )
      }
    })
    if (indoor) {
      const w = a.x1 - a.x0,
        d = a.z1 - a.z0
      if (!atrium) {
        const sx = w / Math.ceil(w / 3),
          sz = d / Math.ceil(d / 4)
        for (let x = a.x0 + sx / 2; x < a.x1; x += sx)
          for (let z = a.z0 + sz / 2; z < a.z1; z += sz) {
            if (ramps.some((r) => r.from.y === y && onRamp(r, x, z, 2.36))) continue
            if (isShinUmeda) {
              // Shin-Umeda Food Street under-viaduct finish: dark acoustic plaster
              // soffit, warm walnut linear shokudogai ceiling slats & recessed warm coves.
              b.block(x, y + H + 0.04, z, sx, 0.12, sz, 0x36312d, plaster)
              for (const u of [-0.36, -0.18, 0.18, 0.36]) {
                b.block(x + sx * u, y + H - 0.08, z, 0.11, 0.1, sz - 0.04, 0xffffff, retailPbr.walnut)
              }
              b.block(x, y + H - 0.08, z, 0.28, 0.07, sz * 0.68, 0xffffff, retailPbr.darkCharcoalFrame)
              b.block(x, y + H - 0.135, z, 0.2, 0.036, sz * 0.64, 0xffe9c2, glow)
            } else {
              b.block(x, y + H + 0.035, z, sx, 0.12, sz, 0xe6e2da, plaster)
              b.block(x, y + H - 0.096, z, 0.145, 0.13, sz - 0.01, 0xffffff, retailPbr.darkCharcoalFrame)
              b.block(x, y + H - 0.18, z, 0.24, 0.065, sz * 0.61, 0xfff7e4, glow)
            }
          }
        if (isShinUmeda) {
          // Perimeter fascia valences finishing the exposed soffit slab edge above all 4 sides
          const fasciaEdges: readonly [number, number, number, number][] = [
            [a.x0, a.z0, a.x1, a.z0],
            [a.x0, a.z1, a.x1, a.z1],
            [a.x0, a.z0, a.x0, a.z1],
            [a.x1, a.z0, a.x1, a.z1],
          ]
          for (const [x0, z0, x1, z1] of fasciaEdges) {
            addPlenumBulkhead(b, {
              x0,
              z0,
              x1,
              z1,
              yLo: y + H + 0.004,
              yHi: y + H + 0.62,
              thickness: 0.14,
              color: 0xffffff,
              trimColor: 0x2b2522,
              material: retailPbr.walnut,
            })
          }
        }
      }
    }
    b.finish(75)
  }
}
