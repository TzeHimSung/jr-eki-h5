import type * as T from 'three'
import { Batch, glow, label, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { glaze } from '../districts/interiors/interiorArt.ts'
import { tactile } from '../districts/underground/metroTactile.ts'
import { drawPictogram, signMaterial, type Ink } from '../signage/index.ts'
import { drawCareBasins, drawCareUrinals } from './careFixtures.ts'
import {
  umekitaBasins, umekitaCare, umekitaCareApproach, umekitaCareWalls as walls, umekitaDoors,
  umekitaStallCounts, umekitaUrinals,
} from './umekitaCareLayout.ts'

import type { umekitaIndicators } from './umekitaIndicators.ts'

type Signs = { ginkgo: T.Material; care: ReturnType<typeof umekitaIndicators>['care']; directions: T.Material[] }
const { x0, x1, z0, z1, h } = umekitaCare
const { rear, north, south, pillar, near, far, divider, blue, red } = walls
const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, east = Math.PI / 2
const black = 0x181c22, champagne = 0xa8a17b, trim = 0xc9ced2

// The B1 photograph shows the vacancy LCDs immediately over the opening,
// below a separate, wider band of changeable wayfinding displays.
function portal(b: Batch, signs: Signs) {
  const width = pillar.z0 - near.z1
  const v = umekitaCareApproach[1], post = (pillar.z0 + z1) / 2
  b.block(x1 + 0.01, 3.69, cz, 0.044, 1.13, z1 - z0, 0xe0ddd4, steel)
  for (const [i, sign] of signs.directions.entries()) {
    const z = z1 - 1.98 - i * 3.84
    b.block(x1 + 0.04, 3.61, z, 0.04, 0.8, 3.84, black, steel)
    b.wall(x1 + 0.066, 3.61, z, 3.8, 0.72, east, sign)
  }
  b.block(x1 + 0.01, 1.56, post, 0.035, 3.12, z1 - pillar.z0, black, steel)
  b.wall(x1 + 0.035, 1.56, post, 1, 3.02, east, signs.ginkgo)
  b.block(x1 + 0.01, 2.83, v, 0.046, 0.6, width, black, steel)
  const { women, men, accessible } = signs.care
  for (const [i, row] of [women, men, accessible].entries())
    b.wall(x1 + 0.04, 2.83, v + (1 - i) * 1.44, 1.36, 0.56, east, row.mat)
  const span = near.z1 - z0
  for (let j = 0; j < 6; j++)
    b.block(x1 + 0.008, 1.56, z0 + span * (j + 0.5) / 6, 0.024, 3.12, span / 6 - 0.016, champagne, steel)
  for (const z of [near.z1, pillar.z0, z1 - 0.02])
    b.block(x1 - 0.064, 1.56, z, 0.22, 3.12, 0.036, champagne, steel)
}

function entranceGuide(b: Batch) {
  const [u, v] = umekitaCareApproach
  const mapX = x1 - 0.76, stop = near.z1 + 0.55
  tactile(b, u, v, mapX + 0.19, v)
  tactile(b, mapX, v - 0.19, mapX, stop + 0.19)
  for (const z of [v, stop]) {
    b.block(mapX, 0.022, z, 0.38, 0.018, 0.38, 0xffffff, jrPbr().tactilePbr)
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = mapX + i * 0.068, pz = z + j * 0.068
      b.pipe(x, 0.031, pz, x, 0.043, pz, 0.033, 0xffffff, jrPbr().tactilePbr)
    }
  }
  const map = signMaterial('umekita-care-guide', 0.8, 0.76, (c, w, h) => {
    c.fillStyle = '#f4f3eb'
    c.fillRect(0, 0, w, h)
    label(c, 'お手洗いご案内図', w / 2, h * 0.09, h * 0.072, '#25282c', 710, 'center')
    const scale = 0.88 * w / (x1 - x0)
    c.translate(w * 0.06, h * 0.18)
    c.scale(scale, scale)
    for (const a of Object.values(walls)) {
      c.fillStyle = a === red ? '#b72735' : a === blue ? '#2059ac' : '#41474b'
      c.fillRect(a.x0 - x0, a.z0 - z0, a.x1 - a.x0, a.z1 - a.z0)
    }
    for (const d of umekitaDoors) drawPictogram(c, d.x - x0, d.z - z0 - 1.4, 2.1, 'wheelchair', '#bbf3ce')
    drawPictogram(c, 5, 10.6, 3.8, 'restroomF', '#b72735')
    drawPictogram(c, 5, 3.4, 3.8, 'restroomM', '#2059ac')
  }, { name: 'Umekita tactile washroom directory', role: 'jr-restroom-sign', texts: ['お手洗いご案内図'] })
  b.block(mapX, 1.24, near.z1 + 0.028, 0.86, 0.82, 0.044, trim, steel)
  b.wall(mapX, 1.24, near.z1 + 0.055, 0.8, 0.76, 0, map)
}

// The changing table is an amenity pictogram, not a separate nursing room.
function changingTable(c: Ink, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.fillStyle = c.strokeStyle = '#ffffff'
  c.beginPath()
  c.arc(-0.28, 0, 0.105, 0, Math.PI * 2)
  c.fill()
  c.lineCap = 'round'
  c.lineWidth = 0.115
  c.beginPath()
  c.moveTo(-0.08, 0.04)
  c.lineTo(0.15, 0.04)
  c.lineTo(0.26, -0.13)
  c.lineTo(0.13, -0.21)
  c.stroke()
  c.fillRect(-0.44, 0.16, 0.88, 0.07)
  c.fillRect(-0.39, 0.22, 0.075, 0.18)
  c.fillRect(0.315, 0.22, 0.075, 0.18)
  c.restore()
}

function wayfinding(b: Batch, signs: Signs) {
  for (const wall of [red, blue]) {
    const women = wall === red, color = women ? '#a22231' : '#1554a4'
    const z = women ? (red.z0 + red.z1) / 2 : red.z0 - 1.08
    const sign = signMaterial('umekita-care-' + (women ? 'women' : 'men'), 0.82, h - 0.12, (c, w, h) => {
      c.fillStyle = color
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffffff93'
      c.lineWidth = w * 0.009
      for (const m of [0.13, 1.02]) {
        c.beginPath()
        c.moveTo(m * w, 0)
        c.quadraticCurveTo((m - 0.25) * w, h * 0.48, (m + 0.04) * w, h)
        c.stroke()
      }
      drawPictogram(c, w * 0.43, h * 0.25, w * 0.68, women ? 'restroomF' : 'restroomM', '#ffffff')
      changingTable(c, w * 0.43, h * 0.43, w * 0.36)
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.31, h * 0.55, w * 0.24, h * 0.092)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 0.025 * w
      c.strokeRect(w * 0.38, h * 0.528, w * 0.1, h * 0.025)
      for (const x of [0.34, 0.48]) c.fillRect(w * x, h * 0.64, w * 0.04, h * 0.014)
      drawPictogram(c, w * 0.36, h * 0.76, w * 0.38, 'restroomM', '#ffffff')
      drawPictogram(c, w * 0.52, h * 0.786, w * 0.19, 'restroomF', '#ffffff')
    }, { name: 'Umekita ' + (women ? 'women' : 'men') + ' screen', role: 'jr-restroom-sign' })
    b.wall(wall.x1 + 0.012, (h + 0.12) / 2, z, 0.82, h - 0.12, east, sign)
  }
  const accessible = signMaterial('umekita-care-accessible', 0.84, 1.18, (c, w, h) => {
    drawPictogram(c, w / 2, h * 0.31, w * 0.85, 'wheelchair', '#ffffff')
    changingTable(c, w / 2, h * 0.71, w * 0.33)
    label(c, 'バリアフリートイレ', w / 2, h * 0.9, h * 0.062, '#ffffff', 650, 'center', w * 0.97)
  }, { transparent: true, name: 'Umekita accessible sliding door', role: 'jr-restroom-sign',
    texts: ['バリアフリートイレ'] })
  for (const [i, { x, z }] of umekitaDoors.entries()) {
    b.block(x, 1.16, z + 0.024, 1.52, 2.32, 0.04, trim, steel)
    b.block(x, 1.15, z + 0.05, 1.43, 2.27, 0.024, 0x287552, glaze)
    b.block(x, 2.32, z + 0.056, 1.58, 0.1, 0.058, black, steel)
    b.block(x, 2.32, z + 0.089, 0.25, 0.023, 0.012, 0xffffff, signs.care.accessible.lights[i])
    b.wall(x, 1.4, z + 0.07, 0.84, 1.18, 0, accessible)
    for (let i = 0; i < 8; i++) b.block(x, 0.19 + i * 0.035, z + 0.066, 0.76, 0.014, 0.012, 0x1c493a, jrPbr().paintedSteel)
    b.block(x - 0.95, 1.01, z + 0.033, 0.19, 0.42, 0.064, trim, steel)
    for (const side of [-1, 1]) b.block(x - 0.95, 1.01 + side * 0.08, z + 0.071, 0.1, 0.09, 0.02,
      side > 0 ? 0x478462 : 0x515757, jrPbr().paintedSteel)
  }
}

function cubicles(b: Batch, signs: Signs) {
  for (const [start, end, kind] of [
    [north.z1, divider.z0, 'men'], [divider.z1, south.z0, 'women'],
  ] as const) {
    const count = umekitaStallCounts[kind]
    const pitch = (end - start) / count, x = rear.x1
    for (let i = 0; i < count; i++) {
      const z = start + (i + 0.5) * pitch
      b.block(x + 0.014, 1.18, z, 0.024, 2.34, 0.96, black, jrPbr().paintedSteel)
      b.block(x + 0.032, 1.15, z, 0.024, 2.19, 0.89, 0xf3f0e7, glaze)
      b.block(x + 0.064, 1, z + 0.342, 0.063, 0.23, 0.048, trim, steel)
      for (const y of [0.25, 1.98]) b.block(x + 0.044, y, z - 0.44, 0.03, 0.08, 0.034, trim, steel)
      b.block(x + 0.043, 2.3, z, 0.064, 0.04, 0.16, 0xffffff, signs.care[kind].lights[i])
    }
  }
}

export function drawUmekitaCare(b: Batch, signs: Signs) {
  const width = x1 - x0, depth = z1 - z0
  for (const wall of Object.values(walls)) {
    const { x0, x1, z0, z1 } = wall
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    const dark = wall === rear || wall === north || wall === divider
    b.block(x, h / 2, z, x1 - x0, h, z1 - z0, dark ? 0x989ca0 : 0xf6f0e4, dark ? jrPbr().flamedGranite : jrPbr().honedMarble)
    b.block(x, 0.064, z, x1 - x0 + 0.012, 0.115, z1 - z0 + 0.012, 0x88847b, steel)
  }
  b.block(cx, 0.005, cz, width, 0.01, depth, 0x948f88, glaze)
  b.block(cx, (h + 4.28) / 2, cz, width, 4.28 - h, depth, 0xeeeae1, archPlasterMat())
  portal(b, signs)
  const detail = new Batch(b.parent)
  entranceGuide(detail)
  wayfinding(detail, signs)
  cubicles(detail, signs)
  drawCareBasins(detail, umekitaBasins, glaze, h)
  drawCareUrinals(detail, umekitaUrinals, umekitaUrinals.count, glaze, h)
  for (let x = x0 + 0.6; x < x1; x += 0.6)
    detail.block(x, 0.011, cz, 0.005, 0.003, depth, 0x736f6b, jrPbr().paintedSteel)
  for (let z = z0 + 0.6; z < z1; z += 0.6) {
    detail.block(cx, 0.012, z, width, 0.003, 0.005, 0x736f6b, jrPbr().paintedSteel)
    detail.block(cx, h - 0.003, z, width - 0.02, 0.01, 0.012, 0x6a665e, steel)
  }
  for (const z of [-21.5, -19.6, -17.8, -14.2, -12.4, -10.6]) {
    for (let x = -53.8; x < x1; x += 1.83) {
      if (Object.values(walls).some((w) => x > w.x0 - 0.2 && x < w.x1 + 0.2 && z > w.z0 - 0.2 && z < w.z1 + 0.2)) continue
      detail.pipe(x, h, z, x, h - 0.018, z, 0.18, trim, steel)
      detail.pipe(x, h - 0.017, z, x, h - 0.026, z, 0.14, 0xfff6e5, glow)
    }
  }
  detail.finish(35)
}
