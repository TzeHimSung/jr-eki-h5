import * as T from 'three'
import { canvas, label, steel } from '../../core/art.ts'
import { platformExits } from './layout.ts'
import { platformPosts, type Platform } from './rail.ts'
import type { Bay } from './platformRoof.ts'

const ink = '#24221d'
const cream = '#fffceb'

export function pillarDirections(b: Bay, p: Platform) {
  const exits = [...platformExits].filter(([r]) => r.platform === p.number)
  // Read the high exit first and the west transfer last, on either face.
  const links = exits.sort(([a], [c]) => c.from.y - a.from.y)
  const strips = new Map<string, T.Material>()
  for (const post of platformPosts.filter((f) => f.number === p.number)) {
    b.origin = post
    for (const side of [-1, 1]) {
      const arrows = links.map(([r]) => {
        const landing = r.to.y === p.y ? r.to : r.from
        return (landing.x - post.x) * side > 0 ? '→' : '←'
      })
      const key = arrows.join('')
      if (!strips.has(key)) {
        const map = canvas(320, 1344, (c) => {
          c.fillStyle = '#fbd141'
          c.fillRect(0, 0, 320, 1344)
          for (const [i, [, dest]] of links.entries()) {
            const y = 315 * i
            c.fillStyle = ink
            c.fillRect(18, y + 7, 284, 3)
            label(c, dest.floor, 28, y + 87, 91, ink, 720)
            label(c, arrows[i], 238, y + 81, 109, ink, 840, 'center')
            label(c, dest.jp, 160, y + 192, 63, ink, 690, 'center', 292)
            label(c, dest.en, 160, y + 259, 38, ink, 640, 'center', 289)
            if (dest.transfer) {
              c.fillStyle = cream
              c.fillRect(0, y + 299, 320, 100)
              label(c, '21–24', 110, y + 351, 68, ink, 760, 'center')
              label(c, arrows[i], 248, y + 353, 64, ink, 800, 'center')
            }
          }
        })
        strips.set(key, new T.MeshBasicMaterial({ name: 'Loop pillar directions', map }))
      }
      b.block(0, 1.679, side * 0.216, 0.33, 1.352, 0.016, 0x413e34, steel)
      b.wall(0, 1.679, side * 0.226, 0.314, 1.319, side < 0 ? Math.PI : 0, strips.get(key)!)
      for (const y of [0.948, 2.401]) b.block(0, y, side * 0.198, 0.376, 0.059, 0.057, 0xbab9ac, steel)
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
