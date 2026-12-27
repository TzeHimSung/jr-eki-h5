import * as T from 'three'
import { canvas, label, steel } from '../../../core/art.ts'
import { platformExits } from '../layout.ts'
import { platformFixtures, platformPosts, type Platform } from './rail.ts'
import { aedColumns } from './platformAmenitiesLayout.ts'
import type { Bay } from './platformRoof.ts'
import { JR, drawArrow, drawFloorCircle, drawLineBadge, signMaterial, type ArrowDir } from '../signage/index.ts'

const ink = JR.exitInk
const cream = JR.whiteBg

type PillarRow = {
  readonly floor: string
  readonly jp: string
  readonly en: string
  readonly x: number
  readonly transfer?: boolean
  readonly transferLabel?: string
  readonly transferBadges?: readonly ('O' | 'G' | 'A' | 'F')[]
}

function buildStrip(
  rows: readonly PillarRow[],
  postX: number,
  side: number,
  name: string,
  axialFace?: 1 | -1,
) {
  const dirs: ArrowDir[] = rows.map((row) => {
    if (axialFace) {
      // Viewer looks toward -axialFace along the platform axis: exit ahead = 'up', behind = 'uturnLeft'/'uturnRight'.
      const ahead = (row.x - postX) * -axialFace > 0
      return ahead ? 'up' : axialFace > 0 ? 'uturnLeft' : 'uturnRight'
    }
    return (row.x - postX) * side > 0 ? 'right' : 'left'
  })
  const key = [name, ...rows.map((r, i) => `${r.jp}:${dirs[i]}`)].join('|')
  const texts: string[] = []
  for (const r of rows) {
    texts.push(r.floor, r.jp, r.en)
    if (r.transfer) texts.push(r.transferLabel ?? '21–24')
  }
  const mat = signMaterial(
    key,
    0.314,
    1.319,
    (c, w, h) => {
      const s = w / 320
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, w, h)
      const hasTransfer = rows.some((r) => r.transfer)
      const transferH = hasTransfer ? 116 * s : 0
      const step = (h - transferH) / Math.max(1, rows.length)
      let y = 0
      for (const [i, row] of rows.entries()) {
        const dir = dirs[i]
        c.fillStyle = ink
        c.fillRect(16 * s, y + 6 * s, w - 32 * s, Math.max(2, 3 * s))

        // Black floor circle + JR West elongated vector arrow
        const headY = y + step * 0.28
        drawFloorCircle(c, 64 * s, headY, 76 * s, row.floor, '#14161a', '#ffffff')
        drawArrow(c, 224 * s, headY, 84 * s, dir, ink)

        label(c, row.jp, w / 2, y + step * 0.62, 58 * s, ink, 740, 'center', w - 26 * s)
        label(c, row.en, w / 2, y + step * 0.84, 34 * s, ink, 620, 'center', w - 26 * s)
        y += step

        if (row.transfer) {
          c.fillStyle = cream
          c.fillRect(0, y, w, transferH)
          c.fillStyle = ink
          c.fillRect(0, y, w, Math.max(2, 3 * s))
          const midY = y + transferH * 0.5
          const badges = row.transferBadges ?? ['F']
          let bx = 24 * s
          for (const bCode of badges) {
            drawLineBadge(c, bx + 18 * s, midY, 36 * s, bCode)
            bx += 40 * s
          }
          label(c, row.transferLabel ?? '21–24', bx + 62 * s, midY + 2 * s, 50 * s, ink, 780, 'center', 120 * s)
          drawArrow(c, w - 48 * s, midY, 58 * s, dir, ink)
          y += transferH
        }
      }
    },
    {
      pxPerMeter: 900,
      maxW: 320,
      maxH: 1344,
      name,
      theme: 'jrExit',
      arrows: dirs,
      texts,
      role: 'jr-pillar-directions',
    },
  )
  mat.userData.pillarDirs = rows.map((r, i) => ({
    jp: r.jp,
    transferLabel: r.transfer ? (r.transferLabel ?? '21–24') : undefined,
    dir: dirs[i],
  }))
  return mat
}

export function pillarDirections(b: Bay, p: Platform) {
  if (p.y < 0) {
    // Umekita underground islands (21-24): mount pillar direction strips on BOTH
    // +X (y=1.679) and -X (y=2.68, safely above the y=1.38..1.84 emergency box)
    // faces of every central column so passengers walking from either end see
    // forward ('up') or turn-back ('uturn') guidance to the B1/1F exits & 1-11 transfer.
    const rows: PillarRow[] = [
      {
        floor: 'B1',
        jp: 'うめきた地下出口',
        en: 'Umekita Underground Exit',
        x: -206,
        transfer: true,
        transferLabel: '1–11',
        transferBadges: ['O', 'A'],
      },
      { floor: '1F', jp: '西出口・JPタワー', en: 'West Exit / KITTE', x: -217 },
    ]
    const stripeCap = new T.MeshStandardMaterial({
      roughness: 0.42,
      metalness: 0.18,
      map: canvas(256, 128, (c) => {
        c.fillStyle = '#ecebe6'
        c.fillRect(0, 0, 256, 128)
        c.fillStyle = '#b72b28'
        for (let x = -128; x < 384; x += 28) {
          c.beginPath()
          c.moveTo(x, 128)
          c.lineTo(x + 14, 128)
          c.lineTo(x + 86, 0)
          c.lineTo(x + 72, 0)
          c.closePath()
          c.fill()
        }
        c.fillStyle = '#262b30'
        c.fillRect(0, 0, 256, 6)
        c.fillRect(0, 122, 256, 6)
      }),
    })
    stripeCap.name = 'Umekita B2 diagonal stripe capital'
    for (const f of platformFixtures.filter((fix) => fix.number === p.number)) {
      b.origin = f
      // Signature Umekita B2 diagonal red/white top capital stripe (赤白斜線帯)
      b.block(0, 4.18, 0, 0.456, 0.56, 0.514, 0xffffff, stripeCap)
      for (const [axialFace, cy] of [
        [1, 1.679],
        [-1, 2.68],
      ] as const) {
        const mat = buildStrip(rows, f.x, -axialFace, 'Umekita pillar directions', axialFace)
        b.block(axialFace * 0.204, cy, 0, 0.016, 1.352, 0.33, 0x413e34, steel)
        b.wall(axialFace * 0.214, cy, 0, 0.314, 1.319, (axialFace * Math.PI) / 2, mat)
        for (const dy of [-0.731, 0.722])
          b.block(axialFace * 0.194, cy + dy, 0, 0.052, 0.059, 0.376, 0xbab9ac, steel)
      }
    }
    return
  }

  // A gate can have several approaches. For each column use the nearest
  // approach that actually serves passengers leaving this island.
  const links = [...platformExits]
    .filter(([r]) => r.platform === p.number && (!r.direction || r.direction === (r.from.y === p.y ? 1 : -1)))
    .sort(([a], [c]) => c.from.y - a.from.y)
  const approaches = new Map<(typeof links)[number][1], number[]>()
  for (const [r, exit] of links) {
    const xs = approaches.get(exit) ?? []
    xs.push((r.to.y === p.y ? r.to : r.from).x)
    approaches.set(exit, xs)
  }
  const name = p.number === 1 ? 'Loop pillar directions' : `JR pillar directions ${p.number}`
  for (const post of platformPosts.filter((f) => f.number === p.number)) {
    const rows: PillarRow[] = [...approaches].map(([exit, xs]) => ({
      ...exit,
      x: xs.reduce((a, c) => Math.abs(a - post.x) < Math.abs(c - post.x) ? a : c),
      transferLabel: '21–24',
      transferBadges: ['F'],
    }))
    b.origin = post
    for (const side of [-1, 1]) {
      const mat = buildStrip(rows, post.x, side, name)
      const raised = side < 0 && aedColumns.has(post) && p.number !== 1
      const y = raised ? 2.35 : 1.679
      const h = raised ? 0.998 : 1.352
      b.block(0, y, side * 0.216, 0.33, h, 0.016, 0x413e34, steel)
      b.wall(0, y, side * 0.226, 0.314, h - 0.033, side < 0 ? Math.PI : 0, mat)
      for (const edge of [-1, 1])
        b.block(0, y + edge * (h / 2 + 0.047), side * 0.198, 0.376, 0.059, 0.057, 0xbab9ac, steel)
    }
  }
}

// Original pictograms for the fixed cabinets. The warning remains on the
// platform side when the glass leaves retract into the pocket.
export function gateNotice() {
  const map = canvas(640, 274, (c) => {
    c.fillStyle = '#f9f7e9'
    c.fillRect(0, 0, 640, 274)
    c.fillStyle = '#bd2b24'
    c.fillRect(0, 0, 640, 69)
    label(c, 'ホームドアにご注意', 320, 34, 47, '#fff', 800, 'center')
    for (let i = 0; i < 3; i++) {
      const x = 108 + i * 212
      c.fillStyle = '#788286'
      c.fillRect(x - 43, 138, 27, 69)
      c.fillRect(x + 16, 138, 27, 69)
      c.fillStyle = ink
      if (i === 0) {
        c.fillRect(x - 29, 160, 39, 27)
        c.fillRect(x - 29, 145, 13, 16)
        for (let j = 0; j < 4; j++) c.fillRect(x + 9, 160 + j * 7, 26 - j * 3, 5)
      } else if (i === 1) {
        c.beginPath()
        c.arc(x + 9, 124, 11, 0, Math.PI * 2)
        c.fill()
        c.lineWidth = 13
        c.strokeStyle = ink
        c.beginPath()
        c.moveTo(x + 9, 136)
        c.lineTo(x - 16, 175)
        c.lineTo(x + 2, 213)
        c.stroke()
      } else {
        c.fillRect(x - 21, 147, 42, 45)
        c.fillRect(x - 12, 127, 24, 5)
        for (const d of [-1, 1]) {
          c.fillRect(x + d * 11, 131, 4, 17)
          c.fillRect(x + d * 12, 193, 7, 8)
        }
      }
      c.strokeStyle = '#cc3027'
      c.lineWidth = 11
      c.beginPath()
      c.arc(x, 167, 74, 0, Math.PI * 2)
      c.moveTo(x - 53, 114)
      c.lineTo(x + 53, 220)
      c.stroke()
      if (i) {
        c.fillStyle = '#b1afa5'
        c.fillRect(x - 107, 70, 2, 200)
      }
    }
  })
  return new T.MeshBasicMaterial({ name: 'Loop gate notice', map })
}
